<?php
// Tiny stand-in for the SocialScore public API v2. Logs each request to /shared/api.log (one JSON per line).
$path    = parse_url( $_SERVER['REQUEST_URI'], PHP_URL_PATH );
$body    = file_get_contents( 'php://input' );
$headers = array_change_key_case( function_exists( 'getallheaders' ) ? getallheaders() : array(), CASE_LOWER );
file_put_contents(
	'/shared/api.log',
	json_encode(
		array(
			'method' => $_SERVER['REQUEST_METHOD'],
			'path'   => $path,
			'key'    => $headers['x-api-key'] ?? null,
			'idem'   => $headers['idempotency-key'] ?? null,
			'body'   => json_decode( $body, true ),
		)
	) . "\n",
	FILE_APPEND
);
header( 'Content-Type: application/json' );
$json = json_decode( $body, true );
if ( false !== strpos( $path, '/stores/st_gone/' ) ) {
	// A store that was uninstalled on the SocialScore side.
	http_response_code( 401 );
	echo json_encode( array( 'detail' => 'Invalid API key' ) );
} elseif ( preg_match( '#/stores/token$#', $path ) ) {
	echo json_encode(
		array(
			'store_id' => 'st_1',
			'api_key'  => 'sk_mock_secret',
		)
	);
} elseif ( preg_match( '#/(customers|orders):batch$#', $path, $m ) ) {
	$ids = array();
	foreach ( (array) ( $json[ $m[1] ] ?? array() ) as $i => $row ) {
		$ids[] = array(
			'external_id' => $row['external_id'],
			'id'          => 9000 + (int) $row['external_id'],
		);
	}
	echo json_encode(
		array(
			'created'  => count( $ids ),
			'updated'  => 0,
			'rejected' => array(),
			'ids'      => $ids,
		)
	);
} elseif ( preg_match( '#/customers/([^/]+)/export$#', $path, $m ) ) {
	echo json_encode(
		array(
			'store_id' => 1,
			'customer' => array(
				'external_id'  => $m[1],
				'email'        => 'new@example.test',
				'orders_count' => 1,
			),
			'orders'   => array(),
			'profile'  => null,
		)
	);
} elseif ( 'DELETE' === $_SERVER['REQUEST_METHOD'] && preg_match( '#/customers/([^/]+)$#', $path, $m ) ) {
	echo json_encode(
		array(
			'store_id'           => 1,
			'external_id'        => $m[1],
			'customers_redacted' => 1,
			'orders_redacted'    => 1,
			'profile_erased'     => true,
		)
	);
} elseif ( preg_match( '#/checks$#', $path ) ) {
	echo json_encode(
		array(
			'profile' => new stdClass(),
			'labels'  => array( 'review_before_shipping' ),
		)
	);
} elseif ( preg_match( '#/stores/[^/]+/pixel$#', $path ) ) {
	// The Pixel switch: a flag file stands in for the stored state.
	if ( 'PATCH' === $_SERVER['REQUEST_METHOD'] ) {
		if ( ! empty( $json['enabled'] ) ) {
			@unlink( '/shared/pixel-off' );
		} else {
			touch( '/shared/pixel-off' );
		}
		if ( isset( $json['bot_mode'] ) ) {
			file_put_contents( '/shared/bot-mode', $json['bot_mode'] );
		}
	}
	// The bad-bot mode is the store's setting at SocialScore: a flag file stands in for it (flag when nothing is set).
	echo json_encode(
		array(
			'enabled'     => ! file_exists( '/shared/pixel-off' ),
			'site_id'     => 'ps_abcdefghijklmnop',
			'snippet_url' => 'https://pixel.socialscore.io/v1/p.js',
			'domains'     => array(),
			'bot_mode'    => file_exists( '/shared/bot-mode' ) ? trim( file_get_contents( '/shared/bot-mode' ) ) : 'flag',
		)
	);
} elseif ( preg_match( '#/stores/[^/]+/actions/summary$#', $path ) ) {
	echo json_encode(
		array(
			'alerts'         => array(
				'active'     => 3,
				'firings'    => 12,
				'by_trigger' => array( array( 'trigger' => 'risk_fraud_score', 'firings' => 7 ) ),
			),
			'custom_signals' => array( 'active' => 2, 'matched_people' => 40 ),
			'popups'         => array( 'active' => 1, 'shown' => 300, 'redeemed' => 15, 'opted_out' => 4, 'conversion' => 0.05 ),
		)
	);
} elseif ( preg_match( '#/stores/[^/]+/transactions/summary$#', $path ) ) {
	echo json_encode(
		array(
			'checks'    => 88,
			'charged'   => array( 'EUR' => 12.5 ),
			'by_source' => array( array( 'source' => 'woocommerce_plugin', 'checks' => 60 ) ),
			'warnings'  => array( 'open' => 6, 'reviewed' => 9 ),
		)
	);
} elseif ( preg_match( '#/stores/[^/]+/popups/decide$#', $path ) ) {
	// An offer for any shopper with a cart token while the flag file exists.
	if ( file_exists( '/shared/popup-on' ) && ! empty( $json['cart_token'] ) ) {
		echo json_encode(
			array(
				'show'  => true,
				'popup' => array(
					'id'              => 'pp_smoke',
					'title'           => 'Smoke offer',
					'body'            => 'Ten percent off, just for you.',
					'code'            => 'SMOKE10',
					'disclosure_text' => 'This offer is personal to you.',
					'opt_out_url'     => 'https://api.socialscore.io/optout/smoke',
				),
			)
		);
	} else {
		echo json_encode( array( 'show' => false ) );
	}
} elseif ( preg_match( '#/stores/[^/]+/popups/[^/]+/events$#', $path ) ) {
	echo json_encode( array( 'ok' => true ) );
} elseif ( preg_match( '#/stores/[^/]+/pixel/report$#', $path ) ) {
	echo json_encode(
		array(
			'group_by' => 'class',
			'range'    => array(
				'from' => '2026-10-14',
				'to'   => '2026-11-12',
			),
			'totals'   => array(
				'sessions'       => 120,
				'humans'         => 90,
				'pages'          => 400,
				'duration_s_sum' => 0,
				'view_item'      => 50,
				'add_to_cart'    => 8,
				'begin_checkout' => 4,
				'purchase'       => 2,
				'login'          => 1,
				'orders'         => 2,
				'revenue'        => array( 'EUR' => 55.5 ),
			),
			'series'   => array(
				array(
					'key'      => 'human',
					'sessions' => 90,
					'orders'   => 2,
				),
				array(
					'key'      => 'bad_bot',
					'sessions' => 30,
					'orders'   => 0,
				),
			),
		)
	);
} elseif ( preg_match( '#/stores/[^/]+/orders/(\d+)/session$#', $path, $m ) ) {
	// The class the Pixel gave the visit of an order: a flag file per order id, else no visit yet.
	if ( file_exists( '/shared/session-class-' . $m[1] ) ) {
		echo json_encode(
			array(
				'class'        => trim( file_get_contents( '/shared/session-class-' . $m[1] ) ),
				'signals'      => array( 'webdriver' ),
				'device_farm'  => false,
				'last_seen_at' => '2026-11-13T10:00:00Z',
				'pages'        => 3,
			)
		);
	} else {
		http_response_code( 404 );
		echo json_encode( array( 'detail' => 'session_not_found' ) );
	}
} elseif ( preg_match( '#/settings$#', $path ) ) {
	echo json_encode(
		array(
			'status'   => 'active',
			'settings' => array(
				'order_any_customer' => true,
				'manual_only'        => false,
			),
		)
	);
} elseif ( 'DELETE' === $_SERVER['REQUEST_METHOD'] ) {
	http_response_code( 204 );
} else {
	http_response_code( 404 );
	echo json_encode( array( 'detail' => array( 'code' => 'not_found' ) ) );
}
