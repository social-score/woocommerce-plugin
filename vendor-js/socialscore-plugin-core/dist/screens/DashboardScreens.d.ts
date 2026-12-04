import type { ReactElement } from 'react';
/** Dashboard: Traffic, Orders, Audience, Advertising and the Store numbers (Verified customers, Verified orders, Business buyers, Risky orders). */
export declare function ManagerTab(): ReactElement;
/** Traffic summary: the Traffic row of the dashboard on its own. */
export declare function TrafficTab(): ReactElement;
/** Audience summary: the Audience row of the dashboard on its own (blurred sample on the free plan). */
export declare function AudienceTab(): ReactElement;
/** Orders summary from `GET .../pixel/orders`: counts, money per currency, channels, products, payments and shipping. */
export declare function OrdersTab(): ReactElement;
