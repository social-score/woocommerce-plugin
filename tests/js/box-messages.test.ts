import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { BOX_MESSAGES, makeT } from '../../src/js/box-messages';

describe( 'texts of the order box and the Audience page', () => {
	it( 'have the same keys and English text in PHP (for translation) and in TypeScript', () => {
		const php = readFileSync( join( __dirname, '../../includes/class-box-messages.php' ), 'utf8' );
		const rows = [ ...php.matchAll( /'(woo\.[^']+)'\s*=>\s*__\( '((?:[^'\\]|\\.)*)', 'socialscore' \)/g ) ];
		const fromPhp = Object.fromEntries( rows.map( ( [ , key, text ] ) => [ key, text.replace( /\\'/g, "'" ) ] ) );
		expect( fromPhp ).toEqual( BOX_MESSAGES );
	} );

	it( 'use the translation of the host and fall back to English', () => {
		expect( makeT()( 'woo.box.explore' ) ).toBe( 'Explore full profile' );
		expect( makeT( ( key ) => ( key === 'woo.box.explore' ? 'Разгледай профила' : key ) )( 'woo.box.explore' ) ).toBe( 'Разгледай профила' );
		expect( makeT( ( key ) => key )( 'woo.box.explore' ) ).toBe( 'Explore full profile' );
		expect( makeT()( 'woo.audience.count', { count: 3 } ) ).toBe( '3 segments (read-only list)' );
		expect( makeT()( 'check.title' ) ).toBe( 'SocialScore' );
	} );
} );
