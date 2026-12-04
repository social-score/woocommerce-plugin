<?php
/**
 * The SocialScore admin menu page.
 *
 * @package SocialScore
 */

namespace SocialScore;

defined( 'ABSPATH' ) || exit;

/**
 * Connect screen when not connected, the plugin-core dashboard when connected.
 */
class Admin_Page {

	const SLUG_TRAFFIC  = 'socialscore-traffic';
	const SLUG_ORDERS   = 'socialscore-orders';
	const SLUG_AUDIENCE = 'socialscore-audience';
	const SLUG_CHECKS   = 'socialscore-checks';

	/**
	 * Registers hooks.
	 *
	 * @return void
	 */
	public function register() {
		add_action( 'admin_menu', array( $this, 'add_menu' ) );
		add_action( 'admin_enqueue_scripts', array( $this, 'enqueue_style' ) );
	}

	/**
	 * The pages of the menu in order: slug, title and the screen of the dashboard bundle that fills it. Reports and
	 * Settings are added by their own classes (they are rendered by PHP) in this position.
	 *
	 * @return array<int,array{slug:string,title:string,tab:string}>
	 */
	public static function menu_items() {
		return array(
			array(
				'slug'  => Config::MENU_SLUG,
				'title' => __( 'Dashboard', 'socialscore' ),
				'tab'   => 'dashboard',
			),
			array(
				'slug'  => self::SLUG_TRAFFIC,
				'title' => __( 'Traffic', 'socialscore' ),
				'tab'   => 'traffic',
			),
			array(
				'slug'  => self::SLUG_ORDERS,
				'title' => __( 'Orders', 'socialscore' ),
				'tab'   => 'orders',
			),
			array(
				'slug'  => self::SLUG_AUDIENCE,
				'title' => __( 'Audience', 'socialscore' ),
				'tab'   => 'audience',
			),
			array(
				'slug'  => self::SLUG_CHECKS,
				'title' => __( 'Checks', 'socialscore' ),
				'tab'   => 'checks',
			),
		);
	}

	/**
	 * Adds the top-level menu and the first five submenus. Reports (priority 20) and Settings (priority 30) follow.
	 *
	 * @return void
	 */
	public function add_menu() {
		add_menu_page(
			__( 'SocialScore', 'socialscore' ),
			__( 'SocialScore', 'socialscore' ),
			Config::CAPABILITY,
			Config::MENU_SLUG,
			array( $this, 'render_dashboard_page' ),
			'dashicons-shield',
			56
		);
		foreach ( self::menu_items() as $item ) {
			$tab  = $item['tab'];
			$hook = add_submenu_page(
				Config::MENU_SLUG,
				$item['title'],
				$item['title'],
				Config::CAPABILITY,
				$item['slug'],
				function () use ( $tab ) {
					$this->render( $tab );
				}
			);
			add_action( 'load-' . $hook, array( $this, 'enqueue' ) );
		}
	}

	/**
	 * Menu callback of the top-level entry (the Dashboard page).
	 *
	 * @return void
	 */
	public function render_dashboard_page() {
		$this->render( 'dashboard' );
	}

	/**
	 * Loads the dashboard bundle on our page only.
	 *
	 * @return void
	 */
	public function enqueue() {
		Assets::enqueue( 'dashboard' );
	}

	/**
	 * The stylesheet of the PHP-rendered parts, on every page of the menu.
	 *
	 * @param string $hook_suffix Admin page hook.
	 * @return void
	 */
	public function enqueue_style( $hook_suffix ) {
		if ( false === strpos( (string) $hook_suffix, 'socialscore' ) ) {
			return;
		}
		wp_enqueue_style( 'socialscore-admin', SOCIALSCORE_URL . 'assets/admin.css', array(), SOCIALSCORE_VERSION );
	}

	/**
	 * Message for a result code in the URL.
	 *
	 * @param string $result Code from the connect flow.
	 * @return array{0:string,1:string} CSS class and text; empty text for none.
	 */
	public static function result_notice( $result ) {
		switch ( $result ) {
			case 'connected':
				return array( 'notice-success', __( 'SocialScore is connected. Your existing customers and orders are being imported in the background.', 'socialscore' ) );
			case 'disconnected':
				return array( 'notice-success', __( 'SocialScore is disconnected.', 'socialscore' ) );
			case 'denied':
				return array( 'notice-warning', __( 'The connection was not approved in SocialScore. Nothing was connected.', 'socialscore' ) );
			case 'state':
				return array( 'notice-error', __( 'The connection attempt expired or did not match. Start again.', 'socialscore' ) );
			case 'exchange':
				return array( 'notice-error', __( 'SocialScore could not complete the connection. Try again in a moment.', 'socialscore' ) );
		}
		return array( '', '' );
	}

	/**
	 * Text about the first import.
	 *
	 * @return string
	 */
	public static function import_status_text() {
		$state = get_option( Config::OPTION_SYNC, array() );
		if ( ! is_array( $state ) || empty( $state['status'] ) ) {
			return '';
		}
		$customers = isset( $state['customers'] ) ? (int) $state['customers'] : 0;
		$orders    = isset( $state['orders'] ) ? (int) $state['orders'] : 0;
		if ( 'done' === $state['status'] ) {
			/* translators: 1: customers sent, 2: orders sent. */
			return sprintf( __( 'Import finished: %1$d customers and %2$d orders sent to SocialScore.', 'socialscore' ), $customers, $orders );
		}
		if ( 'failed' === $state['status'] ) {
			return __( 'The import stopped after repeated errors. Disconnect and connect again to restart it.', 'socialscore' );
		}
		/* translators: 1: customers sent so far, 2: orders sent so far. */
		return sprintf( __( 'Import running: %1$d customers and %2$d orders sent so far.', 'socialscore' ), $customers, $orders );
	}

	/**
	 * Title of a screen of the dashboard bundle.
	 *
	 * @param string $tab Screen name.
	 * @return string
	 */
	public static function tab_title( $tab ) {
		foreach ( self::menu_items() as $item ) {
			if ( $item['tab'] === $tab ) {
				return $item['title'];
			}
		}
		return __( 'SocialScore', 'socialscore' );
	}

	/**
	 * The inner tabs of Checks: Profiles, Verify and Explore (a link that opens the app).
	 *
	 * @param string $current profiles or verify.
	 * @return string
	 */
	public static function checks_nav_html( $current ) {
		$base = admin_url( 'admin.php?page=' . self::SLUG_CHECKS );
		$html = '<nav class="nav-tab-wrapper socialscore-subnav" aria-label="' . esc_attr__( 'Checks', 'socialscore' ) . '">';
		foreach (
			array(
				'profiles' => __( 'Profiles', 'socialscore' ),
				'verify'   => __( 'Verify', 'socialscore' ),
			) as $key => $label
		) {
			$html .= '<a class="nav-tab' . ( $key === $current ? ' nav-tab-active' : '' ) . '" href="' . esc_url( add_query_arg( array( 'tab' => $key ), $base ) ) . '"' . ( $key === $current ? ' aria-current="page"' : '' ) . '>' . esc_html( $label ) . '</a>';
		}
		$html .= '<a class="nav-tab" href="' . esc_url( Config::app_url( 'explore' ) ) . '" target="_blank" rel="noopener">' . esc_html__( 'Explore', 'socialscore' ) . ' <span class="screen-reader-text">' . esc_html__( '(opens SocialScore in a new tab)', 'socialscore' ) . '</span><span aria-hidden="true" class="dashicons dashicons-external"></span></a>';
		return $html . '</nav>';
	}

	/**
	 * Renders one screen of the dashboard bundle: the connect screen until a store is connected.
	 *
	 * @param string $tab Screen name: dashboard, traffic, orders, audience or checks.
	 * @return void
	 */
	public function render( $tab = 'dashboard' ) {
		if ( ! current_user_can( Config::CAPABILITY ) ) {
			wp_die( esc_html__( 'You are not allowed to do this.', 'socialscore' ), '', array( 'response' => 403 ) );
		}

		// Read-only display of a result code; it selects a fixed message.
		// phpcs:ignore WordPress.Security.NonceVerification.Recommended
		$result = isset( $_GET['socialscore_result'] ) ? sanitize_key( wp_unslash( $_GET['socialscore_result'] ) ) : '';
		// phpcs:ignore WordPress.Security.NonceVerification.Recommended
		$profile = isset( $_GET['profile'] ) ? sanitize_text_field( wp_unslash( $_GET['profile'] ) ) : '';
		// phpcs:ignore WordPress.Security.NonceVerification.Recommended
		$inner                              = isset( $_GET['tab'] ) ? sanitize_key( wp_unslash( $_GET['tab'] ) ) : '';
		list( $notice_class, $notice_text ) = self::result_notice( $result );

		echo '<div class="wrap socialscore-admin-wrap"><h1>' . esc_html( self::tab_title( $tab ) ) . '</h1>';
		if ( '' !== $notice_text ) {
			echo '<div class="notice ' . esc_attr( $notice_class ) . '"><p>' . esc_html( $notice_text ) . '</p></div>';
		}

		if ( ! Connection::is_connected() ) {
			if ( Connection::was_lost() ) {
				echo '<div class="notice notice-warning"><p>' . esc_html__( 'SocialScore no longer accepts this store\'s key. The store was uninstalled in SocialScore or connected again somewhere else. Connect again to continue.', 'socialscore' ) . '</p></div>';
			}
			$this->render_connect();
		} else {
			if ( 'checks' === $tab ) {
				$inner = 'verify' === $inner ? 'verify' : 'profiles';
				echo wp_kses_post( self::checks_nav_html( $inner ) );
				$tab = 'verify' === $inner ? 'verify' : 'checks';
			}
			$this->render_screen( $tab, $profile );
		}
		echo '</div>';
	}

	/**
	 * Consent text and the connect screen. Nothing is sent before the button is used.
	 *
	 * @return void
	 */
	private function render_connect() {
		echo '<div class="socialscore-admin">';
		echo '<p>' . wp_kses(
			sprintf(
				/* translators: 1: terms of service link, 2: privacy policy link. */
				__( 'Connecting sends your store address, and then your customers (email, phone, name, city, postcode, country, order count and total paid) and orders (products, totals, shipping city and country) to the SocialScore service. Until you connect, nothing is sent. See the <a href="%1$s" target="_blank" rel="noopener">Terms of Service</a> and the <a href="%2$s" target="_blank" rel="noopener">Privacy Policy</a>.', 'socialscore' ),
				esc_url( Config::TERMS_URL ),
				esc_url( Config::PRIVACY_URL )
			),
			array(
				'a' => array(
					'href'   => array(),
					'target' => array(),
					'rel'    => array(),
				),
			)
		) . '</p>';
		printf(
			'<div id="socialscore-root" data-connected="0" data-connect-url="%s"></div>',
			esc_url( Connect::start_url() )
		);
		echo '</div>';
	}

	/**
	 * The mount point of a screen and, on the Dashboard, the import status. There is no Disconnect button here: it is
	 * on the Settings page only.
	 *
	 * @param string $tab     Screen name.
	 * @param string $profile Profile to open, `customer/42` or `order/42`.
	 * @return void
	 */
	private function render_screen( $tab, $profile ) {
		$status = 'dashboard' === $tab ? self::import_status_text() : '';
		if ( '' !== $status ) {
			echo '<p class="socialscore-import-status">' . esc_html( $status ) . '</p>';
		}

		self::print_root( $tab, $profile );
	}

	/**
	 * Prints the mount point of the dashboard bundle for one screen. Profiles opened from any screen open on Checks.
	 *
	 * @param string $tab     Screen name.
	 * @param string $profile Profile to open, `customer/42` or `order/42`.
	 * @return void
	 */
	public static function print_root( $tab, $profile = '' ) {
		echo '<div class="socialscore-admin">';
		printf(
			'<div id="socialscore-root" data-connected="1" data-tab="%1$s" data-store-id="%2$s" data-rest-url="%3$s" data-nonce="%4$s" data-dashboard-url="%5$s" data-profile="%6$s"></div>',
			esc_attr( $tab ),
			esc_attr( Connection::store_id() ),
			esc_url( rest_url( Rest_Proxy::NAMESPACE_ . '/proxy' ) ),
			esc_attr( wp_create_nonce( 'wp_rest' ) ),
			esc_url( admin_url( 'admin.php?page=' . self::SLUG_CHECKS ) ),
			esc_attr( $profile )
		);
		echo '</div>';
	}
}
