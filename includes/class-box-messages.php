<?php
/**
 * Translatable texts of the screens this plugin adds on top of plugin-core: the order box and the Audience page.
 *
 * @package SocialScore
 */

namespace SocialScore;

defined( 'ABSPATH' ) || exit;

/**
 * Keys start with `woo.`. The English text of each key is also in src/js/box-messages.ts, which a Jest test keeps in step.
 */
class Box_Messages {

	/**
	 * All texts by key, translated for the current locale.
	 *
	 * @return array<string,string>
	 */
	public static function all() {
		return array(
			'woo.box.visitor'          => __( 'Visitor', 'socialscore' ),
			'woo.box.pages'            => __( 'Pages read', 'socialscore' ),
			'woo.box.lastSeen'         => __( 'Last seen', 'socialscore' ),
			'woo.box.cameFrom'         => __( 'Came from', 'socialscore' ),
			'woo.box.deviceType'       => __( 'Device type', 'socialscore' ),
			'woo.box.pageSession'      => __( 'Page session', 'socialscore' ),
			'woo.box.pageSessionValue' => __( '{pages} pages, {duration}', 'socialscore' ),
			'woo.box.pageSessionPages' => __( '{pages} pages', 'socialscore' ),
			'woo.box.noVisit'          => __( 'The Pixel saw no visit for this record.', 'socialscore' ),
			'woo.box.explore'          => __( 'Explore full profile', 'socialscore' ),
			'woo.box.exploring'        => __( 'Exploring...', 'socialscore' ),
			'woo.box.seeProfile'       => __( 'See full profile', 'socialscore' ),
			'woo.box.noValue'          => __( 'No value', 'socialscore' ),
			'woo.box.status.ok'        => __( 'OK', 'socialscore' ),
			'woo.box.status.warning'   => __( 'Warning', 'socialscore' ),
			'woo.box.status.stop'      => __( 'Stop', 'socialscore' ),
			'woo.audience.segments'    => __( 'Segments', 'socialscore' ),
			'woo.audience.count'       => __( '{count} segments (read-only list)', 'socialscore' ),
		);
	}
}
