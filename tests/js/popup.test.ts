import { setupPopup } from '../../src/js/popup';

function markup( optOutAsLink = true ): HTMLElement {
	document.body.innerHTML = `
		<button id="before">before</button>
		<div id="socialscore-popup" class="socialscore-popup" hidden data-event-url="https://shop.test/wp-json/socialscore/v1/popup/event" data-popup-id="17" data-cart-token="aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa" data-customer-id="" data-exp="1900000000" data-sig-shown="s1" data-sig-dismissed="s2" data-sig-opted-out="s3">
			<div class="socialscore-popup-backdrop"></div>
			<div class="socialscore-popup-dialog" role="dialog" aria-modal="true" aria-labelledby="t" tabindex="-1">
				<h2 id="t">Thanks</h2>
				<button type="button" class="socialscore-popup-dismiss" data-ss-action="dismissed">No thanks</button>
				${ optOutAsLink ? '<a class="socialscore-popup-optout" href="https://api.socialscore.io/optout/x" data-ss-action="opted_out">Don\'t show me offers</a>' : '<button type="button" class="socialscore-popup-optout" data-ss-action="opted_out">Don\'t show me offers</button>' }
			</div>
		</div>`;
	return document.getElementById( 'socialscore-popup' )!;
}

describe( 'popup', () => {
	let fetchMock: jest.Mock;
	beforeEach( () => {
		fetchMock = jest.fn().mockResolvedValue( { ok: true } );
		globalThis.fetch = fetchMock as unknown as typeof fetch;
	} );

	// A dialog a test leaves open keeps its Escape listener; close it so the next test starts clean.
	afterEach( () => {
		document.dispatchEvent( new KeyboardEvent( 'keydown', { key: 'Escape', bubbles: true } ) );
	} );

	const events = () => fetchMock.mock.calls.map( ( [ , init ] ) => JSON.parse( init.body ).type );

	it( 'opens the dialog, moves focus into it and reports shown with the signature', () => {
		const root = markup();
		setupPopup( root );
		expect( root.hidden ).toBe( false );
		expect( document.activeElement ).toBe( root.querySelector( '[role="dialog"]' ) );
		expect( fetchMock ).toHaveBeenCalledTimes( 1 );
		const [ url, init ] = fetchMock.mock.calls[ 0 ];
		expect( url ).toBe( 'https://shop.test/wp-json/socialscore/v1/popup/event' );
		expect( JSON.parse( init.body ) ).toEqual( { popup_id: '17', type: 'shown', cart_token: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', customer_id: '', exp: '1900000000', sig: 's1' } );
		expect( init.credentials ).toBe( 'same-origin' );
	} );

	it( 'sends the REST nonce of a logged-in customer as X-WP-Nonce on every event, and none for a guest', () => {
		const root = markup();
		root.dataset.nonce = 'n0nce';
		setupPopup( root );
		( root.querySelector( '[data-ss-action="dismissed"]' ) as HTMLElement ).click();
		expect( fetchMock ).toHaveBeenCalledTimes( 2 );
		fetchMock.mock.calls.forEach( ( [ , init ] ) => {
			expect( init.headers[ 'X-WP-Nonce' ] ).toBe( 'n0nce' );
			expect( init.headers[ 'Content-Type' ] ).toBe( 'application/json' );
			expect( init.credentials ).toBe( 'same-origin' );
		} );
		const guest = markup();
		fetchMock.mockClear();
		setupPopup( guest );
		expect( fetchMock.mock.calls[ 0 ][ 1 ].headers ).toEqual( { 'Content-Type': 'application/json' } );
	} );

	it( 'each event carries the signature made for that kind of event', () => {
		const root = markup();
		setupPopup( root );
		( root.querySelector( '[data-ss-action="dismissed"]' ) as HTMLElement ).click();
		const sigs = fetchMock.mock.calls.map( ( [ , init ] ) => JSON.parse( init.body ).sig );
		expect( sigs ).toEqual( [ 's1', 's2' ] );
	} );

	it( 'No thanks reports dismissed, closes, and gives focus back', () => {
		const root = markup();
		( document.getElementById( 'before' ) as HTMLElement ).focus();
		setupPopup( root );
		( root.querySelector( '[data-ss-action="dismissed"]' ) as HTMLElement ).click();
		expect( events() ).toEqual( [ 'shown', 'dismissed' ] );
		expect( root.hidden ).toBe( true );
		expect( document.activeElement ).toBe( document.getElementById( 'before' ) );
	} );

	it( "Don't show me offers reports opted_out and does not follow the link", () => {
		const root = markup( true );
		setupPopup( root );
		const link = root.querySelector( '[data-ss-action="opted_out"]' ) as HTMLAnchorElement;
		const click = new MouseEvent( 'click', { bubbles: true, cancelable: true } );
		link.dispatchEvent( click );
		expect( click.defaultPrevented ).toBe( true );
		expect( events() ).toEqual( [ 'shown', 'opted_out' ] );
		expect( root.hidden ).toBe( true );
	} );

	it( 'also works when the opt-out is a button', () => {
		const root = markup( false );
		setupPopup( root );
		( root.querySelector( '[data-ss-action="opted_out"]' ) as HTMLElement ).click();
		expect( events() ).toEqual( [ 'shown', 'opted_out' ] );
	} );

	it( 'Escape and the backdrop dismiss it, once', () => {
		let root = markup();
		setupPopup( root );
		document.dispatchEvent( new KeyboardEvent( 'keydown', { key: 'Escape', bubbles: true } ) );
		document.dispatchEvent( new KeyboardEvent( 'keydown', { key: 'Escape', bubbles: true } ) );
		expect( events() ).toEqual( [ 'shown', 'dismissed' ] );
		fetchMock.mockClear();
		root = markup();
		setupPopup( root );
		( root.querySelector( '.socialscore-popup-backdrop' ) as HTMLElement ).click();
		expect( events() ).toEqual( [ 'shown', 'dismissed' ] );
	} );

	it( 'keeps Tab inside the dialog', () => {
		const root = markup();
		setupPopup( root );
		const first = root.querySelector( '[data-ss-action="dismissed"]' ) as HTMLElement;
		const last = root.querySelector( '[data-ss-action="opted_out"]' ) as HTMLElement;
		last.focus();
		const tab = new KeyboardEvent( 'keydown', { key: 'Tab', bubbles: true, cancelable: true } );
		document.dispatchEvent( tab );
		expect( tab.defaultPrevented ).toBe( true );
		expect( document.activeElement ).toBe( first );
		const back = new KeyboardEvent( 'keydown', { key: 'Tab', shiftKey: true, bubbles: true, cancelable: true } );
		document.dispatchEvent( back );
		expect( document.activeElement ).toBe( last );
	} );

	it( 'a failing report never breaks the page', () => {
		fetchMock.mockRejectedValue( new Error( 'offline' ) );
		const root = markup();
		expect( () => setupPopup( root ) ).not.toThrow();
		expect( () => ( root.querySelector( '[data-ss-action="dismissed"]' ) as HTMLElement ).click() ).not.toThrow();
	} );

	it( 'writes nothing to the device', () => {
		const spy = jest.spyOn( Storage.prototype, 'setItem' );
		const root = markup();
		setupPopup( root );
		( root.querySelector( '[data-ss-action="dismissed"]' ) as HTMLElement ).click();
		expect( spy ).not.toHaveBeenCalled();
		expect( document.cookie ).toBe( '' );
		spy.mockRestore();
	} );

	it( 'does nothing without a dialog', () => {
		document.body.innerHTML = '<div id="socialscore-popup" hidden></div>';
		setupPopup( document.getElementById( 'socialscore-popup' )! );
		expect( fetchMock ).not.toHaveBeenCalled();
	} );
} );
