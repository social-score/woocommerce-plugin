import type { ReactElement } from 'react';
import type { ProfileRef } from '../lib/format.js';
export interface ProfileViewProps extends ProfileRef {
    onBack?: () => void;
}
/**
 * The profile of one customer or order in the sections of W3: General info, Behavior, Digital footprint,
 * Business buyer, Email details, Phone details and Interests. A section with no data is not shown (7.2).
 * Where a value came from is never shown (D1), and platform names are not listed: only counts.
 */
export declare function ProfileView({ kind, externalId, onBack }: ProfileViewProps): ReactElement;
