<?php
namespace SocialScore\Tests\Unit;

use Brain\Monkey\Functions;
use SocialScore\Admin_Page;
use SocialScore\Bot_Settings;
use SocialScore\Pixel;
use SocialScore\Settings_Page;
use SocialScore\Tests\TestCase;

class SettingsPageTest extends TestCase {

	const SITE = 'ps_abcdefghijklmnop';

	protected function setUp(): void {
		parent::setUp();
		Functions\when( 'current_user_can' )->justReturn( true );
		Functions\when( 'wp_kses_post' )->returnArg();
		Functions\when( 'wp_kses' )->returnArg();
		Functions\when( 'wp_kses_allowed_html' )->justReturn( array() );
		Functions\when( 'esc_textarea' )->alias( fn( $t ) => htmlspecialchars( (string) $t, ENT_QUOTES ) );
		Functions\when( 'number_format_i18n' )->alias( fn( $n ) => number_format( (float) $n, 0, '.', ',' ) );
		Functions\when( 'wc_get_orders' )->justReturn( array() );
		Functions\when( 'is_wp_error' )->alias( fn( $t ) => $t instanceof \WP_Error );
		$this->connect_store();
	}

	private function render() {
		ob_start();
		( new Settings_Page() )->render();
		return ob_get_clean();
	}

	private function state( $enabled ) {
		return fn() => self::response(
			200,
			array(
				'enabled'     => $enabled,
				'site_id'     => $enabled ? self::SITE : '',
				'snippet_url' => 'x',
				'bot_mode'    => 'block',
			)
		);
	}

	public function test_settings_has_enrichment_and_pixel_then_bad_bot_proxy_and_disconnect_in_that_order() {
		$this->http_responder = $this->state( true );
		$html                 = $this->render();
		$root                 = strpos( $html, 'id="socialscore-root"' );
		$bot                  = strpos( $html, '<h2>What to do with a bad bot</h2>' );
		$proxy                = strpos( $html, '<h2>Proxy or CDN in front of the shop</h2>' );
		$disconnect           = strpos( $html, '<h2>Disconnect SocialScore</h2>' );
		$this->assertNotFalse( $root );
		$this->assertStringContainsString( 'data-tab="settings"', $html, 'the React screen with Automatic enrichment and Pixel' );
		$this->assertTrue( $root < $bot && $bot < $proxy && $proxy < $disconnect );
		$this->assertStringContainsString( 'name="bot_mode" value="block" checked="checked"', $html );
		$this->assertStringContainsString( 'name="bot_mode" value="flag" />', $html );
		$this->assertStringContainsString( 'name="trusted_proxies"', $html );
	}

	public function test_disconnect_is_a_form_on_the_settings_page_with_a_nonce() {
		$this->http_responder = $this->state( true );
		$html                 = $this->render();
		$this->assertSame( 1, substr_count( $html, 'name="action" value="socialscore_disconnect"' ) );
		$this->assertStringContainsString( 'Disconnect SocialScore</button>', $html );
		$this->assertStringContainsString( 'name="_wpnonce" value="nonce123"', Settings_Page::disconnect_form_html() );
	}

	public function test_the_disconnect_button_is_on_no_other_page() {
		$this->http_responder = $this->state( true );
		$others               = array();
		foreach ( Admin_Page::menu_items() as $item ) {
			ob_start();
			( new Admin_Page() )->render( $item['tab'] );
			$others[ $item['slug'] ] = ob_get_clean();
		}
		ob_start();
		( new \SocialScore\Reports_Page() )->render();
		$others['reports'] = ob_get_clean();
		$this->assertCount( 6, $others );
		foreach ( $others as $slug => $html ) {
			$this->assertStringNotContainsString( 'socialscore_disconnect', $html, $slug );
			$this->assertStringNotContainsString( 'Disconnect SocialScore', $html, $slug );
		}
		$source = '';
		foreach ( glob( dirname( __DIR__, 3 ) . '/includes/*.php' ) as $file ) {
			if ( ! in_array( basename( $file ), array( 'class-settings-page.php', 'class-connect.php', 'class-messages.php' ), true ) ) {
				$source .= file_get_contents( $file );
			}
		}
		$this->assertStringNotContainsString( 'Disconnect SocialScore', $source, 'no other PHP file prints the button' );
	}

	public function test_without_the_pixel_the_mode_form_is_not_offered() {
		$this->http_responder = $this->state( false );
		$html                 = $this->render();
		$this->assertStringNotContainsString( 'name="bot_mode"', $html );
		$this->assertStringContainsString( 'Switch the Pixel on above', $html );
		$this->assertStringContainsString( 'name="trusted_proxies"', $html, 'the proxy form does not depend on the Pixel' );
	}

	public function test_not_connected_the_page_points_to_the_connect_screen() {
		unset( $this->options['socialscore_connection'] );
		$html = $this->render();
		$this->assertStringContainsString( 'Connect SocialScore to change the settings', $html );
		$this->assertStringNotContainsString( 'Disconnect', $html );
		$this->assertSame( array(), $this->http );
	}

	public function test_the_menu_entry_is_registered_last_with_the_dashboard_bundle() {
		$added = array();
		Functions\when( 'add_submenu_page' )->alias(
			function ( $parent, $page_title, $menu_title, $cap, $slug ) use ( &$added ) {
				$added[] = array( $parent, $slug );
				return 'hook';
			}
		);
		Functions\expect( 'add_action' )->once()->with( 'load-hook', \Mockery::type( 'array' ) );
		( new Settings_Page() )->add_menu();
		$this->assertSame( array( array( 'socialscore', 'socialscore-settings' ) ), $added );
	}

	private function save( $mode ) {
		$_POST['bot_mode'] = $mode;
		Functions\when( 'check_admin_referer' )->justReturn( 1 );
		$to = null;
		Functions\when( 'wp_safe_redirect' )->alias(
			function ( $url ) use ( &$to ) {
				$to = $url;
				throw new \RuntimeException( 'exit' );
			}
		);
		try {
			( new Settings_Page() )->save_mode();
		} catch ( \RuntimeException $e ) {
			unset( $_POST['bot_mode'] );
			return $to;
		}
		return null;
	}

	public function test_saving_a_mode_patches_socialscore_where_the_decision_is_kept_and_drops_the_cached_state() {
		$this->http_responder = function ( $url, $args ) {
			return 'PATCH' === $args['method']
				? self::response(
					200,
					array(
						'enabled'     => true,
						'site_id'     => self::SITE,
						'snippet_url' => 'x',
						'bot_mode'    => 'block',
					)
				)
				: self::response(
					200,
					array(
						'enabled'     => true,
						'site_id'     => self::SITE,
						'snippet_url' => 'x',
						'bot_mode'    => 'flag',
					)
				);
		};
		$to                   = $this->save( 'block' );
		$patch                = array_values( array_filter( $this->http, fn( $r ) => 'PATCH' === $r['args']['method'] ) );
		$this->assertCount( 1, $patch );
		$this->assertStringEndsWith( '/api/v2/stores/42/pixel', $patch[0]['url'] );
		$this->assertSame(
			array(
				'enabled'  => true,
				'bot_mode' => 'block',
			),
			json_decode( $patch[0]['args']['body'], true )
		);
		$this->assertStringContainsString( 'socialscore_mode=saved', $to );
		$this->assertArrayNotHasKey( Pixel::TRANSIENT . md5( '42' ), $this->transients );
	}

	public function test_a_mode_that_is_not_one_of_the_three_is_refused_before_any_request() {
		$this->http_responder                               = fn() => self::response(
			200,
			array(
				'enabled'     => true,
				'site_id'     => self::SITE,
				'snippet_url' => 'x',
			)
		);
		$this->transients[ Pixel::TRANSIENT . md5( '42' ) ] = array(
			'enabled'  => true,
			'site_id'  => self::SITE,
			'bot_mode' => 'flag',
			'level2'   => false,
		);
		$to = $this->save( 'ban' );
		$this->assertStringContainsString( 'socialscore_mode=invalid', $to );
		$this->assertSame( array(), $this->http );
	}

	public function test_saving_is_refused_while_the_pixel_is_off_and_a_403_from_socialscore_is_shown() {
		$this->transients[ Pixel::TRANSIENT . md5( '42' ) ] = array(
			'enabled'  => false,
			'site_id'  => '',
			'bot_mode' => 'flag',
			'level2'   => false,
		);
		$this->assertStringContainsString( 'socialscore_mode=off', $this->save( 'block' ) );

		$this->transients[ Pixel::TRANSIENT . md5( '42' ) ] = array(
			'enabled'  => true,
			'site_id'  => self::SITE,
			'bot_mode' => 'flag',
			'level2'   => false,
		);
		$this->http_responder                               = fn() => self::response( 403, array( 'detail' => 'permission_required' ) );
		$this->assertStringContainsString( 'socialscore_mode=denied', $this->save( 'block' ) );
	}

	public function test_the_form_carries_a_nonce_and_posts_to_admin_post() {
		$html = Settings_Page::mode_form_html( 'flag' );
		$this->assertStringContainsString( 'admin-post.php', $html );
		$this->assertStringContainsString( 'name="_wpnonce" value="nonce123"', $html );
		$this->assertStringContainsString( 'name="action" value="socialscore_bot_mode"', $html );
	}

	// The proxy settings -----------------------------------------------------------------------------------------------

	public function test_the_page_shows_the_proxy_form_with_the_stored_values_and_a_nonce() {
		Bot_Settings::save( true, "198.51.100.0/24\n203.0.113.9", 'X-Real-IP' );
		$html = Settings_Page::proxy_form_html();
		$this->assertStringContainsString( 'name="behind_cloudflare" value="1" checked="checked"', $html );
		$this->assertStringContainsString( "198.51.100.0/24\n203.0.113.9/32", $html );
		$this->assertStringContainsString( 'value="X-Real-IP"', $html );
		$this->assertStringContainsString( 'name="_wpnonce" value="nonce123"', $html );
		$this->assertStringContainsString( 'name="action" value="socialscore_bot_proxy"', $html );
		$this->assertStringContainsString( 'Authenticated Origin Pulls', $html, 'the condition for Cloudflare is said on the form' );
	}

	public function test_the_default_is_not_behind_cloudflare_and_no_trusted_proxy() {
		$html = Settings_Page::proxy_form_html();
		$this->assertStringNotContainsString( 'checked="checked"', $html );
		$this->assertStringContainsString( 'value="X-Forwarded-For"', $html );
	}

	private function save_proxy( array $post ) {
		foreach ( $post as $k => $v ) {
			$_POST[ $k ] = $v;
		}
		Functions\when( 'check_admin_referer' )->justReturn( 1 );
		Functions\when( 'sanitize_textarea_field' )->alias( fn( $t ) => trim( strip_tags( (string) $t ) ) );
		$to = null;
		Functions\when( 'wp_safe_redirect' )->alias(
			function ( $url ) use ( &$to ) {
				$to = $url;
				throw new \RuntimeException( 'exit' );
			}
		);
		try {
			( new Settings_Page() )->save_proxy();
		} catch ( \RuntimeException $e ) {
			$_POST = array();
			return $to;
		}
		return null;
	}

	public function test_saving_the_proxy_settings_keeps_valid_ranges_only() {
		$to = $this->save_proxy(
			array(
				'behind_cloudflare' => '1',
				'trusted_proxies'   => "198.51.100.0/24\n<b>x</b>\n999.9.9.9",
				'proxy_header'      => 'X-Forwarded-For',
			)
		);
		$this->assertStringContainsString( 'socialscore_mode=proxy_saved', $to );
		$s = Bot_Settings::get();
		$this->assertTrue( $s['behind_cloudflare'] );
		$this->assertSame( array( '198.51.100.0/24' ), $s['trusted_proxies'] );
		$this->save_proxy(
			array(
				'trusted_proxies' => '',
				'proxy_header'    => '',
			)
		);
		$this->assertFalse( Bot_Settings::get()['behind_cloudflare'], 'an unchecked box is off' );
	}

	public function test_a_shop_manager_cannot_change_the_proxy_settings_only_an_administrator_can() {
		Functions\when( 'current_user_can' )->alias( fn( $cap ) => 'manage_woocommerce' === $cap );
		Functions\when( 'wp_die' )->alias(
			function () {
				throw new \RuntimeException( 'denied' );
			}
		);
		$_POST = array( 'trusted_proxies' => '0.0.0.0/0' );
		try {
			( new Settings_Page() )->save_proxy();
			$this->fail( 'a shop manager must be refused' );
		} catch ( \RuntimeException $e ) {
			$this->assertSame( 'denied', $e->getMessage() );
		}
		$_POST = array();
		$this->assertSame( array(), Bot_Settings::get()['trusted_proxies'] );
		// The form is not offered to a shop manager on the page either.
		Functions\when( 'is_wp_error' )->alias( fn( $t ) => $t instanceof \WP_Error );
		$this->http_responder = fn() => self::response(
			200,
			array(
				'enabled'     => true,
				'site_id'     => self::SITE,
				'snippet_url' => 'x',
			)
		);
		ob_start();
		( new Settings_Page() )->render();
		$page = ob_get_clean();
		$this->assertStringNotContainsString( 'name="trusted_proxies"', $page );
		$this->assertStringContainsString( 'Only an administrator can change the proxy settings', $page );
	}

	public function test_an_administrator_cannot_save_a_range_that_covers_the_internet() {
		$to = $this->save_proxy(
			array(
				'behind_cloudflare' => '',
				'trusted_proxies'   => "0.0.0.0/0\n::/0\n10.0.0.0/8",
				'proxy_header'      => 'X-Forwarded-For',
			)
		);
		$this->assertStringContainsString( 'proxy_saved', $to );
		$this->assertSame( array( '10.0.0.0/8' ), Bot_Settings::get()['trusted_proxies'] );
	}

	public function test_only_someone_who_may_manage_the_shop_can_save_the_proxy_settings() {
		Functions\when( 'current_user_can' )->justReturn( false );
		Functions\when( 'wp_die' )->alias(
			function () {
				throw new \RuntimeException( 'denied' );
			}
		);
		$this->expectException( \RuntimeException::class );
		( new Settings_Page() )->save_proxy();
	}

	public function test_the_warnings_name_the_setting_to_switch_on() {
		$this->assertSame( '', Settings_Page::hints_html() );
		Bot_Settings::hint( 'cloudflare' );
		Bot_Settings::hint( 'proxy' );
		$this->transients = array();
		Bot_Settings::hint( 'proxy' );
		$html = Settings_Page::hints_html();
		$this->assertStringContainsString( 'behind Cloudflare: 1 requests', $html );
		$this->assertStringContainsString( 'Behind Cloudflare', $html );
		$this->assertStringContainsString( '2 requests that said they were Googlebot', $html );
		$this->assertStringContainsString( 'Trusted proxies', $html );
	}
}
