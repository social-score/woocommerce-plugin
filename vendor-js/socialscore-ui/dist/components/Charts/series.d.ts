import type { PaletteColor } from '../../tokens.js';
/** Colours for series without a colour of their own, in order. */
export declare const SERIES_COLORS: PaletteColor[];
export declare function seriesColor(index: number, color?: string): string;
