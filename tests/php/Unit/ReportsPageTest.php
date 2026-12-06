<?php
namespace SocialScore\Tests\Unit;

use Brain\Monkey\Functions;
use SocialScore\Bot_Stats;
use SocialScore\Not_Human;
use SocialScore\Reports_Page;
use SocialScore\Tests\TestCase;

class ReportsPageTest extends TestCase {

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
		$this->connect_store();
	}

	private function report( array $over = array() ) {
		return $over + array(
			'group_by'   => 'class',
			'range'      => array(
				'from' => '2026-10-14',
				'to'   => '2026-11-12',
			),
			'totals'     => array(
				'sessions'       => 1200,
				'humans'         => 900,
				'pages'          => 5000,
				'add_to_cart'    => 80,
				'begin_checkout' => 40,
				'orders'         => 12,
				'revenue'        => array(
					'EUR'      => 1234.5,
					'bad code' => 5,
				),
			),
			'series'     => array(
				array(
					'key'      => 'human',
					'sessions' => 800,
					'orders'   => 11,
				),
				array(
					'key'      => 'bad_bot',
					'sessions' => 150,
					'orders'   => 1,
				),
				array(
					'key'      => '<script>alert(1)</script>',
					'sessions' => 1,
					'orders'   => 0,
				),
			),
			'comparison' => array(
				'totals' => array(
					'sessions'       => 1000,
					'humans'         => 0,
					'pages'          => 4000,
					'add_to_cart'    => 100,
					'begin_checkout' => 40,
					'orders'         => 10,
					'revenue'        => array(),
				),
			),
		);
	}

	private function render() {
		ob_start();
		( new Reports_Page() )->render();
		return ob_get_clean();
	}

	public function test_it_asks_the_report_api_with_the_period_the_class_grouping_and_the_comparison() {
		$this->http_responder = fn() => self::response( 200, $this->report() );
		$report               = Reports_Page::fetch( 'last_7_days', 'class' );
		$this->assertSame( 1200, $report['totals']['sessions'] );
		$this->assertStringContainsString( '/api/v2/stores/42/pixel/report?period=last_7_days&group_by=class&compare=previous_period', $this->http[0]['url'] );
		$this->assertSame( 'sk_test_secret_key', $this->http[0]['args']['headers']['X-API-KEY'] );
		Reports_Page::fetch( 'last_7_days', 'class' );
		$this->assertCount( 1, $this->http, 'the answer is cached for five minutes' );
		Reports_Page::fetch( 'today', 'class' );
		$this->assertCount( 2, $this->http );
	}

	public function test_an_unknown_period_is_the_default() {
		$this->assertSame( 'last_30_days', Reports_Page::period( 'forever' ) );
		$this->assertSame( 'last_30_days', Reports_Page::period( array( 'x' ) ) );
		$this->assertSame( 'yesterday', Reports_Page::period( 'yesterday' ) );
	}

	public function test_errors_of_the_api_become_plain_texts() {
		foreach ( array(
			'pixel_not_enabled'   => array( 404, 'not available' ),
			'permission_required' => array( 403, 'may not read results' ),
			'missing_scope'       => array( 403, 'Connect the store again' ),
		) as $code => list( $status, $text ) ) {
			$this->transients     = array();
			$this->http_responder = fn() => self::response( $status, array( 'detail' => $code ) );
			$error                = Reports_Page::fetch( 'last_30_days', 'class' );
			$this->assertInstanceOf( \WP_Error::class, $error );
			$this->assertSame( $code, $error->code );
			$this->assertStringContainsString( $text, Reports_Page::error_text( $error ) );
		}
		$this->transients     = array();
		$this->http_responder = fn() => self::response( 500, '' );
		$this->assertSame( 'http_500', Reports_Page::fetch( 'last_30_days', 'class' )->code );
	}

	public function test_totals_show_the_change_and_a_dash_when_there_is_nothing_to_compare_with() {
		$html = Reports_Page::totals_html( $this->report() );
		$this->assertStringContainsString( '1,200', $html );
		$this->assertStringContainsString( '+20%', $html, 'sessions 1200 against 1000' );
		$this->assertStringContainsString( '-20%', $html, 'add to cart 80 against 100' );
		$this->assertStringContainsString( '+20%', $html );
		$this->assertStringContainsString( 'EUR 1 234.50', $html );
		$this->assertStringNotContainsString( 'bad code', $html, 'only ISO currency codes are shown' );
		$this->assertSame( '–', Reports_Page::delta( 5, 0 ) );
	}

	public function test_a_series_is_escaped_and_uses_the_class_names() {
		$html = Reports_Page::series_html( $this->report(), 'Kind', Reports_Page::class_labels() );
		$this->assertStringContainsString( 'People (active buyers)', $html );
		$this->assertStringContainsString( 'Bad bots', $html );
		$this->assertStringNotContainsString( '<script>', $html );
		$this->assertStringContainsString( 'No visits were counted', Reports_Page::series_html( array( 'series' => array() ), 'Kind' ) );
	}

	public function test_the_bots_this_server_caught_are_listed_without_ids() {
		$this->options[ Bot_Stats::OPTION ] = array(
			gmdate( 'Y-m-d' ) => array(
				'bad_bot'  => 4,
				'info_bot' => 9,
			),
		);
		$html                               = Reports_Page::server_html();
		$this->assertStringContainsString( 'AI agents', $html );
		$this->assertStringContainsString( 'Known bots', $html );
		$this->assertStringContainsString( '>9<', $html );
		$this->assertStringNotContainsString( '>4<', $html, 'bad bots are shown in the box, not in this table' );
		$this->assertStringContainsString( 'no cookie and no JavaScript', $html );
	}

	private function seen_by_server() {
		$this->options[ Bot_Stats::OPTION ] = array(
			gmdate( 'Y-m-d' ) => array(
				'bad_bot'  => 4,
				'ai_agent' => 7,
				'info_bot' => 9,
			),
		);
	}

	public function test_the_bad_bots_box_shows_sessions_orders_share_server_requests_and_the_mode() {
		$this->seen_by_server();
		$this->http_responder = $this->pixel_on();
		$html                 = Reports_Page::bad_bots_html( $this->report() );
		$this->assertStringContainsString( '150 sessions of bad bots (16% of all sessions) and 1 orders', $html, '150 of 951 sessions' );
		$this->assertStringContainsString( 'Bad-bot requests seen by this server, last 30 days: 4', $html );
		$this->assertStringContainsString( 'Block: the request of a bad bot is stopped', $html, 'the mode of the store' );
		$this->assertStringNotContainsString( '<script>', $html );
	}

	public function test_the_bad_bots_box_holds_the_other_bots_in_a_detail() {
		$this->seen_by_server();
		$html = Reports_Page::bad_bots_html( $this->report() );
		$this->assertSame( 1, preg_match( '#<details><summary>Other bots seen by this server</summary>(.*)</details>#s', $html, $m ) );
		$this->assertStringContainsString( 'AI agents</td><td>7<', $m[1] );
		$this->assertStringContainsString( 'Known bots</td><td>9<', $m[1] );
		$this->assertStringNotContainsString( 'Bad bots', $m[1] );
		$this->assertStringContainsString( 'Flag (default)', $html, 'the default mode when the server says nothing' );
	}

	public function test_the_bad_bots_box_counts_zero_without_a_report_or_a_bad_bot_row() {
		$this->seen_by_server();
		$error = Reports_Page::bad_bots_html( new \WP_Error( 'http_500' ) );
		$this->assertStringContainsString( 'no bad-bot sessions were counted (0 sessions, 0 orders)', $error );
		$this->assertStringContainsString( 'last 30 days: 4', $error, 'the server count does not need the report' );
		$none = Reports_Page::bad_bots_html( array( 'series' => array( array( 'key' => 'human', 'sessions' => 5, 'orders' => 1 ) ) ) );
		$this->assertStringContainsString( 'no bad-bot sessions were counted', $none );
	}

	public function test_the_bad_bots_card_is_printed_when_the_report_failed() {
		$this->http_responder = fn() => self::response( 403, array( 'detail' => 'permission_required' ) );
		$html                 = $this->render();
		$this->assertStringContainsString( '<h2>Bad bots</h2>', $html );
		$this->assertStringContainsString( 'no bad-bot sessions were counted', $html );
		$this->assertStringContainsString( '<details><summary>Other bots seen by this server', $html );
		$this->assertStringContainsString( 'page=socialscore-settings', $html );
	}

	public function test_flagged_orders_are_listed_as_warnings_with_their_reasons() {
		$order = new class( array( 'id' => 31 ) ) extends \WC_Order {
			public function get_edit_order_url() {
				return 'https://shop.test/wp-admin/post.php?post=31&action=edit';
			}
			public function get_order_number() {
				return '31';
			}
		};
		$order->update_meta_data( Not_Human::META_CLASS, 'bad_bot' );
		$order->update_meta_data( Not_Human::META_SIGNALS, array( 'http_client_ua' ) );
		Functions\when( 'wc_get_orders' )->alias(
			function ( $args ) use ( $order ) {
				$this->assertSame( Not_Human::META_CLASS, $args['meta_key'] );
				$this->assertSame( 'EXISTS', $args['meta_compare'] );
				return array( $order );
			}
		);
		$html = Reports_Page::warnings_html();
		$this->assertStringContainsString( '#31', $html );
		$this->assertStringContainsString( 'Bad bot', $html );
		$this->assertStringContainsString( 'Script or HTTP library', $html );

		Functions\when( 'wc_get_orders' )->justReturn( array() );
		$this->assertStringContainsString( 'No order is flagged', Reports_Page::warnings_html() );
	}

	public function test_the_page_needs_the_capability_and_a_connection() {
		Functions\when( 'current_user_can' )->justReturn( false );
		Functions\when( 'wp_die' )->alias(
			function () {
				throw new \RuntimeException( 'denied' );
			}
		);
		$level = ob_get_level();
		try {
			$this->render();
			$this->fail( 'the page must refuse a user without the capability' );
		} catch ( \RuntimeException $e ) {
			while ( ob_get_level() > $level ) {
				ob_end_clean();
			}
			$this->assertSame( 'denied', $e->getMessage() );
		}
	}

	public function test_not_connected_the_page_points_to_the_connect_screen_and_asks_nothing() {
		unset( $this->options['socialscore_connection'] );
		$html = $this->render();
		$this->assertStringContainsString( 'Connect SocialScore to see the reports', $html );
		$this->assertSame( array(), $this->http );
	}

	private function pixel_on() {
		return fn( $url ) => false !== strpos( $url, '/pixel/report' )
			? self::response( 200, $this->report() )
			: self::response(
				200,
				array(
					'enabled'     => true,
					'site_id'     => self::SITE,
					'snippet_url' => 'x',
					'bot_mode'    => 'block',
				)
			);
	}

	public function test_agentic_commerce_puts_traffic_and_kind_of_visitor_side_by_side_then_channel_bad_bots_and_warnings() {
		$this->http_responder = $this->pixel_on();
		$html                 = $this->render();
		$this->assertStringContainsString( 'Agentic commerce', $html, 'the first tab' );
		$this->assertStringContainsString( 'socialscore-columns', $html );
		$traffic = strpos( $html, '<h2>Traffic</h2>' );
		$kind    = strpos( $html, '<h2>By kind of visitor</h2>' );
		$channel = strpos( $html, '<h2>By channel</h2>' );
		$bots    = strpos( $html, '<h2>Bad bots</h2>' );
		$warn    = strpos( $html, '<h2>Warnings</h2>' );
		$this->assertTrue( $traffic < $kind && $kind < $channel && $channel < $bots && $bots < $warn, 'sections in the order of the menu text' );
		$this->assertSame( 1, preg_match( '/<div class="socialscore-columns">.*<h2>Traffic<\/h2>.*<h2>By kind of visitor<\/h2>.*<\/div><section class="socialscore-card"><h2>By channel/s', $html ), 'Traffic and By kind of visitor share one row' );
	}

	public function test_the_page_no_longer_holds_the_forms_or_disconnect() {
		$this->http_responder = $this->pixel_on();
		$html                 = $this->render();
		$this->assertStringNotContainsString( 'name="bot_mode"', $html );
		$this->assertStringNotContainsString( 'name="trusted_proxies"', $html );
		$this->assertStringNotContainsString( 'Disconnect', $html );
		$this->assertStringContainsString( 'page=socialscore-settings', $html, 'it points to Settings for the bad-bot mode' );
	}

	public function test_a_report_error_is_shown_in_place_of_the_numbers() {
		$this->http_responder = fn() => self::response( 403, array( 'detail' => 'permission_required' ) );
		$html                 = $this->render();
		$this->assertStringContainsString( 'may not read results', $html );
		$this->assertStringNotContainsString( 'socialscore-columns', $html );
	}

	public function test_series_show_a_bar_and_the_share_of_sessions() {
		$html = Reports_Page::series_html( $this->report(), 'Kind', Reports_Page::class_labels() );
		$this->assertStringContainsString( 'socialscore-bar-human', $html );
		$this->assertStringContainsString( 'width:84%', $html, '800 of 951 sessions' );
		$this->assertStringContainsString( 'socialscore-bar-bad_bot', $html );
		$this->assertStringContainsString( '84%', $html );
		$this->assertStringNotContainsString( '<script>', $html );
	}

	public function test_the_tabs_are_agentic_commerce_actions_summary_and_transaction_summary() {
		$this->assertSame( array( 'agentic', 'actions', 'transactions' ), array_keys( Reports_Page::tabs() ) );
		$this->assertSame( array( 'Agentic commerce', 'Actions summary', 'Transaction summary' ), array_values( Reports_Page::tabs() ) );
		$this->assertSame( 'agentic', Reports_Page::tab( 'bogus' ) );
		$this->assertSame( 'actions', Reports_Page::tab( 'actions' ) );
		$nav = Reports_Page::nav_html( 'transactions' );
		$this->assertStringContainsString( 'tab=actions', $nav );
		$this->assertSame( 1, substr_count( $nav, 'nav-tab-active' ) );
	}

	private function actions_answer() {
		return array(
			'alerts'         => array(
				'active'     => 3,
				'firings'    => 12,
				'by_trigger' => array(
					array( 'trigger' => 'risk_fraud_score', 'firings' => 7 ),
					array( 'trigger' => '<b>x</b>', 'firings' => 5 ),
				),
			),
			'custom_signals' => array( 'active' => 2, 'matched_people' => 40 ),
			'popups'         => array( 'active' => 1, 'shown' => 300, 'redeemed' => 15, 'opted_out' => 4, 'conversion' => 0.05 ),
		);
	}

	private function transactions_answer() {
		return array(
			'checks'    => 88,
			'charged'   => array( 'EUR' => 12.5 ),
			'by_source' => array( array( 'source' => 'woocommerce_plugin', 'checks' => 60 ), array( 'source' => 'dashboard', 'checks' => 28 ) ),
			'warnings'  => array( 'open' => 6, 'reviewed' => 9 ),
		);
	}

	public function test_the_actions_summary_tab_asks_the_store_key_route_and_shows_the_numbers() {
		$_GET['tab']          = 'actions';
		$_GET['period']       = 'last_7_days';
		$this->http_responder = fn() => self::response( 200, $this->actions_answer() );
		$html                 = $this->render();
		unset( $_GET['tab'], $_GET['period'] );
		$this->assertCount( 1, $this->http );
		$this->assertStringEndsWith( '/api/v2/stores/42/actions/summary?period=last_7_days', $this->http[0]['url'] );
		$this->assertSame( 'sk_test_secret_key', $this->http[0]['args']['headers']['X-API-KEY'] );
		$this->assertStringContainsString( '<td>Active alerts</td><td>3</td>', $html );
		$this->assertStringContainsString( '<td>Times an alert fired</td><td>12</td>', $html );
		$this->assertStringContainsString( '<td>risk fraud score</td><td>7</td>', $html );
		$this->assertStringContainsString( '<td>People who matched</td><td>40</td>', $html );
		$this->assertStringContainsString( '<td>Shown</td><td>300</td>', $html );
		$this->assertStringContainsString( '<td>Offers used</td><td>15</td>', $html );
		$this->assertStringContainsString( '<td>Asked not to see offers</td><td>4</td>', $html );
		$this->assertStringContainsString( '5.0%', $html );
		$this->assertStringNotContainsString( '<b>x</b>', $html, 'values from the API are escaped' );
		$this->assertStringContainsString( 'https://app.socialscore.io/actions/summary', $html );
	}

	public function test_the_transaction_summary_tab_shows_checks_charged_sources_and_warnings() {
		$_GET['tab']          = 'transactions';
		$this->http_responder = fn() => self::response( 200, $this->transactions_answer() );
		$html                 = $this->render();
		unset( $_GET['tab'] );
		$this->assertStringEndsWith( '/api/v2/stores/42/transactions/summary?period=last_30_days', $this->http[0]['url'] );
		$this->assertStringContainsString( '<td>Checks run</td><td>88</td>', $html );
		$this->assertStringContainsString( '<td>Charged</td><td>EUR 12.50</td>', $html );
		$this->assertStringContainsString( '<td>Warnings still open</td><td>6</td>', $html );
		$this->assertStringContainsString( '<td>Warnings reviewed</td><td>9</td>', $html );
		$this->assertStringContainsString( '<td>woocommerce plugin</td><td>60</td>', $html );
		$this->assertStringContainsString( 'https://app.socialscore.io/transactions/summary', $html );
	}

	public function test_a_summary_is_cached_and_an_error_is_shown_in_place_of_the_numbers() {
		$this->http_responder = fn() => self::response( 200, $this->actions_answer() );
		Reports_Page::fetch_summary( 'actions', 'today' );
		Reports_Page::fetch_summary( 'actions', 'today' );
		$this->assertCount( 1, $this->http, 'cached for five minutes' );
		$this->transients     = array();
		$this->http_responder = fn() => self::response( 403, array( 'detail' => 'permission_required' ) );
		$_GET['tab']          = 'transactions';
		$html                 = $this->render();
		unset( $_GET['tab'] );
		$this->assertStringContainsString( 'notice-error', $html );
		$this->assertStringNotContainsString( 'Checks run', $html );
	}
}
