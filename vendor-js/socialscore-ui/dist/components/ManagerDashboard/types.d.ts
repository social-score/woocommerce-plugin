/** The C5 payload of `GET /dashboard/manager` (money is a `{ currency: amount }` map, never summed across currencies). */
export type Money = Record<string, number>;
export interface SectionState {
    state: 'no_pixel' | 'no_store' | 'locked';
    reason?: string;
}
export interface ClassCount {
    class: string;
    sessions: number;
}
export interface TrafficNumbers {
    visitors?: number;
    unique_visitors?: number;
    page_views?: number;
    avg_time_on_page_s?: number | null;
    ad_visits?: number;
}
export interface TrafficSection extends TrafficNumbers {
    classes?: ClassCount[];
    channels?: {
        channel: string;
        by_class?: Record<string, number>;
        visitors?: number;
    }[];
    devices?: {
        types?: Record<string, number>;
    };
    countries?: {
        country: string;
        visitors?: number;
        sessions?: number;
    }[];
    comparison?: TrafficNumbers;
}
export interface OrdersChannel {
    channel: string;
    orders: number;
    conversion?: number | null;
    aov?: Money | null;
    visitors?: number;
    abandoned?: number;
    human_carts?: number;
}
export interface OrdersNumbers {
    total?: number;
    completed?: number;
    abandoned?: number;
    share_abandoned?: number | null;
    share_added_to_cart?: number | null;
    aov?: Money | null;
    revenue?: Money | null;
    channels?: OrdersChannel[];
}
export interface OrdersSection extends OrdersNumbers {
    top_products?: {
        product_id?: string;
        name: string;
        quantity: number;
    }[];
    /** Names of fields withheld on the free plan; their values are null. */
    locked?: string[];
    comparison?: OrdersNumbers;
}
export interface NamedShare {
    platform?: string;
    category?: string;
    label?: string;
    share: number;
}
export interface AudienceSection {
    locked?: boolean;
    /** true: every number is a synthetic teaser, never real data. */
    sample?: boolean;
    verified_customers?: number | null;
    top_segments?: {
        id: number | string;
        name: string;
        kind?: string;
        people: number;
    }[];
    top_footprint?: NamedShare[];
    top_communication?: NamedShare[];
    top_interests?: NamedShare[];
    health_signals?: {
        social_signals?: number | null;
        email?: number | null;
        phone?: number | null;
        fraud_risk?: {
            low?: number;
            medium?: number;
            high?: number;
        };
    };
    comparison?: {
        verified_customers?: number | null;
    };
}
export interface AdvertisingNumbers {
    spend?: Money | null;
    impressions?: number | null;
    clicks?: number | null;
    orders?: number | null;
    revenue?: Money | null;
    other_spend?: Money | null;
}
export interface AdvertisingSection extends AdvertisingNumbers {
    connected?: {
        google?: boolean;
        meta?: boolean;
    };
    budget?: {
        month: string;
        amount: number;
        currency: string;
    } | null;
    locked?: string[];
    comparison?: AdvertisingNumbers;
}
export interface StoreSection {
    verified_customers?: number;
    verified_orders?: number;
    business_buyers?: number;
    risky_orders?: number;
}
export interface ManagerPayload {
    period?: string;
    range?: {
        from: string;
        to: string;
    };
    previous_range?: {
        from: string;
        to: string;
    } | null;
    traffic?: TrafficSection | SectionState;
    orders?: OrdersSection | SectionState;
    audience?: AudienceSection | SectionState;
    advertising?: AdvertisingSection | SectionState;
    store?: StoreSection | SectionState | null;
}
