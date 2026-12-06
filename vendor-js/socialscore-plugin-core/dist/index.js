import { createContext as e, useCallback as t, useContext as n, useEffect as r, useMemo as i, useRef as a, useState as o } from "react";
import { Fragment as s, jsx as c, jsxs as l } from "react/jsx-runtime";
import { Badge as u, BarList as d, Box as f, Button as p, Card as m, Checkbox as h, EmptyState as g, KpiTile as _, ManagerDashboard as v, PeriodPicker as y, PieChart as b, Spinner as x, StatusChip as S, Switch as C, Tab as w, TabList as T, TabPanel as E, Table as D, Tabs as ee, getLevel as O, periodToQuery as te } from "@socialscore/ui";
//#region src/api/case.ts
var ne = (e) => e.replace(/_([a-z0-9])/g, (e, t) => t.toUpperCase()), re = (e) => e.replace(/[A-Z]/g, (e) => `_${e.toLowerCase()}`);
function ie(e) {
	return typeof e == "object" && !!e && !Array.isArray(e);
}
function k(e) {
	if (Array.isArray(e)) return e.map((e) => k(e));
	if (!ie(e)) return e;
	let t = {};
	return Object.entries(e).forEach(([e, n]) => {
		n !== null && (t[ne(e)] = k(n));
	}), t;
}
function A(e) {
	if (Array.isArray(e)) return e.map(A);
	if (!ie(e)) return e;
	let t = {};
	return Object.entries(e).forEach(([e, n]) => {
		t[re(e)] = A(n);
	}), t;
}
//#endregion
//#region src/api/errors.ts
var j = class extends Error {
	constructor(e, t, n, r) {
		super(n ?? t ?? `Request failed with status ${e}`), this.name = "ApiError", this.status = e, this.code = t, this.retryAfter = r;
	}
};
//#endregion
//#region src/api/client.ts
function ae(e) {
	return new Map(e.map((e) => [e.externalId, e.id]));
}
function M(e) {
	let t = new URLSearchParams({ period: e.period });
	return e.period === "custom" && (e.from && t.set("from", e.from), e.to && t.set("to", e.to)), `?${t.toString()}`;
}
function oe() {
	let e = globalThis.crypto;
	return e && typeof e.randomUUID == "function" ? e.randomUUID() : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
}
async function se(e) {
	let t = await e.text();
	if (t) try {
		return JSON.parse(t);
	} catch {
		return;
	}
}
function ce(e, t) {
	let n = t && typeof t == "object" ? t : {}, r = n.detail && typeof n.detail == "object" ? n.detail : n, i = typeof r.code == "string" ? r.code : typeof n.detail == "string" ? n.detail : void 0, a = typeof r.message == "string" ? r.message : void 0, o = e.headers.get("Retry-After"), s = o !== null && /^\d+$/.test(o) ? Number(o) : void 0;
	return new j(e.status, i, a, s);
}
var le = class {
	constructor(e, t) {
		this.host = e, this.storePath = `/api/v2/stores/${encodeURIComponent(String(t))}`;
	}
	async request(e, t, n = {}) {
		let r = {
			Accept: "application/json",
			...n.headers
		}, i = {
			method: e,
			headers: r
		};
		n.body !== void 0 && (r["Content-Type"] = "application/json", i.body = JSON.stringify(A(n.body)));
		let a = await this.host.apiFetch(t, i), o = await se(a);
		if (!a.ok) throw ce(a, o);
		return n.raw ? o : k(o);
	}
	getSettings() {
		return this.request("GET", `${this.storePath}/settings`);
	}
	updateSettings(e) {
		return this.request("PATCH", `${this.storePath}/settings`, { body: e });
	}
	getCostEstimate() {
		return this.request("GET", `${this.storePath}/settings/estimate?trigger=every_account`);
	}
	uninstall(e = {}) {
		return this.request("DELETE", e.redact ? `${this.storePath}?redact=true` : this.storePath);
	}
	pushCustomers(e) {
		return this.request("POST", `${this.storePath}/customers:batch`, { body: { customers: e } });
	}
	pushOrders(e) {
		return this.request("POST", `${this.storePath}/orders:batch`, { body: { orders: e } });
	}
	runCheck(e, t = oe()) {
		let n = e.orderExternalId === void 0 ? { customerExternalId: e.customerExternalId } : { orderExternalId: e.orderExternalId };
		return this.request("POST", `${this.storePath}/checks`, {
			body: n,
			headers: { "Idempotency-Key": t }
		});
	}
	getCustomerProfile(e) {
		return this.request("GET", `${this.storePath}/customers/${encodeURIComponent(e)}/profile`);
	}
	getOrderProfile(e) {
		return this.request("GET", `${this.storePath}/orders/${encodeURIComponent(e)}/profile`);
	}
	getCustomerSession(e) {
		return this.request("GET", `${this.storePath}/customers/${encodeURIComponent(e)}/session`);
	}
	getOrderSession(e) {
		return this.request("GET", `${this.storePath}/orders/${encodeURIComponent(e)}/session`);
	}
	getPixel() {
		return this.request("GET", `${this.storePath}/pixel`);
	}
	setPixel(e) {
		return this.request("PATCH", `${this.storePath}/pixel`, { body: { enabled: e } });
	}
	getOverview() {
		return this.request("GET", `${this.storePath}/overview`);
	}
	listCheckedCustomers(e, t) {
		return this.request("GET", `${this.storePath}/customers?checked=true&page=${e}&page_size=${t}`);
	}
	getManager(e) {
		return this.request("GET", `${this.storePath}/manager${M(e)}`, { raw: !0 });
	}
	async getPixelOrders(e) {
		let t = await this.request("GET", `${this.storePath}/pixel/orders${M(e)}`);
		return t.block ?? t;
	}
	getAudienceSummary(e) {
		return this.request("GET", `/api/v2/audience/summary${M(e)}`, { raw: !0 });
	}
	async listSegments() {
		return (await this.request("GET", "/api/v2/segments")).items;
	}
	exportCustomer(e) {
		return this.request("GET", `${this.storePath}/customers/${encodeURIComponent(e)}/export`);
	}
	redactCustomer(e) {
		return this.request("DELETE", `${this.storePath}/customers/${encodeURIComponent(e)}`);
	}
	createHook(e) {
		return this.request("POST", "/api/v2/hooks", { body: e });
	}
	deleteHook(e) {
		return this.request("DELETE", `/api/v2/hooks/${encodeURIComponent(String(e))}`);
	}
	getHookSamples(e) {
		return this.request("GET", `/api/v2/hooks/samples/${encodeURIComponent(e)}`);
	}
}, ue = e(null);
//#endregion
//#region src/PluginProvider.tsx
function de({ host: e, storeId: t, children: n }) {
	let r = String(t), a = i(() => ({
		host: e,
		storeId: r,
		api: new le(e, r)
	}), [e, r]);
	return /* @__PURE__ */ c(ue.Provider, {
		value: a,
		children: n
	});
}
//#endregion
//#region src/messages.ts
var N = {
	"common.loading": "Loading...",
	"common.retry": "Try again",
	"common.back": "Back",
	"common.save": "Save changes",
	"common.cancel": "Cancel",
	"common.none": "None",
	"common.yes": "Yes",
	"common.no": "No",
	"error.generic": "Something went wrong. Try again in a moment.",
	"error.planRequired": "Checks need a paid SocialScore plan. Upgrade in SocialScore to use them.",
	"error.rateLimited": "Too many requests. Try again in {seconds} seconds.",
	"error.rateLimitedNoWait": "Too many requests. Try again in a moment.",
	"error.unauthorized": "Your SocialScore connection has expired. Connect the store again.",
	"level.strong": "Strong",
	"level.medium": "Medium",
	"level.weak": "Weak",
	"label.review_before_shipping": "Review before shipping",
	"label.possible_business_buyer": "Possible business buyer",
	"check.title": "SocialScore",
	"check.button": "Check",
	"check.checking": "Checking...",
	"check.done": "Check finished",
	"check.digitalPresence": "Digital presence",
	"check.emailQuality": "Email quality",
	"check.phoneQuality": "Phone quality",
	"check.fraudRisk": "Fraud risk",
	"check.businessBuyer": "Business buyer",
	"check.businessBuyerYes": "Business email",
	"check.businessBuyerNo": "Not detected",
	"check.noSignals": "No signals available for this profile yet.",
	"check.replayWithoutProfile": "This is a repeat of an earlier check and your organization stores no profiles. Check again to see the signals.",
	"check.seeFullProfile": "See full profile",
	"session.title": "Visit on the shop",
	"session.class.human": "Human",
	"session.class.lurker": "Passive visitor",
	"session.class.info_bot": "Known bot",
	"session.class.ai_agent": "AI agent",
	"session.class.bad_bot": "Bad bot",
	"session.signals": "Why the Pixel classified the visit this way",
	"session.signal.webdriver": "Controlled by an automation tool",
	"session.signal.headless_ua": "Headless browser",
	"session.signal.software_gpu": "Software graphics renderer, as in virtual machines",
	"session.signal.empty_screen": "No screen size reported",
	"session.signal.no_interaction": "No mouse, key or scroll",
	"session.signal.idle_heartbeats": "Stayed on the page with no activity",
	"session.signal.page_burst": "Many pages in a very short time",
	"session.signal.device_farm": "Device farm: many devices run by one operator",
	"session.signal.fp_many_ips": "The same device from many networks",
	"session.signal.impossible_device": "Device values that no real device has",
	"session.signal.tz_country_mismatch": "Time zone does not fit the country",
	"session.signal.lang_country_mismatch": "Browser language does not fit the country",
	"session.signal.robotic_typing": "Typing with machine-like rhythm",
	"session.signal.signature_agent": "Signed as an AI agent",
	"session.signal.declared_bot": "Declares itself as a bot",
	"session.signal.declared_agent": "Declares itself as an AI agent",
	"session.pages": "Pages read: {count}",
	"session.lastSeen": "Last seen {date}",
	"session.deviceFarm": "A visit came from a device farm. Treat it with caution.",
	"dashboard.title": "SocialScore",
	"dashboard.tabs": "SocialScore sections",
	"dashboard.tab.overview": "Overview",
	"dashboard.tab.profiles": "Profiles",
	"dashboard.tab.segments": "Segments",
	"dashboard.tab.settings": "Settings",
	"dashboard.tab.dashboard": "Dashboard",
	"dashboard.tab.traffic": "Traffic",
	"dashboard.tab.orders": "Orders",
	"dashboard.tab.audience": "Audience",
	"dashboard.tab.checks": "Checks",
	"dashboard.manager.title": "Manager dashboard",
	"dashboard.manager.noStore": "Connect a store to see the dashboard.",
	"orders.title": "Orders",
	"orders.total": "Orders",
	"orders.attributed": "With a known source",
	"orders.unattributed": "Unattributed",
	"orders.repeat": "Repeat orders",
	"orders.human": "From humans",
	"orders.bot": "From bots",
	"orders.completed": "Completed",
	"orders.pending": "Pending",
	"orders.cancelled": "Cancelled",
	"orders.refunded": "Refunded",
	"orders.revenue": "Revenue",
	"orders.aov": "Average order value",
	"orders.itemsSold": "Items sold",
	"orders.distinctProducts": "Different products",
	"orders.abandoned": "Abandoned carts",
	"orders.abandonedShare": "Share of human carts abandoned",
	"orders.byChannel": "Orders by channel",
	"orders.byClass": "Orders by visitor kind",
	"orders.products": "Top products",
	"orders.payments": "Payment methods",
	"orders.shipping": "Shipping methods",
	"orders.locked": "Revenue and order values are part of a paid SocialScore plan.",
	"orders.empty": "No orders for this period yet.",
	"orders.unattributedChannel": "Unattributed",
	"checks.segmentsSummary": "Segments",
	"checks.segmentsCount": "{count} segments",
	"checks.segmentsNone": "No segments yet.",
	"checks.segmentPeople": "{name}: {people} people",
	"overview.checkedCustomers": "Checked customers",
	"overview.checkedOrders": "Checked orders",
	"overview.businessBuyers": "Business buyers",
	"overview.riskyOrders": "Risky orders",
	"overview.riskyOrdersEmpty": "No risky orders so far.",
	"overview.riskyOrdersCaption": "Orders to review before shipping",
	"overview.fewerThanFive": "Fewer than 5",
	"overview.column.order": "Order",
	"overview.column.placed": "Placed",
	"overview.column.total": "Total",
	"overview.column.labels": "Labels",
	"overview.viewOrder": "View profile of order {id}",
	"profiles.caption": "Checked customers",
	"profiles.empty": "No customers have been checked yet.",
	"profiles.column.customer": "Customer",
	"profiles.column.email": "Email",
	"profiles.column.phone": "Phone",
	"profiles.column.fraud": "Fraud risk",
	"profiles.column.presence": "Digital presence",
	"profiles.column.labels": "Labels",
	"profiles.column.segment": "Segment",
	"profiles.open": "Open profile of {id}",
	"profiles.noSegment": "None",
	"segments.title": "Segments and audiences",
	"segments.empty": "No segments yet.",
	"segments.caption": "Segments",
	"segments.column.name": "Segment",
	"segments.column.size": "People",
	"segments.sizeBand.small": "Fewer than 5",
	"segments.editInSocialScore": "This list is read-only here. Create and edit segments and audiences in SocialScore.",
	"profile.title": "Profile",
	"profile.loading": "Loading profile...",
	"profile.empty": "No profile data is available for this record yet.",
	"profile.masked": "Hidden for your role",
	"profile.confidence": "Confidence: {level}",
	"profile.noValue": "No value",
	"profile.category.general": "General info",
	"profile.category.behavior": "Behavior",
	"profile.category.digitalFootprint": "Digital footprint",
	"profile.category.b2b": "Business buyer",
	"profile.category.email": "Email details",
	"profile.category.phone": "Phone details",
	"profile.category.interests": "Interests",
	"profile.row.name": "Name",
	"profile.row.mainInterests": "Main interests",
	"profile.row.visitorKind": "Human or bot",
	"profile.row.socialSignals": "Digital Signals",
	"profile.row.segments": "Similarity segments",
	"profile.row.deviceType": "Device type",
	"profile.row.language": "Language",
	"profile.row.currency": "Currency",
	"profile.row.location": "Location",
	"profile.row.fraudRisk": "Fraud risk",
	"profile.row.lastVisit": "Last visit",
	"profile.row.cameFrom": "Came from",
	"profile.row.signals": "Signals",
	"profile.row.visits30d": "Visits in 30 days",
	"profile.row.lastSeen": "Last seen",
	"profile.row.accountsFound": "Accounts found",
	"profile.row.socialAccounts": "Social accounts",
	"profile.row.chatAccounts": "Chat accounts",
	"profile.row.isBusinessEmail": "Is business email",
	"profile.row.employer": "Employer",
	"profile.row.companyDomain": "Company domain",
	"profile.row.email": "Email",
	"profile.row.emailDisposable": "Disposable email",
	"profile.row.emailScore": "Email score",
	"profile.row.phone": "Phone",
	"profile.row.phoneValid": "Valid",
	"profile.row.phoneCountry": "Country",
	"profile.row.phoneCarrier": "Carrier",
	"profile.row.phoneDisposable": "Disposable",
	"profile.row.phoneScore": "Phone score",
	"profile.row.interestSignals": "{interest} signals",
	"fraud.low": "Low",
	"fraud.medium": "Medium",
	"fraud.high": "High",
	"settings.title": "Automatic enrichment",
	"settings.intro": "Choose when SocialScore checks customers and orders automatically.",
	"settings.status": "Connection status",
	"settings.status.active": "Connected",
	"settings.status.disconnected": "Disconnected",
	"settings.status.uninstalled": "Uninstalled",
	"settings.disconnectedNote": "The SocialScore member who connected this store is no longer active, so customer details are hidden. Connect the store again.",
	"settings.trigger.onNewAccount": "On a new account",
	"settings.trigger.everyAccount": "For every account (including existing ones)",
	"settings.trigger.orderNewCustomer": "On an order from a new customer",
	"settings.trigger.orderAnyCustomer": "On an order from any customer",
	"settings.trigger.manualOnly": "Manual only (Explore full profile button)",
	"settings.costPreview": "Turning this on will run up to {count} Explores. {reused} customers already have a valid check and cost nothing.",
	"settings.costLoading": "Counting how many checks this will run...",
	"settings.costConfirm": "Turn on for every account",
	"settings.saved": "Settings saved",
	"settings.saveFailed": "Settings were not saved.",
	"pixel.title": "Pixel",
	"pixel.toggle": "Pixel: tell SocialScore how visits to your shop behave",
	"pixel.intro": "The Pixel is a script on your shop that classifies each visit as a person, a passive visitor, a bad bot or an AI agent. It shows the class on orders and customers.",
	"pixel.consent": "The Pixel is a security tool. It protects your shop from bots, AI agents and automated fraud, so it runs on every visit and does not need a cookie banner. It keeps working when a visitor declines cookies. When your shop has a banner (TCF, WP Consent API, CookieYes, Cookiebot or the Shopify banner), the Pixel records the visitor's choice. List the Pixel as a security tool in your privacy and cookie policy.",
	"pixel.siteId": "Site id: {siteId}",
	"pixel.saved": "Pixel switched on",
	"pixel.savedOff": "Pixel switched off",
	"pixel.mainOnly": "Only the Main user of your SocialScore company can switch the Pixel.",
	"connect.title": "Connect your store to SocialScore",
	"connect.description.woocommerce": "Log in to SocialScore and approve access. Your WooCommerce store is then linked to your organization.",
	"connect.description.shopify": "Log in to SocialScore and approve access. Your Shopify store is then linked to your organization.",
	"connect.button": "Connect to SocialScore"
};
//#endregion
//#region src/lib/format.ts
function P(e) {
	return `profile/${e.kind}/${encodeURIComponent(e.externalId)}`;
}
function fe(e, t) {
	if (e === void 0) return "";
	let n = Number(e);
	if (!t || Number.isNaN(n)) return t ? `${e} ${t}` : String(e);
	try {
		return new Intl.NumberFormat(void 0, {
			style: "currency",
			currency: t
		}).format(n);
	} catch {
		return `${e} ${t}`;
	}
}
function F(e) {
	if (!e) return "";
	let t = new Date(e);
	return Number.isNaN(t.getTime()) ? e : t.toLocaleDateString();
}
function pe(e) {
	let t = e.replace(/([A-Z])/g, " $1").toLowerCase().trim();
	return t.charAt(0).toUpperCase() + t.slice(1);
}
//#endregion
//#region src/hooks/usePlugin.ts
function I() {
	let e = n(ue);
	if (!e) throw Error("Plugin screens must be rendered inside <PluginProvider>");
	return e;
}
var L = () => I().api, R = () => I().host;
function me(e, t) {
	return t ? e.replace(/\{(\w+)\}/g, (e, n) => n in t ? String(t[n]) : e) : e;
}
function z() {
	let { host: e } = I();
	return t((t, n) => {
		let r = e.t?.(t, n);
		return r && r !== t ? r : me(N[t], n);
	}, [e]);
}
//#endregion
//#region src/components/CheckLabels.tsx
function B({ labels: e }) {
	let t = z();
	return e.length === 0 ? null : /* @__PURE__ */ c("ul", {
		className: "ss-pc-labels",
		children: e.map((e) => /* @__PURE__ */ c("li", { children: /* @__PURE__ */ c(u, {
			variant: e === "review_before_shipping" ? "warning" : "neutral",
			children: t(`label.${e}`)
		}) }, e))
	});
}
//#endregion
//#region src/lib/labels.ts
var he = {
	gambling: "Games",
	adult: "LifeStyle"
};
function ge(e) {
	return he[e.toLowerCase()] ?? pe(e.replace(/_/g, " ").replace(/\s+/g, " "));
}
function V(e) {
	if (e === "weak") return "low";
	if (e === "medium") return "medium";
	if (e === "strong") return "high";
}
function _e(e) {
	if (!(typeof e != "number" || Number.isNaN(e))) return e >= 70 ? "high" : e >= 40 ? "medium" : "low";
}
var H = {
	low: "ok",
	medium: "warning",
	high: "stop"
};
function ve(e) {
	let t = e <= 1 ? e * 100 : e;
	return `${Math.round(t)}%`;
}
function ye(e, t) {
	let n = (e ?? "").trim().split(/\s+/).filter(Boolean);
	return n.length === 0 ? t.slice(0, 2).toUpperCase() : n.slice(0, 2).map((e) => e.charAt(0).toUpperCase()).join("");
}
//#endregion
//#region src/components/CheckSignals.tsx
var be = {
	strong: "ok",
	medium: "warning",
	weak: "stop"
};
function xe({ profile: e }) {
	let t = z(), n = e.categories.healthSignals?.fields, r = e.categories.b2b?.fields.isBusinessEmail, i = n?.fraudRisk ?? n?.fraudScore, a = n?.fraudRisk?.value ?? V(n?.fraudScore?.valueLevel) ?? _e(n?.fraudScore?.value), o = [
		{
			key: "presence",
			label: t("check.digitalPresence"),
			field: n?.socialScore
		},
		{
			key: "email",
			label: t("check.emailQuality"),
			field: n?.emailScore
		},
		{
			key: "phone",
			label: t("check.phoneQuality"),
			field: n?.phoneScore
		},
		{
			key: "fraud",
			label: t("check.fraudRisk"),
			field: i,
			risk: a
		}
	].filter((e) => e.field);
	return o.length === 0 && !r ? /* @__PURE__ */ c("p", {
		className: "ss-pc-muted",
		children: t("check.noSignals")
	}) : /* @__PURE__ */ l("ul", {
		className: "ss-pc-signals",
		children: [o.map(({ key: e, label: n, field: r, risk: i }) => /* @__PURE__ */ c("li", {
			className: "ss-pc-signal",
			children: i && !r?.masked ? /* @__PURE__ */ c(S, {
				level: H[i],
				label: n,
				value: t(`fraud.${i}`)
			}) : r?.value === void 0 || e === "fraud" || typeof r.value != "number" ? /* @__PURE__ */ l(s, { children: [/* @__PURE__ */ c("span", {
				className: "ss-pc-signal-label",
				children: n
			}), /* @__PURE__ */ c("span", {
				className: "ss-pc-muted",
				children: r?.masked ? t("profile.masked") : t("profile.noValue")
			})] }) : /* @__PURE__ */ c(S, {
				level: be[O(r.value)] ?? "warning",
				label: n,
				value: Math.round(r.value)
			})
		}, e)), r && /* @__PURE__ */ l("li", {
			className: "ss-pc-signal",
			children: [/* @__PURE__ */ c("span", {
				className: "ss-pc-signal-label",
				children: t("check.businessBuyer")
			}), /* @__PURE__ */ c("span", { children: r.value === void 0 ? r.masked ? t("profile.masked") : t("profile.noValue") : r.value ? t("check.businessBuyerYes") : t("check.businessBuyerNo") })]
		})]
	});
}
//#endregion
//#region src/hooks/useErrorText.ts
function Se() {
	let e = z();
	return (t) => {
		if (t instanceof j) {
			if (t.status === 402 || t.code === "plan_required") return e("error.planRequired");
			if (t.status === 429) return t.retryAfter === void 0 ? e("error.rateLimitedNoWait") : e("error.rateLimited", { seconds: t.retryAfter });
			if (t.status === 401) return e("error.unauthorized");
		}
		return e("error.generic");
	};
}
//#endregion
//#region src/components/ErrorNote.tsx
function U({ error: e, onRetry: t }) {
	let n = z(), r = Se()(e);
	return /* @__PURE__ */ l("div", {
		role: "alert",
		className: "ss-pc-error",
		children: [/* @__PURE__ */ c("p", {
			className: "ss-pc-error-text",
			children: r
		}), t && /* @__PURE__ */ c(p, {
			variant: "outlined-primary",
			onClick: t,
			children: n("common.retry")
		})]
	});
}
//#endregion
//#region src/hooks/useResource.ts
function W(e) {
	let [n, i] = o({ loading: !0 }), [a, s] = o(0);
	r(() => {
		let t = !1;
		return i((e) => ({
			data: e.data,
			loading: !0
		})), e().then((e) => {
			t || i({
				data: e,
				loading: !1
			});
		}, (e) => {
			t || i({
				error: e,
				loading: !1
			});
		}), () => {
			t = !0;
		};
	}, [e, a]);
	let c = t(() => s((e) => e + 1), []);
	return {
		...n,
		reload: c
	};
}
//#endregion
//#region src/components/SessionClass.tsx
var Ce = {
	human: "success",
	lurker: "neutral",
	info_bot: "neutral",
	ai_agent: "warning",
	bad_bot: "error"
}, we = [
	"webdriver",
	"headless_ua",
	"software_gpu",
	"empty_screen",
	"no_interaction",
	"idle_heartbeats",
	"page_burst",
	"device_farm",
	"fp_many_ips",
	"impossible_device",
	"tz_country_mismatch",
	"lang_country_mismatch",
	"robotic_typing",
	"signature_agent",
	"declared_bot",
	"declared_agent"
];
function Te(e) {
	return we.includes(e);
}
function Ee({ kind: e, externalId: n }) {
	let r = L(), i = z(), { data: a, error: o } = W(t(() => e === "order" ? r.getOrderSession(n) : r.getCustomerSession(n), [
		r,
		e,
		n
	]));
	if (o !== void 0 || !a) return null;
	let s = Object.prototype.hasOwnProperty.call(Ce, a.class);
	return /* @__PURE__ */ l("section", {
		className: "ss-pc-session",
		"aria-label": i("session.title"),
		children: [
			/* @__PURE__ */ l("p", {
				className: "ss-pc-text",
				children: [/* @__PURE__ */ c(u, {
					variant: s ? Ce[a.class] : "neutral",
					children: s ? i(`session.class.${a.class}`) : a.class
				}), " "]
			}),
			a.signals && a.signals.length > 0 && /* @__PURE__ */ c("ul", {
				className: "ss-pc-muted",
				"aria-label": i("session.signals"),
				children: a.signals.map((e) => /* @__PURE__ */ c("li", { children: Te(e) ? i(`session.signal.${e}`) : e }, e))
			}),
			/* @__PURE__ */ l("p", {
				className: "ss-pc-muted",
				children: [
					i("session.pages", { count: a.pages }),
					" · ",
					i("session.lastSeen", { date: F(a.lastSeenAt) })
				]
			}),
			a.deviceFarm && /* @__PURE__ */ c("p", {
				className: "ss-pc-muted",
				children: i("session.deviceFarm")
			})
		]
	});
}
//#endregion
//#region src/screens/CheckPanel.tsx
function De({ kind: e, externalId: t }) {
	let n = L(), r = R(), i = z(), [u, d] = o(!1), [f, h] = o(), [g, _] = o(), v = a(void 0);
	return /* @__PURE__ */ c(m, {
		title: i("check.title"),
		headingLevel: 3,
		hideWhenEmpty: !1,
		children: /* @__PURE__ */ l("div", {
			className: "ss-pc-panel",
			children: [
				/* @__PURE__ */ c(Ee, {
					kind: e,
					externalId: t
				}),
				f && /* @__PURE__ */ l(s, { children: [
					/* @__PURE__ */ c(B, { labels: f.labels }),
					f.profile && /* @__PURE__ */ c(xe, { profile: f.profile }),
					f.replayWithoutProfile && /* @__PURE__ */ c("p", {
						className: "ss-pc-muted",
						children: i("check.replayWithoutProfile")
					})
				] }),
				g !== void 0 && /* @__PURE__ */ c(U, { error: g }),
				u && /* @__PURE__ */ c(x, { label: i("check.checking") }),
				/* @__PURE__ */ l("div", {
					className: "ss-pc-actions",
					children: [/* @__PURE__ */ c(p, {
						variant: "contained-primary",
						disabled: u,
						onClick: async () => {
							d(!0), _(void 0), v.current ??= oe();
							try {
								let r = e === "order" ? { orderExternalId: t } : { customerExternalId: t };
								h(await n.runCheck(r, v.current)), v.current = void 0;
							} catch (e) {
								_(e);
							} finally {
								d(!1);
							}
						},
						children: i("check.button")
					}), f && /* @__PURE__ */ c(p, {
						variant: "link",
						onClick: () => r.navigate(P({
							kind: e,
							externalId: t
						})),
						children: i("check.seeFullProfile")
					})]
				})
			]
		})
	});
}
function Oe(e) {
	return /* @__PURE__ */ c(De, { ...e }, `${e.kind}:${e.externalId}`);
}
//#endregion
//#region src/screens/ConnectScreen.tsx
function ke({ connectUrl: e }) {
	let t = R(), n = z();
	return /* @__PURE__ */ l(m, {
		title: n("connect.title"),
		headingLevel: 2,
		children: [/* @__PURE__ */ c("p", {
			className: "ss-pc-text",
			children: n(`connect.description.${t.platform}`)
		}), /* @__PURE__ */ c(p, {
			variant: "contained-primary",
			size: "lg",
			fullWidth: !0,
			onClick: () => t.navigate(e),
			children: n("connect.button")
		})]
	});
}
//#endregion
//#region src/components/FieldRow.tsx
function Ae(e, t, n) {
	return typeof e == "boolean" ? e ? t : n : typeof e == "object" ? JSON.stringify(e) : String(e);
}
function je({ label: e, field: t }) {
	let n = z(), r = t.confidenceLevel;
	return /* @__PURE__ */ l("div", {
		className: "ss-pc-field",
		children: [/* @__PURE__ */ c("dt", {
			className: "ss-pc-field-label",
			children: e
		}), /* @__PURE__ */ l("dd", {
			className: "ss-pc-field-body",
			children: [/* @__PURE__ */ c("span", {
				className: "ss-pc-field-value",
				children: t.masked ? n("profile.masked") : t.value === void 0 ? n("profile.noValue") : Ae(t.value, n("common.yes"), n("common.no"))
			}), r && /* @__PURE__ */ c(u, {
				variant: r,
				"aria-label": n("profile.confidence", { level: n(`level.${r}`) }),
				children: n(`level.${r}`)
			})]
		})]
	});
}
//#endregion
//#region src/lib/profile.ts
function Me(e) {
	return typeof e == "object" && !!e && ("masked" in e || "source" in e);
}
function Ne(e) {
	return {
		value: e,
		masked: !1
	};
}
//#endregion
//#region src/screens/ProfileView.tsx
function G(e) {
	return e && e.status === "available" ? e.fields : {};
}
var K = (e) => !!e && Me(e) && (e.masked || e.value !== void 0);
function q(e, t, n) {
	return K(n) ? [{
		key: e,
		label: t,
		field: n
	}] : [];
}
function J(e, t, n) {
	return n ? [{
		key: e,
		label: t,
		field: Ne(n)
	}] : [];
}
function Pe(e) {
	let t = G(e.categories.healthSignals), n = t.fraudRisk;
	if (n?.masked) return { field: n };
	if (n?.value) return { risk: n.value };
	let r = t.fraudScore;
	return r?.masked ? { field: r } : { risk: V(r?.valueLevel) ?? _e(r?.value) };
}
function Fe(e, t) {
	return e.map((e) => {
		let n = `session.signal.${e}`, r = t(n);
		return r === n || r === void 0 ? pe(e.replace(/_/g, " ")) : r;
	}).join(", ");
}
function Ie(e, t, n) {
	let r = e.categories, i = G(r.identity), a = G(r.healthSignals), o = G(r.interests), s = G(r.segments), l = G(r.onSiteBehavior), u = G(r.digitalFootprint), d = G(r.b2b), f = G(r.contact), p = t?.class ?? l.lastClass?.value, m = p ? n(`session.class.${p}`) : void 0, h = [...o.categories ?? []].filter((e) => typeof e.score?.value == "number").sort((e, t) => (t.score.value ?? 0) - (e.score.value ?? 0)), { risk: g, field: _ } = Pe(e), v = [
		...q("name", n("profile.row.name"), i.names?.find(K)),
		...J("mainInterests", n("profile.row.mainInterests"), h.slice(0, 3).map((e) => ge(e.category)).join(", ")),
		...J("visitorKind", n("profile.row.visitorKind"), m),
		...q("socialSignals", n("profile.row.socialSignals"), a.socialScore),
		...J("segments", n("profile.row.segments"), (s.similarity ?? []).map((e) => e.segmentLabel).filter(Boolean).slice(0, 3).join(", ")),
		...J("deviceType", n("profile.row.deviceType"), t?.deviceType ?? l.deviceType?.value),
		...q("language", n("profile.row.language"), i.language),
		...q("currency", n("profile.row.currency"), i.currency),
		...q("location", n("profile.row.location"), i.locations?.find(K) ?? (e.subject.country ? Ne(e.subject.country) : void 0))
	];
	_ ? v.push({
		key: "fraudRisk",
		label: n("profile.row.fraudRisk"),
		field: _
	}) : g && v.push({
		key: "fraudRisk",
		label: n("profile.row.fraudRisk"),
		node: /* @__PURE__ */ c(S, {
			level: H[g],
			label: n(`fraud.${g}`)
		})
	});
	let y = t?.signals ?? l.lastSignals?.value, b = [
		...J("lastVisit", n("profile.row.lastVisit"), m),
		...J("cameFrom", n("profile.row.cameFrom"), t?.channel ?? l.channel?.value),
		...J("signals", n("profile.row.signals"), y?.length ? Fe(y, n) : void 0),
		...q("visits30d", n("profile.row.visits30d"), l.sessions30d),
		...J("lastSeen", n("profile.row.lastSeen"), F(t?.lastSeenAt ?? l.lastSeenAt?.value))
	];
	return [
		{
			name: "general",
			rows: v
		},
		{
			name: "behavior",
			rows: b
		},
		{
			name: "digitalFootprint",
			rows: [
				...q("accounts", n("profile.row.accountsFound"), u.registeredCount),
				...q("social", n("profile.row.socialAccounts"), u.socialMediaAccountsCount),
				...q("chat", n("profile.row.chatAccounts"), u.chatAccountsCount)
			]
		},
		{
			name: "b2b",
			rows: [
				...q("isBusiness", n("profile.row.isBusinessEmail"), d.isBusinessEmail),
				...q("employer", n("profile.row.employer"), d.employer),
				...q("domain", n("profile.row.companyDomain"), d.companyDomain)
			]
		},
		{
			name: "email",
			rows: [
				...q("email", n("profile.row.email"), e.subject.email),
				...q("disposable", n("profile.row.emailDisposable"), a.emailDisposable),
				...q("score", n("profile.row.emailScore"), a.emailScore)
			]
		},
		{
			name: "phone",
			rows: [
				...q("phone", n("profile.row.phone"), e.subject.phone),
				...q("valid", n("profile.row.phoneValid"), f.phoneValid),
				...q("country", n("profile.row.phoneCountry"), f.phoneCountry),
				...q("carrier", n("profile.row.phoneCarrier"), f.phoneCarrier),
				...q("disposable", n("profile.row.phoneDisposable"), a.phoneDisposable),
				...q("score", n("profile.row.phoneScore"), a.phoneScore)
			]
		},
		{
			name: "interests",
			rows: h.flatMap((e, t) => q(`interest-${t}`, n("profile.row.interestSignals", { interest: ge(e.category) }), e.score))
		}
	].filter((e) => e.rows.length > 0);
}
function Le({ kind: e, externalId: n, onBack: r }) {
	let i = L(), a = z(), { data: o, error: s, loading: u, reload: d } = W(t(() => e === "order" ? i.getOrderProfile(n) : i.getCustomerProfile(n), [
		i,
		e,
		n
	])), { data: f } = W(t(() => (e === "order" ? i.getOrderSession(n) : i.getCustomerSession(n)).catch(() => void 0), [
		i,
		e,
		n
	])), h = o ? Ie(o, f, a) : [];
	return /* @__PURE__ */ l("div", {
		className: "ss-pc-profile",
		children: [
			/* @__PURE__ */ l("div", {
				className: "ss-pc-profile-head",
				children: [r && /* @__PURE__ */ c(p, {
					variant: "link",
					onClick: r,
					children: a("common.back")
				}), /* @__PURE__ */ c("h2", {
					className: "ss-pc-heading",
					children: a("profile.title")
				})]
			}),
			u && !o && /* @__PURE__ */ c(x, { label: a("profile.loading") }),
			s !== void 0 && /* @__PURE__ */ c(U, {
				error: s,
				onRetry: d
			}),
			o && h.length === 0 && /* @__PURE__ */ c(g, { title: a("profile.empty") }),
			h.map(({ name: e, rows: t }) => /* @__PURE__ */ c(m, {
				title: a(`profile.category.${e}`),
				headingLevel: 3,
				children: /* @__PURE__ */ c("dl", {
					className: "ss-pc-fields",
					children: t.map((e) => "field" in e ? /* @__PURE__ */ c(je, {
						label: e.label,
						field: e.field
					}, e.key) : /* @__PURE__ */ l("div", {
						className: "ss-pc-field",
						children: [/* @__PURE__ */ c("dt", {
							className: "ss-pc-field-label",
							children: e.label
						}), /* @__PURE__ */ c("dd", {
							className: "ss-pc-field-body",
							children: e.node
						})]
					}, e.key))
				})
			}, e))
		]
	});
}
//#endregion
//#region src/screens/SettingsScreen.tsx
var Y = [
	"onNewAccount",
	"everyAccount",
	"orderNewCustomer",
	"orderAnyCustomer",
	"manualOnly"
], Re = {
	active: "success",
	disconnected: "warning",
	uninstalled: "error"
};
function ze() {
	let e = L(), n = R(), i = z(), { data: a, error: s, loading: u } = W(t(() => e.getPixel(), [e])), [d, f] = o(), [p, m] = o(!1), [h, g] = o();
	if (r(() => {
		a && f(a);
	}, [a]), u || s !== void 0 || !d) return null;
	let _ = async (t) => {
		m(!0), g(void 0);
		try {
			f(await e.setPixel(t)), n.toast(i(t ? "pixel.saved" : "pixel.savedOff"));
		} catch (e) {
			g(e);
		} finally {
			m(!1);
		}
	};
	return /* @__PURE__ */ l("section", {
		className: "ss-pc-pixel",
		"aria-label": i("pixel.title"),
		children: [
			/* @__PURE__ */ c("h3", {
				className: "ss-pc-heading",
				children: i("pixel.title")
			}),
			/* @__PURE__ */ c("p", {
				className: "ss-pc-text",
				children: i("pixel.intro")
			}),
			/* @__PURE__ */ c(C, {
				label: i("pixel.toggle"),
				checked: d.enabled,
				disabled: p,
				onChange: (e) => _(e.target.checked)
			}),
			/* @__PURE__ */ c("p", {
				className: "ss-pc-muted",
				children: i("pixel.consent")
			}),
			d.siteId && /* @__PURE__ */ c("p", {
				className: "ss-pc-muted",
				children: i("pixel.siteId", { siteId: d.siteId })
			}),
			h instanceof j && h.status === 403 ? /* @__PURE__ */ c("div", {
				role: "alert",
				className: "ss-pc-error",
				children: /* @__PURE__ */ c("p", {
					className: "ss-pc-error-text",
					children: i("pixel.mainOnly")
				})
			}) : h !== void 0 && /* @__PURE__ */ c(U, { error: h })
		]
	});
}
function Be() {
	let e = L(), n = R(), i = z(), { data: a, error: d, loading: f, reload: g } = W(t(() => e.getSettings(), [e])), [_, v] = o(), [y, b] = o(!1), [S, C] = o(), [w, T] = o();
	r(() => {
		a && v(a.settings);
	}, [a]);
	let E = () => {
		T("loading"), e.getCostEstimate().then(T, () => T("failed"));
	}, D = (e, t) => {
		if (_) {
			if (e === "everyAccount" && t) {
				E();
				return;
			}
			v({
				..._,
				[e]: t
			});
		}
	}, ee = async () => {
		if (!a || !_) return;
		let t = {};
		Y.forEach((e) => {
			_[e] !== a.settings[e] && (t[e] = _[e]);
		}), b(!0), C(void 0);
		try {
			await e.updateSettings(t), n.toast(i("settings.saved")), g();
		} catch (e) {
			C(e);
		} finally {
			b(!1);
		}
	};
	if (d !== void 0) return /* @__PURE__ */ c(U, {
		error: d,
		onRetry: g
	});
	if (!_ || !a) return f ? /* @__PURE__ */ c(x, { label: i("common.loading") }) : /* @__PURE__ */ c("div", {});
	let O = a.status, te = Y.some((e) => _[e] !== a.settings[e]);
	return /* @__PURE__ */ l(m, {
		title: i("settings.title"),
		headingLevel: 2,
		children: [
			/* @__PURE__ */ c("p", {
				className: "ss-pc-text",
				children: i("settings.intro")
			}),
			O && /* @__PURE__ */ l("p", {
				className: "ss-pc-status",
				children: [/* @__PURE__ */ l("span", { children: [i("settings.status"), ": "] }), /* @__PURE__ */ c(u, {
					variant: Re[O],
					children: i(`settings.status.${O}`)
				})]
			}),
			O === "disconnected" && /* @__PURE__ */ c("p", {
				className: "ss-pc-text",
				children: i("settings.disconnectedNote")
			}),
			/* @__PURE__ */ l("fieldset", {
				className: "ss-pc-triggers",
				children: [/* @__PURE__ */ c("legend", {
					className: "ss-visually-hidden",
					children: i("settings.title")
				}), Y.map((e) => /* @__PURE__ */ c(h, {
					label: i(`settings.trigger.${e}`),
					checked: _[e],
					onChange: (t) => D(e, t.target.checked)
				}, e))]
			}),
			w && /* @__PURE__ */ l("div", {
				className: "ss-pc-cost",
				role: "status",
				children: [
					w === "loading" && /* @__PURE__ */ c("p", { children: i("settings.costLoading") }),
					w === "failed" && /* @__PURE__ */ c(U, {
						error: void 0,
						onRetry: E
					}),
					typeof w == "object" && /* @__PURE__ */ l(s, { children: [/* @__PURE__ */ c("p", { children: i("settings.costPreview", {
						count: w.exploresMax,
						reused: w.reusedKnown
					}) }), /* @__PURE__ */ l("div", {
						className: "ss-pc-actions",
						children: [/* @__PURE__ */ c(p, {
							variant: "contained-primary",
							onClick: () => {
								v({
									..._,
									everyAccount: !0
								}), T(void 0);
							},
							children: i("settings.costConfirm")
						}), /* @__PURE__ */ c(p, {
							variant: "outlined-primary",
							onClick: () => T(void 0),
							children: i("common.cancel")
						})]
					})] })
				]
			}),
			S !== void 0 && /* @__PURE__ */ c(U, { error: S }),
			/* @__PURE__ */ c("div", {
				className: "ss-pc-actions",
				children: /* @__PURE__ */ c(p, {
					variant: "contained-primary",
					disabled: !te || y,
					onClick: ee,
					children: i("common.save")
				})
			}),
			/* @__PURE__ */ c(ze, {})
		]
	});
}
//#endregion
//#region src/screens/DashboardScreens.tsx
var Ve = { choice: "last_30_days" };
function He() {
	let [e, t] = o(Ve), n = e.choice !== "custom" || !!e.from && !!e.to && e.from <= e.to;
	return [
		e,
		t,
		i(() => n ? te(e) : void 0, [e, n])
	];
}
function X({ sections: e, showStore: n }) {
	let r = L(), i = Se(), [a, o, s] = He(), { data: l, error: u, loading: d, reload: f } = W(t(() => s ? r.getManager(s) : new Promise(() => void 0), [r, s]));
	return /* @__PURE__ */ c(v, {
		data: l ?? null,
		period: a,
		onPeriodChange: o,
		loading: d,
		error: u === void 0 ? void 0 : i(u),
		onRetry: f,
		sections: e,
		showStore: n
	});
}
function Ue() {
	return /* @__PURE__ */ c(X, { showStore: !0 });
}
function We() {
	return /* @__PURE__ */ c(X, { sections: ["traffic"] });
}
function Ge() {
	return /* @__PURE__ */ c(X, { sections: ["audience"] });
}
var Ke = (e) => (e ?? []).map((e) => ({
	key: e.method,
	label: e.method,
	value: e.orders
}));
function qe({ block: e }) {
	let t = z(), n = e.orders, r = (t) => e.locked?.includes(t) ?? !1, i = (e) => e === "unattributed" ? t("orders.unattributedChannel") : e.replace(/_/g, " "), a = [
		[t("orders.total"), n.total],
		[t("orders.completed"), n.completed],
		[t("orders.pending"), n.pending],
		[t("orders.cancelled"), n.cancelled],
		[t("orders.refunded"), n.refunded],
		[t("orders.repeat"), n.repeat],
		[t("orders.attributed"), n.attributed],
		[t("orders.unattributed"), n.unattributed],
		[t("orders.itemsSold"), e.itemsSold],
		[t("orders.distinctProducts"), e.distinctProducts],
		[t("orders.abandoned"), e.carts?.abandoned]
	];
	return /* @__PURE__ */ l(s, { children: [/* @__PURE__ */ l("div", {
		className: "ss-manager-kpis",
		children: [
			a.map(([e, t]) => /* @__PURE__ */ c(_, {
				label: e,
				value: t
			}, e)),
			/* @__PURE__ */ c(_, {
				label: t("orders.abandonedShare"),
				value: e.carts?.shareOfCarts,
				format: "percent"
			}),
			/* @__PURE__ */ c(_, {
				label: t("orders.revenue"),
				value: e.revenue,
				format: "money",
				locked: r("revenue")
			}),
			/* @__PURE__ */ c(_, {
				label: t("orders.aov"),
				value: e.aov,
				format: "money",
				locked: r("aov")
			})
		]
	}), /* @__PURE__ */ l("div", {
		className: "ss-manager-grid",
		children: [
			/* @__PURE__ */ l("div", { children: [/* @__PURE__ */ c("h4", {
				className: "ss-manager-sub",
				children: t("orders.byChannel")
			}), /* @__PURE__ */ c(d, { items: (e.channels ?? []).map((e) => ({
				key: e.channel,
				label: i(e.channel),
				value: e.orders
			})) })] }),
			!r("by_class") && (e.byClass?.length ?? 0) > 0 && /* @__PURE__ */ l("div", { children: [/* @__PURE__ */ c("h4", {
				className: "ss-manager-sub",
				children: t("orders.byClass")
			}), /* @__PURE__ */ c(b, { slices: (e.byClass ?? []).map((e) => ({
				key: e.class,
				label: t(`session.class.${e.class}`),
				value: e.orders
			})) })] }),
			/* @__PURE__ */ l("div", { children: [/* @__PURE__ */ c("h4", {
				className: "ss-manager-sub",
				children: t("orders.products")
			}), /* @__PURE__ */ c(d, {
				maxItems: 10,
				items: (e.products ?? []).map((e, t) => ({
					key: e.productId ?? String(t),
					label: e.name,
					value: e.quantity
				}))
			})] }),
			/* @__PURE__ */ l("div", { children: [/* @__PURE__ */ c("h4", {
				className: "ss-manager-sub",
				children: t("orders.payments")
			}), /* @__PURE__ */ c(d, { items: Ke(e.payments) })] }),
			/* @__PURE__ */ l("div", { children: [/* @__PURE__ */ c("h4", {
				className: "ss-manager-sub",
				children: t("orders.shipping")
			}), /* @__PURE__ */ c(d, { items: Ke(e.shipping) })] })
		]
	})] });
}
function Je() {
	let e = L(), n = z(), [r, i, a] = He(), { data: o, error: s, loading: u, reload: d } = W(t(() => a ? e.getPixelOrders(a) : new Promise(() => void 0), [e, a]));
	return /* @__PURE__ */ l("div", {
		className: "ss-manager",
		children: [
			/* @__PURE__ */ c("div", {
				className: "ss-manager-toolbar",
				children: /* @__PURE__ */ c(y, {
					value: r,
					onChange: i
				})
			}),
			s !== void 0 && /* @__PURE__ */ c(U, {
				error: s,
				onRetry: d
			}),
			/* @__PURE__ */ c(f, {
				title: n("orders.title"),
				state: u && !o || (o?.orders.total ?? 0) === 0 ? "empty" : "ready",
				emptyText: n(u && !o ? "common.loading" : "orders.empty"),
				children: o && /* @__PURE__ */ c(qe, { block: o })
			})
		]
	});
}
//#endregion
//#region src/screens/StoreDashboard.tsx
var Ye = [
	"overview",
	"profiles",
	"segments",
	"settings"
];
function Xe(e) {
	let t = R();
	return e ?? ((e) => t.navigate(P(e)));
}
function Z({ level: e }) {
	let t = z();
	return e ? /* @__PURE__ */ c(u, {
		variant: e,
		children: t(`level.${e}`)
	}) : null;
}
function Q(e) {
	let n = Xe(e.openProfile), r = L(), i = z(), { data: a, error: o, loading: s, reload: u } = W(t(() => r.getOverview(), [r]));
	if (o !== void 0) return /* @__PURE__ */ c(U, {
		error: o,
		onRetry: u
	});
	if (!a) return s ? /* @__PURE__ */ c(x, { label: i("common.loading") }) : /* @__PURE__ */ c("div", {});
	let d = (e) => e ?? i("overview.fewerThanFive"), f = [
		{
			key: "externalId",
			header: i("overview.column.order"),
			render: (e) => /* @__PURE__ */ c(p, {
				variant: "link",
				"aria-label": i("overview.viewOrder", { id: e.externalId }),
				onClick: () => n({
					kind: "order",
					externalId: e.externalId
				}),
				children: e.externalId
			})
		},
		{
			key: "placedAt",
			header: i("overview.column.placed"),
			render: (e) => F(e.placedAt)
		},
		{
			key: "total",
			header: i("overview.column.total"),
			align: "end",
			render: (e) => fe(e.total, e.currency)
		},
		{
			key: "labels",
			header: i("overview.column.labels"),
			render: (e) => /* @__PURE__ */ c(B, { labels: e.labels })
		}
	];
	return /* @__PURE__ */ l("div", {
		className: "ss-pc-overview",
		children: [/* @__PURE__ */ l("div", {
			className: "ss-pc-stats",
			children: [
				/* @__PURE__ */ c(m, {
					title: i("overview.checkedCustomers"),
					headingLevel: 3,
					children: /* @__PURE__ */ c("p", {
						className: "ss-pc-stat",
						children: d(a.checkedCustomers)
					})
				}),
				/* @__PURE__ */ c(m, {
					title: i("overview.checkedOrders"),
					headingLevel: 3,
					children: /* @__PURE__ */ c("p", {
						className: "ss-pc-stat",
						children: d(a.checkedOrders)
					})
				}),
				/* @__PURE__ */ c(m, {
					title: i("overview.businessBuyers"),
					headingLevel: 3,
					children: /* @__PURE__ */ c("p", {
						className: "ss-pc-stat",
						children: d(a.businessBuyers)
					})
				})
			]
		}), /* @__PURE__ */ c(m, {
			title: i("overview.riskyOrders"),
			headingLevel: 3,
			hideWhenEmpty: !1,
			children: /* @__PURE__ */ c(D, {
				caption: i("overview.riskyOrdersCaption"),
				columns: f,
				rows: a.riskyOrders,
				getRowKey: (e) => e.externalId,
				empty: i("overview.riskyOrdersEmpty")
			})
		})]
	});
}
var Ze = 20;
function Qe({ row: e, openProfile: t }) {
	let n = z();
	return /* @__PURE__ */ l("span", {
		className: "ss-pc-customer",
		children: [e.avatarUrl ? /* @__PURE__ */ c("img", {
			className: "ss-pc-avatar",
			src: e.avatarUrl,
			alt: "",
			width: 32,
			height: 32
		}) : /* @__PURE__ */ c("span", {
			className: "ss-pc-avatar ss-pc-avatar-initials",
			"aria-hidden": "true",
			children: ye(e.name, e.externalId)
		}), /* @__PURE__ */ c(p, {
			variant: "link",
			"aria-label": n("profiles.open", { id: e.externalId }),
			onClick: () => t({
				kind: "customer",
				externalId: e.externalId
			}),
			children: e.name ?? e.externalId
		})]
	});
}
function $e({ row: e }) {
	let t = z(), n = e.fraudRisk ?? V(e.health.fraudLevel);
	return n ? /* @__PURE__ */ c(S, {
		level: H[n],
		label: t(`fraud.${n}`)
	}) : null;
}
function $(e) {
	let n = Xe(e.openProfile), r = L(), i = z(), [a, s] = o(1), { data: d, error: f, loading: p, reload: m } = W(t(() => r.listCheckedCustomers(a, Ze), [r, a]));
	if (f !== void 0) return /* @__PURE__ */ c(U, {
		error: f,
		onRetry: m
	});
	if (!d) return p ? /* @__PURE__ */ c(x, { label: i("common.loading") }) : /* @__PURE__ */ c("div", {});
	let h = [
		{
			key: "externalId",
			header: i("profiles.column.customer"),
			render: (e) => /* @__PURE__ */ c(Qe, {
				row: e,
				openProfile: n
			})
		},
		{
			key: "email",
			header: i("profiles.column.email"),
			render: (e) => /* @__PURE__ */ c(Z, { level: e.health.email })
		},
		{
			key: "phone",
			header: i("profiles.column.phone"),
			render: (e) => /* @__PURE__ */ c(Z, { level: e.health.phone })
		},
		{
			key: "fraudRisk",
			header: i("profiles.column.fraud"),
			render: (e) => /* @__PURE__ */ c($e, { row: e })
		},
		{
			key: "digitalPresence",
			header: i("profiles.column.presence"),
			render: (e) => /* @__PURE__ */ c(Z, { level: e.health.digitalPresence })
		},
		{
			key: "labels",
			header: i("profiles.column.labels"),
			render: (e) => /* @__PURE__ */ c(B, { labels: e.labels })
		},
		{
			key: "segment",
			header: i("profiles.column.segment"),
			render: (e) => e.mainSegment ? `${e.mainSegment.name} ${ve(e.mainSegment.share)}` : i("profiles.noSegment")
		}
	];
	return /* @__PURE__ */ l("div", {
		className: "ss-pc-checks",
		children: [d.segments && /* @__PURE__ */ l("section", {
			className: "ss-pc-segments-summary",
			"aria-label": i("checks.segmentsSummary"),
			children: [/* @__PURE__ */ l("h3", {
				className: "ss-pc-heading",
				children: [
					i("checks.segmentsSummary"),
					": ",
					i("checks.segmentsCount", { count: d.segments.length })
				]
			}), d.segments.length === 0 ? /* @__PURE__ */ c("p", {
				className: "ss-pc-muted",
				children: i("checks.segmentsNone")
			}) : /* @__PURE__ */ c("ul", {
				className: "ss-pc-labels",
				children: d.segments.map((e) => /* @__PURE__ */ c("li", { children: /* @__PURE__ */ c(u, {
					variant: "neutral",
					children: e.people === void 0 ? e.name : i("checks.segmentPeople", {
						name: e.name,
						people: e.people
					})
				}) }, e.id))
			})]
		}), /* @__PURE__ */ c(D, {
			caption: i("profiles.caption"),
			columns: h,
			rows: d.items,
			getRowKey: (e) => e.externalId,
			pageSize: Ze,
			page: a,
			onPageChange: s,
			totalRecords: d.total,
			empty: /* @__PURE__ */ c(g, { title: i("profiles.empty") })
		})]
	});
}
var et = $;
function tt() {
	let e = L(), n = z(), { data: r, error: i, loading: a, reload: o } = W(t(() => e.listSegments(), [e]));
	if (i !== void 0) return /* @__PURE__ */ c(U, {
		error: i,
		onRetry: o
	});
	if (!r) return a ? /* @__PURE__ */ c(x, { label: n("common.loading") }) : /* @__PURE__ */ c("div", {});
	let s = [{
		key: "name",
		header: n("segments.column.name")
	}, {
		key: "sizeBand",
		header: n("segments.column.size"),
		align: "end",
		render: (e) => e.sizeBand ?? n("segments.sizeBand.small")
	}];
	return /* @__PURE__ */ l("div", { children: [/* @__PURE__ */ c("p", {
		className: "ss-pc-text",
		children: n("segments.editInSocialScore")
	}), /* @__PURE__ */ c(D, {
		caption: n("segments.caption"),
		columns: s,
		rows: r,
		getRowKey: (e) => e.id,
		empty: /* @__PURE__ */ c(g, { title: n("segments.empty") })
	})] });
}
function nt(e, t) {
	switch (e) {
		case "overview": return /* @__PURE__ */ c(Q, { openProfile: t });
		case "profiles":
		case "checks": return /* @__PURE__ */ c($, { openProfile: t });
		case "segments": return /* @__PURE__ */ c(tt, {});
		case "settings": return /* @__PURE__ */ c(Be, {});
		case "dashboard": return /* @__PURE__ */ c(Ue, {});
		case "traffic": return /* @__PURE__ */ c(We, {});
		case "orders": return /* @__PURE__ */ c(Je, {});
		case "audience": return /* @__PURE__ */ c(Ge, {});
		default: return /* @__PURE__ */ c("div", {});
	}
}
function rt({ initialProfile: e, initialTab: t = "overview", tabs: n = Ye }) {
	let r = z(), [i, a] = o(n.includes(t) ? t : n[0] ?? "overview"), [s, u] = o(e);
	return s ? /* @__PURE__ */ c(Le, {
		kind: s.kind,
		externalId: s.externalId,
		onBack: () => u(void 0)
	}) : /* @__PURE__ */ l("div", {
		className: "ss-pc-dashboard",
		children: [/* @__PURE__ */ c("h1", {
			className: "ss-pc-heading",
			children: r("dashboard.title")
		}), /* @__PURE__ */ l(ee, {
			value: i,
			onValueChange: a,
			children: [/* @__PURE__ */ c(T, {
				"aria-label": r("dashboard.tabs"),
				children: n.map((e) => /* @__PURE__ */ c(w, {
					value: e,
					children: r(`dashboard.tab.${e}`)
				}, e))
			}), n.map((e) => /* @__PURE__ */ c(E, {
				value: e,
				children: nt(e, u)
			}, e))]
		})]
	});
}
//#endregion
export { le as ApiClient, j as ApiError, Ge as AudienceTab, Oe as CheckPanel, $ as ChecksTab, ke as ConnectScreen, Ue as ManagerTab, Je as OrdersTab, Q as OverviewTab, de as PluginProvider, Le as ProfileView, et as ProfilesTab, tt as SegmentsTab, Be as SettingsScreen, rt as StoreDashboard, We as TrafficTab, ae as batchIdMap, N as messages, P as profilePath };

//# sourceMappingURL=index.js.map