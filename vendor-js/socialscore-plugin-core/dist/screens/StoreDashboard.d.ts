import type { ReactElement } from 'react';
import type { ProfileRef } from '../lib/format.js';
export { AudienceTab, ManagerTab, OrdersTab, TrafficTab } from './DashboardScreens.js';
/**
 * The tabs of the dashboard. `overview`, `profiles`, `segments` and `settings` are the original four (Shopify
 * keeps them). `dashboard`, `traffic`, `orders`, `audience` and `checks` are the screens of the WooCommerce
 * menu; a host that has one WordPress page per screen mounts the tab component of that screen on its own.
 */
export type DashboardTab = 'overview' | 'profiles' | 'segments' | 'settings' | 'dashboard' | 'traffic' | 'orders' | 'audience' | 'checks';
interface TabProps {
    /** Opens a profile. Left out, the tab asks the host to navigate to it (`profilePath`), so it works mounted alone. */
    openProfile?: (ref: ProfileRef) => void;
}
export declare function OverviewTab(props: TabProps): ReactElement;
/**
 * Checks: the checked people with name and photo, email, phone, fraud risk, digital presence, labels and the
 * segment each belongs to most; the store's current segments are listed above the table.
 */
export declare function ChecksTab(props: TabProps): ReactElement;
export declare const ProfilesTab: typeof ChecksTab;
export declare function SegmentsTab(): ReactElement;
export interface StoreDashboardProps {
    /** Opens on a profile, for example when the adapter routed "See full profile" here. */
    initialProfile?: ProfileRef;
    /** The tab shown first. Falls back to the first of `tabs` when it is not one of them. */
    initialTab?: DashboardTab;
    /** Which tabs to show, in order. Default: Overview, Profiles, Segments and Settings. */
    tabs?: DashboardTab[];
}
/**
 * The store dashboard (BRD 12.2), no iframe. The Disconnect button is not part of it: a host that offers
 * one puts it on its own Settings page.
 */
export declare function StoreDashboard({ initialProfile, initialTab, tabs, }: StoreDashboardProps): ReactElement;
