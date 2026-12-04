<?php
/**
 * The promo popup on the shop.
 *
 * @package SocialScore
 */

namespace SocialScore;

defined( 'ABSPATH' ) || exit;

/**
 * Asks SocialScore (server to server) whether this shopper should see a merchant's offer, and renders the answer as a small
 * accessible dialog. The popup only ever adds a discount. It tells the shopper the offer is personal, has a "No thanks" and a
 * "Don't show me offers" button, and reports shown, dismissed, opted_out and redeemed to SocialScore, where the opt-out is kept.
 * Nothing is stored on the device: the shopper is known only by the WooCommerce session or the logged-in account, and the Pixel
 * is not involved. The key never reaches the browser; the browser posts its events to a route of this plugin, signed for that
 * shopper and that popup.
 */
class Popup {

	const ROUTE        = '/popup/event';
	const SESSION_KEY  = 'socialscore_popup';
	const CACHE_TTL    = 120;
	const CACHE_PREFIX = 'socialscore_popup_';
	const TYPES        = array( 'shown', 'dismissed', 'opted_out' );
	const EVENT_TTL    = 1800;
	const CLAIM_TTL    = 86400;
	const THROTTLE_MAX = 12;
	const THROTTLE_TTL = 600;

	/**
	 * Registers hooks.
	 *
	 * @return void
	 */
	public function register() {
		add_action( 'wp_footer', array( $this, 'render' ), 5 );
		add_action( 'rest_api_init', array( $this, 'register_routes' ) );
		add_action( 'woocommerce_checkout_order_created', array( $this, 'order_created' ), 10, 1 );
		add_action( 'woocommerce_store_api_checkout_order_processed', array( $this, 'order_created' ), 10, 1 );
	}

	/**
	 * The route the dialog posts its events to.
	 *
	 * @return void
	 */
	public function register_routes() {
		register_rest_route(
			Rest_Proxy::NAMESPACE_,
			self::ROUTE,
			array(
				'methods'             => 'POST',
				'callback'            => array( $this, 'handle_event' ),
				'permission_callback' => array( $this, 'event_permission' ),
			)
		);
	}

	/**
	 * Who the shopper is for SocialScore: the logged-in customer, the WooCommerce session, or nobody.
	 *
	 * @return array{session_id?:string,customer_external_id?:string}
	 */
	public static function visitor() {
		$out = array();
		if ( is_user_logged_in() ) {
			$user = wp_get_current_user();
			if ( $user && $user->ID > 0 ) {
				$out['customer_external_id'] = Mapper::customer_external_id( $user->ID, $user->user_email );
			}
		}
		$session = function_exists( 'WC' ) ? WC()->session : null;
		if ( $session && method_exists( $session, 'has_session' ) && $session->has_session() ) {
			$id = (string) $session->get_customer_id();
			if ( '' !== $id && '0' !== $id ) {
				$out['session_id'] = $id;
			}
		}
		return $out;
	}

	/**
	 * Value of the cart now, in the shop currency.
	 *
	 * @return float
	 */
	private static function cart_value() {
		$cart = function_exists( 'WC' ) ? WC()->cart : null;
		return $cart ? round( (float) $cart->get_cart_contents_total(), 2 ) : 0.0;
	}

	/**
	 * Whether this request is a shop page a visitor looks at.
	 *
	 * @return bool
	 */
	private static function is_storefront() {
		if ( is_admin() || wp_doing_ajax() || is_feed() || ( function_exists( 'wp_is_json_request' ) && wp_is_json_request() ) ) {
			return false;
		}
		// The merchant looking at the shop must not make events for the shoppers.
		return ! current_user_can( Config::CAPABILITY );
	}

	/**
	 * Signature of one event: the popup, the shopper it was shown to, the kind of event and the time it runs out.
	 *
	 * @param string $popup_id    Popup id.
	 * @param string $session_id  Session id or empty.
	 * @param string $customer_id Customer external id or empty.
	 * @param string $event       shown, dismissed or opted_out.
	 * @param int    $exp         Unix time after which the signature is refused.
	 * @return string
	 */
	public static function sign( $popup_id, $session_id, $customer_id, $event, $exp ) {
		return hash_hmac( 'sha256', $popup_id . '|' . $session_id . '|' . $customer_id . '|' . $event . '|' . (int) $exp, wp_salt( 'auth' ) );
	}

	/**
	 * The answer of `popups/decide` for this shopper, from SocialScore or from the two-minute cache. A failed call shows nothing.
	 *
	 * @param array $visitor Result of visitor().
	 * @return array|null The popup (`id`, `title`, `body`, `code`, `disclosure_text`, `opt_out_url`), or null.
	 */
	public static function decide( array $visitor ) {
		if ( ! Connection::is_connected() || ! $visitor ) {
			return null;
		}
		$cart = self::cart_value();
		$key  = self::cache_key( $visitor['session_id'] ?? '', $visitor['customer_external_id'] ?? '' );
		$hit  = get_transient( $key );
		// The answer depends on the cart, so a cached one counts only for the same cart value.
		if ( is_array( $hit ) && isset( $hit['cart'] ) && abs( (float) $hit['cart'] - $cart ) < 0.005 ) {
			return $hit['popup'] ? $hit['popup'] : null;
		}
		$response = ( new Api_Client( 3 ) )->request( 'POST', '/api/v2/stores/' . rawurlencode( (string) Connection::store_id() ) . '/popups/decide', $visitor + array( 'cart_value' => $cart ) );
		$popup    = null;
		if ( ! is_wp_error( $response ) && 200 === $response['status'] && is_array( $response['data'] ) && ! empty( $response['data']['show'] ) && is_array( $response['data']['popup'] ?? null ) ) {
			$popup = self::clean( $response['data']['popup'] );
		}
		set_transient(
			$key,
			array(
				'cart'  => $cart,
				'popup' => $popup ? $popup : array(),
			),
			self::CACHE_TTL
		);
		return $popup;
	}

	/**
	 * Cache key of one shopper's decision.
	 *
	 * @param string $session_id  Session id or empty.
	 * @param string $customer_id Customer external id or empty.
	 * @return string
	 */
	private static function cache_key( $session_id, $customer_id ) {
		return self::CACHE_PREFIX . md5( Connection::store_id() . '|' . $session_id . '|' . $customer_id );
	}

	/**
	 * Keeps only the fields the dialog shows, as strings.
	 *
	 * @param array $popup Popup from the API.
	 * @return array|null Null when it has no id or nothing to say.
	 */
	private static function clean( array $popup ) {
		$id = isset( $popup['id'] ) && is_scalar( $popup['id'] ) ? (string) $popup['id'] : '';
		if ( 1 !== preg_match( '/^[A-Za-z0-9._:-]{1,64}$/D', $id ) ) {
			return null;
		}
		$text = static function ( $field ) use ( $popup ) {
			return isset( $popup[ $field ] ) && is_string( $popup[ $field ] ) ? wp_strip_all_tags( $popup[ $field ] ) : '';
		};
		$out  = array(
			'id'              => $id,
			'title'           => $text( 'title' ),
			'body'            => $text( 'body' ),
			'code'            => $text( 'code' ),
			'disclosure_text' => $text( 'disclosure_text' ),
			'opt_out_url'     => '',
		);
		if ( isset( $popup['opt_out_url'] ) && is_string( $popup['opt_out_url'] ) ) {
			$out['opt_out_url'] = (string) esc_url_raw( $popup['opt_out_url'], array( 'https' ) );
		}
		return '' === $out['title'] && '' === $out['body'] ? null : $out;
	}

	/**
	 * The dialog, hidden until the script opens it.
	 *
	 * @param array  $popup      Popup from decide().
	 * @param array  $visitor    Result of visitor().
	 * @return string Escaped markup.
	 */
	public static function markup( array $popup, array $visitor ) {
		$session_id  = $visitor['session_id'] ?? '';
		$customer_id = $visitor['customer_external_id'] ?? '';
		$exp         = time() + self::EVENT_TTL;
		$html        = sprintf(
			'<div id="socialscore-popup" class="socialscore-popup" hidden data-event-url="%1$s" data-popup-id="%2$s" data-session-id="%3$s" data-customer-id="%4$s" data-exp="%5$d" data-sig-shown="%6$s" data-sig-dismissed="%7$s" data-sig-opted-out="%8$s">',
			esc_url( rest_url( Rest_Proxy::NAMESPACE_ . self::ROUTE ) ),
			esc_attr( $popup['id'] ),
			esc_attr( $session_id ),
			esc_attr( $customer_id ),
			$exp,
			esc_attr( self::sign( $popup['id'], $session_id, $customer_id, 'shown', $exp ) ),
			esc_attr( self::sign( $popup['id'], $session_id, $customer_id, 'dismissed', $exp ) ),
			esc_attr( self::sign( $popup['id'], $session_id, $customer_id, 'opted_out', $exp ) )
		);
		$html       .= '<div class="socialscore-popup-backdrop"></div>';
		$html       .= '<div class="socialscore-popup-dialog" role="dialog" aria-modal="true" aria-labelledby="socialscore-popup-title" aria-describedby="socialscore-popup-body" tabindex="-1">';
		$html       .= '<h2 id="socialscore-popup-title">' . esc_html( $popup['title'] ) . '</h2>';
		$html       .= '<p id="socialscore-popup-body">' . esc_html( $popup['body'] ) . '</p>';
		if ( '' !== $popup['code'] ) {
			$html .= '<p class="socialscore-popup-code">' . esc_html__( 'Your code:', 'socialscore' ) . ' <strong>' . esc_html( $popup['code'] ) . '</strong></p>';
		}
		if ( '' !== $popup['disclosure_text'] ) {
			$html .= '<p class="socialscore-popup-disclosure">' . esc_html( $popup['disclosure_text'] ) . '</p>';
		}
		$html .= '<div class="socialscore-popup-actions">';
		$html .= '<button type="button" class="socialscore-popup-dismiss" data-ss-action="dismissed">' . esc_html__( 'No thanks', 'socialscore' ) . '</button>';
		if ( '' !== $popup['opt_out_url'] ) {
			$html .= '<a class="socialscore-popup-optout" href="' . esc_url( $popup['opt_out_url'] ) . '" data-ss-action="opted_out">' . esc_html__( "Don't show me offers", 'socialscore' ) . '</a>';
		} else {
			$html .= '<button type="button" class="socialscore-popup-optout" data-ss-action="opted_out">' . esc_html__( "Don't show me offers", 'socialscore' ) . '</button>';
		}
		return $html . '</div></div></div>';
	}

	/**
	 * Tags and attributes of the dialog.
	 *
	 * @return array
	 */
	private static function allowed_tags() {
		return array(
			'div'    => array(
				'id'                 => true,
				'class'              => true,
				'hidden'             => true,
				'role'               => true,
				'tabindex'           => true,
				'aria-modal'         => true,
				'aria-labelledby'    => true,
				'aria-describedby'   => true,
				'data-event-url'     => true,
				'data-popup-id'      => true,
				'data-session-id'    => true,
				'data-customer-id'   => true,
				'data-exp'           => true,
				'data-sig-shown'     => true,
				'data-sig-dismissed' => true,
				'data-sig-opted-out' => true,
			),
			'h2'     => array( 'id' => true ),
			'p'      => array(
				'id'    => true,
				'class' => true,
			),
			'strong' => array(),
			'button' => array(
				'type'           => true,
				'class'          => true,
				'data-ss-action' => true,
			),
			'a'      => array(
				'href'           => true,
				'class'          => true,
				'data-ss-action' => true,
			),
		);
	}

	/**
	 * Prints the dialog on a shop page when SocialScore says this shopper should see an offer.
	 *
	 * @return void
	 */
	public function render() {
		if ( ! self::is_storefront() || ! Connection::is_connected() ) {
			return;
		}
		$visitor = self::visitor();
		$popup   = self::decide( $visitor );
		if ( ! $popup || ! Assets::enqueue( 'popup', false ) ) {
			return;
		}
		$session = function_exists( 'WC' ) ? WC()->session : null;
		if ( $session ) {
			// Kept in the WooCommerce session, to tell SocialScore when an order uses the code.
			$session->set(
				self::SESSION_KEY,
				array(
					'id'          => $popup['id'],
					'code'        => $popup['code'],
					'session_id'  => $visitor['session_id'] ?? '',
					'customer_id' => $visitor['customer_external_id'] ?? '',
				)
			);
		}
		echo wp_kses( self::markup( $popup, $visitor ), self::allowed_tags() );
	}

	/**
	 * Permission of the event route: the shopper holds a signature that is not expired and is for exactly this popup, this
	 * shopper and this kind of event, and the kind is one a browser may report (redeemed is reported by the server).
	 *
	 * @param \WP_REST_Request $request Request.
	 * @return bool
	 */
	public function event_permission( $request ) {
		$id   = (string) $request->get_param( 'popup_id' );
		$sid  = (string) $request->get_param( 'session_id' );
		$cid  = (string) $request->get_param( 'customer_id' );
		$sig  = (string) $request->get_param( 'sig' );
		$type = (string) $request->get_param( 'type' );
		$exp  = (string) $request->get_param( 'exp' );
		return Connection::is_connected()
			&& in_array( $type, self::TYPES, true )
			&& 1 === preg_match( '/^[A-Za-z0-9._:-]{1,64}$/D', $id )
			&& 1 === preg_match( '/^[0-9]{1,12}$/D', $exp )
			&& (int) $exp >= time()
			&& '' !== $sig
			&& hash_equals( self::sign( $id, $sid, $cid, $type, (int) $exp ), $sig );
	}

	/**
	 * Sends an event of the dialog on to SocialScore.
	 *
	 * @param \WP_REST_Request $request Request that passed event_permission().
	 * @return \WP_REST_Response
	 */
	public function handle_event( $request ) {
		if ( ! self::throttle( (string) $request->get_param( 'session_id' ) ) ) {
			$res = new \WP_REST_Response( array( 'ok' => false ), 429 );
			$res->header( 'Retry-After', (string) self::THROTTLE_TTL );
			return $res;
		}
		$ok = self::send_event(
			(string) $request->get_param( 'popup_id' ),
			(string) $request->get_param( 'type' ),
			(string) $request->get_param( 'session_id' ),
			(string) $request->get_param( 'customer_id' )
		);
		return new \WP_REST_Response( array( 'ok' => $ok ), $ok ? 200 : 502 );
	}

	/**
	 * Counts one event of a shopper (by session and address) and says whether it is still within the limit.
	 *
	 * @param string $session_id Session id or empty.
	 * @return bool False when the shopper sent too many events lately.
	 */
	private static function throttle( $session_id ) {
		$ip    = isset( $_SERVER['REMOTE_ADDR'] ) ? sanitize_text_field( wp_unslash( (string) $_SERVER['REMOTE_ADDR'] ) ) : '';
		$key   = self::CACHE_PREFIX . 'rate_' . md5( Connection::store_id() . '|' . $session_id . '|' . $ip );
		$count = (int) get_transient( $key );
		if ( $count >= self::THROTTLE_MAX ) {
			return false;
		}
		set_transient( $key, $count + 1, self::THROTTLE_TTL );
		return true;
	}

	/**
	 * Key of the mark that says an event of this kind for this popup and shopper already went to SocialScore.
	 *
	 * @param string $popup_id    Popup id.
	 * @param string $type        Kind of event.
	 * @param string $session_id  Session id or empty.
	 * @param string $customer_id Customer external id or empty.
	 * @return string
	 */
	private static function claim_key( $popup_id, $type, $session_id, $customer_id ) {
		return self::CACHE_PREFIX . 'sent_' . md5( Connection::store_id() . '|' . $popup_id . '|' . $type . '|' . $session_id . '|' . $customer_id );
	}

	/**
	 * Posts one event to `popups/{id}/events` and forgets the cached decision of that shopper, so the next page already
	 * reflects a dismissal or an opt-out.
	 *
	 * @param string $popup_id    Popup id.
	 * @param string $type        shown, dismissed, opted_out or redeemed.
	 * @param string $session_id  Session id or empty.
	 * @param string $customer_id Customer external id or empty.
	 * @return bool Whether SocialScore has the event: true also for one that was already sent, which is not sent again.
	 */
	public static function send_event( $popup_id, $type, $session_id, $customer_id ) {
		$claim = self::claim_key( $popup_id, $type, $session_id, $customer_id );
		if ( false !== get_transient( $claim ) ) {
			return true; // One call to SocialScore per popup, shopper and kind of event.
		}
		set_transient( $claim, 1, self::CLAIM_TTL );
		$body = array( 'type' => $type );
		if ( '' !== $session_id ) {
			$body['session_id'] = $session_id;
		}
		if ( '' !== $customer_id ) {
			$body['customer_external_id'] = $customer_id;
		}
		$response = ( new Api_Client( 5 ) )->request( 'POST', '/api/v2/stores/' . rawurlencode( (string) Connection::store_id() ) . '/popups/' . rawurlencode( $popup_id ) . '/events', $body );
		delete_transient( self::cache_key( $session_id, $customer_id ) );
		$ok = ! is_wp_error( $response ) && $response['status'] >= 200 && $response['status'] < 300;
		if ( ! $ok ) {
			delete_transient( $claim ); // SocialScore did not take it: a later try is allowed, within the throttle.
		}
		return $ok;
	}

	/**
	 * An order was placed: when it uses the code of the popup this shopper was shown, the offer was redeemed.
	 *
	 * @param \WC_Order $order Order.
	 * @return void
	 */
	public function order_created( $order ) {
		if ( ! Connection::is_connected() || ! is_object( $order ) ) {
			return;
		}
		$session = function_exists( 'WC' ) ? WC()->session : null;
		$shown   = $session ? $session->get( self::SESSION_KEY ) : null;
		if ( ! is_array( $shown ) || empty( $shown['id'] ) || empty( $shown['code'] ) ) {
			return;
		}
		$used = array_map( 'strtolower', (array) $order->get_coupon_codes() );
		if ( ! in_array( strtolower( (string) $shown['code'] ), $used, true ) ) {
			return;
		}
		$customer = Mapper::customer_external_id( $order->get_customer_id(), $order->get_billing_email(), $order->get_id() );
		if ( self::send_event( (string) $shown['id'], 'redeemed', (string) ( $shown['session_id'] ?? '' ), '' !== $customer ? $customer : (string) ( $shown['customer_id'] ?? '' ) ) ) {
			$session->set( self::SESSION_KEY, null );
		}
	}
}
