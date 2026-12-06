<?php
/**
 * The reports page inside the module: Agentic commerce (traffic from the Pixel, what the server caught, the warnings), and the
 * Actions and Transaction summaries, which live in the SocialScore app.
 *
 * @package SocialScore
 */

namespace SocialScore;

defined( 'ABSPATH' ) || exit;

/**
 * Rendered by PHP from `GET /api/v2/stores/{id}/pixel/report` (the traffic report of stage 2). The browser never sees
 * the store key: the page asks for the report on the server, with the store's own key, and caches an answer for five
 * minutes. Every value is escaped where it is printed.
 */
class Reports_Page {


	const SLUG      = 'socialscore-reports';
	const CACHE_TTL = 300;
	const PERIODS   = array( 'today', 'yesterday', 'last_7_days', 'last_30_days', 'this_month', 'last_month', 'last_3_months' );
	const WARNINGS  = 20;

	/**
	 * Registers hooks.
	 *
	 * @return void
	 */
	public function register() {
		add_action( 'admin_menu', array( $this, 'add_menu' ), 20 );
	}

	/**
	 * Adds the Reports entry under SocialScore.
	 *
	 * @return void
	 */
	public function add_menu() {
		add_submenu_page( Config::MENU_SLUG, __( 'Reports', 'socialscore' ), __( 'Reports', 'socialscore' ), Config::CAPABILITY, self::SLUG, array( $this, 'render' ) );
	}

	/**
	 * Texts of the session classes.
	 *
	 * @return array<string,string>
	 */
	public static function class_labels() {
		return array(
			'human'    => __( 'People (active buyers)', 'socialscore' ),
			'lurker'   => __( 'People (only browsing)', 'socialscore' ),
			'info_bot' => __( 'Known bots', 'socialscore' ),
			'ai_agent' => __( 'AI agents', 'socialscore' ),
			'bad_bot'  => __( 'Bad bots', 'socialscore' ),
		);
	}

	/**
	 * A period from the URL, one of the allowed ones.
	 *
	 * @param  mixed $value Raw value.
	 * @return string
	 */
	public static function period( $value ) {
		return is_string( $value ) && in_array( $value, self::PERIODS, true ) ? $value : 'last_30_days';
	}

	/**
	 * The report of the store for a period, grouped, from the API or from the five-minute cache.
	 *
	 * @param  string $period   One of PERIODS.
	 * @param  string $group_by day, channel, class, country or device_type.
	 * @return array|\WP_Error The report, or an error whose code is the API's `detail` (or `http_<status>`).
	 */
	public static function fetch( $period, $group_by ) {
		$key    = 'socialscore_report_' . md5( Connection::store_id() . '|' . $period . '|' . $group_by );
		$cached = get_transient( $key );
		if ( is_array( $cached ) ) {
			return $cached;
		}
		$response = ( new Api_Client() )->request(
			'GET',
			'/api/v2/stores/' . rawurlencode( (string) Connection::store_id() ) . '/pixel/report',
			null,
			array(),
			array(
				'period'   => $period,
				'group_by' => $group_by,
				'compare'  => 'previous_period',
			)
		);
		if ( is_wp_error( $response ) ) {
			return $response;
		}
		if ( 200 !== $response['status'] || ! is_array( $response['data'] ) || ! isset( $response['data']['totals'] ) ) {
			$code = Sync::error_code( $response );
			return new \WP_Error( '' !== $code ? $code : 'http_' . $response['status'] );
		}
		set_transient( $key, $response['data'], self::CACHE_TTL );
		return $response['data'];
	}

	/**
	 * Text for an error of the report.
	 *
	 * @param  \WP_Error $error Error from fetch().
	 * @return string
	 */
	public static function error_text( $error ) {
		switch ( $error->code ) {
			case 'pixel_not_enabled':
				return __( 'The Pixel is not available for this store yet.', 'socialscore' );
			case 'permission_required':
				return __( 'The SocialScore member who connected this store may not read results. Ask a Main, Marketing or Risk member to connect it.', 'socialscore' );
			case 'missing_scope':
				return __( 'The store key may not read profiles. Connect the store again.', 'socialscore' );
			case 'socialscore_not_connected':
				return __( 'SocialScore is not connected.', 'socialscore' );
		}
		return __( 'The report could not be loaded. Try again in a moment.', 'socialscore' );
	}

	/**
	 * A whole number for the screen.
	 *
	 * @param  int|float $n Number.
	 * @return string
	 */
	private static function num( $n ) {
		return function_exists( 'number_format_i18n' ) ? number_format_i18n( (float) $n ) : (string) (int) $n;
	}

	/**
	 * The change from a previous value, as text, or a dash when there is nothing to compare with.
	 *
	 * @param  int|float $now    Value now.
	 * @param  int|float $before Value in the previous period.
	 * @return string
	 */
	public static function delta( $now, $before ) {
		if ( (float) $before <= 0 ) {
			return '–';
		}
		$percent = ( ( (float) $now - (float) $before ) / (float) $before ) * 100;
		return sprintf( '%+d%%', (int) round( $percent ) );
	}

	/**
	 * Rows of the totals table: label and the key in the totals.
	 *
	 * @return array<string,string>
	 */
	private static function total_rows() {
		return array(
			'sessions'       => __( 'Sessions', 'socialscore' ),
			'humans'         => __( 'People', 'socialscore' ),
			'pages'          => __( 'Pages viewed', 'socialscore' ),
			'add_to_cart'    => __( 'Added to cart', 'socialscore' ),
			'begin_checkout' => __( 'Started checkout', 'socialscore' ),
			'orders'         => __( 'Orders', 'socialscore' ),
		);
	}

	/**
	 * Totals table.
	 *
	 * @param  array $report Report.
	 * @return string
	 */
	public static function totals_html( array $report ) {
		$totals = is_array( $report['totals'] ?? null ) ? $report['totals'] : array();
		$before = is_array( $report['comparison']['totals'] ?? null ) ? $report['comparison']['totals'] : null;
		$html   = '<table class="widefat striped"><thead><tr><th>' . esc_html__( 'Traffic', 'socialscore' ) . '</th><th>' . esc_html__( 'Now', 'socialscore' ) . '</th><th>' . esc_html__( 'Previous period', 'socialscore' ) . '</th><th>' . esc_html__( 'Change', 'socialscore' ) . '</th></tr></thead><tbody>';
		foreach ( self::total_rows() as $key => $label ) {
			$now   = isset( $totals[ $key ] ) ? (int) $totals[ $key ] : 0;
			$prev  = $before && isset( $before[ $key ] ) ? (int) $before[ $key ] : null;
			$html .= '<tr><td>' . esc_html( $label ) . '</td><td>' . esc_html( self::num( $now ) ) . '</td><td>' . ( null === $prev ? '–' : esc_html( self::num( $prev ) ) ) . '</td><td>' . ( null === $prev ? '–' : esc_html( self::delta( $now, $prev ) ) ) . '</td></tr>';
		}
		$revenue = is_array( $totals['revenue'] ?? null ) ? $totals['revenue'] : array();
		$html   .= '<tr><td>' . esc_html__( 'Revenue', 'socialscore' ) . '</td><td colspan="3">';
		if ( $revenue ) {
			$parts = array();
			foreach ( $revenue as $currency => $amount ) {
				if ( is_string( $currency ) && 1 === preg_match( '/^[A-Z]{3}$/D', $currency ) && is_numeric( $amount ) ) {
					$parts[] = esc_html( $currency . ' ' . number_format( (float) $amount, 2, '.', ' ' ) );
				}
			}
			$html .= $parts ? implode( ', ', $parts ) : '–';
		} else {
			$html .= '–';
		}
		return $html . '</td></tr></tbody></table>';
	}

	/**
	 * A table of the series of a report, one row per key.
	 *
	 * @param  array                $report Report grouped by class or channel.
	 * @param  string               $title  Heading of the first column.
	 * @param  array<string,string> $labels Key => text; a key without text shows as it is.
	 * @return string
	 */
	public static function series_html( array $report, $title, array $labels = array() ) {
		$series = is_array( $report['series'] ?? null ) ? $report['series'] : array();
		if ( ! $series ) {
			return '<p>' . esc_html__( 'No visits were counted in this period.', 'socialscore' ) . '</p>';
		}
		$total = 0;
		foreach ( $series as $row ) {
			if ( is_array( $row ) && isset( $row['key'] ) && is_string( $row['key'] ) ) {
				$total += max( 0, (int) ( $row['sessions'] ?? 0 ) );
			}
		}
		$html = '<table class="widefat striped socialscore-series"><thead><tr><th>' . esc_html( $title ) . '</th><th>' . esc_html__( 'Sessions', 'socialscore' ) . '</th><th>' . esc_html__( 'Share of sessions', 'socialscore' ) . '</th><th>' . esc_html__( 'Orders', 'socialscore' ) . '</th></tr></thead><tbody>';
		foreach ( $series as $row ) {
			if ( ! is_array( $row ) || ! isset( $row['key'] ) || ! is_string( $row['key'] ) ) {
				continue;
			}
			$label    = isset( $labels[ $row['key'] ] ) ? $labels[ $row['key'] ] : $row['key'];
			$sessions = max( 0, (int) ( $row['sessions'] ?? 0 ) );
			$percent  = $total > 0 ? (int) round( $sessions * 100 / $total ) : 0;
			$html    .= '<tr><td>' . esc_html( $label ) . '</td><td>' . esc_html( self::num( $sessions ) ) . '</td><td>' . self::bar_html( $percent, $row['key'] ) . '</td><td>' . esc_html( self::num( (int) ( $row['orders'] ?? 0 ) ) ) . '</td></tr>';
		}
		return $html . '</tbody></table>';
	}

	/**
	 * A share as a bar and a number. The colour follows the kind of visitor: green for people, red for bad bots.
	 *
	 * @param  int    $percent Share, 0 to 100.
	 * @param  string $key     Class or channel key.
	 * @return string
	 */
	public static function bar_html( $percent, $key = '' ) {
		$percent = max( 0, min( 100, (int) $percent ) );
		$tone    = in_array( $key, array( 'human', 'lurker', 'info_bot', 'ai_agent', 'bad_bot' ), true ) ? $key : 'other';
		return '<span class="socialscore-bar socialscore-bar-' . esc_attr( $tone ) . '" role="img" aria-label="' . esc_attr( $percent . '%' ) . '"><span class="socialscore-bar-fill" style="width:' . esc_attr( (string) $percent ) . '%"></span></span> <span class="socialscore-bar-value">' . esc_html( $percent . '%' ) . '</span>';
	}

	/**
	 * What this server caught without JavaScript, for the last 30 days: AI agents and known bots.
	 *
	 * @return string
	 */
	public static function server_html() {
		$totals = Bot_Stats::totals( 30 );
		$labels = self::class_labels();
		$html   = '<table class="widefat striped"><thead><tr><th>' . esc_html__( 'Seen by this server', 'socialscore' ) . '</th><th>' . esc_html__( 'Requests, last 30 days', 'socialscore' ) . '</th></tr></thead><tbody>';
		foreach ( array( Bot_Detector::AI_AGENT, Bot_Detector::INFO_BOT ) as $class ) {
			$html .= '<tr><td>' . esc_html( $labels[ $class ] ) . '</td><td>' . esc_html( self::num( $totals[ $class ] ?? 0 ) ) . '</td></tr>';
		}
		return $html . '</tbody></table><p class="description">' . esc_html__( 'Counted from the headers of each request, with no cookie and no JavaScript. These are requests, not visitors.', 'socialscore' ) . '</p>';
	}

	/**
	 * The bad-bot box: Pixel sessions and orders of the period, requests this server saw in 30 days, the store's mode,
	 * and the other bots in a detail.
	 *
	 * @param  array|\WP_Error $by_class The report grouped by class, or the error of fetching it.
	 * @return string
	 */
	public static function bad_bots_html( $by_class ) {
		$sessions = 0;
		$orders   = 0;
		$total    = 0;
		$found    = false;
		$series   = is_array( $by_class ) && is_array( $by_class['series'] ?? null ) ? $by_class['series'] : array();
		foreach ( $series as $row ) {
			if ( ! is_array( $row ) || ! isset( $row['key'] ) || ! is_string( $row['key'] ) ) {
				continue;
			}
			$total += max( 0, (int) ( $row['sessions'] ?? 0 ) );
			if ( Bot_Detector::BAD_BOT === $row['key'] ) {
				$found     = true;
				$sessions += max( 0, (int) ( $row['sessions'] ?? 0 ) );
				$orders   += max( 0, (int) ( $row['orders'] ?? 0 ) );
			}
		}
		$totals = Bot_Stats::totals( 30 );
		$modes  = Settings_Page::mode_labels();
		$mode   = Bot_Guard::store_mode();

		if ( $found && $sessions > 0 ) {
			$percent = $total > 0 ? (int) round( $sessions * 100 / $total ) : 0;
			$html    = '<p>' . esc_html(
				sprintf(
					/* translators: 1: bad-bot sessions, 2: share of sessions in percent, 3: orders from them. */
					__( 'In the selected period: %1$s sessions of bad bots (%2$s%% of all sessions) and %3$s orders from them.', 'socialscore' ),
					self::num( $sessions ),
					$percent,
					self::num( $orders )
				)
			) . '</p>';
		} else {
			$html = '<p>' . esc_html__( 'In the selected period: no bad-bot sessions were counted (0 sessions, 0 orders).', 'socialscore' ) . '</p>';
		}
		$html .= '<p>' . esc_html(
			sprintf(
				/* translators: %s: number of requests. */
				__( 'Bad-bot requests seen by this server, last 30 days: %s', 'socialscore' ),
				self::num( $totals[ Bot_Detector::BAD_BOT ] ?? 0 )
			)
		) . '</p>';
		$html .= '<p>' . esc_html__( 'What the store does with a bad bot:', 'socialscore' ) . ' <strong>' . esc_html( $modes[ $mode ] ?? $mode ) . '</strong></p>';
		$html .= '<details><summary>' . esc_html__( 'Other bots seen by this server', 'socialscore' ) . '</summary>' . self::server_html() . '</details>';
		return $html;
	}

	/**
	 * The tags the bad-bot box may print: what a post may hold, plus the detail and its summary.
	 *
	 * @return array
	 */
	private static function bad_bots_allowed_html() {
		return array_merge(
			wp_kses_allowed_html( 'post' ),
			array(
				'details' => array( 'open' => true ),
				'summary' => array(),
			)
		);
	}

	/**
	 * The flagged orders, newest first.
	 *
	 * @return string
	 */
	public static function warnings_html() {
		$orders = wc_get_orders(
			array(
				'limit'    => self::WARNINGS,
				'orderby'  => 'date',
				'order'    => 'DESC',
				'meta_key' => Not_Human::META_CLASS, // phpcs:ignore WordPress.DB.SlowDBQuery.slow_db_query_meta_key
			'meta_compare' => 'EXISTS',
			)
		);
		if ( ! $orders ) {
			return '<p>' . esc_html__( 'No order is flagged as not from a human.', 'socialscore' ) . '</p>';
		}
		$html = '<table class="widefat striped"><thead><tr><th>' . esc_html__( 'Order', 'socialscore' ) . '</th><th>' . esc_html__( 'Class', 'socialscore' ) . '</th><th>' . esc_html__( 'Why', 'socialscore' ) . '</th></tr></thead><tbody>';
		foreach ( $orders as $order ) {
			$flag = Not_Human::for_order( $order );
			if ( ! $flag ) {
				continue;
			}
			$why   = implode( ', ', array_map( array( Not_Human::class, 'signal_text' ), $flag['signals'] ) );
			$html .= '<tr><td><a href="' . esc_url( $order->get_edit_order_url() ) . '">#' . esc_html( (string) $order->get_order_number() ) . '</a></td><td>' . esc_html( Not_Human::text( $flag['class'] ) ) . '</td><td>' . esc_html( '' !== $why ? $why : '–' ) . '</td></tr>';
		}
		return $html . '</tbody></table>';
	}

	/**
	 * The three tabs of the page: Agentic commerce, Actions summary and Transaction summary.
	 *
	 * @return array<string,string>
	 */
	public static function tabs() {
		return array(
			'agentic'      => __( 'Agentic commerce', 'socialscore' ),
			'actions'      => __( 'Actions summary', 'socialscore' ),
			'transactions' => __( 'Transaction summary', 'socialscore' ),
		);
	}

	/**
	 * A tab from the URL, one of the three.
	 *
	 * @param  mixed $value Raw value.
	 * @return string
	 */
	public static function tab( $value ) {
		return is_string( $value ) && isset( self::tabs()[ $value ] ) ? $value : 'agentic';
	}

	/**
	 * The navigation between the tabs.
	 *
	 * @param  string $current Current tab.
	 * @return string
	 */
	public static function nav_html( $current ) {
		$html = '<nav class="nav-tab-wrapper socialscore-subnav" aria-label="' . esc_attr__( 'Reports', 'socialscore' ) . '">';
		foreach ( self::tabs() as $key => $label ) {
			$url   = add_query_arg(
				array(
					'page' => self::SLUG,
					'tab'  => $key,
				),
				admin_url( 'admin.php' )
			);
			$html .= '<a class="nav-tab' . ( $key === $current ? ' nav-tab-active' : '' ) . '" href="' . esc_url( $url ) . '"' . ( $key === $current ? ' aria-current="page"' : '' ) . '>' . esc_html( $label ) . '</a>';
		}
		return $html . '</nav>';
	}

	/**
	 * The Actions or the Transaction summary of the store for a period, from the API or from the five-minute cache.
	 *
	 * @param  string $tab    actions or transactions.
	 * @param  string $period One of PERIODS.
	 * @return array|\WP_Error The summary, or an error whose code is the API's `detail` (or `http_<status>`).
	 */
	public static function fetch_summary( $tab, $period ) {
		$tab    = 'actions' === $tab ? 'actions' : 'transactions';
		$key    = 'socialscore_summary_' . md5( Connection::store_id() . '|' . $tab . '|' . $period );
		$cached = get_transient( $key );
		if ( is_array( $cached ) ) {
			return $cached;
		}
		$response = ( new Api_Client() )->request(
			'GET',
			'/api/v2/stores/' . rawurlencode( (string) Connection::store_id() ) . '/' . $tab . '/summary',
			null,
			array(),
			array( 'period' => $period )
		);
		if ( is_wp_error( $response ) ) {
			return $response;
		}
		if ( 200 !== $response['status'] || ! is_array( $response['data'] ) ) {
			$code = Sync::error_code( $response );
			return new \WP_Error( '' !== $code ? $code : 'http_' . $response['status'] );
		}
		set_transient( $key, $response['data'], self::CACHE_TTL );
		return $response['data'];
	}

	/**
	 * A two-column table of label and value rows. Both are escaped here.
	 *
	 * @param  string                 $heading Heading of the first column.
	 * @param  array<int,array>       $rows    Rows of [label, value].
	 * @return string
	 */
	private static function pairs_html( $heading, array $rows ) {
		$html = '<table class="widefat striped"><thead><tr><th>' . esc_html( $heading ) . '</th><th>' . esc_html__( 'Now', 'socialscore' ) . '</th></tr></thead><tbody>';
		foreach ( $rows as $row ) {
			$html .= '<tr><td>' . esc_html( (string) $row[0] ) . '</td><td>' . esc_html( (string) $row[1] ) . '</td></tr>';
		}
		return $html . '</tbody></table>';
	}

	/**
	 * A whole number out of a field of the answer, zero when it is missing.
	 *
	 * @param  mixed  $block Array the field is in.
	 * @param  string $key   Field.
	 * @return string
	 */
	private static function field_num( $block, $key ) {
		return self::num( is_array( $block ) && isset( $block[ $key ] ) && is_numeric( $block[ $key ] ) ? (float) $block[ $key ] : 0 );
	}

	/**
	 * The numbers of the Actions summary: alerts, custom signals and popups.
	 *
	 * @param  array $data Answer of `actions/summary`.
	 * @return string
	 */
	public static function actions_html( array $data ) {
		$alerts  = is_array( $data['alerts'] ?? null ) ? $data['alerts'] : array();
		$signals = is_array( $data['custom_signals'] ?? null ) ? $data['custom_signals'] : array();
		$popups  = is_array( $data['popups'] ?? null ) ? $data['popups'] : array();
		$rate    = isset( $popups['conversion'] ) && is_numeric( $popups['conversion'] ) ? number_format( (float) $popups['conversion'] * 100, 1, '.', '' ) . '%' : '–';
		$html    = '<div class="socialscore-columns"><section class="socialscore-card"><h2>' . esc_html__( 'Alerts', 'socialscore' ) . '</h2>';
		$rows    = array(
			array( __( 'Active alerts', 'socialscore' ), self::field_num( $alerts, 'active' ) ),
			array( __( 'Times an alert fired', 'socialscore' ), self::field_num( $alerts, 'firings' ) ),
		);
		foreach ( is_array( $alerts['by_trigger'] ?? null ) ? $alerts['by_trigger'] : array() as $row ) {
			if ( is_array( $row ) && isset( $row['trigger'] ) && is_string( $row['trigger'] ) ) {
				$rows[] = array( str_replace( '_', ' ', $row['trigger'] ), self::field_num( $row, 'firings' ) );
			}
		}
		$html .= self::pairs_html( __( 'Alerts', 'socialscore' ), $rows ) . '</section>';
		$html .= '<section class="socialscore-card"><h2>' . esc_html__( 'Custom signals', 'socialscore' ) . '</h2>' . self::pairs_html(
			__( 'Custom signals', 'socialscore' ),
			array(
				array( __( 'Active signals', 'socialscore' ), self::field_num( $signals, 'active' ) ),
				array( __( 'People who matched', 'socialscore' ), self::field_num( $signals, 'matched_people' ) ),
			)
		) . '</section>';
		$html .= '<section class="socialscore-card"><h2>' . esc_html__( 'Popups', 'socialscore' ) . '</h2>' . self::pairs_html(
			__( 'Popups', 'socialscore' ),
			array(
				array( __( 'Active popups', 'socialscore' ), self::field_num( $popups, 'active' ) ),
				array( __( 'Shown', 'socialscore' ), self::field_num( $popups, 'shown' ) ),
				array( __( 'Offers used', 'socialscore' ), self::field_num( $popups, 'redeemed' ) ),
				array( __( 'Asked not to see offers', 'socialscore' ), self::field_num( $popups, 'opted_out' ) ),
				array( __( 'Share who used the offer', 'socialscore' ), $rate ),
			)
		) . '</section></div>';
		return $html;
	}

	/**
	 * The numbers of the Transaction summary: checks, what was charged, where checks came from and the warnings.
	 *
	 * @param  array $data Answer of `transactions/summary`.
	 * @return string
	 */
	public static function transactions_html( array $data ) {
		$warnings = is_array( $data['warnings'] ?? null ) ? $data['warnings'] : array();
		$rows     = array( array( __( 'Checks run', 'socialscore' ), self::num( isset( $data['checks'] ) && is_numeric( $data['checks'] ) ? (float) $data['checks'] : 0 ) ) );
		$charged  = array();
		foreach ( is_array( $data['charged'] ?? null ) ? $data['charged'] : array() as $currency => $amount ) {
			if ( is_string( $currency ) && 1 === preg_match( '/^[A-Za-z]{2,6}$/D', $currency ) && is_numeric( $amount ) ) {
				$charged[] = strtoupper( $currency ) . ' ' . number_format( (float) $amount, 2, '.', ' ' );
			}
		}
		$rows[] = array( __( 'Charged', 'socialscore' ), $charged ? implode( ', ', $charged ) : '–' );
		$rows[] = array( __( 'Warnings still open', 'socialscore' ), self::field_num( $warnings, 'open' ) );
		$rows[] = array( __( 'Warnings reviewed', 'socialscore' ), self::field_num( $warnings, 'reviewed' ) );
		$html   = '<div class="socialscore-columns"><section class="socialscore-card"><h2>' . esc_html__( 'Checks and warnings', 'socialscore' ) . '</h2>' . self::pairs_html( __( 'Transactions', 'socialscore' ), $rows ) . '</section>';
		$source = array();
		foreach ( is_array( $data['by_source'] ?? null ) ? $data['by_source'] : array() as $row ) {
			if ( is_array( $row ) && isset( $row['source'] ) && is_string( $row['source'] ) ) {
				$source[] = array( str_replace( '_', ' ', $row['source'] ), self::field_num( $row, 'checks' ) );
			}
		}
		$html .= '<section class="socialscore-card"><h2>' . esc_html__( 'Where the checks came from', 'socialscore' ) . '</h2>' . ( $source ? self::pairs_html( __( 'Source', 'socialscore' ), $source ) : '<p>' . esc_html__( 'No checks were run in this period.', 'socialscore' ) . '</p>' ) . '</section></div>';
		return $html;
	}

	/**
	 * A tab that shows a summary from the API, with a link to the full view in the SocialScore app.
	 *
	 * @param  string $tab    actions or transactions.
	 * @param  string $period One of PERIODS.
	 * @return void
	 */
	public static function render_summary_tab( $tab, $period ) {
		self::render_period_form( $tab, $period );
		$data = self::fetch_summary( $tab, $period );
		$path = 'actions' === $tab ? 'actions/summary' : 'transactions/summary';
		if ( is_wp_error( $data ) ) {
			echo '<div class="notice notice-error inline"><p>' . esc_html( self::error_text( $data ) ) . '</p></div>';
		} else {
			echo wp_kses_post( 'actions' === $tab ? self::actions_html( $data ) : self::transactions_html( $data ) );
		}
		echo '<p><a class="button" href="' . esc_url( Config::app_url( $path ) ) . '" target="_blank" rel="noopener">' . esc_html__( 'Open in SocialScore', 'socialscore' ) . ' <span class="screen-reader-text">' . esc_html__( '(opens in a new tab)', 'socialscore' ) . '</span></a></p>';
	}

	/**
	 * The period chooser of a tab.
	 *
	 * @param  string $tab    Tab key.
	 * @param  string $period One of PERIODS.
	 * @return void
	 */
	private static function render_period_form( $tab, $period ) {
		echo '<form method="get" class="socialscore-period"><input type="hidden" name="page" value="' . esc_attr( self::SLUG ) . '" /><input type="hidden" name="tab" value="' . esc_attr( $tab ) . '" /><label>' . esc_html__( 'Period', 'socialscore' ) . ' <select name="period">';
		foreach ( self::PERIODS as $p ) {
			echo '<option value="' . esc_attr( $p ) . '"' . ( $p === $period ? ' selected="selected"' : '' ) . '>' . esc_html( ucfirst( str_replace( '_', ' ', $p ) ) ) . '</option>';
		}
		echo '</select></label> <button type="submit" class="button">' . esc_html__( 'Show', 'socialscore' ) . '</button></form>';
	}

	/**
	 * The Agentic commerce tab: how much of the traffic is people, bots and AI agents.
	 *
	 * @param  string $period One of PERIODS.
	 * @return void
	 */
	private static function render_agentic( $period ) {
		self::render_period_form( 'agentic', $period );

		$by_class = self::fetch( $period, 'class' );
		if ( is_wp_error( $by_class ) ) {
			echo '<div class="notice notice-error inline"><p>' . esc_html( self::error_text( $by_class ) ) . '</p></div>';
		} else {
			echo '<div class="socialscore-columns"><section class="socialscore-card"><h2>' . esc_html__( 'Traffic', 'socialscore' ) . '</h2>' . wp_kses_post( self::totals_html( $by_class ) ) . '</section>';
			echo '<section class="socialscore-card"><h2>' . esc_html__( 'By kind of visitor', 'socialscore' ) . '</h2>' . wp_kses_post( self::series_html( $by_class, __( 'Kind', 'socialscore' ), self::class_labels() ) ) . '</section></div>';
			$by_channel = self::fetch( $period, 'channel' );
			if ( ! is_wp_error( $by_channel ) ) {
				echo '<section class="socialscore-card"><h2>' . esc_html__( 'By channel', 'socialscore' ) . '</h2>' . wp_kses_post( self::series_html( $by_channel, __( 'Channel', 'socialscore' ) ) ) . '</section>';
			}
		}

		echo '<section class="socialscore-card"><h2>' . esc_html__( 'Bad bots', 'socialscore' ) . '</h2>';
		echo wp_kses( self::bad_bots_html( $by_class ), self::bad_bots_allowed_html() );
		echo '<p><a href="' . esc_url( admin_url( 'admin.php?page=' . Settings_Page::SLUG ) ) . '">' . esc_html__( 'Choose what to do with a bad bot in Settings', 'socialscore' ) . '</a></p></section>';

		echo '<section class="socialscore-card"><h2>' . esc_html__( 'Warnings', 'socialscore' ) . '</h2>' . wp_kses_post( self::warnings_html() ) . '</section>';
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
		echo '<div class="wrap socialscore-admin-wrap"><h1>' . esc_html__( 'Reports', 'socialscore' ) . '</h1>';
		if ( ! Connection::is_connected() ) {
			echo '<p><a href="' . esc_url( admin_url( 'admin.php?page=' . Config::MENU_SLUG ) ) . '">' . esc_html__( 'Connect SocialScore to see the reports.', 'socialscore' ) . '</a></p></div>';
			return;
		}
		// phpcs:disable WordPress.Security.NonceVerification.Recommended -- Read-only display of a period and a tab.
		$period = self::period( isset( $_GET['period'] ) ? sanitize_key( wp_unslash( $_GET['period'] ) ) : '' );
		$tab    = self::tab( isset( $_GET['tab'] ) ? sanitize_key( wp_unslash( $_GET['tab'] ) ) : '' );
		// phpcs:enable WordPress.Security.NonceVerification.Recommended
		echo wp_kses_post( self::nav_html( $tab ) );

		if ( 'agentic' === $tab ) {
			self::render_agentic( $period );
		} else {
			self::render_summary_tab( $tab, $period );
		}
		echo '</div>';
	}
}
