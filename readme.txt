=== SocialScore for WooCommerce ===
Contributors: socialscore
Tags: woocommerce, fraud, customer data, risk, orders
Requires at least: 6.4
Tested up to: 7.1
Requires PHP: 7.4
WC requires at least: 8.0
Stable tag: 0.3.1
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

Check customers and orders with SocialScore: digital presence, email and phone quality, fraud signals and business-buyer detection inside WooCommerce.

== Description ==

SocialScore for WooCommerce connects your store to your SocialScore account. After you connect:

* A **SocialScore** menu with Dashboard, Traffic, Orders, Audience, Checks, Reports and Settings. The Dashboard shows traffic, orders, audience and advertising for a chosen period, with your verified customers, verified orders, business buyers and risky orders. Checks lists the people you checked, with name, email, phone, fraud risk, digital presence, labels and their main segment.
* Every order screen and customer profile gets a **SocialScore box**: what the visitor did on your shop (human or bot, pages read, last seen, where they came from, device, session) and, after "Explore full profile", digital presence, email quality, phone quality, fraud risk and business buyer as status chips. The orders list gets a risk column.
* New and updated orders and customers are sent to SocialScore in the background, and your existing customers and orders are imported in batches of up to 500.
* Orders get a note and a label such as "Review before shipping" or "Possible business buyer" from the check result.
* Orders that did not come from a person (a bad bot, a known bot or an AI agent) are flagged in the orders list, on the order screen and with an order note.
* **Reports** shows Agentic commerce (your traffic from the SocialScore Pixel by kind of visitor and channel, what your server caught without JavaScript, and the flagged orders), with links to the Actions and Transaction summaries in SocialScore.
* **Settings** holds automatic enrichment, the Pixel, what to do with a bad bot (flag it by default, show it substitute data, or block it), the proxy or CDN in front of the shop, and Disconnect.
* An optional **offer popup**: when you set up a popup in SocialScore, a shopper it fits sees a small dialog with your discount code. It is only ever a discount, it says the offer is personal, and it has "No thanks" and "Don't show me offers" buttons. It stores nothing on the shopper's device beyond WooCommerce's own session.
* Export and erase requests for a customer (Tools > Export / Erase Personal Data) also reach SocialScore.
* You choose when checks run automatically (new account, every account, new customer's order, every order, or manual only).

The plugin is fully functional on its own. Which checks your SocialScore plan includes is decided by the SocialScore service, not by the plugin: nothing in the plugin is locked behind a payment.

Compatible with High-Performance Order Storage (custom order tables).

== External services ==

This plugin connects to the SocialScore service (https://socialscore.io), operated by SocialScore, to check customers and orders. It is a paid service with a free tier; an account is required.

**When data is sent:** nothing is sent until an administrator clicks "Connect" on the SocialScore admin page and approves the connection in SocialScore. Before that the plugin makes no request to SocialScore. After connecting, data is sent when an order or customer is created or updated, once for the first import of existing data, and when a check is run (manually or by the automatic checks you enabled).

**Pixel:** only after you connect and switch the SocialScore Pixel on, a script from https://pixel.socialscore.io is loaded on your storefront. It sends page-level events (page views, product, cart, checkout and the order total) to SocialScore. On the default level it writes no cookie or other data to the visitor's device and sends no name, email, phone or address.

**Bots:** to recognise a bot that runs no JavaScript the plugin reads the user agent and a few other headers of each storefront request of a visitor who is not logged in. It keeps no cookie, no address and no user agent: only a count per day and kind of visitor, on your own site. Nothing about the visitor is sent to SocialScore for this. The Reports and Dashboard pages ask SocialScore for your traffic and order totals (no personal data) and the order screen asks for the kind of visit behind an order (a class and signal codes). The plugin can send a customer's email (and phone at an order) at login, registration and order only if you switch on Level 2 in SocialScore (paid plan, "Marketing data"), in the plugin, and the visitor has consented to statistics and marketing in your cookie banner; it is off by default. SocialScore keeps a comparison hash and an encrypted copy that only the main administrator can reveal, and every reveal is logged. An order an AI agent placed for a customer who already consented is added to that customer's profile. If your store is behind Cloudflare or another proxy you can tell the plugin on the Settings page; "Behind Cloudflare" is safe only when your server accepts requests from Cloudflare alone. Do not let your web server trust `X-Forwarded-For` from anyone but your own proxy: the official WordPress Docker image enables Apache `RemoteIPInternalProxy` for private networks, so when Apache sees a private peer the visitor's own `X-Forwarded-For` becomes the address the plugin reads, before the plugin sees the request.

**Offer popup:** when you use it, a shop page asks SocialScore (from your server, with the store key) whether the shopper should see an offer. The request carries the checkout reference of the shopper's cart (the same random reference the order sync sends as the cart token) or the logged-in customer's id, and the cart value. If the shopper sees the popup, or dismisses it, opts out of offers, or uses the code in an order, that is reported to SocialScore, which keeps the opt-out. Nothing is stored in the browser.

**Published address lists:** while the store is connected, a daily background job downloads the address ranges that Google, Microsoft and Cloudflare publish, to check that a request that says it is Googlebot or Bingbot is genuine and to recognise Cloudflare's addresses. The files are https://developers.google.com/static/crawling/ipranges/common-crawlers.json, https://developers.google.com/static/crawling/ipranges/special-crawlers.json, https://www.bing.com/toolbox/bingbot.json, https://www.cloudflare.com/ips-v4 and https://www.cloudflare.com/ips-v6. Those servers see only your server's address and the plugin name and version (`SocialScore/<version>`), not your site's address; nothing about your store, customers or visitors is sent to them. They are kept in one option on your site and removed when the plugin is uninstalled. Terms and privacy: Google (https://policies.google.com/terms, https://policies.google.com/privacy), Microsoft (https://www.microsoft.com/servicesagreement, https://privacy.microsoft.com/privacystatement), Cloudflare (https://www.cloudflare.com/website-terms/, https://www.cloudflare.com/privacypolicy/).

**What is sent:** your store address; for customers: email, phone, first and last name, city, postcode, country, number of orders, total paid and the date of the last order; for orders: order number, status, total, currency, date, the products (id, name, quantity, price), the payment method name, the shipping method name and cost, and shipping city, postcode and country. When an order changes status the order is sent again with its new status. Payment details, passwords and street addresses are not sent. The store key SocialScore issues stays on your server and is never sent to the browser.

**Privacy requests:** the plugin adds SocialScore to WordPress's Export Personal Data and Erase Personal Data tools. For a customer's email address, an export asks SocialScore for what it holds about that customer in your store (profile data, orders, check results), and an erasure asks SocialScore to redact that customer and their orders. Only the customer's id in your store is sent, and only while the store is connected. If the store is not connected (for example after Disconnect, which keeps the data at SocialScore until it is redacted), the plugin cannot ask SocialScore, and the erasure tool reports that data may still be retained there.

**Disconnecting:** the Disconnect button tells SocialScore to remove the store and deletes the key from your site. Uninstalling the plugin removes its options and scheduled actions. If SocialScore stops accepting the store key (for example the store was uninstalled in SocialScore), the plugin forgets the key, stops sending data and asks you to connect again.

Service: https://socialscore.io
Terms of Service: https://socialscore.io/terms
Privacy Policy: https://socialscore.io/privacy

== Installation ==

1. Install and activate WooCommerce, then this plugin.
2. Open **SocialScore** in the admin menu and click **Connect**.
3. Sign in to SocialScore as an owner or administrator and approve the connection.
4. The import of existing customers and orders starts in the background.

== Frequently Asked Questions ==

= Does the plugin contact SocialScore before I connect? =

No. The first request to SocialScore happens after you press Connect.

= Where is the source of the JavaScript? =

The admin screens are built with `@wordpress/scripts`. The readable source is in `src/js` in the plugin folder. The shared interface packages (`@socialscore/ui`, `@socialscore/plugin-core`) are included unpacked in the `vendor-js` folder of the plugin; the original TypeScript source of each is embedded in its source map (`dist/index.js.map`, field `sourcesContent`). The same source, with the build tools, is public at https://github.com/social-score/woocommerce-plugin. To rebuild, run `npm ci && npm run build` in the plugin folder. The small script that loads the Pixel (see External services) is printed as it is in `assets/pixel/loader.js`; the Pixel script it loads is served by SocialScore.

React and ReactDOM are not part of the plugin: the screens use the copies WordPress ships (script handles `react` and `react-dom`, listed in `build/*.asset.php`). WordPress 6.4 (React 18.2) is enough; the shared packages need React 18.2 or newer. `react/jsx-runtime`, which WordPress registers only from 6.6, is provided by the small shim `src/js/jsx-runtime-shim.ts` on top of WordPress's `react`.

= Which permission do I need? =

The `manage_woocommerce` capability (Shop manager and Administrator).

== Changelog ==

= 0.3.1 =
* Dashboard Orders box: a table per channel with visitors, completed orders, conversion, average order value and abandoned carts.
* Dashboard money figures show the change against the previous period (when both periods are in one currency).
* Agentic commerce report: the Bad bots card shows bad bots first; AI agents and known bots are in a detail below.
* Customer profile says Digital Signals; the manual setting names the Explore full profile button.
* Boxes that cannot be shown explain why in plain words.

= 0.3.0 =
* New SocialScore menu: Dashboard, Traffic, Orders, Audience, Checks, Reports and Settings. Disconnect is on Settings only.
* Order box shows the visit before a check (human or bot, pages, source, device) and status chips after it.
* Customer profile page in WordPress; Agentic commerce report; Checks table with the new columns.
* Orders now send their status, payment method, shipping method and shipping cost.
* Optional personalised discount popup decided by SocialScore, for human visitors only, with a one-click opt-out.

= 0.2.1 =
* WordPress.org readiness: readable Pixel loader, external services documented, SocialScore/<version> user agent for address-range downloads.

= 0.2.0 =
* Pixel contract v4: no order cookies, login event.
* Not-from-a-human flag, bot detection without JavaScript, bad-bot modes, reports page.
* Level 2 identity from login, registration and orders (off until enabled on the SocialScore side).

= 0.1.0 =
* First release: connect, dashboard, check panel, order and customer sync, automatic checks, labels, personal data export and erase.

== Upgrade Notice ==

= 0.3.1 =
Orders per channel on the dashboard and a clearer Bad bots report.

= 0.3.0 =
New SocialScore menu, order box and customer profile; Disconnect moved to Settings.

= 0.2.1 =
WordPress.org readiness fixes, no change in behaviour.

= 0.2.0 =
Pixel v4, bot protection and Level 2 support.

= 0.1.0 =
First release.
