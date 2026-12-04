import type { ReactElement, ReactNode } from 'react';
import type { PeriodValue } from '../PeriodPicker/index.js';
import type { ManagerPayload } from './types.js';
export type ManagerSection = 'traffic' | 'orders' | 'audience' | 'advertising' | 'store';
export interface ManagerDashboardProps {
    /** The C5 payload. null while nothing has loaded. */
    data: ManagerPayload | null;
    period: PeriodValue;
    onPeriodChange: (value: PeriodValue) => void;
    loading?: boolean;
    error?: ReactNode;
    onRetry?: () => void;
    /** Where each box's "View details" goes. A box without an entry has no link. */
    hrefs?: Partial<Record<ManagerSection, string>>;
    onUpgrade?: () => void;
    upgradeHref?: string;
    /** Buttons next to the period filter, for example Download PDF or Share link. */
    actions?: ReactNode;
    /** Show the Store row (Verified customers, Verified orders, ...). The plugin turns it on. */
    showStore?: boolean;
    /** Draw only these rows, for the one-section pages (Traffic, Audience). Default: Traffic, Orders, Audience and Advertising. */
    sections?: ManagerSection[];
    className?: string;
}
/** The Manager dashboard: Traffic, Orders, Audience, Advertising (and Store) boxes for one period. Used by the app and the plugin. */
export declare function ManagerDashboard({ data, period, onPeriodChange, loading, error, onRetry, hrefs, onUpgrade, upgradeHref, actions, showStore, sections, className, }: ManagerDashboardProps): ReactElement;
