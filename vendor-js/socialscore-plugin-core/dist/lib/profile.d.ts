import type { ProfileField } from '../types/index.js';
/**
 * A 7.1 field. `masked` is the one key every field has; `source` and `reason` are provenance the API
 * stops sending, so neither is required.
 */
export declare function isProfileField(value: unknown): value is ProfileField;
/** A value the plugin made itself (a count, a pixel answer) in the shape of a field, so one row component draws both. */
export declare function plainField<T>(value: T | undefined): ProfileField<T>;
