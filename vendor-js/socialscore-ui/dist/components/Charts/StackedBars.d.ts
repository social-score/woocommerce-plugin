import type { ReactElement } from 'react';
export interface StackKind {
    key: string;
    label: string;
    color?: string;
}
export interface StackedBarRow {
    key: string;
    label: string;
    /** Count per kind key. A missing kind is zero. */
    values: Record<string, number>;
}
export interface StackedBarsProps {
    rows: StackedBarRow[];
    kinds: StackKind[];
    emptyText?: string;
    className?: string;
}
/** One stacked bar per row (for example a channel), split by kind (for example visitor kind). */
export declare function StackedBars({ rows, kinds, emptyText, className, }: StackedBarsProps): ReactElement;
