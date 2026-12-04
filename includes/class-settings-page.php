<?php
/**
 * The Settings page: automatic enrichment and the Pixel (plugin-core), what to do with a bad bot, the proxy or CDN in
 * front of the shop, and Disconnect. Disconnect is on this page only.
 *
 * @package SocialScore
 */

namespace SocialScore;

defined( 'ABSPATH' ) || exit;

/**
 * Enrichment and Pixel are the React settings screen; the bad-bot and proxy forms are PHP forms that post to admin-post.
 * The bad-bot decision is kept at SocialScore, the proxy settings in a local option. Every value is escaped where it is
 * printed.
 */
class Settings_Page {

	const SLUG         = 'socialscore-settings';
	const ACTION       = 'socialscore_bot_mode';
	const PROXY_ACTION = 'socialscore_bot_proxy';

	/**
	 * Registers hooks.
	 *
	 * @return void
	 */
	public function register() {
		add_action( 'admin_menu', array( $this, 'add_menu' ), 30 );
		add_action( 'admin_post_' . self::ACTION, array( $this, 'save_mode' ) );
		add_action( 'admin_post_' . self::PROXY_ACTION, array( $this, 'save_proxy' ) );
	}

	/**
	 * Adds the Settings entry under SocialScore and loads the settings screen of the dashboard bundle on it.
	 *
	 * @return void
	 */
	public function add_menu() {
		$hook = add_submenu_page( Config::MENU_SLUG, __( 'Settings', 'socialscore' ), __( 'Settings', 'socialscore' ), Config::CAPABILITY, self::SLUG, array( $this, 'render' ) );
		add_action( 'load-' . $hook, array( $this, 'enqueue' ) );
	}

	/**
	 * Loads the dashboard bundle.
	 *
	 * @return void
	 */
	public function enqueue() {
		Assets::enqueue( 'dashboard' );
	}

	/**
	 * The Disconnect form. The only one in the plugin.
	 *
	 * @return string
	 */
	public static function disconnect_form_html() {
		$html  = '<form method="post" action="' . esc_url( admin_url( 'admin-post.php' ) ) . '" class="socialscore-disconnect">';
		$html .= '<input type="hidden" name="action" value="' . esc_attr( Connect::DISCONNECT_ACTION ) . '" />';
		$html .= '<input type="hidden" name="_wpnonce" value="' . esc_attr( wp_create_nonce( Connect::DISCONNECT_ACTION ) ) . '" />';
		return $html . '<button type="submit" class="button">' . esc_html__( 'Disconnect SocialScore', 'socialscore' ) . '</button></form>';
	}

	/**
	 * Renders the page.
	 *
	 * @return void
	 */
	public function render() {
		if ( ! current_user_can( Config::CAPABILITY ) ) {
			wp_die( esc_html__( 'You are not allowed to do this.', 'socialscore' ), '', array( 'response' => 403 ) );
		}
		echo '<div class="wrap socialscore-admin-wrap"><h1>' . esc_html__( 'Settings', 'socialscore' ) . '</h1>';
		if ( ! Connection::is_connected() ) {
			echo '<p><a href="' . esc_url( admin_url( 'admin.php?page=' . Config::MENU_SLUG ) ) . '">' . esc_html__( 'Connect SocialScore to change the settings.', 'socialscore' ) . '</a></p></div>';
			return;
		}
		// phpcs:ignore WordPress.Security.NonceVerification.Recommended -- Read-only display of a result code.
		$result                             = isset( $_GET['socialscore_mode'] ) ? sanitize_key( wp_unslash( $_GET['socialscore_mode'] ) ) : '';
		list( $notice_class, $notice_text ) = self::mode_notice( $result );
		if ( '' !== $notice_text ) {
			echo '<div class="notice ' . esc_attr( $notice_class ) . '"><p>' . esc_html( $notice_text ) . '</p></div>';
		}

		// Automatic enrichment and Pixel: the settings screen of plugin-core.
		Admin_Page::print_root( 'settings' );

		$state = Pixel::state();
		echo '<h2>' . esc_html__( 'What to do with a bad bot', 'socialscore' ) . '</h2>';
		if ( ! empty( $state['enabled'] ) ) {
			echo wp_kses( self::mode_form_html( $state['bot_mode'] ), self::form_tags() );
		} else {
			echo '<p>' . esc_html__( 'Switch the Pixel on above to choose what happens to a bad bot.', 'socialscore' ) . '</p>';
		}

		echo '<h2>' . esc_html__( 'Proxy or CDN in front of the shop', 'socialscore' ) . '</h2>';
		echo wp_kses_post( self::hints_html() );
		echo '<p class="description">' . esc_html__( 'Googlebot and Bingbot are checked by the address they come from. Behind a proxy that address is the proxy\'s, so the shop has to say which proxies it trusts. Until it does, a search engine that cannot be checked is never blocked.', 'socialscore' ) . '</p>';
		if ( current_user_can( 'manage_options' ) ) {
			echo wp_kses( self::proxy_form_html(), self::form_tags() );
		} else {
			echo '<p>' . esc_html__( 'Only an administrator can change the proxy settings.', 'socialscore' ) . '</p>';
		}

		echo '<h2>' . esc_html__( 'Disconnect SocialScore', 'socialscore' ) . '</h2>';
		echo '<p class="description">' . esc_html__( 'Stops sending data to SocialScore and forgets the connection of this store. You can connect again at any time.', 'socialscore' ) . '</p>';
		echo wp_kses( self::disconnect_form_html(), self::form_tags() );
		echo '</div>';
	}

	/**
	 * Texts of the bad-bot modes.
	 *
	 * @return array<string,string>
	 */
	public static function mode_labels() {
		return array(
			Bot_Guard::MODE_FLAG       => __( 'Flag (default): the session and its orders are flagged; the bot sees the normal price and only whether an item is in stock', 'socialscore' ),
			Bot_Guard::MODE_SUBSTITUTE => __( 'Substitute data: the bot is shown other prices and no stock; what is charged never changes', 'socialscore' ),
			Bot_Guard::MODE_BLOCK      => __( 'Block: the request of a bad bot is stopped', 'socialscore' ),
		);
	}

	/**
	 * The mode form.
	 *
	 * @param  string $mode Current mode.
	 * @return string
	 */
	public static function mode_form_html( $mode ) {
		$html = '<form method="post" action="' . esc_url( admin_url( 'admin-post.php' ) ) . '"><input type="hidden" name="action" value="' . esc_attr( self::ACTION ) . '" /><input type="hidden" name="_wpnonce" value="' . esc_attr( wp_create_nonce( self::ACTION ) ) . '" />';
		foreach ( self::mode_labels() as $value => $label ) {
			$html .= '<p><label><input type="radio" name="bot_mode" value="' . esc_attr( $value ) . '"' . ( $value === $mode ? ' checked="checked"' : '' ) . ' /> ' . esc_html( $label ) . '</label></p>';
		}
		return $html . '<p><button type="submit" class="button button-primary">' . esc_html__( 'Save', 'socialscore' ) . '</button></p></form>';
	}

	/**
	 * The warning for a shop that is behind a proxy it has not described: a search engine was turned away, or could not be
	 * checked, from an address that looks like a proxy's.
	 *
	 * @return string
	 */
	public static function hints_html() {
		$hints = Bot_Settings::hints();
		$html  = '';
		if ( ! empty( $hints['cloudflare']['count'] ) ) {
			/* translators: %d: number of requests. */
			$html .= '<div class="notice notice-warning inline"><p>' . esc_html( sprintf( __( 'It looks like this shop is behind Cloudflare: %d requests from Googlebot or Bingbot came from a Cloudflare address, so they could not be checked. If the server only accepts requests from Cloudflare, switch on "Behind Cloudflare" below.', 'socialscore' ), (int) $hints['cloudflare']['count'] ) ) . '</p></div>';
		}
		if ( ! empty( $hints['proxy']['count'] ) ) {
			/* translators: %d: number of requests. */
			$html .= '<div class="notice notice-warning inline"><p>' . esc_html( sprintf( __( 'It looks like this shop is behind a proxy: %d requests that said they were Googlebot or Bingbot came with proxy headers and were taken for fakes. Enter the proxy under "Trusted proxies" below, or search engines may be turned away in block mode.', 'socialscore' ), (int) $hints['proxy']['count'] ) ) . '</p></div>';
		}
		return $html;
	}

	/**
	 * The proxy settings form.
	 *
	 * @return string
	 */
	public static function proxy_form_html() {
		$s     = Bot_Settings::get();
		$html  = '<form method="post" action="' . esc_url( admin_url( 'admin-post.php' ) ) . '"><input type="hidden" name="action" value="' . esc_attr( self::PROXY_ACTION ) . '" /><input type="hidden" name="_wpnonce" value="' . esc_attr( wp_create_nonce( self::PROXY_ACTION ) ) . '" />';
		$html .= '<p><label><input type="checkbox" name="behind_cloudflare" value="1"' . ( $s['behind_cloudflare'] ? ' checked="checked"' : '' ) . ' /> ' . esc_html__( 'Behind Cloudflare: take the visitor from CF-Connecting-IP. Safe only when the server accepts requests from Cloudflare alone (a firewall, or Authenticated Origin Pulls).', 'socialscore' ) . '</label></p>';
		$html .= '<p><label>' . esc_html__( 'Trusted proxies (addresses or ranges, one per line)', 'socialscore' ) . '<br /><textarea name="trusted_proxies" rows="4" cols="40">' . esc_textarea( implode( "\n", $s['trusted_proxies'] ) ) . '</textarea></label></p>';
		$html .= '<p><label>' . esc_html__( 'Header with the visitor, for the trusted proxies', 'socialscore' ) . ' <input type="text" name="proxy_header" value="' . esc_attr( $s['header'] ) . '" /></label></p>';
		return $html . '<p><button type="submit" class="button button-primary">' . esc_html__( 'Save', 'socialscore' ) . '</button></p></form>';
	}

	/**
	 * Saves the proxy settings.
	 *
	 * @return void
	 */
	public function save_proxy() {
		// A trusted proxy decides whose address the module believes: only an administrator may name one, not a shop manager.
		if ( ! current_user_can( 'manage_options' ) ) {
			wp_die( esc_html__( 'You are not allowed to do this.', 'socialscore' ), '', array( 'response' => 403 ) );
		}
		check_admin_referer( self::PROXY_ACTION );
		// phpcs:disable WordPress.Security.NonceVerification.Missing -- Verified by check_admin_referer above.
		$cloudflare = ! empty( $_POST['behind_cloudflare'] );
		$proxies    = isset( $_POST['trusted_proxies'] ) && is_string( $_POST['trusted_proxies'] ) ? sanitize_textarea_field( wp_unslash( $_POST['trusted_proxies'] ) ) : '';
		$header     = isset( $_POST['proxy_header'] ) && is_string( $_POST['proxy_header'] ) ? sanitize_text_field( wp_unslash( $_POST['proxy_header'] ) ) : '';
		// phpcs:enable WordPress.Security.NonceVerification.Missing
		Bot_Settings::save( $cloudflare, $proxies, $header );
		wp_safe_redirect(
			add_query_arg(
				array(
					'page'             => self::SLUG,
					'socialscore_mode' => 'proxy_saved',
				),
				admin_url( 'admin.php' )
			)
		);
		exit;
	}

	/**
	 * Saves the mode in SocialScore, where the decision is kept: the module only sends it and reads it back.
	 *
	 * @return void
	 */
	public function save_mode() {
		if ( ! current_user_can( Config::CAPABILITY ) ) {
			wp_die( esc_html__( 'You are not allowed to do this.', 'socialscore' ), '', array( 'response' => 403 ) );
		}
		check_admin_referer( self::ACTION );
     // phpcs:ignore WordPress.Security.NonceVerification.Missing -- Verified by check_admin_referer above.
		$mode   = isset( $_POST['bot_mode'] ) ? sanitize_key( wp_unslash( $_POST['bot_mode'] ) ) : '';
		$result = 'failed';
		$state  = Pixel::state();
		if ( ! in_array( $mode, array_keys( self::mode_labels() ), true ) ) {
			$result = 'invalid';
		} elseif ( ! Connection::is_connected() || empty( $state['enabled'] ) ) {
			$result = 'off';
		} else {
			$response = ( new Api_Client() )->request(
				'PATCH',
				'/api/v2/stores/' . rawurlencode( (string) Connection::store_id() ) . '/pixel',
				array(
					'enabled'  => true,
					'bot_mode' => $mode,
				)
			);
			if ( ! is_wp_error( $response ) && 200 === $response['status'] ) {
				Pixel::forget();
				$result = 'saved';
			} elseif ( ! is_wp_error( $response ) && 403 === $response['status'] ) {
				$result = 'denied';
			}
		}
		wp_safe_redirect(
			add_query_arg(
				array(
					'page'             => self::SLUG,
					'socialscore_mode' => $result,
				),
				admin_url( 'admin.php' )
			)
		);
		exit;
	}

	/**
	 * Notice text for the result of saving the mode.
	 *
	 * @param  string $result Code from the URL.
	 * @return array{0:string,1:string} CSS class and text; empty text for none.
	 */
	public static function mode_notice( $result ) {
		switch ( $result ) {
			case 'saved':
				return array( 'notice-success', __( 'The bad-bot mode is saved.', 'socialscore' ) );
			case 'proxy_saved':
				return array( 'notice-success', __( 'The proxy settings are saved.', 'socialscore' ) );
			case 'denied':
				return array( 'notice-error', __( 'Only the SocialScore member who connected this store with the Main role can change the mode.', 'socialscore' ) );
			case 'off':
				return array( 'notice-warning', __( 'Switch the Pixel on first.', 'socialscore' ) );
			case 'invalid':
			case 'failed':
				return array( 'notice-error', __( 'The mode could not be saved. Try again in a moment.', 'socialscore' ) );
		}
		return array( '', '' );
	}

	/**
	 * Tags the mode form needs beyond what wp_kses_post allows.
	 *
	 * @return array
	 */
	private static function form_tags() {
		return array(
			'form'     => array(
				'method' => true,
				'action' => true,
				'class'  => true,
			),
			'input'    => array(
				'type'    => true,
				'name'    => true,
				'value'   => true,
				'checked' => true,
			),
			'label'    => array(),
			'br'       => array(),
			'textarea' => array(
				'name' => true,
				'rows' => true,
				'cols' => true,
			),
			'p'        => array(),
			'button'   => array(
				'type'  => true,
				'class' => true,
			),
		);
	}
}
