import type { ReactElement } from 'react';
export interface BarListItem {
    key: string;
    label: string;
    value: number;
    /** Share of the whole, 0 to 1. Computed from the items when missing; pass it when the list is cut from a longer one. */
    share?: number;
}
export interface BarListProps {
    items: BarListItem[];
    /** How many rows to show, best first. */
    maxItems?: number;
    emptyText?: string;
    color?: string;
    className?: string;
}
/** The top N rows as bars, each with its value and share. */
export declare function BarList({ items, maxItems, emptyText, color, className, }: BarListProps): ReactElement;
