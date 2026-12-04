import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import '@testing-library/jest-dom';
import { OrderBox } from '../../src/js/order-box';
import { profileWire, routedHost, SESSION } from './helpers';

const ORDER = '/api/v2/stores/42/orders/1001';

function box( host: ReturnType< typeof routedHost >, profileUrl: string | undefined = 'https://shop.test/wp-admin/user-edit.php?user_id=12' ) {
	return render( <OrderBox host={ host } storeId="42" kind="order" externalId="1001" profileUrl={ profileUrl } /> );
}

describe( 'order box before a check', () => {
	it( 'shows what the Pixel saw and one button, Explore full profile', async () => {
		const host = routedHost( { [ `GET ${ ORDER }/session` ]: { body: SESSION } } );
		box( host );
		expect( await screen.findByText( 'Human' ) ).toBeInTheDocument();
		const text = document.querySelector( 'dl' )!.textContent ?? '';
		expect( text ).toContain( 'Pages read7' );
		expect( text ).toContain( 'Last seen' );
		expect( text ).toContain( 'Came fromOrganic search' );
		expect( text ).toContain( 'Device typeMobile' );
		expect( text ).toContain( 'Page session7 pages, 2 min 5 s' );
		expect( screen.getByRole( 'button', { name: 'Explore full profile' } ) ).toBeInTheDocument();
	} );

	it( 'has no Check button, no progress bar and no signal chips', async () => {
		const host = routedHost( { [ `GET ${ ORDER }/session` ]: { body: SESSION } } );
		const { container } = box( host );
		await screen.findByText( 'Human' );
		expect( screen.queryByRole( 'button', { name: /^check$/i } ) ).toBeNull();
		expect( screen.queryByRole( 'progressbar' ) ).toBeNull();
		expect( container.querySelector( '.ss-status-chip' ) ).toBeNull();
		expect( screen.queryByText( 'See full profile' ) ).toBeNull();
	} );

	it( 'says so when the Pixel saw no visit and still offers the profile', async () => {
		const host = routedHost( {} );
		box( host );
		expect( await screen.findByText( 'The Pixel saw no visit for this record.' ) ).toBeInTheDocument();
		expect( screen.getByRole( 'button', { name: 'Explore full profile' } ) ).toBeInTheDocument();
	} );

	it( 'marks a bad bot as a bad bot', async () => {
		const host = routedHost( { [ `GET ${ ORDER }/session` ]: { body: { ...SESSION, class: 'bad_bot' } } } );
		box( host );
		expect( await screen.findByText( 'Bad bot' ) ).toBeInTheDocument();
	} );

	it( 'leaves out what an older API does not send', async () => {
		const { channel, device_type, duration_s, ...old } = SESSION;
		void channel;
		void device_type;
		void duration_s;
		const host = routedHost( { [ `GET ${ ORDER }/session` ]: { body: old } } );
		box( host );
		await screen.findByText( 'Human' );
		expect( screen.queryByText( 'Came from' ) ).toBeNull();
		expect( screen.queryByText( 'Device type' ) ).toBeNull();
		expect( document.querySelector( 'dl' )!.textContent ).toContain( 'Page session7 pages' );
	} );

	it( 'asks for the stored profile and the visit on load, both free', async () => {
		const host = routedHost( {} );
		box( host );
		await screen.findByRole( 'button', { name: 'Explore full profile' } );
		expect( host.calls().sort() ).toEqual( [ `GET ${ ORDER }/profile`, `GET ${ ORDER }/session` ].sort() );
	} );
} );

describe( 'order box after a check', () => {
	it( 'loads the stored profile on page load and shows the five signals as status chips', async () => {
		const host = routedHost( {
			[ `GET ${ ORDER }/session` ]: { body: SESSION },
			[ `GET ${ ORDER }/profile` ]: { body: profileWire() },
		} );
		const { container } = box( host );
		const chips = await waitFor( () => {
			const found = container.querySelectorAll( '.ss-status-chip' );
			expect( found.length ).toBe( 5 );
			return Array.from( found ) as HTMLElement[];
		} );
		const labels = chips.map( ( chip ) => chip.querySelector( '.ss-status-chip-label' )!.textContent );
		expect( labels ).toEqual( [ 'Digital presence', 'Email quality', 'Phone quality', 'Fraud risk', 'Business buyer' ] );
		// Colour, icon and number: 82 is OK, 55 is a Warning, 20 is Stop; low fraud risk is OK.
		expect( chips[ 0 ] ).toHaveClass( 'ss-status-chip--ok' );
		expect( chips[ 0 ].querySelector( '.ss-status-chip-value' )!.textContent ).toBe( '82' );
		expect( chips[ 1 ] ).toHaveClass( 'ss-status-chip--warning' );
		expect( chips[ 1 ].querySelector( '.ss-status-chip-value' )!.textContent ).toBe( '55' );
		expect( chips[ 2 ] ).toHaveClass( 'ss-status-chip--stop' );
		expect( chips[ 3 ] ).toHaveClass( 'ss-status-chip--ok' );
		expect( chips[ 3 ].querySelector( '.ss-status-chip-value' )!.textContent ).toBe( 'Low' );
		expect( chips[ 4 ].querySelector( '.ss-status-chip-value' )!.textContent ).toBe( 'Business email' );
		chips.forEach( ( chip ) => expect( within( chip ).getByRole( 'img' ) ).toBeInTheDocument() );
	} );

	it( 'has no progress bar, no Check button and no Explore button', async () => {
		const host = routedHost( { [ `GET ${ ORDER }/profile` ]: { body: profileWire() } } );
		box( host );
		await screen.findByText( 'Digital presence' );
		expect( screen.queryByRole( 'progressbar' ) ).toBeNull();
		expect( screen.queryByRole( 'button', { name: /^check$/i } ) ).toBeNull();
		expect( screen.queryByRole( 'button', { name: 'Explore full profile' } ) ).toBeNull();
	} );

	it( 'links See full profile to the WordPress customer when the shop has one', async () => {
		const host = routedHost( { [ `GET ${ ORDER }/profile` ]: { body: profileWire() } } );
		box( host, 'https://shop.test/wp-admin/user-edit.php?user_id=12' );
		const link = await screen.findByRole( 'link', { name: 'See full profile' } );
		expect( link ).toHaveAttribute( 'href', 'https://shop.test/wp-admin/user-edit.php?user_id=12' );
	} );

	it( 'links See full profile for a guest to the app by the profile_id of the profile', async () => {
		const host = routedHost( { [ `GET ${ ORDER }/profile` ]: { body: profileWire( { subject: { country: 'BG', storage: 'stored', profile_id: 4711 } } ) } } );
		render( <OrderBox host={ host } storeId="42" kind="order" externalId="1001" profileUrl="" appProfileBase="https://app.socialscore.io/processed-users/" /> );
		expect( await screen.findByRole( 'link', { name: 'See full profile' } ) ).toHaveAttribute( 'href', 'https://app.socialscore.io/processed-users/4711' );
	} );

	it( 'shows no See full profile for a guest when the profile has no profile_id', async () => {
		const host = routedHost( { [ `GET ${ ORDER }/profile` ]: { body: profileWire() } } );
		render( <OrderBox host={ host } storeId="42" kind="order" externalId="1001" profileUrl="" appProfileBase="https://app.socialscore.io/processed-users/" /> );
		await screen.findByText( 'Digital presence' );
		expect( screen.queryByText( 'See full profile' ) ).toBeNull();
	} );

	it( 'opens the profile view of the plugin when no address is given', async () => {
		const host = routedHost( { [ `GET ${ ORDER }/profile` ]: { body: profileWire() } } );
		box( host, '' );
		fireEvent.click( await screen.findByRole( 'button', { name: 'See full profile' } ) );
		expect( host.navigate ).toHaveBeenCalledWith( 'profile/order/1001' );
	} );

	it( 'shows a high fraud risk as Stop, derived from the old level when the API sends no band', async () => {
		const body = profileWire();
		( body.categories.health_signals.fields as Record< string, unknown > ).fraud_risk = undefined;
		( body.categories.health_signals.fields as Record< string, unknown > ).fraud_score = { value: 91, masked: false, value_level: 'strong' };
		const host = routedHost( { [ `GET ${ ORDER }/profile` ]: { body } } );
		const { container } = box( host );
		await screen.findByText( 'Fraud risk' );
		const chip = Array.from( container.querySelectorAll( '.ss-status-chip' ) ).find( ( c ) => c.textContent?.includes( 'Fraud risk' ) )!;
		expect( chip ).toHaveClass( 'ss-status-chip--stop' );
		expect( chip.textContent ).toContain( 'High' );
	} );

	it( 'says a masked value is hidden instead of showing a number', async () => {
		const body = profileWire();
		( body.categories.health_signals.fields as Record< string, unknown > ).email_score = { masked: true };
		const host = routedHost( { [ `GET ${ ORDER }/profile` ]: { body } } );
		box( host );
		expect( await screen.findByText( 'Hidden for your role' ) ).toBeInTheDocument();
	} );
} );

describe( 'Explore full profile', () => {
	it( 'runs the check once with an idempotency key, then shows the signals and the link', async () => {
		let checkInit: RequestInit | undefined;
		const host = routedHost( {
			[ `GET ${ ORDER }/session` ]: { body: SESSION },
			'POST /api/v2/stores/42/checks': ( init ) => {
				checkInit = init;
				return { body: { store_id: 42, customer_external_id: 'g', charged: true, labels: [], profile: profileWire() } };
			},
		} );
		const { container } = box( host );
		fireEvent.click( await screen.findByRole( 'button', { name: 'Explore full profile' } ) );
		await screen.findByRole( 'link', { name: 'See full profile' } );
		expect( JSON.parse( String( checkInit!.body ) ) ).toEqual( { order_external_id: '1001' } );
		expect( ( checkInit!.headers as Record< string, string > )[ 'Idempotency-Key' ] ).toBeTruthy();
		expect( container.querySelectorAll( '.ss-status-chip' ).length ).toBe( 5 );
		expect( screen.queryByRole( 'button', { name: 'Explore full profile' } ) ).toBeNull();
		expect( host.calls().filter( ( c ) => c.startsWith( 'POST' ) ) ).toHaveLength( 1 );
	} );

	it( 'shows the plan message on 402 and keeps the button', async () => {
		const host = routedHost( { 'POST /api/v2/stores/42/checks': { status: 402, body: { detail: { code: 'plan_required' } } } } );
		box( host );
		fireEvent.click( await screen.findByRole( 'button', { name: 'Explore full profile' } ) );
		expect( await screen.findByRole( 'alert' ) ).toHaveTextContent( /paid SocialScore plan/i );
		expect( screen.getByRole( 'button', { name: 'Explore full profile' } ) ).toBeInTheDocument();
	} );

	it( 'reads the stored profile when the check came back without one', async () => {
		let stored = false;
		const host = routedHost( {
			'POST /api/v2/stores/42/checks': () => {
				stored = true;
				return { body: { store_id: 42, customer_external_id: 'g', charged: false, labels: [], replay_without_profile: true } };
			},
			[ `GET ${ ORDER }/profile` ]: () => ( stored ? { body: profileWire() } : { status: 404, body: {} } ),
		} );
		box( host );
		fireEvent.click( await screen.findByRole( 'button', { name: 'Explore full profile' } ) );
		expect( await screen.findByText( 'Digital presence' ) ).toBeInTheDocument();
	} );
} );

describe( 'customer box', () => {
	it( 'reads the customer routes', async () => {
		const host = routedHost( { '/x': {} } );
		render( <OrderBox host={ host } storeId="42" kind="customer" externalId="guest-abc" /> );
		await screen.findByRole( 'button', { name: 'Explore full profile' } );
		expect( host.calls().sort() ).toEqual( [ 'GET /api/v2/stores/42/customers/guest-abc/profile', 'GET /api/v2/stores/42/customers/guest-abc/session' ].sort() );
	} );
} );
