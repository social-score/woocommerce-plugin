import type { ReactElement } from 'react';
export type KpiFormat = 'number' | 'percent' | 'duration' | 'money' | 'text';
export interface KpiTileProps {
    label: string;
    /** `money` takes a `{ currency: amount }` map and shows one line per currency. `percent` takes a ratio (0.25 is 25%). */
    value?: number | string | Record<string, number> | null;
    format?: KpiFormat;
    /** Change against the previous period as a ratio: 0.12 is +12%, -0.05 is -5%. null or missing: no comparison. */
    delta?: number | null;
    href?: string;
    /** The plan does not include this number. `value` is never shown unless `sample` is also set. */
    locked?: boolean;
    /** `value` is a made-up teaser, not real data. Shown blurred and hidden from screen readers. */
    sample?: boolean;
    className?: string;
}
/** One headline number with its change against the previous period. */
export declare function KpiTile({ label, value, format, delta, href, locked, sample, className, }: KpiTileProps): ReactElement;
