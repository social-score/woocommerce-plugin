import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { Badge, Button, Card, Spinner, StatusChip, getLevel } from '@socialscore/ui';
import type { StatusLevel } from '@socialscore/ui';
import { ApiClient, ApiError, profilePath } from '@socialscore/plugin-core';
import type { PluginHost, Profile, ProfileField, SessionAnswer } from '@socialscore/plugin-core';
import { makeT } from './box-messages';
import type { T } from './box-messages';

export interface OrderBoxProps {
	host: PluginHost;
	storeId: string;
	kind: 'order' | 'customer';
	externalId: string;
	/** Where "See full profile" goes. Empty: the profile view of this plugin. */
	profileUrl?: string;
	/** For a guest: the app address a `profile_id` is added to. With no id in the profile there is no link. */
	appProfileBase?: string;
}

const CLASS_VARIANT = { human: 'success', lurker: 'neutral', info_bot: 'neutral', ai_agent: 'warning', bad_bot: 'error' } as const;
const LEVEL_CHIP: Record< string, StatusLevel > = { strong: 'ok', weak: 'stop', medium: 'warning' };
const FRAUD_CHIP: Record< string, StatusLevel > = { low: 'ok', medium: 'warning', high: 'stop' };

/** Strong risk is high, weak risk is low (the old words of the fraud signal). */
function fraudBand( field: ProfileField< unknown > | undefined, score: ProfileField< number > | undefined ): 'low' | 'medium' | 'high' | undefined {
	const named = field?.value;
	if ( named === 'low' || named === 'medium' || named === 'high' ) {
		return named;
	}
	if ( score?.valueLevel ) {
		return { weak: 'low', medium: 'medium', strong: 'high' }[ score.valueLevel ] as 'low' | 'medium' | 'high';
	}
	if ( typeof score?.value === 'number' ) {
		return score.value >= 70 ? 'high' : score.value >= 40 ? 'medium' : 'low';
	}
	return undefined;
}

function formatDate( iso: string ): string {
	const date = new Date( iso );
	return Number.isNaN( date.getTime() ) ? iso : date.toLocaleString( undefined, { dateStyle: 'medium', timeStyle: 'short' } );
}

function formatDuration( seconds: number ): string {
	const s = Math.max( 0, Math.round( seconds ) );
	return s < 60 ? `${ s } s` : `${ Math.floor( s / 60 ) } min ${ s % 60 } s`;
}

function humanize( value: string ): string {
	const text = value.replace( /[_-]+/g, ' ' ).trim();
	return text.charAt( 0 ).toUpperCase() + text.slice( 1 );
}

function errorText( error: unknown, t: T ): string {
	if ( error instanceof ApiError ) {
		if ( error.status === 402 || error.code === 'plan_required' ) {
			return t( 'error.planRequired' );
		}
		if ( error.status === 401 ) {
			return t( 'error.unauthorized' );
		}
		if ( error.status === 429 ) {
			return error.retryAfter === undefined ? t( 'error.rateLimitedNoWait' ) : t( 'error.rateLimited', { seconds: error.retryAfter } );
		}
	}
	return t( 'error.generic' );
}

/** The five signals of a profile as status chips: icon, colour and words, with the number where there is one. */
export function Signals( { profile, t }: { profile: Profile; t: T } ): ReactElement | null {
	const health = profile.categories.healthSignals?.fields;
	const b2b = profile.categories.b2b?.fields.isBusinessEmail;
	const score = ( label: string, field: ProfileField< number > | undefined ): ReactElement | null => {
		if ( ! field ) {
			return null;
		}
		if ( typeof field.value !== 'number' ) {
			return (
				<li key={ label } className="socialscore-box-signal">
					<span>{ label }</span> <span className="ss-pc-muted">{ field.masked ? t( 'profile.masked' ) : t( 'woo.box.noValue' ) }</span>
				</li>
			);
		}
		return (
			<li key={ label } className="socialscore-box-signal">
				<StatusChip level={ LEVEL_CHIP[ getLevel( field.value ) ] ?? 'warning' } label={ label } value={ Math.round( field.value ) } />
			</li>
		);
	};
	const risk = fraudBand( health?.fraudRisk as ProfileField< unknown > | undefined, health?.fraudScore );
	const rows = [
		score( t( 'check.digitalPresence' ), health?.socialScore ),
		score( t( 'check.emailQuality' ), health?.emailScore ),
		score( t( 'check.phoneQuality' ), health?.phoneScore ),
		risk ? (
			<li key="fraud" className="socialscore-box-signal">
				<StatusChip level={ FRAUD_CHIP[ risk ] } label={ t( 'check.fraudRisk' ) } value={ t( `fraud.${ risk }` ) } />
			</li>
		) : null,
		b2b && typeof b2b.value === 'boolean' ? (
			<li key="b2b" className="socialscore-box-signal">
				<StatusChip level={ b2b.value ? 'warning' : 'ok' } label={ t( 'check.businessBuyer' ) } value={ b2b.value ? t( 'check.businessBuyerYes' ) : t( 'check.businessBuyerNo' ) } />
			</li>
		) : null,
	].filter( Boolean );
	if ( rows.length === 0 ) {
		return <p className="ss-pc-muted">{ t( 'check.noSignals' ) }</p>;
	}
	return <ul className="socialscore-box-signals">{ rows }</ul>;
}

function Visit( { session, t }: { session: SessionAnswer; t: T } ): ReactElement {
	const known = Object.prototype.hasOwnProperty.call( CLASS_VARIANT, session.class );
	const duration = session.durationS === undefined ? undefined : formatDuration( session.durationS );
	const rows: [ string, ReactElement | string ][] = [
		[ t( 'woo.box.visitor' ), <Badge key="class" variant={ known ? CLASS_VARIANT[ session.class ] : 'neutral' }>{ known ? t( `session.class.${ session.class }` ) : session.class }</Badge> ],
		[ t( 'woo.box.pages' ), String( session.pages ) ],
		[ t( 'woo.box.lastSeen' ), formatDate( session.lastSeenAt ) ],
	];
	if ( session.channel ) {
		rows.push( [ t( 'woo.box.cameFrom' ), humanize( session.channel ) ] );
	}
	if ( session.deviceType ) {
		rows.push( [ t( 'woo.box.deviceType' ), humanize( session.deviceType ) ] );
	}
	rows.push( [ t( 'woo.box.pageSession' ), duration === undefined ? t( 'woo.box.pageSessionPages', { pages: session.pages } ) : t( 'woo.box.pageSessionValue', { pages: session.pages, duration } ) ] );
	return (
		<dl className="socialscore-box-visit" aria-label={ t( 'session.title' ) }>
			{ rows.map( ( [ label, value ] ) => (
				<div key={ label } className="socialscore-box-row">
					<dt>{ label }</dt>
					<dd>{ value }</dd>
				</div>
			) ) }
		</dl>
	);
}

/**
 * The box on an order or customer screen. It loads what SocialScore already holds, free of charge: the stored profile and
 * the visit the Pixel tied to the record. Before a check it shows the visit and one button, "Explore full profile", which runs
 * the check. After a check it shows the five signals as status chips and a link to the full profile. There is no Check button
 * and no progress bar.
 */
export function OrderBox( { host, storeId, kind, externalId, profileUrl, appProfileBase }: OrderBoxProps ): ReactElement {
	const api = useMemo( () => new ApiClient( host, storeId ), [ host, storeId ] );
	const t = useMemo( () => makeT( host.t ), [ host ] );
	const [ loading, setLoading ] = useState( true );
	const [ profile, setProfile ] = useState< Profile >();
	const [ session, setSession ] = useState< SessionAnswer >();
	const [ running, setRunning ] = useState( false );
	const [ error, setError ] = useState< unknown >();
	// One key per click, reused if the same click is retried after a failure, so a retry is never charged twice.
	const key = useRef< string | undefined >( undefined );

	useEffect( () => {
		let live = true;
		setLoading( true );
		const none = () => undefined;
		Promise.all( [
			( kind === 'order' ? api.getOrderProfile( externalId ) : api.getCustomerProfile( externalId ) ).catch( none ),
			( kind === 'order' ? api.getOrderSession( externalId ) : api.getCustomerSession( externalId ) ).catch( none ),
		] ).then( ( [ storedProfile, visit ] ) => {
			if ( live ) {
				setProfile( storedProfile );
				setSession( visit );
				setLoading( false );
			}
		} );
		return () => {
			live = false;
		};
	}, [ api, kind, externalId ] );

	const explore = useCallback( async () => {
		setRunning( true );
		setError( undefined );
		key.current ??= globalThis.crypto?.randomUUID?.() ?? `${ Date.now() }-${ Math.random().toString( 36 ).slice( 2 ) }`;
		try {
			const subject = kind === 'order' ? { orderExternalId: externalId } : { customerExternalId: externalId };
			const result = await api.runCheck( subject, key.current );
			key.current = undefined;
			if ( result.profile ) {
				setProfile( result.profile );
			} else {
				// A replay of an earlier key without its profile: read the stored one.
				setProfile( await ( kind === 'order' ? api.getOrderProfile( externalId ) : api.getCustomerProfile( externalId ) ).catch( () => undefined ) );
			}
		} catch ( e ) {
			setError( e );
		} finally {
			setRunning( false );
		}
	}, [ api, kind, externalId ] );

	const profileId = profile?.subject?.profileId;
	const guestLink = profileUrl || ( appProfileBase && Number.isInteger( profileId ) && ( profileId as number ) > 0 ? `${ appProfileBase }${ profileId }` : '' );

	return (
		<Card title={ t( 'check.title' ) } headingLevel={ 3 } hideWhenEmpty={ false }>
			<div className="socialscore-box">
				{ loading && <Spinner label={ t( 'common.loading' ) } /> }
				{ ! loading && session && <Visit session={ session } t={ t } /> }
				{ ! loading && ! session && <p className="ss-pc-muted">{ t( 'woo.box.noVisit' ) }</p> }
				{ ! loading && profile && <Signals profile={ profile } t={ t } /> }
				{ error !== undefined && <p role="alert" className="ss-pc-muted">{ errorText( error, t ) }</p> }
				{ running && <Spinner label={ t( 'woo.box.exploring' ) } /> }
				{ ! loading && (
					<div className="ss-pc-actions">
						{ ! profile && (
							<Button variant="contained-primary" disabled={ running } onClick={ explore }>
								{ t( 'woo.box.explore' ) }
							</Button>
						) }
						{ profile &&
							( guestLink ? (
								<a className="socialscore-box-link" href={ guestLink }>
									{ t( 'woo.box.seeProfile' ) }
								</a>
							) : appProfileBase ? null : (
								<Button variant="link" onClick={ () => host.navigate( profilePath( { kind, externalId } ) ) }>
									{ t( 'woo.box.seeProfile' ) }
								</Button>
							) ) }
					</div>
				) }
			</div>
		</Card>
	);
}
