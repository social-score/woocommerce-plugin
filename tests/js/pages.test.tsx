import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import '@testing-library/jest-dom';
import { App, parseScreen } from '../../src/js/app';
import { createHost } from '../../src/js/host';
import { profileWire, routedHost } from './helpers';

const STORE = '/api/v2/stores/42';

const MANAGER = {
	period: 'last_30_days',
	traffic: { state: 'no_pixel', reason: 'pixel_not_enabled' },
	orders: { state: 'no_pixel', reason: 'pixel_not_enabled' },
	audience: { state: 'locked', reason: 'plan_required' },
	advertising: { state: 'locked', reason: 'plan_required' },
	store: { verified_customers: 12, verified_orders: 9, business_buyers: 5, risky_orders: 6 },
};

function customers( over: Record< string, unknown > = {} ) {
	return {
		items: [
			{
				external_id: '12',
				name: 'Ana Ivanova',
				health: { email: 'strong', phone: 'medium', fraud_level: 'weak', digital_presence: 'strong' },
				fraud_risk: 'low',
				main_segment: { id: 3, name: 'Gift buyers', share: 0.64 },
				labels: [ 'possible_business_buyer' ],
			},
			{
				external_id: 'guest-abc',
				health: { fraud_level: 'strong' },
				labels: [],
			},
		],
		total: 2,
		segments: [
			{ id: 3, name: 'Gift buyers', people: 40 },
			{ id: 4, name: 'Night owls', people: 11 },
		],
		...over,
	};
}

const ROUTES = {
	[ `GET ${ STORE }/customers?checked=true&page=1&page_size=20` ]: { body: customers() },
};

describe( 'screens of the menu', () => {
	it( 'maps the tab of the page to its screen and falls back to the dashboard', () => {
		expect( [ 'dashboard', 'traffic', 'orders', 'audience', 'checks', 'verify', 'settings' ].map( parseScreen ) ).toEqual( [ 'dashboard', 'traffic', 'orders', 'audience', 'checks', 'verify', 'settings' ] );
		expect( parseScreen( undefined ) ).toBe( 'dashboard' );
		expect( parseScreen( 'nonsense' ) ).toBe( 'dashboard' );
	} );

	it( 'Dashboard mounts the manager dashboard and reads the store key data of C5, with the four store numbers', async () => {
		const host = routedHost( { [ `GET ${ STORE }/manager?period=last_30_days` ]: { body: MANAGER } } );
		render( <App host={ host } storeId="42" screen="dashboard" /> );
		expect( await screen.findByText( 'Verified customers' ) ).toBeInTheDocument();
		expect( screen.getByText( 'Verified orders' ) ).toBeInTheDocument();
		expect( screen.getByText( 'Business buyers' ) ).toBeInTheDocument();
		expect( screen.getByText( 'Risky orders' ) ).toBeInTheDocument();
		expect( screen.getByText( '12' ) ).toBeInTheDocument();
		expect( host.calls() ).toContain( `GET ${ STORE }/manager?period=last_30_days` );
	} );

	it( 'Traffic reads the same endpoint and shows no store numbers', async () => {
		const host = routedHost( { [ `GET ${ STORE }/manager?period=last_30_days` ]: { body: MANAGER } } );
		render( <App host={ host } storeId="42" screen="traffic" /> );
		await waitFor( () => expect( host.calls() ).toContain( `GET ${ STORE }/manager?period=last_30_days` ) );
		await screen.findByText( 'Turn on the Pixel for your site to see this.' );
		expect( screen.queryByText( 'Verified customers' ) ).toBeNull();
	} );

	it( 'Orders reads the orders of the pixel (C3)', async () => {
		const host = routedHost( {} );
		render( <App host={ host } storeId="42" screen="orders" /> );
		await waitFor( () => expect( host.calls().some( ( c ) => c.startsWith( `GET ${ STORE }/pixel/orders?period=` ) ) ).toBe( true ) );
	} );

	it( 'Audience shows the audience block of C5/C6 and lists the segments read-only with their count', async () => {
		const host = routedHost( {
			'GET /api/v2/segments': { body: { items: [ { id: 3, name: 'Gift buyers', size_band: '5-49' }, { id: 4, name: 'Night owls' } ] } },
		} );
		render( <App host={ host } storeId="42" screen="audience" /> );
		expect( await screen.findByText( ': 2 segments (read-only list)' ) ).toBeInTheDocument();
		expect( await screen.findByText( 'Gift buyers' ) ).toBeInTheDocument();
		await waitFor( () => expect( host.calls() ).toContain( `GET ${ STORE }/manager?period=last_30_days` ) );
		expect( screen.queryByRole( 'button', { name: /delete|add|new segment/i } ) ).toBeNull();
	} );

	it( 'Verify lists the risky orders to look at and opens a profile in place', async () => {
		const host = routedHost( {
			[ `GET ${ STORE }/overview` ]: { body: { checked_customers: 5, checked_orders: 6, business_buyers: 5, risky_orders: [ { external_id: '1001', placed_at: '2026-12-01T10:00:00Z', total: 50, currency: 'EUR', labels: [ 'review_before_shipping' ] } ] } },
			[ `GET ${ STORE }/orders/1001/profile` ]: { body: profileWire() },
		} );
		render( <App host={ host } storeId="42" screen="verify" /> );
		fireEvent.click( await screen.findByRole( 'button', { name: 'View profile of order 1001' } ) );
		await waitFor( () => expect( host.calls() ).toContain( `GET ${ STORE }/orders/1001/profile` ) );
		expect( await screen.findByRole( 'button', { name: /back/i } ) ).toBeInTheDocument();
	} );

	it( 'a profile from the link opens first and Back returns to the screen', async () => {
		const host = routedHost( { [ `GET ${ STORE }/customers/12/profile` ]: { body: profileWire() }, ...ROUTES } );
		render( <App host={ host } storeId="42" screen="checks" initialProfile={ { kind: 'customer', externalId: '12' } } /> );
		fireEvent.click( await screen.findByRole( 'button', { name: /back/i } ) );
		expect( await screen.findByText( 'Gift buyers 64%' ) ).toBeInTheDocument();
	} );
} );

describe( 'Checks table', () => {
	it( 'has the columns of W1.2 in order, with a segment column', async () => {
		const host = routedHost( ROUTES );
		render( <App host={ host } storeId="42" screen="checks" /> );
		await screen.findByText( 'Ana Ivanova' );
		const headers = screen.getAllByRole( 'columnheader' ).map( ( th ) => th.textContent!.trim() );
		expect( headers ).toEqual( [ 'Customer', 'Email', 'Phone', 'Fraud risk', 'Digital presence', 'Labels', 'Segment' ] );
		expect( headers ).not.toContain( 'Checked' );
	} );

	it( 'shows the name and a photo or initials instead of the long id, and the main segment with its share', async () => {
		const host = routedHost( { [ `GET ${ STORE }/customers?checked=true&page=1&page_size=20` ]: { body: customers( { items: [ { ...customers().items[ 0 ], avatar_url: 'https://cdn.test/a.jpg' }, customers().items[ 1 ] ] } ) } } );
		const { container } = render( <App host={ host } storeId="42" screen="checks" /> );
		const row = ( await screen.findByText( 'Ana Ivanova' ) ).closest( 'tr' )!;
		expect( within( row ).getByText( 'Gift buyers 64%' ) ).toBeInTheDocument();
		expect( row.querySelector( 'img' ) ).toHaveAttribute( 'src', 'https://cdn.test/a.jpg' );
		// A person with no name shows the id, and initials in place of a photo.
		const guest = screen.getByText( 'guest-abc' ).closest( 'tr' )!;
		expect( guest.querySelector( 'img' ) ).toBeNull();
		expect( guest.querySelector( '.ss-pc-avatar-initials' ) ).not.toBeNull();
		expect( within( guest ).getByText( 'None' ) ).toBeInTheDocument();
		expect( container.textContent ).not.toContain( 'undefined' );
	} );

	it( 'shows Fraud risk as Low, Medium or High, green when low', async () => {
		const host = routedHost( ROUTES );
		render( <App host={ host } storeId="42" screen="checks" /> );
		const row = ( await screen.findByText( 'Ana Ivanova' ) ).closest( 'tr' )!;
		const chip = within( row ).getByText( 'Low' ).closest( '.ss-status-chip' )!;
		expect( chip ).toHaveClass( 'ss-status-chip--ok' );
		// No band from an older API: the old level strong means a high risk, shown as Stop.
		const guest = screen.getByText( 'guest-abc' ).closest( 'tr' )!;
		expect( within( guest ).getByText( 'High' ).closest( '.ss-status-chip' ) ).toHaveClass( 'ss-status-chip--stop' );
	} );

	it( 'lists the current segments as information above the table', async () => {
		const host = routedHost( ROUTES );
		const { container } = render( <App host={ host } storeId="42" screen="checks" /> );
		await screen.findByText( 'Ana Ivanova' );
		const info = container.querySelector( '.ss-pc-segments-summary' )!;
		expect( info.textContent ).toContain( '2 segments' );
		expect( info.textContent ).toContain( 'Gift buyers: 40 people' );
		expect( info.compareDocumentPosition( container.querySelector( 'table' )! ) & Node.DOCUMENT_POSITION_FOLLOWING ).toBeTruthy();
	} );

	it( 'opens the profile of a person from the name', async () => {
		const host = routedHost( { ...ROUTES, [ `GET ${ STORE }/customers/12/profile` ]: { body: profileWire() } } );
		render( <App host={ host } storeId="42" screen="checks" /> );
		fireEvent.click( await screen.findByRole( 'button', { name: 'Open profile of 12' } ) );
		await waitFor( () => expect( host.calls() ).toContain( `GET ${ STORE }/customers/12/profile` ) );
	} );
} );

describe( 'Settings screen', () => {
	it( 'has no Disconnect button of its own: that is a PHP form on the Settings page', async () => {
		const host = routedHost( {
			[ `GET ${ STORE }/settings` ]: { body: { status: 'active', settings: { on_new_account: true, every_account: false, order_new_customer: false, order_any_customer: false, manual_only: false } } },
		} );
		render( <App host={ host } storeId="42" screen="settings" /> );
		await waitFor( () => expect( host.calls() ).toContain( `GET ${ STORE }/settings` ) );
		expect( screen.queryByRole( 'button', { name: /disconnect/i } ) ).toBeNull();
	} );
} );

describe( 'the real host', () => {
	it( 'sends the page requests through the proxy with the nonce', async () => {
		const fetchMock = jest.fn().mockResolvedValue( { ok: true, status: 200, headers: { get: () => null }, text: async () => JSON.stringify( MANAGER ) } );
		globalThis.fetch = fetchMock as unknown as typeof fetch;
		const host = createHost( { restUrl: 'https://shop.test/wp-json/socialscore/v1/proxy', nonce: 'n0nce', dashboardUrl: 'https://shop.test/wp-admin/admin.php?page=socialscore-checks' } );
		render( <App host={ host } storeId="42" screen="dashboard" /> );
		await waitFor( () => expect( fetchMock ).toHaveBeenCalled() );
		expect( fetchMock.mock.calls[ 0 ][ 0 ] ).toBe( 'https://shop.test/wp-json/socialscore/v1/proxy/api/v2/stores/42/manager?period=last_30_days' );
		expect( fetchMock.mock.calls[ 0 ][ 1 ].headers[ 'X-WP-Nonce' ] ).toBe( 'n0nce' );
	} );

	it( 'opens a profile on the Checks page when a table outside Checks asks for it', () => {
		const assign = jest.fn();
		Object.defineProperty( window, 'location', { value: { assign }, writable: true } );
		const host = createHost( { restUrl: 'x', nonce: 'n', dashboardUrl: 'https://shop.test/wp-admin/admin.php?page=socialscore-checks' } );
		host.navigate( 'profile/order/9' );
		expect( assign ).toHaveBeenCalledWith( 'https://shop.test/wp-admin/admin.php?page=socialscore-checks&profile=order/9' );
	} );
} );
