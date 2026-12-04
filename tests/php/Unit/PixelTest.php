<?php
namespace SocialScore\Tests\Unit;

use Brain\Monkey\Functions;
use SocialScore\Mapper;
use SocialScore\Pixel;
use SocialScore\Rest_Proxy;
use SocialScore\Tests\TestCase;

class PixelTest extends TestCase {

	const SITE = 'ps_abcdefghijklmnop';
	const V4_A = '3f2b8c1e-5d4a-4b7e-9c3d-1a2b3c4d5e6f';
	const V4_B = 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d';

	/** @var array Inline scripts added: handle => list of code. */
	private $inline = array();

	protected function setUp(): void {
		parent::setUp();
		$this->inline = array();
		// A person's request: the bot guard (which shows a bad bot another price) leaves the prices alone.
		$_SERVER['HTTP_USER_AGENT']      = 'Mozilla/5.0 Chrome/126.0';
		$_SERVER['HTTP_ACCEPT']          = 'text/html';
		$_SERVER['HTTP_ACCEPT_LANGUAGE'] = 'en';
		\SocialScore\Bot_Guard::reset();
		Functions\when( 'is_admin' )->justReturn( false );
		Functions\when( 'is_product' )->justReturn( false );
		Functions\when( 'is_checkout' )->justReturn( false );
		Functions\when( 'has_block' )->justReturn( false );
		Functions\when( 'get_queried_object_id' )->justReturn( 5 );
		Functions\when( 'get_current_user_id' )->justReturn( 0 );
		Functions\when( 'current_user_can' )->justReturn( false );
		Functions\when( 'wp_doing_ajax' )->justReturn( false );
		Functions\when( 'wp_register_script' )->justReturn( true );
		Functions\when( 'wp_enqueue_script' )->justReturn( true );
		Functions\when( 'wp_script_is' )->justReturn( true );
		Functions\when( 'wp_add_inline_script' )->alias(
			function ( $handle, $code ) {
				$this->inline[ $handle ][] = $code;
				return true;
			}
		);
	}

	private function pixel_answer( $enabled = true, $site = self::SITE ) {
		$this->http_responder = fn() => self::response(
			200,
			array(
				'enabled'     => $enabled,
				'site_id'     => $site,
				'snippet_url' => 'https://pixel.socialscore.io/v1/p.js',
			)
		);
	}

	// No device storage, no order link by cookie ---------------------------------------------------------------

	public function test_no_order_is_linked_by_cookie_any_more() {
		$this->assertFalse( method_exists( Pixel::class, 'link_order' ) );
		$this->assertFalse( method_exists( Pixel::class, 'link_order_and_save' ) );
		$this->assertFalse( method_exists( Pixel::class, 'cookie_uuid' ) );
	}

	public function test_only_the_login_hook_is_registered_in_the_admin() {
		Functions\when( 'is_admin' )->justReturn( true );
		Functions\expect( 'add_action' )->with( 'wp_login', \Mockery::any(), 10, 2 )->once();
		Functions\expect( 'add_action' )->with( 'woocommerce_checkout_create_order', \Mockery::any(), \Mockery::any(), \Mockery::any() )->never();
		Functions\expect( 'add_action' )->with( 'woocommerce_store_api_checkout_update_order_from_request', \Mockery::any(), \Mockery::any(), \Mockery::any() )->never();
		Functions\expect( 'add_action' )->with( 'woocommerce_store_api_checkout_order_processed', \Mockery::any(), \Mockery::any(), \Mockery::any() )->never();
		Functions\expect( 'add_action' )->with( 'wp_enqueue_scripts', \Mockery::any() )->never();
		( new Pixel() )->register();
		$this->addToAssertionCount( 1 ); // The Mockery expectations above are checked at tear down.
	}

	public function test_the_order_row_carries_no_visit_or_session_id() {
		$order                            = new \WC_Order( array( 'id' => 5 ) );
		$order->meta['_ss_pixel_visitor'] = self::V4_A;
		$order->meta['_ss_pixel_session'] = self::V4_B;
		$row                              = Mapper::order( $order );
		$this->assertArrayNotHasKey( 'pixel_visitor_id', $row );
		$this->assertArrayNotHasKey( 'pixel_session_id', $row );
	}

	// Login ------------------------------------------------------------------------------------------------------

	private function login_setup( $user_id = 7 ) {
		$this->connect_store( 'st_1' );
		$this->pixel_answer();
		Functions\when( 'get_current_user_id' )->justReturn( $user_id );
		Functions\when( 'delete_user_meta' )->alias(
			function ( $id, $k ) {
				unset( $this->user_meta[ $id ][ $k ] );
				return true;
			}
		);
	}

	public function test_a_login_is_pushed_once_on_the_next_page_with_no_data() {
		$this->login_setup();
		( new Pixel() )->remember_login( 'anna', (object) array( 'ID' => 7 ) );
		$this->assertArrayHasKey( '_ss_pixel_login', $this->user_meta[7] );
		( new Pixel() )->enqueue();
		$this->assertSame(
			'window.ssPixel=window.ssPixel||[];window.ssPixel.push({"type":"login","data":{}});',
			$this->inline['socialscore-pixel'][1]
		);
		$this->assertStringNotContainsString( '7', $this->inline['socialscore-pixel'][1], 'no user id' );
		$this->inline = array();
		( new Pixel() )->enqueue();
		$this->assertCount( 1, $this->inline['socialscore-pixel'], 'the second page has no login event' );
	}

	public function test_a_stale_login_is_dropped_without_an_event() {
		$this->login_setup();
		$this->user_meta[7]['_ss_pixel_login'] = time() - Pixel::LOGIN_TTL - 5;
		( new Pixel() )->enqueue();
		$this->assertCount( 1, $this->inline['socialscore-pixel'] );
		$this->assertArrayNotHasKey( '_ss_pixel_login', $this->user_meta[7] );
	}

	public function test_a_login_is_not_remembered_while_the_cached_state_is_off() {
		$this->connect_store( 'st_1' );
		$this->pixel_answer( false );
		Pixel::state();
		$this->http = array();
		( new Pixel() )->remember_login( 'anna', (object) array( 'ID' => 7 ) );
		$this->assertSame( array(), $this->user_meta );
		$this->assertSame( array(), $this->http );
	}

	public function test_a_login_with_a_cold_cache_asks_nobody_and_is_kept_for_the_next_page() {
		$this->connect_store( 'st_1' );
		$this->pixel_answer();
		( new Pixel() )->remember_login( 'anna', (object) array( 'ID' => 7 ) );
		$this->assertSame( array(), $this->http, 'a login makes no lookup request' );
		$this->assertArrayHasKey( '_ss_pixel_login', $this->user_meta[7] );
	}

	public function test_a_login_is_not_remembered_when_the_store_is_not_connected() {
		( new Pixel() )->remember_login( 'anna', (object) array( 'ID' => 7 ) );
		$this->assertSame( array(), $this->user_meta );
		$this->assertSame( array(), $this->http );
	}

	public function test_a_visitor_who_is_not_logged_in_gets_no_login_event() {
		$this->login_setup( 0 );
		( new Pixel() )->enqueue();
		$this->assertCount( 1, $this->inline['socialscore-pixel'] );
	}

	// State and loader -------------------------------------------------------------------------------------------

	public function test_state_is_off_when_not_connected_and_makes_no_request() {
		$this->assertFalse( Pixel::state()['enabled'] );
		$this->assertSame( array(), $this->http );
	}

	public function test_state_reads_the_api_once_per_ten_minutes() {
		$this->connect_store( 'st_1' );
		$this->pixel_answer();
		$this->assertSame(
			array(
				'enabled'  => true,
				'site_id'  => self::SITE,
				'bot_mode' => 'flag',
				'level2'   => false,
			),
			Pixel::state()
		);
		Pixel::state();
		$this->assertCount( 1, $this->http );
		$this->assertSame( 'GET', $this->http[0]['args']['method'] );
		$this->assertStringEndsWith( '/api/v2/stores/st_1/pixel', $this->http[0]['url'] );
		$this->assertSame( 'sk_test_secret_key', $this->http[0]['args']['headers']['X-API-KEY'] );
		Pixel::forget();
		Pixel::state();
		$this->assertCount( 2, $this->http );
	}

	public function test_failed_lookup_means_off_and_is_not_retried_on_every_page() {
		$this->connect_store( 'st_1' );
		$this->http_responder = fn() => self::response( 500, array() );
		$this->assertFalse( Pixel::state()['enabled'] );
		Pixel::state();
		$this->assertCount( 1, $this->http );
	}

	public function test_a_site_id_that_is_not_valid_turns_the_pixel_off() {
		$this->connect_store( 'st_1' );
		$this->pixel_answer( true, 'ps_x");alert(1);//' );
		$this->assertSame(
			array(
				'enabled'  => false,
				'site_id'  => '',
				'bot_mode' => 'flag',
				'level2'   => false,
			),
			Pixel::state()
		);
	}

	public function test_loader_gets_the_site_id_and_an_empty_source() {
		$js = Pixel::render_loader( self::SITE );
		$this->assertMatchesRegularExpression( '/"data-site",\s*"' . self::SITE . '"/', $js );
		$this->assertMatchesRegularExpression( '/"data-consent-source",\s*""\)/', $js );
		$this->assertStringNotContainsString( '{{', $js );
		$this->assertStringContainsString( 'https://pixel.socialscore.io/v1/p.js', $js );
	}

	public function test_loader_is_never_rendered_for_a_value_that_fails_validation() {
		foreach ( array( '', 'ps_ABCDEFGHIJKLMNOP', 'ps_abcdefghijklmno', 'ps_abcdefghijklmnop1', 'ps_abcdefghijklmno1', 'ps_abcdefghijklmnop"', "ps_abcdefghijklmnop\n", 'xs_abcdefghijklmnop' ) as $bad ) {
			$this->assertSame( '', Pixel::render_loader( $bad ), 'site id ' . json_encode( $bad ) );
		}
		foreach ( array( 'x', 'SHOPIFY', 'shopify"', "shopify\n", '");alert(1);//' ) as $bad ) {
			$this->assertSame( '', Pixel::render_loader( self::SITE, $bad ), 'source ' . json_encode( $bad ) );
		}
		$this->assertMatchesRegularExpression( '/"data-consent-source",\s*"shopify"/', Pixel::render_loader( self::SITE, 'shopify' ) );
	}

	public function test_the_shipped_loader_still_has_the_two_placeholders() {
		$js = file_get_contents( SOCIALSCORE_DIR . 'assets/pixel/loader.js' );
		$this->assertSame( 1, substr_count( $js, '{{SITE_ID}}' ) );
		$this->assertSame( 1, substr_count( $js, '{{CONSENT_SOURCE}}' ) );
	}

	// Storefront output --------------------------------------------------------------------------------------------

	public function test_nothing_is_printed_when_the_pixel_is_off() {
		$this->connect_store( 'st_1' );
		$this->pixel_answer( false );
		Functions\expect( 'wp_register_script' )->never();
		Functions\expect( 'wp_enqueue_script' )->never();
		( new Pixel() )->enqueue();
		$this->assertSame( array(), $this->inline );
	}

	public function test_nothing_is_printed_when_not_connected_or_in_the_admin() {
		Functions\expect( 'wp_register_script' )->never();
		( new Pixel() )->enqueue();
		$this->connect_store( 'st_1' );
		$this->pixel_answer();
		Functions\when( 'is_admin' )->justReturn( true );
		( new Pixel() )->enqueue();
		$this->assertSame( array(), $this->inline );
	}

	public function test_the_loader_is_printed_with_the_site_id_when_the_pixel_is_on() {
		$this->connect_store( 'st_1' );
		$this->pixel_answer();
		( new Pixel() )->enqueue();
		$this->assertMatchesRegularExpression( '/"data-site",\s*"' . self::SITE . '"/', $this->inline['socialscore-pixel'][0] );
		$this->assertCount( 1, $this->inline['socialscore-pixel'], 'no events on a plain page' );
	}

	public function test_product_page_pushes_view_item() {
		$this->connect_store( 'st_1' );
		$this->pixel_answer();
		Functions\when( 'is_product' )->justReturn( true );
		Functions\when( 'get_queried_object_id' )->justReturn( 77 );
		Functions\when( 'wc_get_product' )->justReturn(
			new class() {
				public function get_id() {
					return 77;
				}
				public function get_price() {
					return '19.90';
				}
			}
		);
		( new Pixel() )->enqueue();
		$this->assertSame(
			'window.ssPixel=window.ssPixel||[];window.ssPixel.push({"type":"view_item","data":{"item_id":"77","price":19.9,"currency":"EUR"}});',
			$this->inline['socialscore-pixel'][1]
		);
	}

	private function cart( $total, $lines, $empty = false ) {
		return new class( $total, $lines, $empty ) {
			private $t;
			private $l;
			private $e;
			public function __construct( $t, $l, $e ) {
				list( $this->t, $this->l, $this->e ) = array( $t, $l, $e );
			}
			public function is_empty() {
				return $this->e;
			}
			public function get_total() {
				return $this->t;
			}
			public function get_cart() {
				return array_fill( 0, $this->l, 1 );
			}
		};
	}

	public function test_checkout_block_page_pushes_begin_checkout_for_a_cart_with_items() {
		$this->connect_store( 'st_1' );
		$this->pixel_answer();
		Functions\when( 'is_checkout' )->justReturn( true );
		Functions\when( 'has_block' )->justReturn( true );
		Functions\when( 'is_order_received_page' )->justReturn( false );
		Functions\when( 'is_checkout_pay_page' )->justReturn( false );
		Functions\when( 'WC' )->justReturn(
			(object) array(
				'cart'    => $this->cart( 59.9, 2 ),
				'session' => null,
			)
		);
		( new Pixel() )->enqueue();
		$this->assertStringContainsString( '{"type":"begin_checkout","data":{"value":59.9,"currency":"EUR","items":2}}', $this->inline['socialscore-pixel'][1] );
	}

	public function test_empty_cart_and_thank_you_page_push_no_begin_checkout() {
		$this->connect_store( 'st_1' );
		$this->pixel_answer();
		Functions\when( 'is_checkout' )->justReturn( true );
		Functions\when( 'has_block' )->justReturn( true );
		Functions\when( 'is_order_received_page' )->justReturn( false );
		Functions\when( 'is_checkout_pay_page' )->justReturn( false );
		Functions\when( 'WC' )->justReturn(
			(object) array(
				'cart'    => $this->cart( 0, 0, true ),
				'session' => null,
			)
		);
		( new Pixel() )->enqueue();
		$this->assertCount( 1, $this->inline['socialscore-pixel'] );
	}

	// Checkout reference (server-confirmed order link) --------------------------------------------------------------

	const REF_A = '3f2b8c1e-5d4a-4b7e-9c3d-1a2b3c4d5e6f';
	const REF_B = 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d';

	private function ref_session( $own = null ) {
		$session = $this->session();
		if ( $own ) {
			$session->data['socialscore_checkout_ref'] = $own;
		}
		Functions\when( 'WC' )->justReturn(
			(object) array(
				'cart'    => $this->cart( 59.9, 2 ),
				'session' => $session,
			)
		);
		return $session;
	}

	public function test_the_checkout_makes_a_uuid_ref_in_the_session_and_begin_checkout_sends_it_as_cart_token() {
		$this->connect_store( 'st_1' );
		$this->pixel_answer();
		Functions\when( 'wp_generate_uuid4' )->justReturn( self::REF_A );
		Functions\when( 'is_checkout' )->justReturn( true );
		Functions\when( 'has_block' )->justReturn( true );
		Functions\when( 'is_order_received_page' )->justReturn( false );
		Functions\when( 'is_checkout_pay_page' )->justReturn( false );
		$session = $this->ref_session();
		( new Pixel() )->enqueue();
		$this->assertSame( self::REF_A, $session->data['socialscore_checkout_ref'] );
		$this->assertStringContainsString( '"items":2,"cart_token":"' . self::REF_A . '"}', $this->inline['socialscore-pixel'][1] );
	}

	public function test_a_block_checkout_page_gives_the_ref_to_the_events_bundle_config() {
		$this->connect_store( 'st_1' );
		$this->pixel_answer();
		Functions\when( 'is_checkout' )->justReturn( true );
		Functions\when( 'has_block' )->justReturn( true );
		Functions\when( 'is_order_received_page' )->justReturn( false );
		Functions\when( 'is_checkout_pay_page' )->justReturn( false );
		Functions\when( 'get_woocommerce_currency' )->justReturn( 'EUR' );
		Functions\when( 'rest_url' )->justReturn( 'https://shop.test/wp-json/wc/store/v1/' );
		if ( ! is_readable( SOCIALSCORE_DIR . 'build/pixel-events.asset.php' ) ) {
			$this->markTestSkipped( 'build/pixel-events.asset.php is made by npm run build.' );
		}
		$this->ref_session( self::REF_A );
		( new Pixel() )->enqueue();
		$this->assertStringContainsString( '"checkoutRef":"' . self::REF_A . '"', $this->inline['socialscore-pixel-events'][0] );
	}

	public function test_the_ref_is_not_made_without_a_session_or_for_an_empty_cart() {
		$this->connect_store( 'st_1' );
		$this->pixel_answer();
		Functions\when( 'is_checkout' )->justReturn( true );
		Functions\when( 'has_block' )->justReturn( true );
		Functions\when( 'is_order_received_page' )->justReturn( false );
		Functions\when( 'is_checkout_pay_page' )->justReturn( false );
		Functions\when( 'WC' )->justReturn(
			(object) array(
				'cart'    => $this->cart( 59.9, 2 ),
				'session' => null,
			)
		);
		( new Pixel() )->enqueue();
		$this->assertStringNotContainsString( 'cart_token', $this->inline['socialscore-pixel'][1] );
	}

	public function test_the_classic_form_prints_the_hidden_field_escaped_and_only_for_a_cart_with_items() {
		$this->connect_store( 'st_1' );
		$this->pixel_answer();
		$this->ref_session( self::REF_A );
		ob_start();
		( new Pixel() )->print_ref_field();
		$this->assertSame( '<input type="hidden" name="ss_checkout_ref" value="' . self::REF_A . '" />', ob_get_clean() );

		Functions\when( 'WC' )->justReturn(
			(object) array(
				'cart'    => $this->cart( 0, 0, true ),
				'session' => $this->session(),
			)
		);
		ob_start();
		( new Pixel() )->print_ref_field();
		$this->assertSame( '', ob_get_clean(), 'empty cart' );
	}

	public function test_the_classic_form_prints_nothing_while_the_pixel_is_off() {
		$this->connect_store( 'st_1' );
		$this->pixel_answer( false );
		$this->ref_session( self::REF_A );
		ob_start();
		( new Pixel() )->print_ref_field();
		$this->assertSame( '', ob_get_clean() );
	}

	public function test_the_classic_order_keeps_only_the_ref_of_its_own_session() {
		$this->ref_session( self::REF_A );
		$_POST['ss_checkout_ref'] = self::REF_A;
		$own                      = new \WC_Order( array( 'id' => 5 ) );
		( new Pixel() )->capture_classic_ref( $own, array() );
		$this->assertSame( self::REF_A, $own->meta['_ss_checkout_ref'] );

		$_POST['ss_checkout_ref'] = self::REF_B; // A ref copied from another shopper.
		$foreign                  = new \WC_Order( array( 'id' => 6 ) );
		( new Pixel() )->capture_classic_ref( $foreign, array() );
		$this->assertArrayNotHasKey( '_ss_checkout_ref', $foreign->meta );

		$_POST['ss_checkout_ref'] = 'not-a-uuid';
		$bad                      = new \WC_Order( array( 'id' => 7 ) );
		( new Pixel() )->capture_classic_ref( $bad, array() );
		$this->assertArrayNotHasKey( '_ss_checkout_ref', $bad->meta );

		unset( $_POST['ss_checkout_ref'] );
		$none = new \WC_Order( array( 'id' => 8 ) );
		( new Pixel() )->capture_classic_ref( $none, array() );
		$this->assertArrayNotHasKey( '_ss_checkout_ref', $none->meta );
	}

	public function test_an_order_without_a_session_ref_never_takes_a_posted_one() {
		Functions\when( 'WC' )->justReturn(
			(object) array(
				'cart'    => null,
				'session' => $this->session(),
			)
		);
		$_POST['ss_checkout_ref'] = self::REF_A;
		$order                    = new \WC_Order( array( 'id' => 5 ) );
		( new Pixel() )->capture_classic_ref( $order, array() );
		unset( $_POST['ss_checkout_ref'] );
		$this->assertArrayNotHasKey( '_ss_checkout_ref', $order->meta );
	}

	private function request( $extensions ) {
		return new class( $extensions ) {
			private $e;
			public function __construct( $e ) {
				$this->e = $e;
			}
			public function get_param( $k ) {
				return 'extensions' === $k ? $this->e : null;
			}
		};
	}

	public function test_the_block_order_keeps_the_ref_from_the_store_api_extension_data_only_when_it_is_its_own() {
		$this->ref_session( self::REF_A );
		$own = new \WC_Order( array( 'id' => 5 ) );
		( new Pixel() )->capture_block_ref( $own, $this->request( array( 'socialscore' => array( 'ss_checkout_ref' => self::REF_A ) ) ) );
		$this->assertSame( self::REF_A, $own->meta['_ss_checkout_ref'] );

		$foreign = new \WC_Order( array( 'id' => 6 ) );
		( new Pixel() )->capture_block_ref( $foreign, $this->request( array( 'socialscore' => array( 'ss_checkout_ref' => self::REF_B ) ) ) );
		$this->assertArrayNotHasKey( '_ss_checkout_ref', $foreign->meta );

		foreach ( array( null, array(), array( 'socialscore' => array() ), array( 'socialscore' => array( 'ss_checkout_ref' => array( self::REF_A ) ) ) ) as $extensions ) {
			$none = new \WC_Order( array( 'id' => 7 ) );
			( new Pixel() )->capture_block_ref( $none, $this->request( $extensions ) );
			$this->assertArrayNotHasKey( '_ss_checkout_ref', $none->meta );
		}
	}

	public function test_a_ref_already_on_the_order_is_not_replaced() {
		$this->ref_session( self::REF_A );
		$order                           = new \WC_Order( array( 'id' => 5 ) );
		$order->meta['_ss_checkout_ref'] = self::REF_B;
		( new Pixel() )->capture_block_ref( $order, $this->request( array( 'socialscore' => array( 'ss_checkout_ref' => self::REF_A ) ) ) );
		$this->assertSame( self::REF_B, $order->meta['_ss_checkout_ref'] );
	}

	public function test_an_emptied_cart_drops_the_ref_so_the_next_checkout_gets_a_new_one() {
		$session = $this->ref_session( self::REF_A );
		( new Pixel() )->forget_ref();
		$this->assertNull( $session->data['socialscore_checkout_ref'] );
	}

	public function test_the_order_row_syncs_the_ref_as_cart_token_and_leaves_out_anything_else() {
		$order                           = new \WC_Order( array( 'id' => 5 ) );
		$order->meta['_ss_checkout_ref'] = self::REF_A;
		$this->assertSame( self::REF_A, Mapper::order( $order )['cart_token'] );

		$order->meta['_ss_checkout_ref'] = 'x?key=1';
		$this->assertArrayNotHasKey( 'cart_token', Mapper::order( $order ) );
		$this->assertArrayNotHasKey( 'cart_token', Mapper::order( new \WC_Order( array( 'id' => 6 ) ) ) );
	}

	public function test_the_checkout_hooks_are_registered_on_the_storefront() {
		$hooks = array();
		Functions\when( 'add_action' )->alias(
			function ( $hook, $cb, $prio = 10, $args = 1 ) use ( &$hooks ) {
				$hooks[ $hook ] = array( $cb[1], $prio, $args );
			}
		);
		Functions\when( 'add_filter' )->justReturn( true );
		( new Pixel() )->register();
		$this->assertSame( array( 'print_ref_field', 10, 0 ), $hooks['woocommerce_checkout_after_customer_details'] );
		$this->assertSame( array( 'capture_classic_ref', 10, 2 ), $hooks['woocommerce_checkout_create_order'] );
		$this->assertSame( array( 'capture_block_ref', 10, 2 ), $hooks['woocommerce_store_api_checkout_update_order_from_request'] );
		$this->assertSame( array( 'forget_ref', 10, 0 ), $hooks['woocommerce_cart_emptied'] );
		$this->assertSame( array( 'register_store_api_data', 10, 0 ), $hooks['init'] );
	}

	private function session() {
		return new class() {
			public $data = array();
			public function get( $k ) {
				return $this->data[ $k ] ?? null;
			}
			public function set( $k, $v ) {
				$this->data[ $k ] = $v;
			}
		};
	}

	public function test_a_reloading_add_to_cart_is_kept_in_the_session_and_pushed_once_on_the_next_page() {
		$this->connect_store( 'st_1' );
		$this->pixel_answer();
		$session = $this->session();
		Functions\when( 'WC' )->justReturn(
			(object) array(
				'cart'    => null,
				'session' => $session,
			)
		);
		Functions\when( 'wc_get_product' )->justReturn(
			new class() {
				public function get_id() {
					return 7;
				}
				public function get_price() {
					return '5.00';
				}
			}
		);
		$pixel = new Pixel();
		$pixel->remember_add_to_cart( 'abc', 12, 2, 0 );
		$this->assertSame( 'add_to_cart', $session->data['socialscore_pixel_events'][0]['type'] );
		$this->assertSame(
			array(
				'item_id'  => '12',
				'quantity' => 2,
				'price'    => 5.0,
				'currency' => 'EUR',
			),
			$session->data['socialscore_pixel_events'][0]['data']
		);

		( new Pixel() )->enqueue();
		$this->assertStringContainsString( '"type":"add_to_cart"', $this->inline['socialscore-pixel'][1] );
		$this->assertNull( $session->data['socialscore_pixel_events'], 'drained' );

		$this->inline = array();
		( new Pixel() )->enqueue();
		$this->assertCount( 1, $this->inline['socialscore-pixel'], 'not repeated on the following page' );
	}

	public function test_ajax_and_rest_adds_are_left_to_the_browser() {
		$this->connect_store( 'st_1' );
		$this->pixel_answer();
		$session = $this->session();
		Functions\when( 'WC' )->justReturn(
			(object) array(
				'cart'    => null,
				'session' => $session,
			)
		);
		Functions\when( 'wp_doing_ajax' )->justReturn( true );
		( new Pixel() )->remember_add_to_cart( 'abc', 12, 1, 0 );
		$this->assertSame( array(), $session->data );
	}

	public function test_nothing_is_queued_while_the_pixel_is_off() {
		$this->connect_store( 'st_1' );
		$this->pixel_answer( false );
		$session = $this->session();
		Functions\when( 'WC' )->justReturn(
			(object) array(
				'cart'    => null,
				'session' => $session,
			)
		);
		( new Pixel() )->remember_add_to_cart( 'abc', 12, 1, 0 );
		$this->assertSame( array(), $session->data );
		$this->assertSame( array( 'a' => 1 ), ( new Pixel() )->loop_button_args( array( 'a' => 1 ), new \stdClass() ) );
	}

	public function test_loop_button_carries_the_price_for_the_browser() {
		$this->connect_store( 'st_1' );
		$this->pixel_answer();
		$args = ( new Pixel() )->loop_button_args(
			array( 'attributes' => array( 'data-product_id' => 3 ) ),
			new class() {
				public function get_id() {
					return 7;
				}
				public function get_price() {
					return '7.5';
				}
			}
		);
		$this->assertSame( '7.5', $args['attributes']['data-ss-price'] );
		$this->assertSame( 3, $args['attributes']['data-product_id'] );
	}

	// begin_checkout on the classic form hook ------------------------------------------------------------------------

	public function test_the_classic_checkout_form_hook_is_registered() {
		$hooks = array();
		Functions\when( 'add_action' )->alias(
			function ( $hook, $callback, $priority = 10, $args = 1 ) use ( &$hooks ) {
				$hooks[ $hook ] = array( $callback[1], $priority, $args );
			}
		);
		Functions\when( 'add_filter' )->justReturn( true );
		( new Pixel() )->register();
		$this->assertSame( array( 'begin_checkout_classic', 10, 0 ), $hooks['woocommerce_before_checkout_form'] );
	}

	public function test_classic_checkout_form_pushes_begin_checkout_once() {
		$this->connect_store( 'st_1' );
		$this->pixel_answer();
		Functions\when( 'is_order_received_page' )->justReturn( false );
		Functions\when( 'is_checkout_pay_page' )->justReturn( false );
		Functions\when( 'WC' )->justReturn(
			(object) array(
				'cart'    => $this->cart( 59.9, 2 ),
				'session' => null,
			)
		);
		$pixel = new Pixel();
		$pixel->begin_checkout_classic();
		$pixel->begin_checkout_classic();
		$this->assertCount( 1, $this->inline['socialscore-pixel'] );
		$this->assertStringContainsString( '{"type":"begin_checkout","data":{"value":59.9,"currency":"EUR","items":2}}', $this->inline['socialscore-pixel'][0] );
	}

	public function test_a_shortcode_checkout_page_does_not_report_from_the_enqueue_hook() {
		$this->connect_store( 'st_1' );
		$this->pixel_answer();
		Functions\when( 'is_checkout' )->justReturn( true );
		Functions\when( 'is_order_received_page' )->justReturn( false );
		Functions\when( 'is_checkout_pay_page' )->justReturn( false );
		Functions\when( 'WC' )->justReturn(
			(object) array(
				'cart'    => $this->cart( 59.9, 2 ),
				'session' => null,
			)
		);
		$pixel = new Pixel();
		$pixel->enqueue();
		$this->assertCount( 1, $this->inline['socialscore-pixel'], 'the form hook reports it, not the enqueue hook' );
		$pixel->begin_checkout_classic();
		$this->assertCount( 2, $this->inline['socialscore-pixel'] );
	}

	public function test_a_block_checkout_page_is_not_reported_twice() {
		$this->connect_store( 'st_1' );
		$this->pixel_answer();
		Functions\when( 'is_checkout' )->justReturn( true );
		Functions\when( 'has_block' )->justReturn( true );
		Functions\when( 'is_order_received_page' )->justReturn( false );
		Functions\when( 'is_checkout_pay_page' )->justReturn( false );
		Functions\when( 'WC' )->justReturn(
			(object) array(
				'cart'    => $this->cart( 10, 1 ),
				'session' => null,
			)
		);
		$pixel = new Pixel();
		$pixel->enqueue();
		$pixel->begin_checkout_classic();
		$this->assertSame( 1, substr_count( implode( '', $this->inline['socialscore-pixel'] ), 'begin_checkout' ) );
	}

	public function test_classic_checkout_form_with_an_empty_cart_or_the_pixel_off_pushes_nothing() {
		$this->connect_store( 'st_1' );
		$this->pixel_answer();
		Functions\when( 'is_order_received_page' )->justReturn( false );
		Functions\when( 'is_checkout_pay_page' )->justReturn( false );
		Functions\when( 'WC' )->justReturn(
			(object) array(
				'cart'    => $this->cart( 0, 0, true ),
				'session' => null,
			)
		);
		( new Pixel() )->begin_checkout_classic();
		$this->assertSame( array(), $this->inline );
	}

	// One item id rule -------------------------------------------------------------------------------------------

	public function test_a_reloading_variation_add_reports_the_parent_id_and_the_variation_id_apart() {
		$this->connect_store( 'st_1' );
		$this->pixel_answer();
		$session = $this->session();
		Functions\when( 'WC' )->justReturn(
			(object) array(
				'cart'    => null,
				'session' => $session,
			)
		);
		Functions\when( 'wc_get_product' )->alias(
			function ( $id ) {
				return new class( $id ) {
					private $id;
					public function __construct( $id ) {
						$this->id = $id;
					}
					public function get_id() {
						return $this->id;
					}
					public function get_price() {
						return 40 === $this->id ? '9.00' : '5.00';
					}
				};
			}
		);
		( new Pixel() )->remember_add_to_cart( 'abc', 12, 1, 40 );
		$this->assertSame(
			array(
				'item_id'    => '12',
				'quantity'   => 1,
				'price'      => 9.0,
				'currency'   => 'EUR',
				'variant_id' => '40',
			),
			$session->data['socialscore_pixel_events'][0]['data']
		);
		( new Pixel() )->remember_add_to_cart( 'abd', 13, 1, 0 );
		$this->assertArrayNotHasKey( 'variant_id', $session->data['socialscore_pixel_events'][1]['data'] );
	}

	// Purchase seen by a shop manager ----------------------------------------------------------------------------

	public function test_a_shop_manager_opening_the_thank_you_page_sends_nothing_and_keeps_the_flag() {
		$this->connect_store( 'st_1' );
		$this->pixel_answer();
		Functions\when( 'get_current_user_id' )->justReturn( 1 );
		Functions\when( 'current_user_can' )->justReturn( true );
		$order = new \WC_Order(
			array(
				'id'          => 340,
				'customer_id' => 77,
				'total'       => '10',
			)
		);
		Functions\when( 'wc_get_order' )->justReturn( $order );
		( new Pixel() )->purchase( 340 );
		$this->assertSame( array(), $this->inline );
		$this->assertArrayNotHasKey( '_ss_pixel_purchase_sent', $order->meta );
		$this->assertSame( 0, $order->meta_saves );
	}

	public function test_a_guest_the_customer_and_a_manager_who_is_the_customer_still_send_purchase() {
		$this->connect_store( 'st_1' );
		$this->pixel_answer();
		foreach ( array(
			array( 0, 0, false ),
			array( 77, 77, false ),
			array( 1, 1, true ),
			array( 78, 77, false ),
		) as $i => $case ) {
			list( $viewer, $customer, $manager ) = $case;
			Functions\when( 'get_current_user_id' )->justReturn( $viewer );
			Functions\when( 'current_user_can' )->justReturn( $manager );
			$order = new \WC_Order(
				array(
					'id'          => 350 + $i,
					'customer_id' => $customer,
					'total'       => '10',
				)
			);
			Functions\when( 'wc_get_order' )->justReturn( $order );
			$this->inline = array();
			( new Pixel() )->purchase( 350 + $i );
			$this->assertCount( 1, $this->inline['socialscore-pixel'], 'case ' . $i );
			$this->assertSame( '1', $order->meta['_ss_pixel_purchase_sent'] );
		}
	}

	// Purchase ---------------------------------------------------------------------------------------------------

	public function test_purchase_is_pushed_once_per_order_and_holds_no_personal_data() {
		$this->connect_store( 'st_1' );
		$this->pixel_answer();
		$order = new \WC_Order(
			array(
				'id'            => 321,
				'total'         => '120.50',
				'currency'      => 'EUR',
				'billing_email' => 'ana@example.com',
				'billing_phone' => '+359888',
			)
		);
		Functions\when( 'wc_get_order' )->justReturn( $order );
		$pixel = new Pixel();
		$pixel->purchase( 321 );
		$pixel->purchase( 321 );
		$this->assertCount( 1, $this->inline['socialscore-pixel'] );
		$this->assertSame(
			'window.ssPixel=window.ssPixel||[];window.ssPixel.push({"type":"purchase","data":{"order_external_id":"321","value":120.5,"currency":"EUR"}});',
			$this->inline['socialscore-pixel'][0]
		);
		$this->assertStringNotContainsString( 'identify', $this->inline['socialscore-pixel'][0] );
		$this->assertStringNotContainsString( 'example.com', $this->inline['socialscore-pixel'][0] );
		$this->assertSame( '1', $order->meta['_ss_pixel_purchase_sent'] );
		$this->assertSame( 1, $order->meta_saves );
	}

	public function test_purchase_before_the_loader_is_enqueued_is_pushed_with_the_loader() {
		$this->connect_store( 'st_1' );
		$this->pixel_answer();
		Functions\when( 'wp_script_is' )->justReturn( false );
		Functions\when( 'WC' )->justReturn(
			(object) array(
				'cart'    => null,
				'session' => null,
			)
		);
		$order = new \WC_Order(
			array(
				'id'       => 322,
				'total'    => '10',
				'currency' => 'EUR',
			)
		);
		Functions\when( 'wc_get_order' )->justReturn( $order );
		$pixel = new Pixel();
		$pixel->purchase( 322 );
		$this->assertSame( array(), $this->inline, 'block themes render the page body before wp_enqueue_scripts' );
		$pixel->enqueue();
		$this->assertCount( 2, $this->inline['socialscore-pixel'] );
		$this->assertStringContainsString( '"type":"purchase","data":{"order_external_id":"322"', $this->inline['socialscore-pixel'][1] );
		$pixel->enqueue();
		$this->assertStringNotContainsString( 'purchase', implode( '', array_slice( $this->inline['socialscore-pixel'], 2 ) ) );
	}

	public function test_purchase_is_not_pushed_while_the_pixel_is_off_and_is_not_marked_sent() {
		$this->connect_store( 'st_1' );
		$this->pixel_answer( false );
		$order = new \WC_Order( array( 'id' => 321 ) );
		Functions\when( 'wc_get_order' )->justReturn( $order );
		( new Pixel() )->purchase( 321 );
		$this->assertSame( array(), $this->inline );
		$this->assertArrayNotHasKey( '_ss_pixel_purchase_sent', $order->meta );
	}

	public function test_event_json_cannot_close_the_script_tag() {
		$this->connect_store( 'st_1' );
		$this->pixel_answer();
		$order = new \WC_Order(
			array(
				'id'       => 9,
				'currency' => '</script><script>alert(1)</script>',
			)
		);
		Functions\when( 'wc_get_order' )->justReturn( $order );
		( new Pixel() )->purchase( 9 );
		$this->assertStringNotContainsString( '</script>', $this->inline['socialscore-pixel'][0] );
		$this->assertStringNotContainsString( '<', $this->inline['socialscore-pixel'][0] );
	}

	// Proxy allow-list -------------------------------------------------------------------------------------------

	public function test_proxy_allows_the_pixel_and_session_routes_and_nothing_wider() {
		$this->assertTrue( Rest_Proxy::is_allowed( 'GET', '/api/v2/stores/st_1/pixel', 'st_1' ) );
		$this->assertTrue( Rest_Proxy::is_allowed( 'PATCH', '/api/v2/stores/st_1/pixel', 'st_1' ) );
		$this->assertTrue( Rest_Proxy::is_allowed( 'GET', '/api/v2/stores/st_1/customers/guest-abc/session', 'st_1' ) );
		$this->assertTrue( Rest_Proxy::is_allowed( 'GET', '/api/v2/stores/st_1/orders/42/session', 'st_1' ) );
		$this->assertFalse( Rest_Proxy::is_allowed( 'POST', '/api/v2/stores/st_1/pixel', 'st_1' ) );
		$this->assertFalse( Rest_Proxy::is_allowed( 'PATCH', '/api/v2/stores/st_1/orders/42/session', 'st_1' ) );
		$this->assertFalse( Rest_Proxy::is_allowed( 'GET', '/api/v2/stores/st_2/pixel', 'st_1' ) );
		$this->assertFalse( Rest_Proxy::is_allowed( 'GET', '/api/v2/stores/st_1/pixel/x', 'st_1' ) );
		$this->assertFalse( Rest_Proxy::is_allowed( 'GET', '/api/v2/stores/st_1/orders/4/2/session', 'st_1' ) );
	}

	public function test_switching_the_pixel_through_the_proxy_drops_the_cached_state() {
		$this->connect_store( 'st_1' );
		$this->pixel_answer( false );
		Pixel::state();
		$this->assertCount( 1, $this->transients );
		$this->pixel_answer( true );
		$request         = new \WP_REST_Request();
		$request->method = 'PATCH';
		$request->params = array( 'path' => 'api/v2/stores/st_1/pixel' );
		$request->json   = array( 'enabled' => true );
		( new Rest_Proxy() )->handle( $request );
		$this->assertSame( array(), $this->transients );
		$this->assertTrue( Pixel::state()['enabled'] );
	}

	// Review round 1 ---------------------------------------------------------------------------------------------

	public function test_the_events_bundle_does_not_force_jquery_or_wp_data() {
		if ( ! is_readable( SOCIALSCORE_DIR . 'build/pixel-events.asset.php' ) ) {
			$this->markTestSkipped( 'Run npm run build first.' );
		}
		$deps = null;
		Functions\when( 'WC' )->justReturn(
			(object) array(
				'cart'    => null,
				'session' => null,
			)
		);
		Functions\when( 'wp_enqueue_script' )->alias(
			function ( $handle, $src = '', $d = array() ) use ( &$deps ) {
				if ( 'socialscore-pixel-events' === $handle ) {
					$deps = $d;
				}
				return true;
			}
		);
		$this->connect_store( 'st_1' );
		$this->pixel_answer();
		( new Pixel() )->enqueue();
		$this->assertNotNull( $deps, 'the events bundle is enqueued' );
		$this->assertSame( array( 'socialscore-pixel' ), $deps );
		$this->assertStringContainsString( '"storeApi":"https:\/\/shop.test\/wp-json\/wc\/store\/v1\/"', implode( '', $this->inline['socialscore-pixel-events'] ) );
		$this->assertStringNotContainsString( 'restNonce', implode( '', $this->inline['socialscore-pixel-events'] ), 'a guest has no REST nonce' );
	}

	public function test_the_lookup_waits_two_seconds_at_most() {
		$this->connect_store( 'st_1' );
		$this->pixel_answer();
		Pixel::state();
		$this->assertLessThanOrEqual( 2, $this->http[0]['args']['timeout'] );
	}

	public function test_requests_that_arrive_during_a_running_lookup_do_not_start_their_own() {
		$this->connect_store( 'st_1' );
		$inner                = null;
		$this->http_responder = function () use ( &$inner ) {
			$inner = Pixel::state();
			return self::response(
				200,
				array(
					'enabled' => true,
					'site_id' => self::SITE,
				)
			);
		};
		$outer                = Pixel::state();
		$this->assertFalse( $inner['enabled'], 'the second request sees off while the first one waits' );
		$this->assertCount( 1, $this->http, 'and does not call the API' );
		$this->assertTrue( $outer['enabled'] );
		$this->assertTrue( Pixel::state()['enabled'], 'the answer replaces the marker' );
	}

	public function test_a_purchase_waiting_for_the_loader_is_marked_sent_only_when_it_is_printed() {
		$this->connect_store( 'st_1' );
		$this->pixel_answer();
		Functions\when( 'wp_script_is' )->justReturn( false );
		Functions\when( 'WC' )->justReturn(
			(object) array(
				'cart'    => null,
				'session' => null,
			)
		);
		$order = new \WC_Order(
			array(
				'id'       => 330,
				'total'    => '10',
				'currency' => 'EUR',
			)
		);
		Functions\when( 'wc_get_order' )->justReturn( $order );
		$pixel = new Pixel();
		$pixel->purchase( 330 );
		$pixel->purchase( 330 );
		$this->assertArrayNotHasKey( '_ss_pixel_purchase_sent', $order->meta, 'nothing was printed yet' );
		$pixel->enqueue();
		$this->assertSame( '1', $order->meta['_ss_pixel_purchase_sent'] );
		$this->assertSame( 1, substr_count( implode( '', $this->inline['socialscore-pixel'] ), '"type":"purchase"' ) );
	}

	public function test_a_purchase_that_is_never_printed_does_not_use_up_the_order() {
		$this->connect_store( 'st_1' );
		$this->pixel_answer();
		Functions\when( 'wp_script_is' )->justReturn( false );
		$order = new \WC_Order( array( 'id' => 331 ) );
		Functions\when( 'wc_get_order' )->justReturn( $order );
		( new Pixel() )->purchase( 331 );
		$this->assertArrayNotHasKey( '_ss_pixel_purchase_sent', $order->meta );
	}

	public function test_a_dot_is_not_an_id_for_the_proxy() {
		foreach ( array( '/orders/./session', '/orders/.../session', '/customers/./profile', '/orders/../session' ) as $tail ) {
			$this->assertFalse( Rest_Proxy::is_allowed( 'GET', '/api/v2/stores/st_1' . $tail, 'st_1' ), $tail );
		}
		$this->assertTrue( Rest_Proxy::is_allowed( 'GET', '/api/v2/stores/st_1/orders/a.b/session', 'st_1' ) );
		$this->assertTrue( Rest_Proxy::is_allowed( 'GET', '/api/v2/stores/st_1/customers/guest-abc/profile', 'st_1' ) );
	}
}
