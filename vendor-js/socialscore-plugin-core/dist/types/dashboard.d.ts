import type { CheckLabel } from './checks.js';
import type { ConfidenceLevel, FraudRisk } from './profile.js';
/** An order labelled for review: the shop's own order id and the order's figures, no personal data. */
export interface RiskyOrder {
    externalId: string;
    placedAt?: string;
    /** A decimal string such as "59.90". */
    total?: string;
    currency?: string;
    labels: CheckLabel[];
}
/**
 * Counts of people. The API sends `null` for a count with fewer than 5 people behind it, which
 * `ApiClient` turns into a missing key, so a missing count means "fewer than 5", never zero.
 */
export interface StoreOverview {
    checkedCustomers?: number;
    checkedOrders?: number;
    businessBuyers?: number;
    riskyOrders: RiskyOrder[];
}
/** Level of each health signal of the last check; a missing key means no value or switched off. */
export interface CustomerHealth {
    email?: ConfidenceLevel;
    phone?: ConfidenceLevel;
    /** The strength of the risk. */
    fraudLevel?: ConfidenceLevel;
    digitalPresence?: ConfidenceLevel;
}
/** The segment a person belongs to most, with the share of the match (0 to 1 or 0 to 100: see `segmentShare`). */
export interface MainSegment {
    id: number;
    name: string;
    share: number;
}
/**
 * A row of `GET .../customers`. No email or phone is sent. `name` comes from the store's own customer
 * data and `avatarUrl` only exists when a photo is in the profile (C10); both are absent on an older API.
 */
export interface CheckedCustomer {
    externalId: string;
    profileId?: number;
    name?: string;
    avatarUrl?: string;
    health: CustomerHealth;
    /** Absent on an older API: the UI derives it from `health.fraudLevel` (weak is low, strong is high). */
    fraudRisk?: FraudRisk;
    mainSegment?: MainSegment;
    labels: CheckLabel[];
    checkedAt?: string;
}
export interface Page<T> {
    items: T[];
    total: number;
}
/** A page of customers with the store's current segments next to it (C10). */
export interface CustomerPage extends Page<CheckedCustomer> {
    segments?: {
        id: number;
        name: string;
        people?: number;
    }[];
}
export type SizeBand = '5-49' | '50-499' | '500-4999' | '5000+';
/** A ready segment. A missing `sizeBand` means fewer than 5 people. */
export interface SegmentSummary {
    id: number;
    name: string;
    sizeBand?: SizeBand;
}
/** C3: `GET .../pixel/orders`. Money is a `{ currency: amount }` map and is never summed across currencies. */
export type MoneyMap = Record<string, number>;
export interface PixelOrdersBlock {
    range?: {
        from: string;
        to: string;
    };
    orders: {
        total?: number;
        attributed?: number;
        unattributed?: number;
        human?: number;
        bot?: number;
        repeat?: number;
        completed?: number;
        pending?: number;
        cancelled?: number;
        refunded?: number;
    };
    /** Missing on the free plan (null on the wire): the field name is then in `locked`. */
    revenue?: MoneyMap;
    aov?: MoneyMap;
    itemsSold?: number;
    distinctProducts?: number;
    channels?: {
        channel: string;
        visitors?: number;
        orders: number;
        humanOrders?: number;
        revenue?: MoneyMap;
        aov?: MoneyMap;
        conversion?: number;
    }[];
    byClass?: {
        class: string;
        orders: number;
    }[];
    products?: {
        productId?: string;
        name: string;
        quantity: number;
        orders?: number;
        revenue?: MoneyMap;
    }[];
    carts?: {
        humans?: number;
        humanCarts?: number;
        abandoned?: number;
        shareOfHumans?: number;
        shareOfCarts?: number;
    };
    payments?: {
        method: string;
        orders: number;
    }[];
    shipping?: {
        method: string;
        orders: number;
    }[];
    locked?: string[];
}
/** The time filter as the API reads it: a backend period name, or `custom` with a range. */
export interface PeriodParams {
    period: string;
    from?: string;
    to?: string;
}
