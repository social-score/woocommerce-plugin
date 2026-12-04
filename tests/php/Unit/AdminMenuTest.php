<?php
namespace SocialScore\Tests\Unit;

use Brain\Monkey\Functions;
use SocialScore\Admin_Page;
use SocialScore\Reports_Page;
use SocialScore\Settings_Page;
use SocialScore\Tests\TestCase;

class AdminMenuTest extends TestCase {

	protected function setUp(): void {
		parent::setUp();
		Functions\when( 'current_user_can' )->justReturn( true );
		Functions\when( 'wp_kses_post' )->returnArg();
		Functions\when( 'wp_kses' )->returnArg();
	}

	/** Runs the three menu callbacks in the order WordPress runs them (priority 10, 20, 30). */
	private function register_menu() {
		$top = array();
		$sub = array();
		Functions\when( 'add_menu_page' )->alias(
			function ( $page_title, $menu_title, $cap, $slug, $cb, $icon, $position ) use ( &$top ) {
				$top = compact( 'page_title', 'menu_title', 'cap', 'slug', 'icon', 'position' );
				return 'toplevel_page_socialscore';
			}
		);
		Functions\when( 'add_submenu_page' )->alias(
			function ( $parent, $page_title, $menu_title, $cap, $slug ) use ( &$sub ) {
				$sub[] = compact( 'parent', 'menu_title', 'cap', 'slug' );
				return 'socialscore_page_' . $slug;
			}
		);
		Functions\when( 'add_action' )->justReturn( true );
		( new Admin_Page() )->add_menu();
		( new Reports_Page() )->add_menu();
		( new Settings_Page() )->add_menu();
		return array( $top, $sub );
	}

	public function test_the_menu_is_socialscore_with_seven_submenus_in_the_order_of_the_brief() {
		list( $top, $sub ) = $this->register_menu();
		$this->assertSame( 'SocialScore', $top['menu_title'] );
		$this->assertSame( 'socialscore', $top['slug'] );
		$this->assertSame( 'manage_woocommerce', $top['cap'] );
		$this->assertSame(
			array( 'Dashboard', 'Traffic', 'Orders', 'Audience', 'Checks', 'Reports', 'Settings' ),
			array_column( $sub, 'menu_title' )
		);
		$this->assertSame(
			array( 'socialscore', 'socialscore-traffic', 'socialscore-orders', 'socialscore-audience', 'socialscore-checks', 'socialscore-reports', 'socialscore-settings' ),
			array_column( $sub, 'slug' )
		);
		$this->assertSame( array( 'socialscore' ), array_values( array_unique( array_column( $sub, 'parent' ) ) ) );
		$this->assertSame( array( 'manage_woocommerce' ), array_values( array_unique( array_column( $sub, 'cap' ) ) ) );
	}

	public function test_reports_and_settings_register_after_the_first_five_so_the_order_holds() {
		$priorities = array();
		Functions\when( 'add_action' )->alias(
			function ( $hook, $cb, $priority = 10 ) use ( &$priorities ) {
				if ( 'admin_menu' === $hook ) {
					$priorities[ get_class( $cb[0] ) ] = $priority;
				}
				return true;
			}
		);
		( new Admin_Page() )->register();
		( new Reports_Page() )->register();
		( new Settings_Page() )->register();
		$this->assertTrue( $priorities[ Admin_Page::class ] < $priorities[ Reports_Page::class ] );
		$this->assertTrue( $priorities[ Reports_Page::class ] < $priorities[ Settings_Page::class ] );
	}

	public function test_each_react_page_mounts_its_own_screen() {
		$this->connect_store();
		$screens = array();
		foreach ( Admin_Page::menu_items() as $item ) {
			ob_start();
			( new Admin_Page() )->render( $item['tab'] );
			$html = ob_get_clean();
			$this->assertStringContainsString( 'data-tab="' . $item['tab'] . '"', $html, $item['slug'] );
			$this->assertStringContainsString( '<h1>' . $item['title'] . '</h1>', $html );
			$screens[] = $item['tab'];
		}
		$this->assertSame( array( 'dashboard', 'traffic', 'orders', 'audience', 'checks' ), $screens );
	}

	public function test_checks_has_profiles_verify_and_explore_that_opens_the_app_in_a_new_tab() {
		$this->connect_store();
		$nav = Admin_Page::checks_nav_html( 'profiles' );
		$this->assertStringContainsString( 'tab=profiles', $nav );
		$this->assertStringContainsString( 'tab=verify', $nav );
		$this->assertStringContainsString( 'href="https://app.socialscore.io/explore" target="_blank" rel="noopener"', $nav );
		$this->assertSame( 1, substr_count( $nav, 'nav-tab-active' ) );
		$this->assertSame( 1, substr_count( $nav, 'aria-current="page"' ) );

		$_GET['tab'] = 'verify';
		ob_start();
		( new Admin_Page() )->render( 'checks' );
		$html = ob_get_clean();
		unset( $_GET['tab'] );
		$this->assertStringContainsString( 'data-tab="verify"', $html );
		ob_start();
		( new Admin_Page() )->render( 'checks' );
		$this->assertStringContainsString( 'data-tab="checks"', ob_get_clean() );
	}

	public function test_a_profile_link_opens_on_the_checks_page() {
		$this->connect_store();
		$_GET['profile'] = 'order/42';
		ob_start();
		( new Admin_Page() )->render( 'dashboard' );
		$html = ob_get_clean();
		unset( $_GET['profile'] );
		$this->assertStringContainsString( 'data-profile="order/42"', $html );
		$this->assertStringContainsString( 'page=socialscore-checks', $html, 'data-dashboard-url, the base of profile links' );
	}

	public function test_reports_holds_no_forms_and_the_settings_page_holds_them() {
		$this->assertTrue( method_exists( Settings_Page::class, 'mode_form_html' ) );
		$this->assertTrue( method_exists( Settings_Page::class, 'proxy_form_html' ) );
		$this->assertFalse( method_exists( Reports_Page::class, 'mode_form_html' ) );
		$this->assertFalse( method_exists( Reports_Page::class, 'proxy_form_html' ) );
	}

	public function test_not_connected_every_page_shows_the_connect_screen() {
		Functions\when( 'wp_nonce_url' )->returnArg();
		Functions\when( 'wp_kses' )->returnArg();
		foreach ( Admin_Page::menu_items() as $item ) {
			ob_start();
			( new Admin_Page() )->render( $item['tab'] );
			$html = ob_get_clean();
			$this->assertStringContainsString( 'data-connected="0"', $html, $item['slug'] );
			$this->assertStringNotContainsString( 'data-tab=', $html );
		}
	}
}
