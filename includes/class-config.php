<?php
/**
 * Fixed settings and constants.
 *
 * @package SocialScore
 */

namespace SocialScore;

defined( 'ABSPATH' ) || exit;

/**
 * Read-only configuration.
 */
class Config {

	const CAPABILITY     = 'manage_woocommerce';
	const MENU_SLUG      = 'socialscore';
	const PLATFORM       = 'woocommerce';
	const BATCH_SIZE     = 500;
	const ACTION_GROUP   = 'socialscore';
	const TERMS_URL      = 'https://socialscore.io/terms';
	const PRIVACY_URL    = 'https://socialscore.io/privacy';
	const OPTION_CONN    = 'socialscore_connection';
	const OPTION_SYNC    = 'socialscore_sync_state';
	const TRANSIENT_CONF = 'socialscore_trigger_settings';
	const OPTION_LOST    = 'socialscore_connection_lost';
	const META_LABELS    = '_socialscore_labels';
	const META_ORDER_ID  = '_socialscore_order_id';
	const META_CHECKED   = '_socialscore_checked';
	const API_DEFAULT    = 'https://api.socialscore.io';
	const APP_URL        = 'https://app.socialscore.io';

	/**
	 * Base URL of the SocialScore public API, without a trailing slash.
	 *
	 * @return string
	 */
	public static function api_base() {
		$base = defined( 'SOCIALSCORE_API_BASE' ) ? SOCIALSCORE_API_BASE : self::API_DEFAULT;
		return untrailingslashit( (string) apply_filters( 'socialscore_api_base', $base ) );
	}

	/**
	 * Address in the SocialScore app, without a trailing slash at the end of a path.
	 *
	 * @param string $path Path inside the app, with or without a leading slash.
	 * @return string
	 */
	public static function app_url( $path = '' ) {
		$base = untrailingslashit( (string) apply_filters( 'socialscore_app_url', self::APP_URL ) );
		return '' === $path ? $base . '/' : $base . '/' . ltrim( $path, '/' );
	}

	/**
	 * Profile of one person in the SocialScore app, for a guest the shop has no customer account for.
	 *
	 * @param mixed $profile_id The `profile_id` SocialScore returned for the person (a positive whole number).
	 * @return string The address, or an empty string when the id is not known.
	 */
	public static function app_profile_url( $profile_id ) {
		if ( ! is_scalar( $profile_id ) || 1 !== preg_match( '/^[1-9][0-9]{0,18}$/D', (string) $profile_id ) ) {
			return '';
		}
		return self::app_url( 'processed-users/' . (string) $profile_id );
	}

	/**
	 * Start of every person profile address in the app; the profile id is added to it where it becomes known.
	 *
	 * @return string
	 */
	public static function app_profile_base() {
		return self::app_url( 'processed-users/' );
	}
}
