export declare function formatNumber(value: number): string;
/** `ratio` 0.256 gives "25.6%"; pass `digits` 0 for whole percents. */
export declare function formatPercent(ratio: number, digits?: number): string;
/** 75 gives "1m 15s"; 3725 gives "1h 2m". */
export declare function formatDuration(seconds: number): string;
/** One currency at a time: amounts in different currencies are never added together. */
export declare function formatMoney(amount: number, currency: string): string;
/** `{ EUR: 10, BGN: 5 }` gives ["€10.00", "BGN 5.00"-style strings], one per currency. */
export declare function formatMoneyMap(map: Record<string, number>): string[];
/** Change against the previous period as a ratio, or null when there is nothing to compare with. */
export declare function deltaRatio(current: number | null | undefined, previous: number | null | undefined): number | null;
/** Change of a money map against the previous period. Only when both have the one same currency; currencies are never mixed. */
export declare function moneyDelta(current: Record<string, number> | null | undefined, previous: Record<string, number> | null | undefined): number | null;
