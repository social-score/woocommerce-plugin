import type { PluginHost } from '@socialscore/plugin-core';

type Reply = { status?: number; body?: unknown };
export type Routes = Record< string, Reply | ( ( init?: RequestInit ) => Reply ) >;

export function fakeResponse( status: number, body: unknown ): Response {
	return { ok: status >= 200 && status < 300, status, headers: { get: () => null }, text: async () => ( body === undefined ? '' : JSON.stringify( body ) ) } as unknown as Response;
}

export interface RoutedHost extends PluginHost {
	apiFetch: jest.Mock;
	navigate: jest.Mock;
	calls: () => string[];
}

/** A host whose API answers from `routes`, keyed by "METHOD /path". Unknown routes answer 404. */
export function routedHost( routes: Routes ): RoutedHost {
	const apiFetch = jest.fn( async ( path: string, init?: RequestInit ) => {
		const key = `${ init?.method ?? 'GET' } ${ path }`;
		const route = routes[ key ];
		const reply = typeof route === 'function' ? route( init ) : route;
		return reply ? fakeResponse( reply.status ?? 200, reply.body ) : fakeResponse( 404, { code: 'not_found' } );
	} );
	const host = { apiFetch, navigate: jest.fn(), toast: jest.fn(), platform: 'woocommerce' } as unknown as RoutedHost;
	host.calls = () => apiFetch.mock.calls.map( ( [ path, init ] ) => `${ ( init as RequestInit | undefined )?.method ?? 'GET' } ${ path }` );
	return host;
}

export const SESSION = {
	class: 'human',
	pages: 7,
	last_seen_at: '2026-12-01T10:00:00Z',
	device_farm: false,
	channel: 'organic_search',
	device_type: 'mobile',
	duration_s: 125,
};

export function profileWire( over: Record< string, unknown > = {} ) {
	return {
		schema_version: '2',
		subject: { country: 'BG', built_at: '2026-12-01T10:00:00Z', storage: 'stored' },
		categories: {
			health_signals: {
				status: 'available',
				fields: {
					social_score: { value: 82, masked: false },
					email_score: { value: 55, masked: false },
					phone_score: { value: 20, masked: false },
					fraud_score: { value: 10, masked: false, value_level: 'weak' },
					fraud_risk: { value: 'low', masked: false },
				},
			},
			b2b: { status: 'available', fields: { is_business_email: { value: true, masked: false } } },
		},
		...over,
	};
}
