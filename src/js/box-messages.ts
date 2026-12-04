import { messages } from '@socialscore/plugin-core';
import type { MessageKey } from '@socialscore/plugin-core';

/** English texts of the screens this plugin adds on top of plugin-core. includes/class-box-messages.php holds the same keys for translation. */
export const BOX_MESSAGES = {
	'woo.box.visitor': 'Visitor',
	'woo.box.pages': 'Pages read',
	'woo.box.lastSeen': 'Last seen',
	'woo.box.cameFrom': 'Came from',
	'woo.box.deviceType': 'Device type',
	'woo.box.pageSession': 'Page session',
	'woo.box.pageSessionValue': '{pages} pages, {duration}',
	'woo.box.pageSessionPages': '{pages} pages',
	'woo.box.noVisit': 'The Pixel saw no visit for this record.',
	'woo.box.explore': 'Explore full profile',
	'woo.box.exploring': 'Exploring...',
	'woo.box.seeProfile': 'See full profile',
	'woo.box.noValue': 'No value',
	'woo.box.status.ok': 'OK',
	'woo.box.status.warning': 'Warning',
	'woo.box.status.stop': 'Stop',
	'woo.audience.segments': 'Segments',
	'woo.audience.count': '{count} segments (read-only list)',
} as const;

export type BoxMessageKey = keyof typeof BOX_MESSAGES;
export type AnyKey = BoxMessageKey | MessageKey;
export type T = ( key: AnyKey, vars?: Record< string, string | number > ) => string;

const ALL: Record< string, string > = { ...messages, ...BOX_MESSAGES };

function interpolate( template: string, vars?: Record< string, string | number > ): string {
	return vars ? template.replace( /\{(\w+)\}/g, ( whole, name: string ) => ( name in vars ? String( vars[ name ] ) : whole ) ) : template;
}

/** The host's translation first, the English text when it has none. */
export function makeT( translate?: ( key: string, vars?: Record< string, string | number > ) => string ): T {
	return ( key, vars ) => {
		const translated = translate?.( key, vars );
		return translated && translated !== key ? translated : interpolate( ALL[ key ] ?? key, vars );
	};
}
