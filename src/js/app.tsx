import { useEffect, useMemo, useState } from 'react';
import type { ReactElement } from 'react';
import { createRoot } from 'react-dom/client';
import {
	ApiClient,
	AudienceTab,
	ChecksTab,
	ConnectScreen,
	ManagerTab,
	OrdersTab,
	OverviewTab,
	PluginProvider,
	ProfileView,
	SegmentsTab,
	SettingsScreen,
	TrafficTab,
} from '@socialscore/plugin-core';
import type { PluginHost, ProfileRef } from '@socialscore/plugin-core';
import './styles.css';
import { makeT } from './box-messages';
import { createHost, parseProfile } from './host';

/** The screens of the WordPress menu. `verify` is the inner tab of Checks that lists the orders to look at. */
export type Screen = 'dashboard' | 'traffic' | 'orders' | 'audience' | 'checks' | 'verify' | 'settings';

const SCREENS: Screen[] = [ 'dashboard', 'traffic', 'orders', 'audience', 'checks', 'verify', 'settings' ];

export function parseScreen( value: string | undefined ): Screen {
	return SCREENS.includes( value as Screen ) ? ( value as Screen ) : 'dashboard';
}

/** Audience: the summary of the audience, then the store's segments (a read-only list) with their count. */
function AudiencePage( { host, storeId }: { host: PluginHost; storeId: string } ): ReactElement {
	const t = useMemo( () => makeT( host.t ), [ host ] );
	const api = useMemo( () => new ApiClient( host, storeId ), [ host, storeId ] );
	const [ count, setCount ] = useState< number >();
	useEffect( () => {
		let live = true;
		api.listSegments().then(
			( rows ) => live && setCount( rows.length ),
			() => undefined
		);
		return () => {
			live = false;
		};
	}, [ api ] );
	return (
		<div className="socialscore-audience">
			<AudienceTab />
			<h2 className="ss-pc-heading">
				{ t( 'woo.audience.segments' ) }
				{ count !== undefined && <span className="ss-pc-muted">{ ': ' + t( 'woo.audience.count', { count } ) }</span> }
			</h2>
			<SegmentsTab />
		</div>
	);
}

export interface AppProps {
	host: PluginHost;
	storeId: string;
	screen: Screen;
	initialProfile?: ProfileRef;
}

/** One screen of the menu inside the plugin-core provider. A profile opened from a table replaces the screen until Back. */
export function App( { host, storeId, screen, initialProfile }: AppProps ): ReactElement {
	const [ profile, setProfile ] = useState< ProfileRef | undefined >( initialProfile );
	let body: ReactElement;
	switch ( screen ) {
		case 'traffic':
			body = <TrafficTab />;
			break;
		case 'orders':
			body = <OrdersTab />;
			break;
		case 'audience':
			body = <AudiencePage host={ host } storeId={ storeId } />;
			break;
		case 'checks':
			body = <ChecksTab openProfile={ setProfile } />;
			break;
		case 'verify':
			body = <OverviewTab openProfile={ setProfile } />;
			break;
		case 'settings':
			body = <SettingsScreen />;
			break;
		default:
			body = <ManagerTab />;
	}
	return (
		<PluginProvider host={ host } storeId={ storeId }>
			{ profile ? <ProfileView kind={ profile.kind } externalId={ profile.externalId } onBack={ () => setProfile( undefined ) } /> : body }
		</PluginProvider>
	);
}

export function mount( root: HTMLElement ): void {
	const data = root.dataset;
	const host = createHost( {
		restUrl: data.restUrl ?? '',
		nonce: data.nonce ?? '',
		dashboardUrl: data.dashboardUrl ?? '',
		translations: window.socialscoreI18n,
		toastRoot: root,
	} );
	if ( data.connected !== '1' ) {
		createRoot( root ).render(
			<PluginProvider host={ host } storeId="">
				<ConnectScreen connectUrl={ data.connectUrl ?? '' } />
			</PluginProvider>
		);
		return;
	}
	createRoot( root ).render( <App host={ host } storeId={ data.storeId ?? '' } screen={ parseScreen( data.tab ) } initialProfile={ parseProfile( data.profile ) } /> );
}
