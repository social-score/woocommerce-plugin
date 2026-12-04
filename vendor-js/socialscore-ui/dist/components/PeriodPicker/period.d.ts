export type PeriodChoice = 'today' | 'this_week' | 'this_month' | 'last_30_days' | 'last_3_months' | 'last_12_months' | 'custom';
export interface PeriodValue {
    choice: PeriodChoice;
    /** ISO days (YYYY-MM-DD), used by `custom`. */
    from?: string;
    to?: string;
}
/** The query the backend reads: its `PERIODS` names, or `custom` with a range. */
export interface PeriodQuery {
    period: 'today' | 'last_30_days' | 'this_month' | 'last_3_months' | 'last_12_months' | 'custom';
    from?: string;
    to?: string;
}
export declare const PERIOD_CHOICES: PeriodChoice[];
export declare const PERIOD_LABELS: Record<PeriodChoice, string>;
/** Monday of the week of `today`, in UTC days like the API. */
export declare function mondayOf(today: Date): Date;
/** "This week" is not a backend period, so it goes out as a custom range from Monday to today. */
export declare function periodToQuery(value: PeriodValue, now?: Date): PeriodQuery;
export declare const periodIsValid: (value: PeriodValue) => boolean;
