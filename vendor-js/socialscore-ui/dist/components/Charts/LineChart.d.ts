import type { ReactElement } from 'react';
export interface LinePoint {
    label: string;
    value: number;
}
export interface LineChartProps {
    /** The daily series of the chosen period. */
    current: LinePoint[];
    /** The same measure for the period before, drawn lighter. Matched by position, not by date. */
    previous?: LinePoint[];
    currentLabel?: string;
    previousLabel?: string;
    height?: number;
    emptyText?: string;
    className?: string;
}
/** Daily series, this period against the one before. SVG only. */
export declare function LineChart({ current, previous, currentLabel, previousLabel, height, emptyText, className, }: LineChartProps): ReactElement;
