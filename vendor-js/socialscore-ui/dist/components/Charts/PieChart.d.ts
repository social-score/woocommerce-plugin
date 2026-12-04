import type { ReactElement } from 'react';
export interface PieSlice {
    key: string;
    label: string;
    value: number;
    /** Any CSS colour; defaults to the next palette colour. */
    color?: string;
}
export interface PieChartProps {
    slices: PieSlice[];
    /** Text read out for the chart; defaults to a list of the slices with their shares. */
    description?: string;
    size?: number;
    emptyText?: string;
    className?: string;
}
/** A pie with a legend that shows each share as a percent. SVG only, no chart library. */
export declare function PieChart({ slices, description, size, emptyText, className, }: PieChartProps): ReactElement;
