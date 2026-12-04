<?php
namespace SocialScore\Tests\Unit;

use Brain\Monkey\Functions;
use SocialScore\Pixel;
use SocialScore\Popup;
use SocialScore\Tests\TestCase;

class PopupTest extends TestCase {

	/** @var object */
	private $session;
	/** @var object */
	private $cart;
	/** @var string|null Asset file made for the test when the bundle was not built. */
	private $made;

	protected function setUp(): void {
		parent::setUp();
		$this->connect_store();
		$this->session = new class() {
			public $data = array();
			public function get( $k ) {
				return $this->data[ $k ] ?? null;
			}
			public function set( $k, $v ) {
				$this->data[ $k ] = $v;
			}
		};
		$this->session->data[ Pixel::SESSION_REF ] = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
		$this->cart    = new class() {
			public function get_cart_contents_total() {
				return '59.90';
			}
		};
		$wc            = (object) array(
			'session' => $this->session,
			'cart'    => $this->cart,
		);
		Functions\when( 'WC' )->justReturn( $wc );
		Functions\when( 'is_user_logged_in' )->justReturn( false );
		Functions\when( 'is_admin' )->justReturn( false );
		Functions\when( 'wp_doing_ajax' )->justReturn( false );
		Functions\when( 'is_feed' )->justReturn( false );
		Functions\when( 'wp_is_json_request' )->justReturn( false );
		Functions\when( 'current_user_can' )->justReturn( false );
		Functions\when( 'is_wp_error' )->alias( fn( $t ) => $t instanceof \WP_Error );
		Functions\when( 'wp_strip_all_tags' )->alias( fn( $t ) => trim( strip_tags( (string) $t ) ) );
		Functions\when( 'rest_url' )->alias( fn( $p ) => 'https://shop.test/wp-json/' . $p );
		Functions\when( 'wp_json_encode' )->alias( fn( $v ) => json_encode( $v ) );
		Functions\when( 'wp_kses' )->returnArg();
		// Like WordPress with a protocol list: anything but https becomes an empty string.
		Functions\when( 'esc_url_raw' )->alias( fn( $u, $protocols = null ) => 0 === strpos( (string) $u, 'https://' ) ? (string) $u : '' );
		$this->make_asset();
	}

	protected function tearDown(): void {
		if ( $this->made && is_file( $this->made ) ) {
			unlink( $this->made );
			@rmdir( dirname( $this->made ) ); // phpcs:ignore WordPress.PHP.NoSilencedErrors.Discouraged
		}
		parent::tearDown();
	}

	/** Assets::enqueue() needs build/popup.asset.php; a PHP-only run has no build. */
	private function make_asset() {
		$file = SOCIALSCORE_DIR . 'build/popup.asset.php';
		if ( ! is_readable( $file ) ) {
			if ( ! is_dir( dirname( $file ) ) ) {
				mkdir( dirname( $file ) );
			}
			file_put_contents( $file, "<?php return array( 'dependencies' => array(), 'version' => 'test' );" );
			$this->made = $file;
		}
		Functions\when( 'wp_enqueue_script' )->justReturn( true );
		Functions\when( 'wp_enqueue_style' )->justReturn( true );
		Functions\when( 'wp_set_script_translations' )->justReturn( true );
		Functions\when( 'wp_add_inline_script' )->justReturn( true );
	}

	private function popup( array $over = array() ) {
		return $over + array(
			'id'              => 17,
			'title'           => 'A little thank you',
			'body'            => '10% off your next order.',
			'code'            => 'THANKS10',
			'disclosure_text' => 'This offer is personal to you, based on your visit.',
			'opt_out_url'     => 'https://api.socialscore.io/optout/abc',
		);
	}

	private function decide_answer( $body ) {
		$this->http_responder = fn() => self::response( 200, $body );
	}

	private function render() {
		ob_start();
		( new Popup() )->render();
		return ob_get_clean();
	}

	private function last_body( $index = 0 ) {
		return json_decode( $this->http[ $index ]['args']['body'], true );
	}

	// Decide -------------------------------------------------------------------------------------------------------

	public function test_a_guest_with_a_cart_token_is_asked_by_that_token_and_never_by_a_session_id() {
		$this->decide_answer(
			array(
				'show'  => true,
				'popup' => $this->popup(),
			)
		);
		$this->render();
		$this->assertCount( 1, $this->http );
		$this->assertSame( 'POST', $this->http[0]['args']['method'] );
		$this->assertStringEndsWith( '/api/v2/stores/42/popups/decide', $this->http[0]['url'] );
		$this->assertSame( 'sk_test_secret_key', $this->http[0]['args']['headers']['X-API-KEY'], 'the key stays on the server' );
		$this->assertSame(
			array(
				'cart_token' => 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
				'cart_value' => 59.9,
			),
			$this->last_body()
		);
		$this->assertArrayNotHasKey( 'session_id', $this->last_body() );
	}

	public function test_a_logged_in_customer_is_sent_by_the_id_the_sync_uses() {
		Functions\when( 'is_user_logged_in' )->justReturn( true );
		Functions\when( 'wp_get_current_user' )->justReturn( (object) array( 'ID' => 7, 'user_email' => 'a@b.bg' ) );
		unset( $this->session->data[ Pixel::SESSION_REF ] );
		$this->decide_answer( array( 'show' => false ) );
		$this->render();
		$this->assertSame(
			array(
				'customer_external_id' => '7',
				'cart_value'           => 59.9,
			),
			$this->last_body()
		);
	}

	public function test_a_logged_in_customer_with_a_cart_token_sends_both() {
		Functions\when( 'is_user_logged_in' )->justReturn( true );
		Functions\when( 'wp_get_current_user' )->justReturn( (object) array( 'ID' => 7, 'user_email' => 'a@b.bg' ) );
		$this->decide_answer( array( 'show' => false ) );
		$this->render();
		$body = $this->last_body();
		$this->assertSame( '7', $body['customer_external_id'] );
		$this->assertSame( 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', $body['cart_token'] );
		$this->assertArrayNotHasKey( 'session_id', $body );
	}

	public function test_nothing_is_asked_without_a_cart_token_or_account() {
		unset( $this->session->data[ Pixel::SESSION_REF ] );
		$this->decide_answer( array( 'show' => true, 'popup' => $this->popup() ) );
		$this->assertSame( '', $this->render() );
		$this->assertSame( array(), $this->http );
	}

	public function test_nothing_is_asked_when_the_cart_token_is_not_a_checkout_reference() {
		$this->session->data[ Pixel::SESSION_REF ] = '12345';
		$this->decide_answer( array( 'show' => true, 'popup' => $this->popup() ) );
		$this->assertSame( '', $this->render() );
		$this->assertSame( array(), $this->http );
	}

	public function test_reading_the_cart_token_does_not_make_one() {
		unset( $this->session->data[ Pixel::SESSION_REF ] );
		$this->render();
		$this->assertArrayNotHasKey( Pixel::SESSION_REF, $this->session->data );
	}

	public function test_nothing_is_asked_in_the_admin_for_the_merchant_or_when_not_connected() {
		$this->decide_answer( array( 'show' => true, 'popup' => $this->popup() ) );
		Functions\when( 'is_admin' )->justReturn( true );
		$this->assertSame( '', $this->render() );
		Functions\when( 'is_admin' )->justReturn( false );
		Functions\when( 'current_user_can' )->justReturn( true );
		$this->assertSame( '', $this->render(), 'the merchant looking at the shop makes no events' );
		Functions\when( 'current_user_can' )->justReturn( false );
		unset( $this->options['socialscore_connection'] );
		$this->assertSame( '', $this->render() );
		$this->assertSame( array(), $this->http );
	}

	public function test_show_false_an_error_or_a_slow_api_shows_nothing_and_is_cached_for_a_moment() {
		$this->decide_answer( array( 'show' => false ) );
		$this->assertSame( '', $this->render() );
		$this->assertSame( '', $this->render() );
		$this->assertCount( 1, $this->http, 'the answer is cached, the shop page does not wait for the API twice' );

		$this->transients     = array();
		$this->http           = array();
		$this->http_responder = fn() => self::response( 500, array() );
		$this->assertSame( '', $this->render() );
		$this->http_responder = fn() => new \WP_Error( 'http_request_failed', 'timeout' );
		$this->transients     = array();
		$this->assertSame( '', $this->render() );
	}

	public function test_the_api_is_asked_with_a_short_timeout() {
		$this->decide_answer( array( 'show' => false ) );
		$this->render();
		$this->assertLessThanOrEqual( 3, $this->http[0]['args']['timeout'] );
	}

	// Render -------------------------------------------------------------------------------------------------------

	public function test_the_dialog_is_accessible_and_has_title_body_code_disclosure_and_both_buttons() {
		$this->decide_answer( array( 'show' => true, 'popup' => $this->popup() ) );
		$html = $this->render();
		$this->assertStringContainsString( 'role="dialog"', $html );
		$this->assertStringContainsString( 'aria-modal="true"', $html );
		$this->assertStringContainsString( 'aria-labelledby="socialscore-popup-title"', $html );
		$this->assertStringContainsString( 'aria-describedby="socialscore-popup-body"', $html );
		$this->assertStringContainsString( '<h2 id="socialscore-popup-title">A little thank you</h2>', $html );
		$this->assertStringContainsString( '10% off your next order.', $html );
		$this->assertStringContainsString( '<strong>THANKS10</strong>', $html );
		$this->assertStringContainsString( 'This offer is personal to you, based on your visit.', $html );
		$this->assertStringContainsString( 'data-ss-action="dismissed">No thanks</button>', $html );
		$this->assertStringContainsString( 'data-ss-action="opted_out">Don\'t show me offers</a>', $html );
		$this->assertStringContainsString( 'href="https://api.socialscore.io/optout/abc"', $html );
		$this->assertStringContainsString( ' hidden ', $html, 'the script opens it' );
	}

	public function test_without_an_opt_out_link_the_opt_out_is_a_button() {
		$this->decide_answer( array( 'show' => true, 'popup' => $this->popup( array( 'opt_out_url' => 'javascript:alert(1)' ) ) ) );
		$this->transients = array();
		$html = $this->render();
		$this->assertStringNotContainsString( 'javascript:', $html );
		$this->assertStringContainsString( '<button type="button" class="socialscore-popup-optout" data-ss-action="opted_out">', $html );
	}

	public function test_text_from_the_api_is_escaped_and_stripped() {
		$this->decide_answer( array( 'show' => true, 'popup' => $this->popup( array( 'title' => '<script>x()</script>Hi "you"', 'body' => '<b>5%</b> & more' ) ) ) );
		$this->transients = array();
		$html = $this->render();
		$this->assertStringNotContainsString( '<script>', $html );
		$this->assertStringNotContainsString( '<b>', $html );
		$this->assertStringContainsString( 'x()Hi &quot;you&quot;', $html );
		$this->assertStringContainsString( '5% &amp; more', $html );
	}

	public function test_the_markup_carries_a_signature_for_this_popup_and_shopper_and_never_the_key() {
		$this->decide_answer( array( 'show' => true, 'popup' => $this->popup() ) );
		$html = $this->render();
		$this->assertStringContainsString( 'data-popup-id="17"', $html );
		$this->assertStringContainsString( 'data-cart-token="aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa"', $html );
		$this->assertStringContainsString( 'data-event-url="https://shop.test/wp-json/socialscore/v1/popup/event"', $html );
		$this->assertSame( 1, preg_match( '/data-exp="(\d+)"/', $html, $m ) );
		$exp = (int) $m[1];
		$this->assertEqualsWithDelta( time() + Popup::EVENT_TTL, $exp, 5, 'the signatures run out in 30 minutes' );
		foreach ( array( 'shown' => 'shown', 'dismissed' => 'dismissed', 'opted_out' => 'opted-out' ) as $event => $attr ) {
			$this->assertStringContainsString( 'data-sig-' . $attr . '="' . Popup::sign( '17', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '', $event, $exp ) . '"', $html );
		}
		$this->assertStringNotContainsString( 'sk_test_secret_key', $html );
	}

	public function test_an_answer_without_an_id_or_text_shows_nothing() {
		$this->decide_answer( array( 'show' => true, 'popup' => $this->popup( array( 'id' => '../x' ) ) ) );
		$this->transients = array();
		$this->assertSame( '', $this->render() );
		$this->transients = array();
		$this->decide_answer( array( 'show' => true, 'popup' => $this->popup( array( 'title' => '', 'body' => '' ) ) ) );
		$this->assertSame( '', $this->render() );
	}

	public function test_what_was_shown_is_kept_in_the_woocommerce_session_only() {
		$this->decide_answer( array( 'show' => true, 'popup' => $this->popup() ) );
		$this->render();
		$kept = $this->session->get( Popup::SESSION_KEY );
		$this->assertSame( '17', $kept['id'] );
		$this->assertSame( 'THANKS10', $kept['code'] );
	}

	// Events -------------------------------------------------------------------------------------------------------

	private function event( array $params ) {
		$r         = new \WP_REST_Request();
		$r->method = 'POST';
		$r->params = $params;
		return $r;
	}

	private function signed( $type, array $over = array() ) {
		$p = $over + array(
			'popup_id'    => '17',
			'type'        => $type,
			'cart_token'  => 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
			'customer_id' => '',
			'exp'         => time() + 600,
		);
		if ( ! isset( $p['sig'] ) ) {
			$p['sig'] = Popup::sign( $p['popup_id'], $p['cart_token'], $p['customer_id'], $type, $p['exp'] );
		}
		return $p;
	}

	/**
	 * @dataProvider types
	 */
	public function test_shown_dismissed_and_opted_out_reach_socialscore_with_the_shopper( $type ) {
		$popup = new Popup();
		$req   = $this->event( $this->signed( $type ) );
		$this->assertTrue( $popup->event_permission( $req ) );
		$res = $popup->handle_event( $req );
		$this->assertSame( 200, $res->status );
		$this->assertStringEndsWith( '/api/v2/stores/42/popups/17/events', $this->http[0]['url'] );
		$this->assertSame(
			array(
				'type'       => $type,
				'cart_token' => 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
			),
			$this->last_body()
		);
	}

	public function types() {
		return array( array( 'shown' ), array( 'dismissed' ), array( 'opted_out' ) );
	}

	public function test_a_browser_cannot_report_redeemed_or_forge_an_event() {
		$popup = new Popup();
		$e     = time() + 600;
		$this->assertFalse( $popup->event_permission( $this->event( $this->signed( 'redeemed' ) ) ), 'redeemed is reported by the server only' );
		$this->assertFalse( $popup->event_permission( $this->event( $this->signed( 'shown', array( 'sig' => 'x' ) ) ) ) );
		$this->assertFalse( $popup->event_permission( $this->event( $this->signed( 'shown', array( 'sig' => '' ) ) ) ) );
		$this->assertFalse( $popup->event_permission( $this->event( $this->signed( 'shown', array( 'popup_id' => '18', 'exp' => $e, 'sig' => Popup::sign( '17', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '', 'shown', $e ) ) ) ) ), 'the signature is for popup 17' );
		$this->assertFalse( $popup->event_permission( $this->event( $this->signed( 'shown', array( 'cart_token' => 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'exp' => $e, 'sig' => Popup::sign( '17', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '', 'shown', $e ) ) ) ) ), 'and for this shopper' );
		$this->assertFalse( $popup->event_permission( $this->event( $this->signed( 'shown', array( 'popup_id' => '../x', 'sig' => Popup::sign( '../x', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '', 'shown', $e ), 'exp' => $e ) ) ) ) );
		$this->assertSame( array(), $this->http );
	}

	public function test_a_signature_is_for_one_kind_of_event_and_runs_out() {
		$popup = new Popup();
		$exp   = time() + 600;
		$shown = Popup::sign( '17', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '', 'shown', $exp );
		$this->assertFalse( $popup->event_permission( $this->event( $this->signed( 'opted_out', array( 'sig' => $shown, 'exp' => $exp ) ) ) ), 'the shown signature cannot opt the shopper out' );
		$this->assertFalse( $popup->event_permission( $this->event( $this->signed( 'shown', array( 'sig' => $shown, 'exp' => $exp + 1 ) ) ) ), 'the time cannot be moved' );
		$past = time() - 5;
		$this->assertFalse( $popup->event_permission( $this->event( $this->signed( 'shown', array( 'exp' => $past ) ) ) ), 'an expired signature is refused' );
		$this->assertFalse( $popup->event_permission( $this->event( $this->signed( 'shown', array( 'exp' => 'soon', 'sig' => $shown ) ) ) ) );
		$this->assertTrue( $popup->event_permission( $this->event( $this->signed( 'shown', array( 'exp' => $exp, 'sig' => $shown ) ) ) ) );
	}

	public function test_an_event_reaches_socialscore_once_per_popup_shopper_and_kind() {
		$popup = new Popup();
		$this->assertSame( 200, $popup->handle_event( $this->event( $this->signed( 'shown' ) ) )->status );
		$this->assertSame( 200, $popup->handle_event( $this->event( $this->signed( 'shown' ) ) )->status );
		$this->assertSame( 200, $popup->handle_event( $this->event( $this->signed( 'shown' ) ) )->status );
		$this->assertCount( 1, $this->http, 'a replayed shown is not sent again' );
		$popup->handle_event( $this->event( $this->signed( 'dismissed' ) ) );
		$this->assertCount( 2, $this->http, 'another kind is its own event' );
		$popup->handle_event( $this->event( $this->signed( 'shown', array( 'cart_token' => 'cccccccc-cccc-4ccc-8ccc-cccccccccccc' ) ) ) );
		$this->assertCount( 3, $this->http, 'and another shopper' );
	}

	public function test_an_event_socialscore_did_not_take_may_be_tried_again() {
		$popup                = new Popup();
		$this->http_responder = fn() => self::response( 500, array() );
		$this->assertSame( 502, $popup->handle_event( $this->event( $this->signed( 'opted_out' ) ) )->status );
		$this->http_responder = fn() => self::response( 200, array() );
		$this->assertSame( 200, $popup->handle_event( $this->event( $this->signed( 'opted_out' ) ) )->status );
		$this->assertCount( 2, $this->http );
	}

	public function test_a_shopper_who_sends_too_many_events_is_throttled() {
		$popup = new Popup();
		for ( $i = 0; $i < Popup::THROTTLE_MAX; $i++ ) {
			$this->assertSame( 200, $popup->handle_event( $this->event( $this->signed( 'shown' ) ) )->status );
		}
		$res = $popup->handle_event( $this->event( $this->signed( 'dismissed' ) ) );
		$this->assertSame( 429, $res->status );
		$this->assertCount( 1, $this->http, 'nothing more went to SocialScore' );
		$other = $popup->handle_event( $this->event( $this->signed( 'dismissed', array( 'cart_token' => 'dddddddd-dddd-4ddd-8ddd-dddddddddddd' ) ) ) );
		$this->assertSame( 200, $other->status, 'another session is not throttled' );
	}

	public function test_an_opt_out_forgets_the_cached_decision_so_socialscore_is_asked_again() {
		$this->decide_answer( array( 'show' => true, 'popup' => $this->popup() ) );
		$this->render();
		( new Popup() )->handle_event( $this->event( $this->signed( 'opted_out' ) ) );
		$decision = array_filter( array_keys( $this->transients ), fn( $k ) => 0 !== strpos( $k, 'socialscore_popup_sent_' ) && 0 !== strpos( $k, 'socialscore_popup_rate_' ) );
		$this->assertSame( array(), $decision );
		$this->decide_answer( array( 'show' => false ) );
		$this->assertSame( '', $this->render(), 'the opt-out is kept by SocialScore, which now answers show:false' );
	}

	public function test_a_dismissed_popup_is_not_shown_again_in_this_session_and_decide_is_not_asked_again() {
		$this->decide_answer( array( 'show' => true, 'popup' => $this->popup() ) );
		$this->assertStringContainsString( 'id="socialscore-popup"', $this->render() );
		$this->assertCount( 1, $this->http );
		$res = ( new Popup() )->handle_event( $this->event( $this->signed( 'dismissed' ) ) );
		$this->assertSame( 200, $res->status );
		$this->assertSame( array( '17' ), $this->session->get( Popup::DISMISSED ) );
		$calls = count( $this->http );
		$this->assertSame( '', $this->render(), 'the next page shows nothing' );
		$this->assertSame( '', $this->render() );
		$this->assertCount( $calls, $this->http, 'no new decide call, cached or not' );
	}

	public function test_a_logged_in_customer_gets_the_rest_nonce_and_a_guest_gets_none() {
		$this->decide_answer( array( 'show' => true, 'popup' => $this->popup() ) );
		$this->assertStringContainsString( 'data-nonce=""', $this->render(), 'a guest has no account to keep' );
		Functions\when( 'is_user_logged_in' )->justReturn( true );
		Functions\when( 'wp_get_current_user' )->justReturn( (object) array( 'ID' => 7, 'user_email' => 'a@b.bg' ) );
		$this->transients = array();
		$this->decide_answer( array( 'show' => true, 'popup' => $this->popup() ) );
		$this->assertStringContainsString( 'data-nonce="nonce123"', $this->render() );
	}

	/**
	 * A dismissal with no WooCommerce session loaded yet, as in a REST request, under the given cookie and current user.
	 *
	 * @param string|null $cookie  Session cookie value or null for none.
	 * @param int         $user_id Current user id.
	 * @return int How many times WooCommerce was asked to load the cart (and so the session).
	 */
	private function dismiss_with_cookie( $cookie, $user_id ) {
		$loads = 0;
		$wc    = (object) array( 'session' => null );
		Functions\when( 'WC' )->justReturn( $wc );
		Functions\when( 'get_current_user_id' )->justReturn( $user_id );
		Functions\when( 'wc_load_cart' )->alias(
			function () use ( &$loads, $wc ) {
				++$loads;
				$wc->session = $this->session;
			}
		);
		unset( $_COOKIE[ 'wp_woocommerce_session_' ] );
		if ( null !== $cookie ) {
			$_COOKIE['wp_woocommerce_session_'] = $cookie;
		}
		$this->assertSame( 200, ( new Popup() )->handle_event( $this->event( $this->signed( 'dismissed' ) ) )->status );
		unset( $_COOKIE['wp_woocommerce_session_'] );
		return $loads;
	}

	public function test_the_session_of_a_registered_customer_is_never_loaded_when_that_customer_is_not_the_current_user() {
		$this->assertSame( 0, $this->dismiss_with_cookie( '7||1900000000||1900000000|hash', 0 ), 'nobody logged in' );
		$this->assertSame( 0, $this->dismiss_with_cookie( '7|1900000000|1900000000|hash', 8 ), 'somebody else logged in' );
		$this->assertNull( $this->session->get( Popup::DISMISSED ), 'nothing was written to a session that was not loaded' );
	}

	public function test_the_session_is_loaded_for_the_logged_in_owner_a_guest_cookie_and_no_cookie() {
		$this->assertSame( 1, $this->dismiss_with_cookie( '7|1900000000|1900000000|hash', 7 ) );
		$this->assertSame( array( '17' ), $this->session->get( Popup::DISMISSED ) );
		$this->assertSame( 1, $this->dismiss_with_cookie( 't_abc123|1900000000|1900000000|hash', 0 ) );
		$this->assertSame( 1, $this->dismiss_with_cookie( null, 0 ) );
	}

	public function test_a_dismissed_popup_stays_hidden_when_decide_returns_it_again() {
		$this->decide_answer( array( 'show' => true, 'popup' => $this->popup() ) );
		$this->session->data[ Popup::DISMISSED ] = array( '17' );
		$this->assertSame( '', $this->render() );
		$this->transients = array();
		$this->assertSame( '', $this->render(), 'a fresh decide that names the dismissed id is not rendered' );
	}

	public function test_another_popup_can_still_show_after_a_dismissal() {
		$this->session->data[ Popup::DISMISSED ] = array( '17' );
		$this->decide_answer( array( 'show' => true, 'popup' => $this->popup( array( 'id' => 18, 'title' => 'Another offer' ) ) ) );
		$out = $this->render();
		$this->assertStringContainsString( 'data-popup-id="18"', $out );
		$this->assertStringContainsString( 'Another offer', $out );
	}

	public function test_a_new_woocommerce_session_has_no_dismissals() {
		$this->session->data = array( Pixel::SESSION_REF => 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' );
		$this->decide_answer( array( 'show' => true, 'popup' => $this->popup() ) );
		$this->assertStringContainsString( 'id="socialscore-popup"', $this->render() );
	}

	public function test_the_event_route_is_registered_with_a_permission_check() {
		Functions\expect( 'register_rest_route' )->once()->andReturnUsing(
			function ( $ns, $route, $args ) {
				$this->assertSame( 'socialscore/v1', $ns );
				$this->assertSame( '/popup/event', $route );
				$this->assertSame( 'POST', $args['methods'] );
				$this->assertIsArray( $args['permission_callback'] );
				$this->assertNotSame( '__return_true', $args['permission_callback'] );
			}
		);
		( new Popup() )->register_routes();
	}

	// Redeemed -----------------------------------------------------------------------------------------------------

	private function shown_in_session() {
		$this->session->data[ Popup::SESSION_KEY ] = array(
			'id'          => '17',
			'code'        => 'THANKS10',
			'cart_token'  => 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
			'customer_id' => '',
		);
	}

	public function test_an_order_that_uses_the_code_marks_the_offer_redeemed() {
		$this->shown_in_session();
		$order = new \WC_Order(
			array(
				'id'            => 9,
				'billing_email' => 'a@b.bg',
				'coupon_codes'  => array( 'thanks10' ),
			)
		);
		( new Popup() )->order_created( $order );
		$this->assertCount( 1, $this->http );
		$this->assertStringEndsWith( '/api/v2/stores/42/popups/17/events', $this->http[0]['url'] );
		$this->assertSame(
			array(
				'type'                 => 'redeemed',
				'cart_token'           => 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
				'customer_external_id' => 'guest-' . sha1( 'a@b.bg' ),
			),
			$this->last_body()
		);
		$this->assertNull( $this->session->get( Popup::SESSION_KEY ), 'one redemption per offer shown' );
	}

	public function test_an_order_with_another_coupon_or_none_redeems_nothing() {
		$this->shown_in_session();
		( new Popup() )->order_created( new \WC_Order( array( 'coupon_codes' => array( 'SUMMER' ) ) ) );
		( new Popup() )->order_created( new \WC_Order() );
		$this->assertSame( array(), $this->http );
		$this->assertNotNull( $this->session->get( Popup::SESSION_KEY ) );
	}

	public function test_an_order_from_a_shopper_who_was_shown_nothing_redeems_nothing() {
		( new Popup() )->order_created( new \WC_Order( array( 'coupon_codes' => array( 'THANKS10' ) ) ) );
		$this->assertSame( array(), $this->http );
	}

	public function test_checkout_and_the_store_api_both_report_orders() {
		\Brain\Monkey\Actions\expectAdded( 'woocommerce_checkout_order_created' )->once();
		\Brain\Monkey\Actions\expectAdded( 'woocommerce_store_api_checkout_order_processed' )->once();
		\Brain\Monkey\Actions\expectAdded( 'wp_footer' )->once();
		\Brain\Monkey\Actions\expectAdded( 'rest_api_init' )->once();
		( new Popup() )->register();
		$this->assertTrue( true );
	}

	public function test_nothing_is_written_to_the_device() {
		$source = file_get_contents( dirname( __DIR__, 3 ) . '/includes/class-popup.php' ) . file_get_contents( dirname( __DIR__, 3 ) . '/src/js/popup.ts' );
		$this->assertStringNotContainsString( 'setcookie', $source );
		$this->assertStringNotContainsString( 'localStorage', $source );
		$this->assertStringNotContainsString( 'sessionStorage', $source );
		$this->assertStringNotContainsString( 'document.cookie', $source );
	}
}
