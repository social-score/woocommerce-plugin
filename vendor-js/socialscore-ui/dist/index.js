import { Fragment as e, jsx as t, jsxs as n } from "react/jsx-runtime";
import { Children as r, cloneElement as i, createContext as a, forwardRef as o, isValidElement as s, useCallback as c, useContext as l, useEffect as u, useId as d, useLayoutEffect as f, useMemo as p, useRef as m, useState as h } from "react";
import { createPortal as g } from "react-dom";
//#region src/components/Button/Button.tsx
function _({ variant: e, size: n = "md", fullWidth: r = !1, className: i, disabled: a, children: o, ...s }) {
	let c = e === "link" || e === "link-danger", l = ["ss-button"];
	return a && c ? l.push(`ss-button--${e}`, "ss-button--link-disabled") : a ? l.push("ss-button--disabled") : e && l.push(`ss-button--${e}`), e && !c && l.push(`ss-button--${n}`), r && l.push("ss-button--full"), i && l.push(i), /* @__PURE__ */ t("button", {
		className: l.join(" "),
		disabled: a,
		...s,
		children: o
	});
}
//#endregion
//#region src/tokens.ts
var v = /* @__PURE__ */ "white.black.gray-50.gray-100.gray-200.gray-300.gray-400.gray-500.navy-200.navy-500.navy-700.navy-900.blue-50.blue-100.blue-500.blue-700.blue-800.violet-200.violet-300.violet-400.violet-500.violet-600.violet-700.teal-200.teal-400.teal-700.sage-300.sage-500.red-500.red-600.orange-400.orange-700".split(".");
function y(e) {
	return `var(--ss-color-${e})`;
}
function b(e, t) {
	return typeof window > "u" ? "" : getComputedStyle(t ?? document.documentElement).getPropertyValue(e).trim();
}
function x(e, t) {
	return b(`--ss-color-${e}`, t);
}
//#endregion
//#region src/components/Input/Input.tsx
var S = o(function({ label: e, hint: r, error: i, size: a = "md", endAdornment: o, className: s, id: c, required: l, "aria-describedby": u, ...f }, p) {
	let m = d(), h = c ?? m, g = `${h}-hint`, _ = `${h}-error`, v = !!i, y = [
		u,
		r ? g : void 0,
		v ? _ : void 0
	].filter(Boolean).join(" "), b = ["ss-input"];
	a === "sm" && b.push("ss-input--sm"), v && b.push("ss-input--error");
	let x = /* @__PURE__ */ t("input", {
		ref: p,
		id: h,
		className: b.join(" "),
		required: l,
		"aria-invalid": v || void 0,
		"aria-describedby": y || void 0,
		...f
	});
	return /* @__PURE__ */ n("div", {
		className: s ? `ss-field ${s}` : "ss-field",
		children: [
			e && /* @__PURE__ */ n("label", {
				className: "ss-field-label",
				htmlFor: h,
				children: [e, l && /* @__PURE__ */ t("span", {
					className: "ss-field-required",
					"aria-hidden": "true",
					children: " *"
				})]
			}),
			o ? /* @__PURE__ */ n("div", {
				className: "ss-input-wrap",
				children: [x, /* @__PURE__ */ t("span", {
					className: "ss-input-adornment",
					"aria-hidden": "true",
					children: o
				})]
			}) : x,
			r && /* @__PURE__ */ t("span", {
				id: g,
				className: "ss-field-hint",
				children: r
			}),
			v && /* @__PURE__ */ t("span", {
				id: _,
				className: "ss-field-error",
				role: "alert",
				children: i
			})
		]
	});
});
//#endregion
//#region src/components/Select/Select.tsx
function C({ label: e, value: r, options: i, onChange: a, placeholder: o, emptyText: s = "No options", hint: c, error: l, required: u, disabled: f, size: p = "md", getOptionLabel: g, renderValue: _, name: v, id: y, "aria-label": b, className: x }) {
	let S = d(), C = y ?? S, w = `${C}-label`, T = `${C}-list`, E = `${C}-hint`, D = `${C}-error`, O = (e) => `${C}-option-${e}`, k = (i ?? []).map((e) => {
		let t = typeof e == "string" ? e : e.value;
		return {
			value: t,
			label: (typeof e == "string" ? void 0 : e.label) ?? (g ? g(t) : t),
			disabled: typeof e != "string" && !!e.disabled
		};
	}), A = Array.isArray(r), j = r ?? "", M = (e) => Array.isArray(j) ? j.includes(e.value) : e.value === j, N = k.findIndex(M), [P, F] = h(!1), [I, L] = h(-1), ee = m({
		text: "",
		timer: 0
	}), R = k.flatMap((e, t) => e.disabled ? [] : [t]), te = !!l, z = (e) => {
		f || (L(e), F(!0));
	}, B = () => F(!1), V = (e) => {
		let t = k[e];
		t && !t.disabled && (a(t.value), A || F(!1));
	}, ne = (e) => {
		if (R.length === 0) return;
		let t = R.indexOf(I);
		if (t === -1) {
			L(e === 1 ? R[0] : R[R.length - 1]);
			return;
		}
		let n = Math.min(Math.max(t + e, 0), R.length - 1);
		L(R[n]);
	}, H = () => N !== -1 && !k[N].disabled ? N : R[0] ?? -1, re = (e) => {
		let t = ee.current;
		window.clearTimeout(t.timer), t.text += e.toLowerCase(), t.timer = window.setTimeout(() => {
			t.text = "";
		}, 500);
		let n = (e) => typeof k[e].label == "string" || typeof k[e].label == "number" ? String(k[e].label).toLowerCase().startsWith(t.text) : k[e].value.toLowerCase().startsWith(t.text), r = R.indexOf(I), i = [...R.slice(r + 1), ...R.slice(0, r + 1)].find(n);
		i !== void 0 && (P || F(!0), L(i));
	}, ie = (e) => {
		if (!(f || e.altKey || e.ctrlKey || e.metaKey)) switch (e.key) {
			case "ArrowDown":
				e.preventDefault(), P ? ne(1) : z(H());
				break;
			case "ArrowUp":
				e.preventDefault(), P ? ne(-1) : z(H());
				break;
			case "Home":
				e.preventDefault(), P || F(!0), L(R[0] ?? -1);
				break;
			case "End":
				e.preventDefault(), P || F(!0), L(R[R.length - 1] ?? -1);
				break;
			case "Enter":
			case " ":
				e.preventDefault(), P ? V(I) : z(H());
				break;
			case "Escape":
				P && (e.preventDefault(), B());
				break;
			default: e.key.length === 1 && re(e.key);
		}
	}, U = k.filter(M), W;
	W = _ && j.length > 0 ? _(j) : U.length > 0 ? U.map((e, t) => /* @__PURE__ */ n("span", { children: [t > 0 && ", ", e.label] }, e.value)) : /* @__PURE__ */ t("span", {
		className: "ss-select-placeholder",
		children: o
	});
	let ae = [c ? E : void 0, te ? D : void 0].filter(Boolean).join(" "), oe = ["ss-select-trigger"];
	return p === "sm" && oe.push("ss-select-trigger--sm"), te && oe.push("ss-select-trigger--error"), f && oe.push("ss-select-trigger--disabled"), /* @__PURE__ */ n("div", {
		className: x ? `ss-field ${x}` : "ss-field",
		children: [
			e && /* @__PURE__ */ n("span", {
				className: "ss-field-label",
				id: w,
				children: [e, u && /* @__PURE__ */ t("span", {
					className: "ss-field-required",
					"aria-hidden": "true",
					children: " *"
				})]
			}),
			/* @__PURE__ */ n("div", {
				className: "ss-select-control",
				children: [/* @__PURE__ */ n("div", {
					id: C,
					role: "combobox",
					className: oe.join(" "),
					tabIndex: f ? -1 : 0,
					"aria-haspopup": "listbox",
					"aria-expanded": P,
					"aria-controls": T,
					"aria-activedescendant": P && I >= 0 ? O(I) : void 0,
					"aria-labelledby": e ? w : void 0,
					"aria-label": e ? void 0 : b,
					"aria-required": u || void 0,
					"aria-disabled": f || void 0,
					"aria-invalid": te || void 0,
					"aria-describedby": ae || void 0,
					onClick: () => P ? B() : z(H()),
					onBlur: B,
					onKeyDown: ie,
					children: [/* @__PURE__ */ t("span", {
						className: "ss-select-value",
						children: W
					}), /* @__PURE__ */ t("svg", {
						className: P ? "ss-select-arrow ss-select-arrow--open" : "ss-select-arrow",
						viewBox: "0 0 12 8",
						"aria-hidden": "true",
						focusable: "false",
						children: /* @__PURE__ */ t("path", {
							d: "M1 1.5 6 6.5 11 1.5",
							fill: "none",
							stroke: "currentColor",
							strokeWidth: "1.8"
						})
					})]
				}), /* @__PURE__ */ n("ul", {
					id: T,
					role: "listbox",
					"aria-labelledby": e ? w : void 0,
					"aria-label": e ? void 0 : b,
					"aria-multiselectable": A || void 0,
					className: P ? "ss-select-list ss-select-list--open" : "ss-select-list",
					hidden: !P,
					children: [k.length === 0 && /* @__PURE__ */ t("li", {
						role: "presentation",
						className: "ss-select-empty",
						children: s
					}), k.map((e, n) => {
						let r = ["ss-select-option"];
						return M(e) && r.push("ss-select-option--selected"), n === I && r.push("ss-select-option--active"), e.disabled && r.push("ss-select-option--disabled"), /* @__PURE__ */ t("li", {
							id: O(n),
							role: "option",
							className: r.join(" "),
							"aria-selected": M(e),
							"aria-disabled": e.disabled || void 0,
							onMouseDown: (e) => e.preventDefault(),
							onMouseMove: () => !e.disabled && L(n),
							onClick: () => V(n),
							children: e.label
						}, e.value);
					})]
				})]
			}),
			v && (Array.isArray(j) ? j : [j]).map((e) => /* @__PURE__ */ t("input", {
				type: "hidden",
				name: v,
				value: e
			}, e)),
			c && /* @__PURE__ */ t("span", {
				id: E,
				className: "ss-field-hint",
				children: c
			}),
			te && /* @__PURE__ */ t("span", {
				id: D,
				className: "ss-field-error",
				role: "alert",
				children: l
			})
		]
	});
}
//#endregion
//#region src/components/Checkbox/Checkbox.tsx
var w = o(function({ label: e, hint: r, error: i, className: a, id: o, disabled: s, "aria-describedby": c, ...l }, u) {
	let f = d(), p = o ?? f, m = `${p}-hint`, h = `${p}-error`, g = !!i, _ = [
		c,
		r ? m : void 0,
		g ? h : void 0
	].filter(Boolean).join(" "), v = g ? "ss-checkbox ss-checkbox--error" : "ss-checkbox", y = s ? "ss-check-row ss-check-row--disabled" : "ss-check-row";
	return /* @__PURE__ */ n("div", {
		className: a ? `ss-field ${a}` : "ss-field",
		children: [
			/* @__PURE__ */ n("label", {
				className: y,
				htmlFor: p,
				children: [/* @__PURE__ */ t("input", {
					ref: u,
					id: p,
					type: "checkbox",
					className: v,
					disabled: s,
					"aria-invalid": g || void 0,
					"aria-describedby": _ || void 0,
					...l
				}), e && /* @__PURE__ */ t("span", {
					className: "ss-check-text",
					children: e
				})]
			}),
			r && /* @__PURE__ */ t("span", {
				id: m,
				className: "ss-field-hint",
				children: r
			}),
			g && /* @__PURE__ */ t("span", {
				id: h,
				className: "ss-field-error",
				role: "alert",
				children: i
			})
		]
	});
}), T = o(function({ label: e, hint: r, className: i, id: a, disabled: o, "aria-describedby": s, ...c }, l) {
	let u = d(), f = a ?? u, p = `${f}-hint`, m = [s, r ? p : void 0].filter(Boolean).join(" "), h = o ? "ss-switch-row ss-switch-row--disabled" : "ss-switch-row";
	return /* @__PURE__ */ n("div", {
		className: i ? `ss-field ${i}` : "ss-field",
		children: [/* @__PURE__ */ n("label", {
			className: h,
			htmlFor: f,
			children: [e && /* @__PURE__ */ t("span", {
				className: "ss-switch-text",
				children: e
			}), /* @__PURE__ */ t("input", {
				ref: l,
				id: f,
				type: "checkbox",
				role: "switch",
				className: "ss-switch",
				disabled: o,
				"aria-describedby": m || void 0,
				...c
			})]
		}), r && /* @__PURE__ */ t("span", {
			id: p,
			className: "ss-field-hint",
			children: r
		})]
	});
});
//#endregion
//#region src/components/Tooltip/Tooltip.tsx
function E({ children: e, content: r, className: a }) {
	let o = d(), [c, l] = h(!1), u = (e) => {
		e.key === "Escape" && c && (l(!1), e.stopPropagation());
	}, f = s(e) ? i(e, { "aria-describedby": [e.props["aria-describedby"], o].filter(Boolean).join(" ") }) : /* @__PURE__ */ t("span", {
		tabIndex: 0,
		"aria-describedby": o,
		children: e
	});
	return /* @__PURE__ */ n("span", {
		className: a ? `ss-tooltip ${a}` : "ss-tooltip",
		onMouseEnter: () => l(!0),
		onMouseLeave: () => l(!1),
		onFocus: () => l(!0),
		onBlur: () => l(!1),
		onKeyDown: u,
		children: [f, /* @__PURE__ */ t("span", {
			id: o,
			role: "tooltip",
			className: c ? "ss-tooltip-bubble ss-tooltip-bubble--open" : "ss-tooltip-bubble",
			hidden: !c,
			children: r
		})]
	});
}
//#endregion
//#region src/components/InfoIcon/InfoIcon.tsx
var D = {
	source: "Source",
	confidence: "Confidence",
	reason: "Reason",
	date: "Date"
};
function O({ source: e, confidence: r, reason: i, date: a, label: o = "More information", labels: s, className: c }) {
	let l = {
		...D,
		...s
	}, u = a instanceof Date ? a.toISOString().slice(0, 10) : a;
	return /* @__PURE__ */ t(E, {
		className: c,
		content: /* @__PURE__ */ t("dl", {
			className: "ss-info-list",
			children: [
				["source", e],
				["confidence", r],
				["reason", i],
				["date", u]
			].filter(([, e]) => e != null && e !== "").map(([e, r]) => /* @__PURE__ */ n("div", {
				className: "ss-info-row",
				children: [/* @__PURE__ */ t("dt", {
					className: "ss-info-term",
					children: l[e]
				}), /* @__PURE__ */ t("dd", {
					className: "ss-info-desc",
					children: r
				})]
			}, e))
		}),
		children: /* @__PURE__ */ t("button", {
			type: "button",
			className: "ss-info-icon",
			"aria-label": o,
			children: /* @__PURE__ */ n("svg", {
				viewBox: "0 0 24 24",
				width: "24",
				height: "24",
				"aria-hidden": "true",
				focusable: "false",
				children: [
					/* @__PURE__ */ t("circle", {
						cx: "12",
						cy: "12",
						r: "10",
						fill: "none",
						stroke: "currentColor",
						strokeWidth: "2"
					}),
					/* @__PURE__ */ t("path", {
						d: "M12 11v6",
						stroke: "currentColor",
						strokeWidth: "2",
						strokeLinecap: "round"
					}),
					/* @__PURE__ */ t("circle", {
						cx: "12",
						cy: "7.5",
						r: "1.25",
						fill: "currentColor"
					})
				]
			})
		})
	});
}
//#endregion
//#region src/components/Badge/Badge.tsx
var k = {
	strong: "Strong",
	medium: "Medium",
	weak: "Weak"
};
function A({ variant: e = "neutral", className: r, children: i, onRemove: a, removeLabel: o = "Remove", ...s }) {
	let c = ["ss-badge", `ss-badge--${e}`];
	r && c.push(r);
	let l = (e) => {
		e.stopPropagation(), a?.();
	};
	return /* @__PURE__ */ n("span", {
		className: c.join(" "),
		...s,
		children: [
			e !== "neutral" && /* @__PURE__ */ t("span", {
				className: `ss-badge-dot ss-badge-dot--${e}`,
				"aria-hidden": "true"
			}),
			/* @__PURE__ */ t("span", {
				className: "ss-badge-text",
				children: i ?? k[e]
			}),
			a && /* @__PURE__ */ t("button", {
				type: "button",
				className: "ss-badge-remove",
				"aria-label": o,
				onClick: l,
				children: /* @__PURE__ */ t("svg", {
					viewBox: "0 0 16 16",
					width: "12",
					height: "12",
					"aria-hidden": "true",
					focusable: "false",
					children: /* @__PURE__ */ t("path", {
						d: "M3.5 3.5l9 9m0-9l-9 9",
						stroke: "currentColor",
						strokeWidth: "1.8",
						strokeLinecap: "round"
					})
				})
			})
		]
	});
}
//#endregion
//#region src/components/Card/Card.tsx
function j(e) {
	return r.toArray(e).some((e) => e !== "");
}
function M({ title: e, headingLevel: r = 2, when: i = !0, hideWhenEmpty: a = !0, children: o, className: s }) {
	let c = d();
	if (!i || a && !j(o)) return null;
	let l = `h${r}`, u = ["ss-card"];
	return s && u.push(s), /* @__PURE__ */ n("section", {
		className: u.join(" "),
		"aria-labelledby": e ? c : void 0,
		children: [e && /* @__PURE__ */ t(l, {
			id: c,
			className: "ss-card-title",
			children: e
		}), o]
	});
}
//#endregion
//#region src/components/Spinner/Spinner.tsx
function N() {
	return typeof window < "u" && typeof window.matchMedia == "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
function P({ label: e = "Loading...", className: r }) {
	let i = ["ss-spinner"];
	return r && i.push(r), /* @__PURE__ */ n("div", {
		role: "status",
		className: i.join(" "),
		children: [/* @__PURE__ */ t("svg", {
			"aria-hidden": "true",
			className: "ss-spinner-svg",
			viewBox: "0 0 100 101",
			fill: "none",
			children: /* @__PURE__ */ n("g", { children: [
				/* @__PURE__ */ t("path", {
					className: "ss-spinner-track",
					d: "M100 50.5908C100 78.2051 77.6142 100.591 50 100.591C22.3858 100.591 0 78.2051 0 50.5908C0 22.9766 22.3858 0.59082 50 0.59082C77.6142 0.59082 100 22.9766 100 50.5908ZM9.08144 50.5908C9.08144 73.1895 27.4013 91.5094 50 91.5094C72.5987 91.5094 90.9186 73.1895 90.9186 50.5908C90.9186 27.9921 72.5987 9.67226 50 9.67226C27.4013 9.67226 9.08144 27.9921 9.08144 50.5908Z"
				}),
				/* @__PURE__ */ t("path", {
					className: "ss-spinner-arc",
					d: "M93.9676 39.0409C96.393 38.4038 97.8624 35.9116 97.0079 33.5539C95.2932 28.8227 92.871 24.3692 89.8167 20.348C85.8452 15.1192 80.8826 10.7238 75.2124 7.41289C69.5422 4.10194 63.2754 1.94025 56.7698 1.05124C51.7666 0.367541 46.6976 0.446843 41.7345 1.27873C39.2613 1.69328 37.813 4.19778 38.4501 6.62326C39.0873 9.04874 41.5694 10.4717 44.0505 10.1071C47.8511 9.54855 51.7191 9.52689 55.5402 10.0491C60.8642 10.7766 65.9928 12.5457 70.6331 15.2552C75.2735 17.9648 79.3347 21.5619 82.5849 25.841C84.9175 28.9121 86.7997 32.2913 88.1811 35.8758C89.083 38.2158 91.5421 39.6781 93.9676 39.0409Z"
				}),
				!N() && /* @__PURE__ */ t("animateTransform", {
					attributeName: "transform",
					type: "rotate",
					from: "0 50 50.5",
					to: "360 50 50.5",
					dur: "1s",
					repeatCount: "indefinite"
				})
			] })
		}), /* @__PURE__ */ t("span", {
			className: "ss-visually-hidden",
			children: e
		})]
	});
}
//#endregion
//#region src/components/ChartFrame/ChartFrame.tsx
function F({ title: e, headingLevel: r = 3, source: i, loading: a = !1, error: o, onRetry: s, empty: c = !1, emptyState: l, loadingLabel: u = "Loading chart…", minHeight: f, description: p, children: m, className: h }) {
	let g = d(), v = d(), y = `h${r}`, b = ["ss-chart-frame"];
	h && b.push(h);
	let x = o != null && o !== !1, S;
	return S = a ? /* @__PURE__ */ t("div", {
		className: "ss-chart-state",
		children: /* @__PURE__ */ t(P, { label: u })
	}) : x ? /* @__PURE__ */ n("div", {
		className: "ss-chart-state",
		role: "alert",
		children: [/* @__PURE__ */ t("p", {
			className: "ss-chart-message ss-chart-message-error",
			children: o
		}), s && /* @__PURE__ */ t(_, {
			variant: "outlined-primary",
			className: "ss-chart-retry",
			onClick: s,
			children: "Retry"
		})]
	}) : c ? /* @__PURE__ */ t("div", {
		className: "ss-chart-state",
		children: l ?? /* @__PURE__ */ t("p", {
			className: "ss-chart-message",
			children: "No data to show yet."
		})
	}) : m, /* @__PURE__ */ n("section", {
		className: b.join(" "),
		"aria-labelledby": e ? g : void 0,
		"aria-describedby": p ? v : void 0,
		"aria-busy": a || void 0,
		children: [
			e && /* @__PURE__ */ t(y, {
				id: g,
				className: "ss-chart-title",
				children: e
			}),
			p && /* @__PURE__ */ t("p", {
				id: v,
				className: "ss-visually-hidden",
				children: p
			}),
			/* @__PURE__ */ t("div", {
				className: "ss-chart-body",
				style: f === void 0 ? void 0 : { minHeight: f },
				children: S
			}),
			i && /* @__PURE__ */ n("p", {
				className: "ss-chart-source",
				children: ["Source: ", i]
			})
		]
	});
}
//#endregion
//#region src/components/EmptyState/EmptyState.tsx
function I({ title: e, description: r, icon: i, action: a, headingLevel: o = 3, className: s }) {
	let c = `h${o}`, l = ["ss-empty"];
	return s && l.push(s), /* @__PURE__ */ n("div", {
		className: l.join(" "),
		children: [
			i && /* @__PURE__ */ t("div", {
				className: "ss-empty-icon",
				"aria-hidden": "true",
				children: i
			}),
			/* @__PURE__ */ t(c, {
				className: "ss-empty-title",
				children: e
			}),
			r && /* @__PURE__ */ t("p", {
				className: "ss-empty-description",
				children: r
			}),
			a && /* @__PURE__ */ t("div", {
				className: "ss-empty-action",
				children: a
			})
		]
	});
}
//#endregion
//#region src/components/LevelIndicator/levels.ts
var L = [40, 70], ee = {
	strong: "Strong",
	medium: "Medium",
	weak: "Weak"
};
function R(e, t = L, n = !1) {
	let r = "strong";
	return e < t[0] ? r = "weak" : e < t[1] && (r = "medium"), n ? r === "weak" ? "strong" : r === "strong" ? "weak" : "medium" : r;
}
//#endregion
//#region src/components/LevelIndicator/LevelIndicator.tsx
function te({ value: e, thresholds: r = L, inverted: i = !1, level: a, label: o, valueLabel: s, showLevelName: c = !1, levelNames: l = ee, className: u }) {
	let f = d(), p = Number.isFinite(e) ? Math.min(100, Math.max(0, e)) : 0, m = a ?? R(p, r, i), h = ["ss-level"];
	return u && h.push(u), /* @__PURE__ */ n("div", {
		className: h.join(" "),
		children: [
			o && /* @__PURE__ */ t("span", {
				id: f,
				className: "ss-level-label",
				children: o
			}),
			/* @__PURE__ */ t("div", {
				role: "progressbar",
				className: "ss-level-track",
				"aria-valuemin": 0,
				"aria-valuemax": 100,
				"aria-valuenow": p,
				"aria-valuetext": a ? `${p}%` : `${p}%, ${l[m]}`,
				"aria-labelledby": o ? f : void 0,
				"aria-label": o ? void 0 : "Level",
				children: /* @__PURE__ */ t("div", {
					className: `ss-level-fill ss-level-fill-${m}`,
					style: { width: `${p}%` }
				})
			}),
			s,
			c && /* @__PURE__ */ t("span", {
				className: `ss-level-name ss-level-name-${m}`,
				children: l[m]
			})
		]
	});
}
//#endregion
//#region src/classes.ts
function z(...e) {
	return e.filter(Boolean).join(" ");
}
//#endregion
//#region src/components/LockedSection/LockedSection.tsx
function B(e) {
	e && e.setAttribute("inert", "");
}
function V({ title: r, description: i, requiredPlan: a, upgradeLabel: o = "Upgrade plan", upgradeHref: s, onUpgrade: c, preview: l, headingLevel: u = 3, className: f }) {
	let p = d(), m = `h${u}`, h = ["ss-locked"];
	l && h.push("ss-locked-with-preview"), f && h.push(f);
	let g = /* @__PURE__ */ n("div", {
		className: z("ss-locked-panel", !!l && "ss-locked-panel-raised"),
		children: [
			/* @__PURE__ */ t("svg", {
				"aria-hidden": "true",
				focusable: "false",
				className: "ss-locked-icon",
				viewBox: "0 0 24 24",
				fill: "currentColor",
				children: /* @__PURE__ */ t("path", { d: "M12 1a5 5 0 0 0-5 5v3H6a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V11a2 2 0 0 0-2-2h-1V6a5 5 0 0 0-5-5Zm-3 8V6a3 3 0 1 1 6 0v3H9Z" })
			}),
			/* @__PURE__ */ t(m, {
				id: p,
				className: "ss-locked-title",
				children: r
			}),
			a && /* @__PURE__ */ n("p", {
				className: "ss-locked-plan",
				children: [
					"Available on the ",
					a,
					" plan"
				]
			}),
			i && /* @__PURE__ */ t("p", {
				className: "ss-locked-description",
				children: i
			}),
			/* @__PURE__ */ t("div", {
				className: "ss-locked-action",
				children: s ? /* @__PURE__ */ t("a", {
					className: "ss-button ss-button--contained-primary ss-locked-button",
					href: s,
					children: o
				}) : /* @__PURE__ */ t(_, {
					variant: "contained-primary",
					className: "ss-locked-button",
					onClick: c,
					children: o
				})
			})
		]
	});
	return /* @__PURE__ */ t("section", {
		className: h.join(" "),
		"aria-labelledby": p,
		children: l ? /* @__PURE__ */ n(e, { children: [/* @__PURE__ */ t("div", {
			className: "ss-locked-preview",
			"aria-hidden": "true",
			ref: B,
			children: l
		}), /* @__PURE__ */ t("div", {
			className: "ss-locked-scrim",
			children: g
		})] }) : g
	});
}
//#endregion
//#region src/components/Pagination/page-window.ts
var ne = 3;
function H(e, t) {
	let n = Math.min(ne, t), r = Math.max(1, Math.min(e - 1, t - n + 1));
	return Array.from({ length: n }, (e, t) => r + t);
}
//#endregion
//#region src/components/Pagination/Pagination.tsx
function re({ direction: e }) {
	return /* @__PURE__ */ t("svg", {
		"aria-hidden": "true",
		focusable: "false",
		className: `ss-pagination-icon ss-pagination-icon-${e}`,
		viewBox: "0 0 14 8",
		fill: "none",
		children: /* @__PURE__ */ t("path", {
			d: "M13.6666 6.66667L6.99992 0L0.333252 6.66667L1.51659 7.85L6.99992 2.36667L12.4833 7.85L13.6666 6.66667Z",
			fill: "currentColor"
		})
	});
}
function ie({ currentPage: e, totalRecords: r, pageSize: i, onPageChange: a, label: o = "Pagination", className: s }) {
	let c = Math.max(1, Math.ceil(r / i)), l = ["ss-pagination"];
	s && l.push(s);
	let u = e <= 1, d = e >= c;
	return /* @__PURE__ */ n("nav", {
		"aria-label": o,
		className: l.join(" "),
		children: [
			/* @__PURE__ */ t("button", {
				type: "button",
				className: "ss-pagination-item",
				"aria-label": "Previous page",
				disabled: u,
				onClick: () => a(e - 1),
				children: /* @__PURE__ */ t(re, { direction: "previous" })
			}),
			(r > 0 ? H(e, c) : []).map((n) => {
				let r = n === e;
				return /* @__PURE__ */ t("button", {
					type: "button",
					className: z("ss-pagination-item", r && "ss-pagination-item-current"),
					"aria-label": `Page ${n}`,
					"aria-current": r ? "page" : void 0,
					onClick: () => {
						r || a(n);
					},
					children: n
				}, n);
			}),
			/* @__PURE__ */ t("button", {
				type: "button",
				className: "ss-pagination-item",
				"aria-label": "Next page",
				disabled: d,
				onClick: () => a(e + 1),
				children: /* @__PURE__ */ t(re, { direction: "next" })
			})
		]
	});
}
//#endregion
//#region src/components/Table/Table.tsx
function U(e, t) {
	return e.value ? e.value(t) : t[e.key];
}
function W(e) {
	return e == null || e === "";
}
function ae(e, t) {
	return typeof e == "number" && typeof t == "number" ? e - t : String(e).localeCompare(String(t), void 0, {
		numeric: !0,
		sensitivity: "base"
	});
}
function oe(e, t, n) {
	let r = n === "asc" ? 1 : -1;
	return e.map((e, t) => ({
		row: e,
		index: t
	})).sort((e, n) => {
		if (t.compare) return r * t.compare(e.row, n.row) || e.index - n.index;
		let i = U(t, e.row), a = U(t, n.row);
		return W(i) || W(a) ? Number(W(i)) - Number(W(a)) || e.index - n.index : r * ae(i, a) || e.index - n.index;
	}).map(({ row: e }) => e);
}
function se(e, t, n) {
	if (e.filter) return e.filter(t, n);
	let r = U(e, t);
	return String(r ?? "").toLowerCase().includes(n.toLowerCase());
}
function ce(e, t) {
	return !e || e.key !== t ? {
		key: t,
		direction: "asc"
	} : e.direction === "asc" ? {
		key: t,
		direction: "desc"
	} : null;
}
var le = {
	asc: "ascending",
	desc: "descending"
};
function ue({ direction: e }) {
	let r = (n) => /* @__PURE__ */ t("svg", {
		"aria-hidden": "true",
		focusable: "false",
		viewBox: "0 0 8.3333197 4.1666999",
		className: z("ss-table-sort-icon", `ss-table-sort-icon-${n}`, e === (n === "up" ? "asc" : "desc") && "ss-table-sort-icon-active"),
		children: /* @__PURE__ */ t("path", {
			d: "M 0,0 4.16672,4.1667 8.33332,0 Z",
			fill: "currentColor"
		})
	});
	return /* @__PURE__ */ n("span", {
		className: "ss-table-sort-icons",
		children: [r("up"), r("down")]
	});
}
function de(e) {
	let [t, n] = h({
		start: !1,
		end: !1
	});
	return u(() => {
		let t = e.current;
		if (!t) return;
		let r = () => {
			let e = Math.abs(t.scrollLeft), r = t.scrollWidth - t.clientWidth, i = e > 1, a = r - e > 1;
			n((e) => e.start === i && e.end === a ? e : {
				start: i,
				end: a
			});
		};
		r(), t.addEventListener("scroll", r, { passive: !0 });
		let i = typeof ResizeObserver > "u" ? null : new ResizeObserver(r);
		i?.observe(t);
		let a = t.firstElementChild;
		return a && i?.observe(a), () => {
			t.removeEventListener("scroll", r), i?.disconnect();
		};
	}, [e]), t;
}
function fe({ columns: e, rows: r, getRowKey: i, caption: a, sort: o, defaultSort: s = null, onSortChange: c, manualSort: l = !1, filters: u, groupBy: d, renderGroupHeader: f, pageSize: g, page: _, defaultPage: v = 1, onPageChange: y, totalRecords: b, empty: x, fixed: S = !1, stripes: C = "none", className: w }) {
	let [T, E] = h(s), [D, O] = h(v), k = m(null), A = de(k), j = o === void 0 ? T : o, M = b !== void 0, N = p(() => {
		let t = r;
		if (u) {
			let n = e.filter((e) => !W(u[e.key]));
			n.length > 0 && (t = t.filter((e) => n.every((t) => se(t, e, u[t.key]))));
		}
		if (j && !l) {
			let n = e.find((e) => e.key === j.key);
			n && (t = oe(t, n, j.direction));
		}
		return t;
	}, [
		r,
		e,
		u,
		j,
		l
	]), P = M ? b : N.length, F = g ? Math.max(1, Math.ceil(P / g)) : 1, I = Math.min(Math.max(1, _ ?? D), F), L = p(() => !g || M ? N : N.slice((I - 1) * g, I * g), [
		N,
		g,
		M,
		I
	]), ee = p(() => {
		if (!d) return [{
			name: null,
			rows: L,
			start: 0
		}];
		let e = [], t = /* @__PURE__ */ new Map();
		L.forEach((n) => {
			let r = d(n);
			t.has(r) || (t.set(r, []), e.push(r)), t.get(r)?.push(n);
		});
		let n = 0;
		return e.map((e) => {
			let r = t.get(e) ?? [], i = {
				name: e,
				rows: r,
				start: n
			};
			return n += r.length, i;
		});
	}, [d, L]), R = (e) => {
		let t = ce(j, e.key);
		o === void 0 && E(t), c?.(t, e.key);
	}, te = (e) => {
		_ === void 0 && O(e), y?.(e);
	}, B = ["ss-table"];
	B.push(S ? "ss-table-fixed" : "ss-table-auto"), w && B.push(w);
	let V = (e, t) => t.align && t.align !== "start" && `${e}-${t.align}`, ne = (e) => {
		if (C === "none") return "ss-table-row";
		let t = e % 2 == 0;
		return `ss-table-row ${(C === "surface-first" ? t : !t) ? "ss-table-row-surface" : "ss-table-row-subtle"}`;
	};
	return /* @__PURE__ */ n("div", {
		className: "ss-table-wrap",
		children: [
			/* @__PURE__ */ n("div", {
				className: "ss-table-frame",
				children: [
					/* @__PURE__ */ t("span", {
						"aria-hidden": "true",
						className: z("ss-table-edge ss-table-edge-start", A.start && "ss-table-edge-visible")
					}),
					/* @__PURE__ */ t("span", {
						"aria-hidden": "true",
						className: z("ss-table-edge ss-table-edge-end", A.end && "ss-table-edge-visible")
					}),
					/* @__PURE__ */ t("div", {
						ref: k,
						className: "ss-table-scroll",
						children: /* @__PURE__ */ n("table", {
							className: B.join(" "),
							children: [
								/* @__PURE__ */ t("caption", {
									className: "ss-visually-hidden",
									children: a
								}),
								/* @__PURE__ */ t("thead", { children: /* @__PURE__ */ t("tr", { children: e.map((e) => {
									let r = j?.key === e.key ? j.direction : null;
									return /* @__PURE__ */ t("th", {
										scope: "col",
										className: z("ss-table-th", V("ss-table-th", e)),
										"aria-sort": e.sortable ? r ? le[r] : "none" : void 0,
										children: e.sortable ? /* @__PURE__ */ n("button", {
											type: "button",
											className: z("ss-table-sort", V("ss-table-justify", e)),
											onClick: () => R(e),
											children: [/* @__PURE__ */ t("span", {
												className: "ss-table-th-label",
												children: e.header
											}), /* @__PURE__ */ t(ue, { direction: r })]
										}) : /* @__PURE__ */ t("div", {
											className: z("ss-table-th-content", V("ss-table-justify", e)),
											children: /* @__PURE__ */ t("span", {
												className: "ss-table-th-label",
												children: e.header
											})
										})
									}, e.key);
								}) }) }),
								L.length === 0 ? /* @__PURE__ */ t("tbody", {}) : ee.map((r) => /* @__PURE__ */ n("tbody", { children: [r.name !== null && /* @__PURE__ */ t("tr", {
									className: "ss-table-group-row",
									children: /* @__PURE__ */ t("th", {
										scope: "rowgroup",
										colSpan: e.length,
										className: "ss-table-group",
										children: f ? f(r.name, r.rows) : r.name
									})
								}), r.rows.map((n, a) => {
									let o = r.start + a;
									return /* @__PURE__ */ t("tr", {
										className: ne(o),
										children: e.map((e) => /* @__PURE__ */ t("td", {
											className: z("ss-table-td", V("ss-table-td", e)),
											children: e.render ? e.render(n, o) : String(U(e, n) ?? "")
										}, e.key))
									}, i ? i(n, o) : o);
								})] }, r.name ?? "__all"))
							]
						})
					})
				]
			}),
			L.length === 0 && x !== void 0 && /* @__PURE__ */ t("div", {
				className: "ss-table-empty",
				children: x
			}),
			g !== void 0 && F > 1 && /* @__PURE__ */ t(ie, {
				currentPage: I,
				totalRecords: P,
				pageSize: g,
				onPageChange: te
			})
		]
	});
}
//#endregion
//#region src/components/Tabs/Tabs.tsx
var pe = a(null);
function me(e) {
	let t = l(pe);
	if (!t) throw Error(`${e} must be rendered inside <Tabs>`);
	return t;
}
var he = (e) => e.replace(/[^A-Za-z0-9_-]/g, "_"), ge = (e, t) => `${e}-tab-${he(t)}`, _e = (e, t) => `${e}-panel-${he(t)}`;
function ve({ value: e, defaultValue: n = "", onValueChange: r, orientation: i = "horizontal", activation: a = "automatic", className: o, children: s }) {
	let l = d(), [u, f] = h(n), m = e ?? u, g = c((t) => {
		e === void 0 && f(t), r?.(t);
	}, [e, r]), _ = p(() => ({
		baseId: l,
		value: m,
		select: g,
		orientation: i,
		activation: a
	}), [
		l,
		m,
		g,
		i,
		a
	]), v = ["ss-tabs", `ss-tabs--${i}`];
	return o && v.push(o), /* @__PURE__ */ t(pe.Provider, {
		value: _,
		children: /* @__PURE__ */ t("div", {
			className: v.join(" "),
			children: s
		})
	});
}
function ye({ className: e, onKeyDown: n, ...r }) {
	let { orientation: i, select: a, activation: o } = me("TabList"), s = (e) => {
		if (n?.(e), e.defaultPrevented) return;
		let t = Array.from(e.currentTarget.querySelectorAll("[role=\"tab\"]:not([disabled])")), r = t.indexOf(document.activeElement);
		if (r === -1) return;
		let s = i === "horizontal" ? "ArrowLeft" : "ArrowUp", c = i === "horizontal" ? "ArrowRight" : "ArrowDown", l = null;
		if (e.key === c ? l = (r + 1) % t.length : e.key === s ? l = (r - 1 + t.length) % t.length : e.key === "Home" ? l = 0 : e.key === "End" && (l = t.length - 1), l === null) return;
		e.preventDefault();
		let u = t[l];
		u.focus(), o === "automatic" && a(u.dataset.value ?? "");
	}, c = ["ss-tablist", `ss-tablist--${i}`];
	return e && c.push(e), /* @__PURE__ */ t("div", {
		role: "tablist",
		"aria-orientation": i,
		className: c.join(" "),
		onKeyDown: s,
		...r
	});
}
function be({ value: e, className: n, onClick: r, disabled: i, children: a, ...o }) {
	let s = me("Tab"), c = s.value === e, l = ["ss-tab"];
	return c && l.push("ss-tab--selected"), n && l.push(n), /* @__PURE__ */ t("button", {
		type: "button",
		role: "tab",
		id: ge(s.baseId, e),
		"data-value": e,
		"aria-selected": c,
		"aria-controls": c ? _e(s.baseId, e) : void 0,
		tabIndex: c ? 0 : -1,
		disabled: i,
		className: l.join(" "),
		onClick: (t) => {
			r?.(t), t.defaultPrevented || s.select(e);
		},
		...o,
		children: a
	});
}
function xe({ value: e, className: n, children: r, ...i }) {
	let a = me("TabPanel");
	if (a.value !== e) return null;
	let o = ["ss-tabpanel"];
	return n && o.push(n), /* @__PURE__ */ t("div", {
		role: "tabpanel",
		id: _e(a.baseId, e),
		"aria-labelledby": ge(a.baseId, e),
		tabIndex: 0,
		className: o.join(" "),
		...i,
		children: r
	});
}
//#endregion
//#region src/components/PageHeader/PageHeader.tsx
function Se({ title: e, description: r, breadcrumb: i, actions: a, className: o }) {
	let s = ["ss-page-header"];
	return o && s.push(o), /* @__PURE__ */ n("header", {
		className: s.join(" "),
		children: [/* @__PURE__ */ n("div", {
			className: "ss-page-header-text",
			children: [
				i && /* @__PURE__ */ t("div", {
					className: "ss-page-header-breadcrumb",
					children: i
				}),
				/* @__PURE__ */ t("h1", {
					className: "ss-page-header-title",
					children: e
				}),
				r && /* @__PURE__ */ t("p", {
					className: "ss-page-header-description",
					children: r
				})
			]
		}), a && /* @__PURE__ */ t("div", {
			className: "ss-page-header-actions",
			children: a
		})]
	});
}
//#endregion
//#region src/internal/layers.ts
var G = [], Ce = a(null), we = (e, t) => {
	for (let n = e.parent; n; n = n.parent) if (n === t) return !0;
	return !1;
};
function Te(e, t) {
	let n = l(Ce), r = m();
	if (!r.current) {
		let e = {
			parent: n,
			getElement: () => t.current
		};
		r.current = {
			layer: e,
			isTop: () => {
				if (!G.includes(e)) return !1;
				let t = G.filter((e) => !G.some((t) => we(t, e)));
				return t[t.length - 1] === e;
			},
			owns: (t) => G.some((n) => (n === e || we(n, e)) && !!n.getElement()?.contains(t))
		};
	}
	r.current.layer.parent = n;
	let { layer: i } = r.current;
	return u(() => {
		if (e) return G.push(i), () => {
			G.splice(G.indexOf(i), 1);
		};
	}, [e, i]), r.current;
}
//#endregion
//#region src/internal/portal.ts
function Ee(e) {
	return typeof document > "u" ? null : (typeof e == "function" ? e() : e) ?? document.body;
}
var De = "a[href], area[href], button:not([disabled]), input:not([disabled]):not([type=\"hidden\"]), select:not([disabled]), textarea:not([disabled]), iframe, [tabindex]:not([tabindex=\"-1\"]), [contenteditable=\"true\"]";
function K(e) {
	return Array.from(e.querySelectorAll(De)).filter((e) => !e.hasAttribute("hidden") && e.getAttribute("aria-hidden") !== "true");
}
var Oe = /* @__PURE__ */ new WeakMap();
function ke(e) {
	let t = e.body, n = Oe.get(t);
	if (!n) {
		n = {
			count: 0,
			overflow: t.style.overflow,
			paddingRight: t.style.paddingRight
		};
		let r = (e.defaultView?.innerWidth ?? 0) - e.documentElement.clientWidth;
		if (r > 0) {
			let n = parseFloat(e.defaultView?.getComputedStyle(t).paddingRight ?? "0") || 0;
			t.style.paddingRight = `${n + r}px`;
		}
		t.style.overflow = "hidden", Oe.set(t, n);
	}
	n.count += 1;
	let r = !1;
	return () => {
		if (r) return;
		r = !0;
		let e = Oe.get(t);
		e && (--e.count, e.count === 0 && (t.style.overflow = e.overflow, t.style.paddingRight = e.paddingRight, Oe.delete(t)));
	};
}
//#endregion
//#region src/components/Modal/Modal.tsx
function Ae({ open: e, onClose: r, title: i, "aria-label": a, role: o = "dialog", container: s, initialFocusRef: c, closeOnBackdropClick: l = !0, footer: f, className: p, children: h }) {
	let _ = d(), v = m(null), y = m(r);
	y.current = r;
	let b = m(c);
	b.current = c;
	let x = e ? Ee(s) : null, S = Te(!!x, v);
	if (u(() => {
		if (!x) return;
		let e = v.current;
		if (!e) return;
		let t = e.ownerDocument, n = t.activeElement instanceof HTMLElement ? t.activeElement : null, r = ke(t);
		(b.current?.current ?? K(e)[0] ?? e).focus();
		let i = (t) => {
			S.isTop() && t.target instanceof Node && !S.owns(t.target) && (K(e)[0] ?? e).focus();
		};
		return t.addEventListener("focusin", i), () => {
			t.removeEventListener("focusin", i), r(), n && n.isConnected && n.focus({ preventScroll: !0 });
		};
	}, [x, S]), !x) return null;
	let C = (e) => {
		if (!S.isTop()) return;
		if (e.key === "Escape") {
			e.stopPropagation(), e.preventDefault(), y.current();
			return;
		}
		if (e.key !== "Tab") return;
		let t = v.current;
		if (!t) return;
		let n = K(t);
		if (n.length === 0) {
			e.preventDefault(), t.focus();
			return;
		}
		let r = n[0], i = n[n.length - 1], a = t.ownerDocument.activeElement;
		e.shiftKey && (a === r || a === t) ? (e.preventDefault(), i.focus()) : !e.shiftKey && a === i && (e.preventDefault(), r.focus());
	}, w = (e) => {
		S.isTop() && l && e.target === e.currentTarget && y.current();
	}, T = ["ss-modal"];
	return p && T.push(p), g(/* @__PURE__ */ t(Ce.Provider, {
		value: S.layer,
		children: /* @__PURE__ */ t("div", {
			className: "ss-modal-backdrop",
			onMouseDown: w,
			children: /* @__PURE__ */ n("div", {
				ref: v,
				role: o,
				"aria-modal": "true",
				"aria-labelledby": i ? _ : void 0,
				"aria-label": i ? void 0 : a,
				tabIndex: -1,
				className: T.join(" "),
				onKeyDown: C,
				children: [
					i ? /* @__PURE__ */ t("h2", {
						id: _,
						className: "ss-modal-title",
						children: i
					}) : null,
					/* @__PURE__ */ t("div", {
						className: "ss-modal-body",
						children: h
					}),
					f ? /* @__PURE__ */ t("div", {
						className: "ss-modal-footer",
						children: f
					}) : null
				]
			})
		})
	}), x);
}
//#endregion
//#region src/components/Toast/toast-context.ts
var je = a(null);
function Me() {
	let e = l(je);
	if (!e) throw Error("useToast must be used inside <ToastProvider>");
	return e;
}
//#endregion
//#region src/components/Toast/Toast.tsx
function Ne({ toast: e, duration: r, dismissLabel: i, onDismiss: a }) {
	let [o, s] = h(!1), c = m(r), l = m(!1), d = m(!1);
	u(() => {
		if (r <= 0 || o) return;
		let t = Date.now(), n = setTimeout(() => a(e.id), c.current);
		return () => {
			clearTimeout(n), c.current = Math.max(0, c.current - (Date.now() - t));
		};
	}, [
		o,
		r,
		e.id,
		a
	]);
	let f = () => s(l.current || d.current), p = ["ss-toast", `ss-toast--${e.tone ?? "info"}`].join(" ");
	return /* @__PURE__ */ n("div", {
		className: p,
		onMouseEnter: () => {
			l.current = !0, f();
		},
		onMouseLeave: () => {
			l.current = !1, f();
		},
		onFocus: () => {
			d.current = !0, f();
		},
		onBlur: () => {
			d.current = !1, f();
		},
		children: [/* @__PURE__ */ n("div", {
			className: "ss-toast-content",
			children: [e.title ? /* @__PURE__ */ t("p", {
				className: "ss-toast-title",
				children: e.title
			}) : null, /* @__PURE__ */ t("p", {
				className: "ss-toast-message",
				children: e.message
			})]
		}), /* @__PURE__ */ t("button", {
			type: "button",
			className: "ss-toast-close",
			"aria-label": i,
			onClick: () => a(e.id),
			children: /* @__PURE__ */ t("span", {
				"aria-hidden": "true",
				children: "×"
			})
		})]
	});
}
var Pe = 0;
function Fe({ container: e, defaultDuration: r = 5e3, max: i = 5, dismissLabel: a = "Dismiss notification", children: o }) {
	let [s, l] = h([]), [d, f] = h(null);
	u(() => {
		f(Ee(e));
	}, [e]);
	let m = c((e) => {
		l((t) => t.filter((t) => t.id !== e));
	}, []), _ = c(() => l([]), []), v = c((e) => {
		Pe += 1;
		let t = `ss-toast-${Pe}`;
		return l((n) => [...n, {
			...e,
			id: t
		}].slice(-i)), t;
	}, [i]), y = p(() => ({
		show: v,
		dismiss: m,
		dismissAll: _
	}), [
		v,
		m,
		_
	]), b = s.filter((e) => (e.politeness ?? (e.tone === "error" ? "assertive" : "polite")) === "polite"), x = s.filter((e) => !b.includes(e)), S = (e) => /* @__PURE__ */ t(Ne, {
		toast: e,
		duration: e.duration ?? r,
		dismissLabel: a,
		onDismiss: m
	}, e.id);
	return /* @__PURE__ */ n(je.Provider, {
		value: y,
		children: [o, d ? g(/* @__PURE__ */ n("div", {
			className: "ss-toast-viewport",
			children: [/* @__PURE__ */ t("div", {
				role: "status",
				"aria-live": "polite",
				"aria-atomic": "false",
				className: "ss-toast-region",
				children: b.map(S)
			}), /* @__PURE__ */ t("div", {
				role: "alert",
				"aria-live": "assertive",
				"aria-atomic": "false",
				className: "ss-toast-region",
				children: x.map(S)
			})]
		}), d) : null]
	});
}
//#endregion
//#region src/components/Chat/Chat.tsx
function Ie(e, t) {
	let n = e instanceof Date ? e : new Date(e);
	return Number.isNaN(n.getTime()) ? "" : n.toLocaleTimeString(t, {
		hour: "2-digit",
		minute: "2-digit"
	});
}
function Le({ role: e, text: r, timestamp: i, author: a, locale: o, className: s }) {
	let c = ["ss-chat-bubble", `ss-chat-bubble--${e}`];
	s && c.push(s);
	let l = i === void 0 ? null : new Date(i), u = l !== null && !Number.isNaN(l.getTime());
	return /* @__PURE__ */ n("div", {
		className: c.join(" "),
		children: [
			a ? /* @__PURE__ */ n("span", {
				className: "ss-chat-sr",
				children: [a, ": "]
			}) : null,
			/* @__PURE__ */ t("p", {
				className: "ss-chat-text",
				children: r
			}),
			u && i !== void 0 ? /* @__PURE__ */ t("time", {
				className: "ss-chat-time",
				dateTime: l.toISOString(),
				children: Ie(i, o)
			}) : null
		]
	});
}
function Re({ label: e = "Assistant is typing", className: n }) {
	let [r, i] = h(0);
	u(() => {
		if (typeof window.matchMedia == "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
		let e = setInterval(() => i((e) => (e + 1) % 3), 400);
		return () => clearInterval(e);
	}, []);
	let a = [
		"ss-chat-bubble",
		"ss-chat-bubble--assistant",
		"ss-chat-typing"
	];
	return n && a.push(n), /* @__PURE__ */ t("div", {
		role: "status",
		"aria-label": e,
		className: a.join(" "),
		children: [
			0,
			1,
			2
		].map((e) => /* @__PURE__ */ t("span", {
			"aria-hidden": "true",
			className: e === r ? "ss-chat-dot ss-chat-dot--active" : "ss-chat-dot"
		}, e))
	});
}
function ze({ messages: e, typing: r = !1, label: i = "Conversation", userLabel: a = "You", assistantLabel: o = "MarSel", typingLabel: s = `${o} is typing`, locale: c, className: l }) {
	let d = m(null), f = m(!0);
	u(() => {
		let e = d.current;
		e && f.current && (e.scrollTop = e.scrollHeight);
	}, [e, r]);
	let p = ["ss-chat-thread"];
	return l && p.push(l), /* @__PURE__ */ n("div", {
		ref: d,
		role: "log",
		"aria-label": i,
		"aria-live": "polite",
		"aria-relevant": "additions",
		tabIndex: 0,
		className: p.join(" "),
		onScroll: (e) => {
			let t = e.currentTarget;
			f.current = t.scrollHeight - t.scrollTop - t.clientHeight < 24;
		},
		children: [e.map((e) => /* @__PURE__ */ t(Le, {
			role: e.role,
			text: e.text,
			timestamp: e.timestamp,
			author: e.role === "user" ? a : o,
			locale: c
		}, e.id)), r ? /* @__PURE__ */ t(Re, { label: s }) : null]
	});
}
//#endregion
//#region src/components/Popover/Popover.tsx
var Be = typeof document > "u" ? u : f;
function Ve({ open: e, onClose: n, anchorRef: r, placement: i = "bottom-start", offset: a = 4, matchAnchorWidth: o = !1, container: s, role: c = "dialog", "aria-label": l, "aria-labelledby": d, id: f, autoFocus: p = !0, returnFocus: h = !0, className: _, children: v }) {
	let y = m(null), b = m(n);
	b.current = n;
	let x = m(!1), S = e ? Ee(s) : null, C = Te(!!S, y);
	if (Be(() => {
		let e = y.current, t = r.current;
		if (!S || !e || !t) return;
		let n = e.ownerDocument.defaultView ?? window, s = () => {
			let r = t.getBoundingClientRect();
			o && (e.style.width = `${r.width}px`);
			let s = e.offsetWidth, c = e.offsetHeight, l = i.endsWith("end") ? r.right - s : r.left, u = i.startsWith("top") ? r.top - c - a : r.bottom + a;
			e.style.left = `${Math.max(0, Math.min(l, n.innerWidth - s))}px`, e.style.top = `${Math.max(0, u)}px`;
		}, c = (r) => {
			if (r.target instanceof Node && e.contains(r.target)) return;
			let i = t.getBoundingClientRect();
			if (i.bottom < 0 || i.top > n.innerHeight || i.right < 0 || i.left > n.innerWidth) {
				x.current = !0, b.current();
				return;
			}
			s();
		};
		return s(), n.addEventListener("resize", c), n.addEventListener("scroll", c, !0), () => {
			n.removeEventListener("resize", c), n.removeEventListener("scroll", c, !0);
		};
	}, [
		S,
		r,
		i,
		a,
		o
	]), u(() => {
		let e = y.current;
		if (!S || !e) return;
		let t = r.current, n = e.ownerDocument, i = n.activeElement instanceof HTMLElement && n.activeElement !== n.body ? n.activeElement : null;
		x.current = !1, p && (K(e)[0] ?? e).focus({ preventScroll: !0 });
		let a = (e) => {
			let n = e.target;
			!n || C.owns(n) || t?.contains(n) || b.current();
		}, o = (e) => {
			e.key === "Escape" && !e.defaultPrevented && C.isTop() && b.current();
		};
		return n.addEventListener("mousedown", a), n.addEventListener("touchstart", a), n.addEventListener("keydown", o), () => {
			n.removeEventListener("mousedown", a), n.removeEventListener("touchstart", a), n.removeEventListener("keydown", o);
			let e = n.activeElement;
			h && !x.current && (!e || e === n.body) && (i && i.isConnected ? i : t)?.focus({ preventScroll: !0 });
		};
	}, [
		S,
		r,
		p,
		h,
		C
	]), !S) return null;
	let w = (e) => {
		if (e.key === "Escape" && C.isTop()) {
			e.stopPropagation(), e.preventDefault(), b.current();
			return;
		}
		if (e.key !== "Tab" || e.defaultPrevented) return;
		let t = y.current, n = r.current;
		if (!t || !n) return;
		let i = K(t), a = t.ownerDocument.activeElement;
		if (!(e.shiftKey ? a === t || a === i[0] : a === t || a === i[i.length - 1])) return;
		e.preventDefault();
		let o = K(C.layer.parent?.getElement() ?? t.ownerDocument.body).filter((e) => !t.contains(e)), s = o.indexOf(n), c = e.shiftKey ? n : o[s + 1] ?? (C.layer.parent ? o[0] : void 0) ?? n;
		b.current(), c.focus({ preventScroll: !0 });
	}, T = ["ss-popover"];
	return _ && T.push(_), g(/* @__PURE__ */ t(Ce.Provider, {
		value: C.layer,
		children: /* @__PURE__ */ t("div", {
			ref: y,
			id: f,
			role: c,
			"aria-label": l,
			"aria-labelledby": d,
			tabIndex: -1,
			className: T.join(" "),
			onKeyDown: w,
			children: v
		})
	}), S);
}
//#endregion
//#region src/components/Menu/Menu.tsx
var He = a(null), Ue = (e) => Array.from(e.querySelectorAll("[role=\"menuitem\"]:not([aria-disabled=\"true\"])"));
function We({ label: r, "aria-label": i, children: a, placement: o = "bottom-start", offset: s, matchButtonWidth: l, container: f, onOpenChange: p, className: g, menuClassName: _, popoverClassName: v }) {
	let y = d(), b = d(), x = m(null), S = m(null), [C, w] = h(!1), T = m(p);
	T.current = p;
	let E = c((e) => {
		w(e), T.current?.(e);
	}, []), [D, O] = h("first"), k = m({
		text: "",
		timer: 0
	}), A = c(() => E(!1), [E]), j = (e) => {
		O(e), E(!0);
	};
	u(() => {
		if (!C || !S.current) return;
		let e = Ue(S.current);
		(D === "last" ? e[e.length - 1] : e[0])?.focus();
	}, [C, D]), u(() => () => window.clearTimeout(k.current.timer), []);
	let M = (e) => {
		e.key === "ArrowDown" ? (e.preventDefault(), j("first")) : e.key === "ArrowUp" && (e.preventDefault(), j("last"));
	}, N = (e) => {
		let t = Ue(e.currentTarget);
		if (t.length === 0) return;
		let n = t.indexOf(document.activeElement), r;
		if (e.key === "ArrowDown") r = t[(n + 1) % t.length];
		else if (e.key === "ArrowUp") r = t[(n - 1 + t.length) % t.length];
		else if (e.key === "Home") r = t[0];
		else if (e.key === "End") r = t[t.length - 1];
		else if (e.key === "Tab") {
			e.preventDefault(), A();
			return;
		} else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
			if (e.key === " " && k.current.text === "") return;
			window.clearTimeout(k.current.timer), k.current.text += e.key.toLowerCase(), k.current.timer = window.setTimeout(() => k.current.text = "", 500);
			let i = k.current.text, a = [...i].every((e) => e === i[0]), o = a ? n + 1 : Math.max(n, 0), s = a ? i[0] : i;
			for (let e = 0; e < t.length; e += 1) {
				let n = t[(o + e) % t.length];
				if ((n.textContent ?? "").trim().toLowerCase().startsWith(s)) {
					r = n;
					break;
				}
			}
			if (!r) return;
		} else return;
		e.preventDefault(), r?.focus();
	}, P = ["ss-menu-button"];
	g && P.push(g);
	let F = ["ss-menu"];
	return _ && F.push(_), /* @__PURE__ */ n(e, { children: [/* @__PURE__ */ t("button", {
		ref: x,
		id: y,
		type: "button",
		"aria-haspopup": "menu",
		"aria-expanded": C,
		"aria-controls": C ? b : void 0,
		"aria-label": i,
		className: P.join(" "),
		onClick: () => C ? A() : j("first"),
		onKeyDown: M,
		children: r
	}), /* @__PURE__ */ t(Ve, {
		open: C,
		onClose: A,
		anchorRef: x,
		placement: o,
		offset: s,
		matchAnchorWidth: l,
		container: f,
		role: "none",
		autoFocus: !1,
		className: v,
		children: /* @__PURE__ */ t(He.Provider, {
			value: { close: A },
			children: /* @__PURE__ */ t("div", {
				ref: S,
				id: b,
				role: "menu",
				"aria-labelledby": i ? void 0 : y,
				"aria-label": i,
				className: F.join(" "),
				onKeyDown: N,
				children: a
			})
		})
	})] });
}
function Ge({ onSelect: e, disabled: n, className: r, children: i, render: a }) {
	let o = l(He);
	if (!o) throw Error("MenuItem must be rendered inside <Menu>");
	let s = ["ss-menu-item"];
	n && s.push("ss-menu-item--disabled"), r && s.push(r);
	let c = {
		role: "menuitem",
		tabIndex: -1,
		"aria-disabled": n || void 0,
		className: s.join(" "),
		children: i,
		onClick: () => {
			n || (e?.(), o.close());
		}
	};
	if (a) {
		let e = (e) => {
			e.key === " " && (e.preventDefault(), e.currentTarget.click());
		};
		return a({
			...c,
			onKeyDown: e
		});
	}
	return /* @__PURE__ */ t("button", {
		type: "button",
		...c
	});
}
//#endregion
//#region src/components/Accordion/Accordion.tsx
function Ke({ title: e, headingLevel: r = 2, children: i, collapsedLabel: a = "Read more", expandedLabel: o = "Read less", defaultExpanded: s = !1, className: c }) {
	let [l, u] = h(s), f = d(), p = `h${r}`, m = ["ss-accordion"];
	return c && m.push(c), /* @__PURE__ */ n("div", {
		className: m.join(" "),
		children: [
			/* @__PURE__ */ t(p, {
				className: "ss-accordion-title",
				children: e
			}),
			/* @__PURE__ */ t("div", {
				id: f,
				className: l ? "ss-accordion-body ss-accordion-body--expanded" : "ss-accordion-body",
				children: /* @__PURE__ */ t("p", {
					className: "ss-accordion-text",
					children: i
				})
			}),
			/* @__PURE__ */ n("button", {
				type: "button",
				className: "ss-accordion-toggle",
				"aria-expanded": l,
				"aria-controls": f,
				onClick: () => u(!l),
				children: [/* @__PURE__ */ t("span", {
					className: "ss-accordion-icon",
					"aria-hidden": "true",
					children: /* @__PURE__ */ t("svg", {
						viewBox: "0 0 8 8",
						width: "12",
						height: "12",
						focusable: "false",
						children: /* @__PURE__ */ t("path", {
							d: "M0 4h8M4 0v8",
							stroke: "currentColor",
							strokeWidth: "1.33",
							strokeLinecap: "butt",
							fill: "none"
						})
					})
				}), l ? o : a]
			})
		]
	});
}
//#endregion
//#region src/components/ColoredIcon/ColoredIcon.tsx
function qe({ icon: e, size: n = "sm", color: r = "violet-400", className: i }) {
	let a = ["ss-colored-icon", `ss-colored-icon--${n}`];
	return i && a.push(i), /* @__PURE__ */ t("span", {
		className: a.join(" "),
		style: { backgroundColor: y(r) },
		"aria-hidden": "true",
		children: /* @__PURE__ */ t(e, {
			className: `ss-colored-icon-svg ss-colored-icon-svg--${n}`,
			focusable: "false"
		})
	});
}
//#endregion
//#region src/components/ContactBadge/ContactBadge.tsx
function Je({ icon: e, label: r, text: i, className: a }) {
	let o = ["ss-contact-badge"];
	return a && o.push(a), /* @__PURE__ */ n("div", {
		className: o.join(" "),
		children: [/* @__PURE__ */ t("div", {
			className: "ss-contact-badge-icon",
			children: e
		}), /* @__PURE__ */ n("div", {
			className: "ss-contact-badge-body",
			children: [/* @__PURE__ */ t("span", {
				className: "ss-contact-badge-label",
				children: r
			}), /* @__PURE__ */ t("span", {
				className: "ss-contact-badge-text",
				children: i
			})]
		})]
	});
}
//#endregion
//#region src/components/LabeledStack/LabeledStack.tsx
function Ye({ values: e, colors: r, tones: i, renderValueFns: a = [], className: o }) {
	let s = ["ss-labeled-stack"];
	return o && s.push(o), /* @__PURE__ */ t("div", {
		className: s.join(" "),
		children: e.map((e, o) => /* @__PURE__ */ t("div", {
			className: `ss-labeled-stack-tile ss-labeled-stack-tile--${i[o]}`,
			style: { backgroundColor: y(r[o]) },
			children: a[o] ? a[o](e) : /* @__PURE__ */ n("span", {
				className: "ss-labeled-stack-value",
				children: [e, "%"]
			})
		}, o))
	});
}
//#endregion
//#region src/components/FileDropzone/FileDropzone.tsx
function Xe(e) {
	return /* @__PURE__ */ t("svg", {
		viewBox: "0 0 20 20",
		...e,
		children: /* @__PURE__ */ t("path", {
			d: "M8.75 15V4.8125L5.5 8.0625L3.75 6.25L10 0L16.25 6.25L14.5 8.0625L11.25 4.8125V15H8.75ZM2.5 20C1.8125 20 1.22396 19.7552 0.734375 19.2656C0.244792 18.776 0 18.1875 0 17.5V13.75H2.5V17.5H17.5V13.75H20V17.5C20 18.1875 19.7552 18.776 19.2656 19.2656C18.776 19.7552 18.1875 20 17.5 20H2.5Z",
			fill: "currentColor"
		})
	});
}
var Ze = (e) => e?.[0];
function Qe({ description: e, file: r, onFileSelect: i, onRemove: a, accept: o, error: s, warning: c, size: l = "default", browseLabel: u = "Upload from computer", removeLabel: f = "Remove file", id: p, className: g }) {
	let _ = d(), v = p ?? _, y = `${v}-error`, b = `${v}-warning`, x = m(null), [S, C] = h(!1), [w, T] = h(!1), E = (e) => {
		e.preventDefault(), e.stopPropagation();
	}, D = (e) => {
		E(e), C(!1);
		let t = Ze(e.dataTransfer?.files);
		t && i(t);
	}, O = (e) => {
		E(e), C(!0);
	}, k = (e) => {
		E(e), C(!1);
	}, A = (e) => {
		let t = Ze(e.target.files);
		t && i(t);
	}, j = () => {
		a(), x.current && (x.current.value = "");
	}, M = [r && s ? y : null, r && c ? b : null].filter(Boolean).join(" ") || void 0, N = ["ss-dropzone"];
	g && N.push(g);
	let P = ["ss-dropzone-area"];
	l === "tall" && P.push("ss-dropzone-area--tall"), S && P.push("ss-dropzone-area--dragging");
	let F = ["ss-dropzone-file"];
	return s ? F.push("ss-dropzone-file--error") : c && F.push("ss-dropzone-file--warning"), /* @__PURE__ */ n("div", {
		className: N.join(" "),
		children: [/* @__PURE__ */ n("div", {
			className: P.join(" "),
			onDrop: D,
			onDragOver: O,
			onDragLeave: k,
			children: [
				/* @__PURE__ */ t(qe, { icon: Xe }),
				/* @__PURE__ */ t("div", {
					className: "ss-dropzone-description",
					children: e
				}),
				/* @__PURE__ */ n("div", {
					className: "ss-dropzone-browse",
					children: [
						/* @__PURE__ */ t("span", { children: "Or" }),
						/* @__PURE__ */ t("label", {
							className: w ? "ss-dropzone-link ss-dropzone-link--focus" : "ss-dropzone-link",
							htmlFor: v,
							children: u
						}),
						/* @__PURE__ */ t("input", {
							ref: x,
							id: v,
							className: "ss-dropzone-input",
							type: "file",
							accept: o,
							"aria-describedby": M,
							onChange: A,
							onFocus: (e) => T(e.target.matches(":focus-visible")),
							onBlur: () => T(!1)
						})
					]
				})
			]
		}), r && /* @__PURE__ */ n("div", {
			className: "ss-dropzone-result",
			children: [
				/* @__PURE__ */ n("div", {
					className: F.join(" "),
					children: [/* @__PURE__ */ n("div", {
						className: "ss-dropzone-file-info",
						children: [/* @__PURE__ */ t("svg", {
							className: "ss-dropzone-file-icon",
							viewBox: "0 0 22 26",
							"aria-hidden": "true",
							focusable: "false",
							children: /* @__PURE__ */ t("path", {
								d: "M19.805 20.5833H7.68971C7.10039 20.5833 6.60156 20.3791 6.19323 19.9708C5.7849 19.5624 5.58073 19.0636 5.58073 18.4743V2.85898C5.58073 2.26966 5.7849 1.77083 6.19323 1.3625C6.60156 0.954167 7.10039 0.75 7.68971 0.75H15.7891L21.914 6.87494V18.4743C21.914 19.0636 21.7098 19.5624 21.3015 19.9708C20.8932 20.3791 20.3943 20.5833 19.805 20.5833ZM14.9141 7.74994V2.49997H7.68971C7.59996 2.49997 7.51768 2.53736 7.44288 2.61215C7.36809 2.68695 7.3307 2.76923 7.3307 2.85898V18.4743C7.3307 18.5641 7.36809 18.6463 7.44288 18.7211C7.51768 18.7959 7.59996 18.8333 7.68971 18.8333H19.805C19.8948 18.8333 19.9771 18.7959 20.0519 18.7211C20.1266 18.6463 20.164 18.5641 20.164 18.4743V7.74994H14.9141ZM3.02305 25.2499C2.43372 25.2499 1.9349 25.0458 1.52656 24.6374C1.11823 24.2291 0.914062 23.7303 0.914062 23.141V7.75H2.66403V23.141C2.66403 23.2307 2.70142 23.313 2.77621 23.3878C2.85101 23.4626 2.93329 23.5 3.02305 23.5H14.914V25.2499L3.02305 25.2499Z",
								fill: "currentColor"
							})
						}), /* @__PURE__ */ t("span", {
							className: "ss-dropzone-file-name",
							children: r.name
						})]
					}), /* @__PURE__ */ t("button", {
						type: "button",
						className: "ss-dropzone-remove",
						"aria-label": f,
						onClick: j,
						children: /* @__PURE__ */ t("svg", {
							viewBox: "0 0 14 14",
							width: "14",
							height: "14",
							"aria-hidden": "true",
							focusable: "false",
							children: /* @__PURE__ */ t("path", {
								d: "M1.4 14L0 12.6L5.6 7L0 1.4L1.4 0L7 5.6L12.6 0L14 1.4L8.4 7L14 12.6L12.6 14L7 8.4L1.4 14Z",
								fill: "currentColor"
							})
						})
					})]
				}),
				s && /* @__PURE__ */ t("div", {
					id: y,
					className: "ss-dropzone-message ss-dropzone-message--error",
					role: "alert",
					children: s
				}),
				c && /* @__PURE__ */ t("div", {
					id: b,
					className: "ss-dropzone-message ss-dropzone-message--warning",
					role: "status",
					children: c
				})
			]
		})]
	});
}
//#endregion
//#region src/components/Textarea/Textarea.tsx
var $e = o(function({ label: e, hint: r, error: i, className: a, id: o, required: s, "aria-describedby": c, ...l }, u) {
	let f = d(), p = o ?? f, m = `${p}-hint`, h = `${p}-error`, g = !!i, _ = [
		c,
		r ? m : void 0,
		g ? h : void 0
	].filter(Boolean).join(" ");
	return /* @__PURE__ */ n("div", {
		className: a ? `ss-field ${a}` : "ss-field",
		children: [
			e && /* @__PURE__ */ n("label", {
				className: "ss-field-label",
				htmlFor: p,
				children: [e, s && /* @__PURE__ */ t("span", {
					className: "ss-field-required",
					"aria-hidden": "true",
					children: " *"
				})]
			}),
			/* @__PURE__ */ t("textarea", {
				ref: u,
				id: p,
				className: g ? "ss-textarea ss-textarea--error" : "ss-textarea",
				required: s,
				"aria-invalid": g || void 0,
				"aria-describedby": _ || void 0,
				...l
			}),
			r && /* @__PURE__ */ t("span", {
				id: m,
				className: "ss-field-hint",
				children: r
			}),
			g && /* @__PURE__ */ t("span", {
				id: h,
				className: "ss-field-error",
				role: "alert",
				children: i
			})
		]
	});
}), et = o(function({ label: e, variant: r = "primary", Icon: i, className: a, value: o, checked: s, disabled: c, ...l }, u) {
	let d = ["ss-radio-tab", `ss-radio-tab--${r}`];
	s && d.push("ss-radio-tab--checked"), c && d.push("ss-radio-tab--disabled"), a && d.push(a);
	let f = ["ss-radio-tab-face", `ss-radio-tab-face--${r}`];
	return s && f.push("ss-radio-tab-face--checked"), /* @__PURE__ */ n("label", {
		className: d.join(" "),
		children: [/* @__PURE__ */ t("input", {
			ref: u,
			type: "radio",
			className: `ss-radio-tab-input ss-radio-tab-input--${r}`,
			value: o,
			checked: s,
			disabled: c,
			...l
		}), /* @__PURE__ */ n("span", {
			className: f.join(" "),
			children: [i && /* @__PURE__ */ t(i, {
				className: "ss-radio-tab-icon",
				"aria-hidden": "true"
			}), e ?? o]
		})]
	});
}), tt = a(null);
function nt({ name: e, legend: r, value: i, onValueChange: a, disabled: o, className: s, children: c, ...l }) {
	let u = d(), f = s ? `ss-radio-group ${s}` : "ss-radio-group";
	return /* @__PURE__ */ t(tt.Provider, {
		value: {
			name: e ?? u,
			value: i,
			onValueChange: a,
			disabled: o
		},
		children: /* @__PURE__ */ n("fieldset", {
			className: f,
			disabled: o,
			...l,
			children: [r && /* @__PURE__ */ t("legend", {
				className: "ss-radio-legend",
				children: r
			}), c]
		})
	});
}
var rt = o(function({ label: e, className: r, disabled: i, value: a, checked: o, onChange: s, name: c, ...u }, d) {
	let f = l(tt), p = i ?? f?.disabled, m = ["ss-radio-row"];
	p && m.push("ss-radio-row--disabled"), r && m.push(r);
	let h = f !== null && typeof a == "string";
	return /* @__PURE__ */ n("label", {
		className: m.join(" "),
		children: [/* @__PURE__ */ t("input", {
			ref: d,
			type: "radio",
			className: "ss-radio",
			name: c ?? f?.name,
			value: a,
			checked: o ?? (h && f.value !== void 0 ? f.value === a : void 0),
			onChange: (e) => {
				s?.(e), h && f.onValueChange?.(a);
			},
			disabled: p,
			...u
		}), e && /* @__PURE__ */ t("span", {
			className: "ss-radio-text",
			children: e
		})]
	});
}), it = {
	ok: "OK",
	warning: "Warning",
	stop: "Stop"
}, at = {
	ok: "M4 8.5l3 3 5-6",
	warning: "M8 4v5m0 3v.01",
	stop: "M4.5 4.5l7 7m0-7l-7 7"
};
function ot({ level: e, label: r, value: i, className: a, ...o }) {
	let s = i != null && i !== "";
	return /* @__PURE__ */ n("span", {
		className: z("ss-status-chip", `ss-status-chip--${e}`, a),
		...o,
		children: [
			/* @__PURE__ */ t("svg", {
				className: "ss-status-chip-icon",
				viewBox: "0 0 16 16",
				width: "14",
				height: "14",
				role: "img",
				"aria-label": it[e],
				focusable: "false",
				children: /* @__PURE__ */ t("path", {
					d: at[e],
					fill: "none",
					stroke: "currentColor",
					strokeWidth: "2",
					strokeLinecap: "round",
					strokeLinejoin: "round"
				})
			}),
			/* @__PURE__ */ t("span", {
				className: "ss-status-chip-label",
				children: r
			}),
			s && /* @__PURE__ */ t("span", {
				className: "ss-status-chip-value",
				children: i
			})
		]
	});
}
//#endregion
//#region src/internal/format.ts
var st = "en-US";
function q(e) {
	return new Intl.NumberFormat(st, { maximumFractionDigits: 1 }).format(e);
}
function J(e, t = 1) {
	return `${new Intl.NumberFormat(st, { maximumFractionDigits: t }).format(e * 100)}%`;
}
function ct(e) {
	let t = Math.max(0, Math.round(e));
	return t < 60 ? `${t}s` : t < 3600 ? `${Math.floor(t / 60)}m ${t % 60}s` : `${Math.floor(t / 3600)}h ${Math.floor(t % 3600 / 60)}m`;
}
function lt(e, t) {
	try {
		return new Intl.NumberFormat(st, {
			style: "currency",
			currency: t
		}).format(e);
	} catch {
		return `${q(e)} ${t}`;
	}
}
function ut(e) {
	return Object.entries(e).map(([e, t]) => lt(t, e));
}
function Y(e, t) {
	return typeof e != "number" || typeof t != "number" || !Number.isFinite(e) || !Number.isFinite(t) || t === 0 ? null : (e - t) / t;
}
function dt(e, t) {
	if (!e || !t) return null;
	let n = Object.keys(e), r = Object.keys(t);
	return n.length !== 1 || r.length !== 1 || n[0] !== r[0] ? null : Y(e[n[0]], t[r[0]]);
}
//#endregion
//#region src/components/KpiTile/KpiTile.tsx
function ft(e, t) {
	if (e == null) return ["—"];
	if (t === "money" && typeof e == "object") {
		let t = ut(e);
		return t.length > 0 ? t : ["—"];
	}
	return typeof e == "number" ? t === "percent" ? [J(e)] : t === "duration" ? [ct(e)] : [q(e)] : [typeof e == "string" ? e : "—"];
}
function pt({ delta: e }) {
	if (typeof e != "number" || !Number.isFinite(e)) return null;
	let r = e > 0 ? "up" : e < 0 ? "down" : "flat", i = e > 0 ? "+" : e < 0 ? "−" : "", a = {
		up: "up",
		down: "down",
		flat: "unchanged"
	}[r];
	return /* @__PURE__ */ n("span", {
		className: z("ss-kpi-delta", `ss-kpi-delta--${r}`),
		children: [
			/* @__PURE__ */ t("span", {
				"aria-hidden": "true",
				className: "ss-kpi-delta-arrow",
				children: {
					up: "▲",
					down: "▼",
					flat: "▬"
				}[r]
			}),
			/* @__PURE__ */ n("span", { children: [i, J(Math.abs(e), 1)] }),
			/* @__PURE__ */ n("span", {
				className: "ss-visually-hidden",
				children: [
					" ",
					a,
					" against the previous period"
				]
			})
		]
	});
}
function X({ label: r, value: i, format: a = "number", delta: o, href: s, locked: c = !1, sample: l = !1, className: u }) {
	let d = l && i != null, f = !c && !l, p = f || d ? ft(i, a) : [], m = /* @__PURE__ */ n(e, { children: [
		/* @__PURE__ */ t("span", {
			className: "ss-kpi-label",
			children: r
		}),
		f && /* @__PURE__ */ t("span", {
			className: "ss-kpi-value",
			children: p.map((e) => /* @__PURE__ */ t("span", {
				className: "ss-kpi-value-line",
				children: e
			}, e))
		}),
		d && /* @__PURE__ */ n(e, { children: [/* @__PURE__ */ t("span", {
			className: "ss-kpi-value ss-kpi-value--sample",
			"aria-hidden": "true",
			children: p.map((e) => /* @__PURE__ */ t("span", {
				className: "ss-kpi-value-line",
				children: e
			}, e))
		}), /* @__PURE__ */ t("span", {
			className: "ss-kpi-sample-note",
			children: "Sample data"
		})] }),
		c && !d && /* @__PURE__ */ n("span", {
			className: "ss-kpi-value ss-kpi-value--locked",
			children: [/* @__PURE__ */ t("span", {
				"aria-hidden": "true",
				children: "🔒"
			}), /* @__PURE__ */ t("span", {
				className: "ss-visually-hidden",
				children: "Locked on your plan"
			})]
		}),
		f && /* @__PURE__ */ t(pt, { delta: o })
	] }), h = z("ss-kpi", c && "ss-kpi--locked", l && "ss-kpi--sample", u);
	return s && f ? /* @__PURE__ */ t("a", {
		className: z(h, "ss-kpi--link"),
		href: s,
		children: m
	}) : /* @__PURE__ */ t("div", {
		className: h,
		children: m
	});
}
//#endregion
//#region src/components/Box/Box.tsx
function mt({ title: e, description: n, requiredPlan: r, upgradeHref: i, onUpgrade: a, headingLevel: o = 3, children: s }) {
	return /* @__PURE__ */ t(V, {
		title: e,
		description: n,
		requiredPlan: r,
		upgradeHref: i,
		onUpgrade: a,
		preview: s,
		headingLevel: o
	});
}
function Z({ title: e, state: r = "ready", href: i, linkLabel: a = "View details", onLinkClick: o, children: s, emptyText: c = "No data for this period yet.", noPixelText: l = "Install the Pixel to see this.", lockedDescription: u, requiredPlan: f, upgradeHref: p, onUpgrade: m, headingLevel: h = 3, className: g }) {
	let _ = d(), v = `h${h}`, y = (i || o) && (i ? /* @__PURE__ */ n("a", {
		className: "ss-box-link",
		href: i,
		onClick: o,
		children: [a, /* @__PURE__ */ n("span", {
			className: "ss-visually-hidden",
			children: [" ", e]
		})]
	}) : /* @__PURE__ */ n("button", {
		type: "button",
		className: "ss-box-link ss-box-link-button",
		onClick: o,
		children: [a, /* @__PURE__ */ n("span", {
			className: "ss-visually-hidden",
			children: [" ", e]
		})]
	})), b;
	return b = r === "ready" ? s : r === "empty" ? /* @__PURE__ */ t("p", {
		className: "ss-box-message",
		children: c
	}) : r === "no_pixel" ? /* @__PURE__ */ t("p", {
		className: "ss-box-message",
		children: l
	}) : r === "locked" ? /* @__PURE__ */ t(V, {
		title: e,
		description: u,
		requiredPlan: f,
		upgradeHref: p,
		onUpgrade: m,
		headingLevel: 5
	}) : /* @__PURE__ */ t(mt, {
		title: e,
		description: u,
		requiredPlan: f,
		upgradeHref: p,
		onUpgrade: m,
		headingLevel: 5,
		children: s
	}), /* @__PURE__ */ n("section", {
		className: z("ss-box", `ss-box--${r}`, g),
		"aria-labelledby": _,
		"data-state": r,
		children: [/* @__PURE__ */ n("div", {
			className: "ss-box-head",
			children: [/* @__PURE__ */ t(v, {
				id: _,
				className: "ss-box-title",
				children: e
			}), r === "ready" && y]
		}), /* @__PURE__ */ t("div", {
			className: "ss-box-body",
			children: b
		})]
	});
}
//#endregion
//#region src/components/Charts/series.ts
var ht = [
	"violet-400",
	"blue-500",
	"teal-400",
	"orange-400",
	"red-500",
	"sage-500",
	"navy-500",
	"gray-400"
];
function Q(e, t) {
	return t ?? y(ht[e % ht.length]);
}
//#endregion
//#region src/components/Charts/PieChart.tsx
var gt = 40, _t = 2 * Math.PI * gt;
function vt({ slices: e, description: r, size: i = 140, emptyText: a = "No data", className: o }) {
	let s = e.filter((e) => Number.isFinite(e.value) && e.value > 0), c = s.reduce((e, t) => e + t.value, 0);
	if (c <= 0) return /* @__PURE__ */ t("p", {
		className: "ss-pie-empty",
		children: a
	});
	let l = 0, u = s.map((e, t) => {
		let n = e.value / c * _t, r = {
			slice: e,
			length: n,
			offset: l,
			color: Q(t, e.color)
		};
		return l += n, r;
	}), d = r ?? u.map((e) => `${e.slice.label} ${J(e.slice.value / c, 0)}`).join(", ");
	return /* @__PURE__ */ n("div", {
		className: ["ss-pie", o].filter(Boolean).join(" "),
		children: [/* @__PURE__ */ t("svg", {
			className: "ss-pie-svg",
			viewBox: "0 0 100 100",
			width: i,
			height: i,
			role: "img",
			"aria-label": d,
			children: /* @__PURE__ */ t("g", {
				transform: "rotate(-90 50 50)",
				children: u.map((e) => /* @__PURE__ */ t("circle", {
					cx: "50",
					cy: "50",
					r: gt,
					fill: "none",
					stroke: e.color,
					strokeWidth: "18",
					strokeDasharray: `${e.length} ${_t - e.length}`,
					strokeDashoffset: -e.offset
				}, e.slice.key))
			})
		}), /* @__PURE__ */ t("ul", {
			className: "ss-pie-legend",
			children: u.map((e) => /* @__PURE__ */ n("li", {
				className: "ss-pie-legend-item",
				children: [
					/* @__PURE__ */ t("span", {
						className: "ss-pie-swatch",
						style: { backgroundColor: e.color },
						"aria-hidden": "true"
					}),
					/* @__PURE__ */ t("span", {
						className: "ss-pie-legend-label",
						children: e.slice.label
					}),
					/* @__PURE__ */ n("span", {
						className: "ss-pie-legend-value",
						children: [J(e.slice.value / c, 0), /* @__PURE__ */ n("span", {
							className: "ss-visually-hidden",
							children: [
								" (",
								q(e.slice.value),
								")"
							]
						})]
					})
				]
			}, e.slice.key))
		})]
	});
}
//#endregion
//#region src/components/Charts/BarList.tsx
function $({ items: e, maxItems: r = 5, emptyText: i = "No data", color: a, className: o }) {
	let s = e.filter((e) => Number.isFinite(e.value) && e.value > 0);
	if (s.length === 0) return /* @__PURE__ */ t("p", {
		className: "ss-barlist-empty",
		children: i
	});
	let c = s.reduce((e, t) => e + t.value, 0), l = [...s].sort((e, t) => t.value - e.value).slice(0, r), u = l[0]?.value ?? 1;
	return /* @__PURE__ */ t("ol", {
		className: ["ss-barlist", o].filter(Boolean).join(" "),
		children: l.map((e) => {
			let r = e.share ?? e.value / c;
			return /* @__PURE__ */ n("li", {
				className: "ss-barlist-row",
				children: [
					/* @__PURE__ */ t("span", {
						className: "ss-barlist-label",
						children: e.label
					}),
					/* @__PURE__ */ t("span", {
						className: "ss-barlist-track",
						"aria-hidden": "true",
						children: /* @__PURE__ */ t("span", {
							className: "ss-barlist-fill",
							style: {
								width: `${e.value / u * 100}%`,
								backgroundColor: Q(0, a)
							}
						})
					}),
					/* @__PURE__ */ n("span", {
						className: "ss-barlist-value",
						children: [q(e.value), /* @__PURE__ */ n("span", {
							className: "ss-barlist-share",
							children: [" ", J(r, 0)]
						})]
					})
				]
			}, e.key);
		})
	});
}
//#endregion
//#region src/components/Charts/StackedBars.tsx
function yt({ rows: e, kinds: r, emptyText: i = "No data", className: a }) {
	let o = e.map((e) => r.reduce((t, n) => t + Math.max(0, e.values[n.key] ?? 0), 0)), s = Math.max(0, ...o);
	return s <= 0 ? /* @__PURE__ */ t("p", {
		className: "ss-stacked-empty",
		children: i
	}) : /* @__PURE__ */ n("div", {
		className: ["ss-stacked", a].filter(Boolean).join(" "),
		children: [/* @__PURE__ */ t("ul", {
			className: "ss-stacked-legend",
			children: r.map((e, r) => /* @__PURE__ */ n("li", {
				className: "ss-stacked-legend-item",
				children: [/* @__PURE__ */ t("span", {
					className: "ss-pie-swatch",
					style: { backgroundColor: Q(r, e.color) },
					"aria-hidden": "true"
				}), e.label]
			}, e.key))
		}), /* @__PURE__ */ t("ul", {
			className: "ss-stacked-rows",
			children: e.map((e, i) => {
				let a = o[i] ?? 0, c = r.filter((t) => (e.values[t.key] ?? 0) > 0).map((t) => `${t.label} ${q(e.values[t.key] ?? 0)}`).join(", ");
				return /* @__PURE__ */ n("li", {
					className: "ss-stacked-row",
					children: [
						/* @__PURE__ */ t("span", {
							className: "ss-stacked-label",
							children: e.label
						}),
						/* @__PURE__ */ t("span", {
							className: "ss-stacked-bar",
							role: "img",
							"aria-label": `${e.label}: ${c || "no data"}`,
							style: { width: `${a / s * 100}%` },
							children: r.map((n, r) => {
								let i = Math.max(0, e.values[n.key] ?? 0);
								return i > 0 ? /* @__PURE__ */ t("span", {
									className: "ss-stacked-seg",
									style: {
										flexGrow: i,
										backgroundColor: Q(r, n.color)
									}
								}, n.key) : null;
							})
						}),
						/* @__PURE__ */ t("span", {
							className: "ss-stacked-total",
							children: q(a)
						})
					]
				}, e.key);
			})
		})]
	});
}
//#endregion
//#region src/components/Charts/LineChart.tsx
var bt = 300, xt = 6;
function St(e, t, n, r) {
	let i = n - 12;
	return e.map((e, n) => {
		let a = r <= 1 ? bt / 2 : xt + n / (r - 1) * 288, o = xt + i - Math.max(0, e.value) / t * i;
		return `${n === 0 ? "M" : "L"}${a.toFixed(1)} ${o.toFixed(1)}`;
	}).join(" ");
}
function Ct({ current: e, previous: r, currentLabel: i = "This period", previousLabel: a = "Previous period", height: o = 120, emptyText: s = "No data", className: c }) {
	let l = [...e, ...r ?? []].filter((e) => Number.isFinite(e.value));
	if (e.length === 0 || l.every((e) => e.value <= 0)) return /* @__PURE__ */ t("p", {
		className: "ss-line-empty",
		children: s
	});
	let u = Math.max(...l.map((e) => e.value)), d = Math.max(e.length, r?.length ?? 0), f = `${i}: ${q(e.reduce((e, t) => e + t.value, 0))} over ${e.length} days${r ? `, ${a}: ${q(r.reduce((e, t) => e + t.value, 0))}` : ""}`;
	return /* @__PURE__ */ n("div", {
		className: ["ss-line", c].filter(Boolean).join(" "),
		children: [/* @__PURE__ */ n("svg", {
			className: "ss-line-svg",
			viewBox: `0 0 ${bt} ${o}`,
			preserveAspectRatio: "none",
			width: "100%",
			height: o,
			role: "img",
			"aria-label": f,
			children: [r && r.length > 0 && /* @__PURE__ */ t("path", {
				d: St(r, u, o, d),
				fill: "none",
				stroke: Q(7),
				strokeWidth: "1.5",
				strokeDasharray: "4 3",
				vectorEffect: "non-scaling-stroke",
				"data-series": "previous"
			}), /* @__PURE__ */ t("path", {
				d: St(e, u, o, d),
				fill: "none",
				stroke: Q(0),
				strokeWidth: "2",
				vectorEffect: "non-scaling-stroke",
				"data-series": "current"
			})]
		}), /* @__PURE__ */ n("ul", {
			className: "ss-stacked-legend",
			children: [/* @__PURE__ */ n("li", {
				className: "ss-stacked-legend-item",
				children: [/* @__PURE__ */ t("span", {
					className: "ss-pie-swatch",
					style: { backgroundColor: Q(0) },
					"aria-hidden": "true"
				}), i]
			}), r && r.length > 0 && /* @__PURE__ */ n("li", {
				className: "ss-stacked-legend-item",
				children: [/* @__PURE__ */ t("span", {
					className: "ss-pie-swatch",
					style: { backgroundColor: Q(7) },
					"aria-hidden": "true"
				}), a]
			})]
		})]
	});
}
//#endregion
//#region src/components/PeriodPicker/period.ts
var wt = [
	"today",
	"this_week",
	"this_month",
	"last_30_days",
	"last_3_months",
	"last_12_months",
	"custom"
], Tt = {
	today: "Today",
	this_week: "This week",
	this_month: "This month",
	last_30_days: "Last 30 days",
	last_3_months: "Last 3 months",
	last_12_months: "Last 12 months",
	custom: "Custom period"
}, Et = (e) => e.toISOString().slice(0, 10);
function Dt(e) {
	let t = new Date(Date.UTC(e.getUTCFullYear(), e.getUTCMonth(), e.getUTCDate()));
	return t.setUTCDate(t.getUTCDate() - (t.getUTCDay() + 6) % 7), t;
}
function Ot(e, t = /* @__PURE__ */ new Date()) {
	switch (e.choice) {
		case "this_week": return {
			period: "custom",
			from: Et(Dt(t)),
			to: Et(t)
		};
		case "custom": return {
			period: "custom",
			from: e.from,
			to: e.to
		};
		default: return { period: e.choice };
	}
}
var kt = (e) => e.choice !== "custom" || !!e.from && !!e.to && e.from <= e.to;
//#endregion
//#region src/components/PeriodPicker/PeriodPicker.tsx
function At({ value: e, onChange: r, label: i = "Period", className: a }) {
	let o = !kt(e);
	return /* @__PURE__ */ n("div", {
		className: ["ss-period", a].filter(Boolean).join(" "),
		children: [/* @__PURE__ */ t(C, {
			size: "sm",
			label: i,
			value: e.choice,
			options: wt.map((e) => ({
				value: e,
				label: Tt[e]
			})),
			onChange: (t) => r({
				...e,
				choice: t
			})
		}), e.choice === "custom" && /* @__PURE__ */ n("div", {
			className: "ss-period-range",
			children: [/* @__PURE__ */ t(S, {
				size: "sm",
				type: "date",
				label: "From",
				value: e.from ?? "",
				onChange: (t) => r({
					...e,
					from: t.target.value
				})
			}), /* @__PURE__ */ t(S, {
				size: "sm",
				type: "date",
				label: "To",
				value: e.to ?? "",
				error: o && e.from && e.to ? "Start date is after the end date" : void 0,
				onChange: (t) => r({
					...e,
					to: t.target.value
				})
			})]
		})]
	});
}
//#endregion
//#region src/components/ManagerDashboard/reasons.ts
var jt = {
	store_not_found: "Add your site to see this.",
	pixel_not_enabled: "Turn on the Pixel for your site to see this."
};
function Mt(e) {
	return e === void 0 ? void 0 : jt[e];
}
//#endregion
//#region src/components/ManagerDashboard/ManagerDashboard.tsx
var Nt = [
	{
		key: "human",
		label: "Human (active buyer)",
		color: "var(--ss-color-teal-400)"
	},
	{
		key: "lurker",
		label: "Lurker",
		color: "var(--ss-color-blue-500)"
	},
	{
		key: "info_bot",
		label: "Info bot",
		color: "var(--ss-color-gray-400)"
	},
	{
		key: "ai_agent",
		label: "AI agent",
		color: "var(--ss-color-violet-400)"
	},
	{
		key: "bad_bot",
		label: "Bad bot",
		color: "var(--ss-color-red-500)"
	}
], Pt = (e) => typeof e == "object" && !!e && "state" in e;
function Ft(e) {
	if (e == null) return { state: "empty" };
	if (!Pt(e)) return { state: "ready" };
	let t = Mt(e.reason);
	return e.state === "no_pixel" ? {
		state: "no_pixel",
		reason: t
	} : e.state === "locked" ? {
		state: "locked",
		reason: t
	} : {
		state: "empty",
		reason: t
	};
}
var It = (e) => e === "unattributed" ? "Unattributed" : e.replace(/_/g, " "), Lt = (e) => e ?? "–", Rt = (e) => {
	let t = e ? ut(e) : [];
	return t.length > 0 ? t.join(", ") : "–";
}, zt = [
	{
		key: "channel",
		header: "Channel",
		render: (e) => It(e.channel),
		compare: (e, t) => e.channel.localeCompare(t.channel),
		sortable: !0
	},
	{
		key: "visitors",
		header: "Visitors",
		align: "end",
		render: (e) => Lt(typeof e.visitors == "number" ? q(e.visitors) : null),
		sortable: !0
	},
	{
		key: "orders",
		header: "Completed orders",
		align: "end",
		render: (e) => q(e.orders),
		sortable: !0
	},
	{
		key: "conversion",
		header: "Conversion",
		align: "end",
		render: (e) => Lt(typeof e.conversion == "number" ? J(e.conversion) : null),
		sortable: !0
	},
	{
		key: "aov",
		header: "AOV",
		align: "end",
		render: (e) => Rt(e.aov),
		compare: (e, t) => (Object.values(e.aov ?? {})[0] ?? 0) - (Object.values(t.aov ?? {})[0] ?? 0),
		sortable: !0
	},
	{
		key: "abandoned",
		header: "Abandoned carts",
		align: "end",
		render: (e) => Lt(typeof e.abandoned == "number" ? q(e.abandoned) : null),
		sortable: !0
	}
];
function Bt({ section: e, href: r }) {
	let { state: i, reason: a } = Ft(e), o = Pt(e) || !e ? {} : e, s = o.comparison, c = Nt.map((e) => ({
		key: e.key,
		label: e.label,
		color: e.color,
		value: o.classes?.find((t) => t.class === e.key)?.sessions ?? 0
	})), l = c.some((e) => e.value > 0) || (o.visitors ?? 0) > 0, u = i === "ready" && !l ? "empty" : i, d = o.devices?.types ?? {};
	return /* @__PURE__ */ t("div", {
		className: "ss-manager-row",
		"data-row": "traffic",
		children: /* @__PURE__ */ n(Z, {
			title: "Traffic",
			state: u,
			href: r,
			emptyText: a,
			noPixelText: a,
			children: [/* @__PURE__ */ n("div", {
				className: "ss-manager-kpis",
				children: [
					/* @__PURE__ */ t(X, {
						label: "Total unique visitors (counted per day)",
						value: o.unique_visitors,
						delta: Y(o.unique_visitors, s?.unique_visitors)
					}),
					/* @__PURE__ */ t(X, {
						label: "Avg. time on page",
						value: o.avg_time_on_page_s,
						format: "duration",
						delta: Y(o.avg_time_on_page_s, s?.avg_time_on_page_s)
					}),
					/* @__PURE__ */ t(X, {
						label: "Total impressions",
						value: o.page_views,
						delta: Y(o.page_views, s?.page_views)
					}),
					/* @__PURE__ */ t(X, {
						label: "Total clicks",
						value: o.ad_visits,
						delta: Y(o.ad_visits, s?.ad_visits)
					})
				]
			}), /* @__PURE__ */ n("div", {
				className: "ss-manager-grid",
				children: [
					/* @__PURE__ */ n("div", { children: [/* @__PURE__ */ t("h4", {
						className: "ss-manager-sub",
						children: "By kind of visitor"
					}), /* @__PURE__ */ t(vt, { slices: c })] }),
					/* @__PURE__ */ n("div", { children: [/* @__PURE__ */ t("h4", {
						className: "ss-manager-sub",
						children: "By channel"
					}), /* @__PURE__ */ t(yt, {
						kinds: Nt,
						rows: (o.channels ?? []).map((e) => ({
							key: e.channel,
							label: It(e.channel),
							values: e.by_class ?? {}
						}))
					})] }),
					/* @__PURE__ */ n("div", { children: [/* @__PURE__ */ t("h4", {
						className: "ss-manager-sub",
						children: "Devices"
					}), /* @__PURE__ */ t($, { items: Object.entries(d).map(([e, t]) => ({
						key: e,
						label: e,
						value: t
					})) })] }),
					/* @__PURE__ */ n("div", { children: [/* @__PURE__ */ t("h4", {
						className: "ss-manager-sub",
						children: "Top locations"
					}), /* @__PURE__ */ t($, { items: (o.countries ?? []).map((e) => ({
						key: e.country,
						label: e.country,
						value: e.visitors ?? e.sessions ?? 0
					})) })] })
				]
			})]
		})
	});
}
function Vt({ section: e, href: r }) {
	let { state: i, reason: a } = Ft(e), o = Pt(e) || !e ? {} : e, s = o.comparison, c = (e) => o.locked?.includes(e) ?? !1, l = i === "ready" && (o.total ?? 0) === 0 ? "empty" : i;
	return /* @__PURE__ */ t("div", {
		className: "ss-manager-row",
		"data-row": "orders",
		children: /* @__PURE__ */ n(Z, {
			title: "Orders",
			state: l,
			href: r,
			emptyText: a,
			noPixelText: a,
			children: [/* @__PURE__ */ n("div", {
				className: "ss-manager-kpis",
				children: [
					/* @__PURE__ */ t(X, {
						label: "Orders",
						value: o.total,
						delta: Y(o.total, s?.total)
					}),
					/* @__PURE__ */ t(X, {
						label: "Completed",
						value: o.completed,
						delta: Y(o.completed, s?.completed)
					}),
					/* @__PURE__ */ t(X, {
						label: "Abandoned carts",
						value: o.abandoned,
						delta: Y(o.abandoned, s?.abandoned)
					}),
					/* @__PURE__ */ t(X, {
						label: "Share of carts abandoned",
						value: o.share_abandoned,
						format: "percent",
						delta: Y(o.share_abandoned, s?.share_abandoned)
					}),
					/* @__PURE__ */ t(X, {
						label: "Humans who added to cart",
						value: o.share_added_to_cart,
						format: "percent",
						delta: Y(o.share_added_to_cart, s?.share_added_to_cart)
					}),
					/* @__PURE__ */ t(X, {
						label: "Average order value",
						value: o.aov,
						format: "money",
						locked: c("aov"),
						delta: dt(o.aov, s?.aov)
					}),
					/* @__PURE__ */ t(X, {
						label: "Revenue",
						value: o.revenue,
						format: "money",
						locked: c("revenue"),
						delta: dt(o.revenue, s?.revenue)
					})
				]
			}), /* @__PURE__ */ n("div", {
				className: "ss-manager-grid",
				children: [/* @__PURE__ */ n("div", { children: [/* @__PURE__ */ t("h4", {
					className: "ss-manager-sub",
					children: "Orders by channel"
				}), /* @__PURE__ */ t(fe, {
					caption: "Orders by channel",
					columns: zt,
					rows: o.channels ?? [],
					getRowKey: (e) => e.channel,
					empty: "No orders by channel yet."
				})] }), /* @__PURE__ */ n("div", { children: [/* @__PURE__ */ t("h4", {
					className: "ss-manager-sub",
					children: "Top products"
				}), /* @__PURE__ */ t($, {
					maxItems: 10,
					items: (o.top_products ?? []).map((e, t) => ({
						key: e.product_id ?? String(t),
						label: e.name,
						value: e.quantity
					}))
				})] })]
			})]
		})
	});
}
function Ht({ section: r, href: i, onUpgrade: a, upgradeHref: o }) {
	let s = Ft(r), c = Pt(r) || !r ? {} : r, l = s.state;
	l === "ready" && (c.sample ? l = "sample-blurred" : c.locked ? l = "locked" : (c.verified_customers ?? 0) === 0 && !(c.top_segments?.length ?? 0) && (l = "empty"));
	let u = (e, t) => (e ?? []).map((e, n) => ({
		key: `${e[t] ?? e.label ?? n}`,
		label: e.label ?? e[t] ?? "",
		value: e.share,
		share: e.share
	})), d = c.health_signals?.fraud_risk, f = [
		{
			key: "social",
			label: "Social signals",
			value: c.health_signals?.social_signals
		},
		{
			key: "email",
			label: "Email score",
			value: c.health_signals?.email
		},
		{
			key: "phone",
			label: "Phone score",
			value: c.health_signals?.phone
		}
	].filter((e) => typeof e.value == "number");
	return /* @__PURE__ */ t("div", {
		className: "ss-manager-row",
		"data-row": "audience",
		children: /* @__PURE__ */ t(Z, {
			title: "Audience",
			state: l,
			href: i,
			emptyText: s.reason ?? "No verified customers yet. Explore a profile to start your audience.",
			lockedDescription: "See who your customers are: segments, interests and health signals.",
			onUpgrade: a,
			upgradeHref: o,
			children: /* @__PURE__ */ n(e, { children: [/* @__PURE__ */ t("div", {
				className: "ss-manager-kpis",
				children: /* @__PURE__ */ t(X, {
					label: "Verified customers",
					value: c.verified_customers,
					sample: c.sample,
					delta: Y(c.verified_customers, c.comparison?.verified_customers)
				})
			}), /* @__PURE__ */ n("div", {
				className: "ss-manager-grid",
				children: [
					/* @__PURE__ */ n("div", { children: [/* @__PURE__ */ t("h4", {
						className: "ss-manager-sub",
						children: "Top segments and audiences"
					}), /* @__PURE__ */ t($, {
						items: (c.top_segments ?? []).map((e) => ({
							key: String(e.id),
							label: e.name,
							value: e.people
						})),
						emptyText: "No segments yet. Explore to create one."
					})] }),
					/* @__PURE__ */ n("div", { children: [/* @__PURE__ */ t("h4", {
						className: "ss-manager-sub",
						children: "Digital footprint"
					}), /* @__PURE__ */ t($, { items: u(c.top_footprint, "platform") })] }),
					/* @__PURE__ */ n("div", { children: [/* @__PURE__ */ t("h4", {
						className: "ss-manager-sub",
						children: "Digital communication"
					}), /* @__PURE__ */ t($, { items: u(c.top_communication, "platform") })] }),
					/* @__PURE__ */ n("div", { children: [/* @__PURE__ */ t("h4", {
						className: "ss-manager-sub",
						children: "Personal interests"
					}), /* @__PURE__ */ t($, { items: u(c.top_interests, "category") })] }),
					/* @__PURE__ */ n("div", { children: [
						/* @__PURE__ */ t("h4", {
							className: "ss-manager-sub",
							children: "Health signals"
						}),
						/* @__PURE__ */ t($, { items: f }),
						d && /* @__PURE__ */ t(vt, {
							size: 100,
							slices: [
								{
									key: "low",
									label: "Fraud risk: Low",
									value: d.low ?? 0,
									color: "var(--ss-color-success)"
								},
								{
									key: "medium",
									label: "Fraud risk: Medium",
									value: d.medium ?? 0,
									color: "var(--ss-color-warning)"
								},
								{
									key: "high",
									label: "Fraud risk: High",
									value: d.high ?? 0,
									color: "var(--ss-color-error)"
								}
							]
						})
					] })
				]
			})] })
		})
	});
}
function Ut({ section: e, href: r, onUpgrade: i, upgradeHref: a }) {
	let { state: o, reason: s } = Ft(e), c = Pt(e) || !e ? {} : e, l = c.comparison, u = (e) => c.locked?.includes(e) ?? !1, d = c.connected, f = !!d?.google || !!d?.meta || !!c.budget;
	return /* @__PURE__ */ t("div", {
		className: "ss-manager-row",
		"data-row": "advertising",
		children: /* @__PURE__ */ n(Z, {
			title: "Advertising",
			state: o === "ready" && !f ? "empty" : o,
			href: r,
			emptyText: s ?? "Connect Google Ads or Meta, or set a marketing budget, to see spend.",
			lockedDescription: "Spend, clicks and orders from your ad platforms.",
			onUpgrade: i,
			upgradeHref: a,
			children: [/* @__PURE__ */ n("div", {
				className: "ss-manager-kpis",
				children: [
					/* @__PURE__ */ t(X, {
						label: "Ad spend",
						value: c.spend,
						format: "money",
						locked: u("spend"),
						delta: dt(c.spend, l?.spend)
					}),
					/* @__PURE__ */ t(X, {
						label: "Impressions",
						value: c.impressions,
						locked: u("impressions"),
						delta: Y(c.impressions, l?.impressions)
					}),
					/* @__PURE__ */ t(X, {
						label: "Clicks",
						value: c.clicks,
						locked: u("clicks"),
						delta: Y(c.clicks, l?.clicks)
					}),
					/* @__PURE__ */ t(X, {
						label: "Orders",
						value: c.orders,
						locked: u("orders"),
						delta: Y(c.orders, l?.orders)
					}),
					/* @__PURE__ */ t(X, {
						label: "Revenue",
						value: c.revenue,
						format: "money",
						locked: u("revenue"),
						delta: dt(c.revenue, l?.revenue)
					}),
					/* @__PURE__ */ t(X, {
						label: "Other marketing spend (this period)",
						value: c.other_spend,
						format: "money",
						locked: u("other_spend"),
						delta: dt(c.other_spend, l?.other_spend)
					})
				]
			}), /* @__PURE__ */ n("p", {
				className: "ss-manager-note",
				children: [
					"Google Ads: ",
					d?.google ? "connected" : "not connected",
					". Meta:",
					" ",
					d?.meta ? "connected" : "not connected",
					"."
				]
			})]
		})
	});
}
function Wt({ section: e }) {
	return !e || Pt(e) ? null : /* @__PURE__ */ t("div", {
		className: "ss-manager-row",
		"data-row": "store",
		children: /* @__PURE__ */ t(Z, {
			title: "Store",
			state: "ready",
			children: /* @__PURE__ */ n("div", {
				className: "ss-manager-kpis",
				children: [
					/* @__PURE__ */ t(X, {
						label: "Verified customers",
						value: e.verified_customers
					}),
					/* @__PURE__ */ t(X, {
						label: "Verified orders",
						value: e.verified_orders
					}),
					/* @__PURE__ */ t(X, {
						label: "Business buyers",
						value: e.business_buyers
					}),
					/* @__PURE__ */ t(X, {
						label: "Risky orders",
						value: e.risky_orders
					})
				]
			})
		})
	});
}
function Gt({ data: r, period: i, onPeriodChange: a, loading: o = !1, error: s, onRetry: c, hrefs: l, onUpgrade: u, upgradeHref: d, actions: f, showStore: p = !1, sections: m, className: h }) {
	let g = r?.range, _ = (e) => m ? m.includes(e) : e !== "store" || p;
	return /* @__PURE__ */ n("div", {
		className: ["ss-manager", h].filter(Boolean).join(" "),
		children: [
			/* @__PURE__ */ n("div", {
				className: "ss-manager-toolbar",
				children: [
					/* @__PURE__ */ t(At, {
						value: i,
						onChange: a
					}),
					g && /* @__PURE__ */ n("span", {
						className: "ss-manager-range",
						children: [
							g.from,
							" to ",
							g.to,
							r?.previous_range ? `, compared with ${r.previous_range.from} to ${r.previous_range.to}` : ""
						]
					}),
					f && /* @__PURE__ */ t("div", {
						className: "ss-manager-actions",
						children: f
					})
				]
			}),
			o && !r && /* @__PURE__ */ t(P, { label: "Loading dashboard…" }),
			s != null && s !== !1 && /* @__PURE__ */ n("div", {
				role: "alert",
				className: "ss-manager-error",
				children: [/* @__PURE__ */ t("span", { children: s }), c && /* @__PURE__ */ t("button", {
					type: "button",
					className: "ss-box-link ss-box-link-button",
					onClick: c,
					children: "Try again"
				})]
			}),
			r && /* @__PURE__ */ n(e, { children: [
				_("traffic") && /* @__PURE__ */ t(Bt, {
					section: r.traffic,
					href: l?.traffic
				}),
				_("orders") && /* @__PURE__ */ t(Vt, {
					section: r.orders,
					href: l?.orders
				}),
				_("audience") && /* @__PURE__ */ t(Ht, {
					section: r.audience,
					href: l?.audience,
					onUpgrade: u,
					upgradeHref: d
				}),
				_("advertising") && /* @__PURE__ */ t(Ut, {
					section: r.advertising,
					href: l?.advertising,
					onUpgrade: u,
					upgradeHref: d
				}),
				_("store") && /* @__PURE__ */ t(Wt, { section: r.store })
			] })
		]
	});
}
//#endregion
export { Ke as Accordion, A as Badge, $ as BarList, Z as Box, _ as Button, M as Card, F as ChartFrame, Le as ChatBubble, ze as ChatThread, w as Checkbox, qe as ColoredIcon, Je as ContactBadge, ee as DEFAULT_LEVEL_NAMES, L as DEFAULT_LEVEL_THRESHOLDS, I as EmptyState, Qe as FileDropzone, O as InfoIcon, S as Input, X as KpiTile, Ye as LabeledStack, te as LevelIndicator, Ct as LineChart, mt as LockedPreview, V as LockedSection, Gt as ManagerDashboard, We as Menu, Ge as MenuItem, Ae as Modal, wt as PERIOD_CHOICES, Tt as PERIOD_LABELS, Se as PageHeader, ie as Pagination, At as PeriodPicker, vt as PieChart, Ve as Popover, rt as Radio, nt as RadioGroup, C as Select, P as Spinner, yt as StackedBars, ot as StatusChip, T as Switch, be as Tab, ye as TabList, xe as TabPanel, et as TabRadio, fe as Table, ve as Tabs, $e as Textarea, Fe as ToastProvider, E as Tooltip, Re as TypingIndicator, Y as deltaRatio, R as getLevel, Dt as mondayOf, H as pageWindow, v as paletteColors, x as paletteValue, y as paletteVar, kt as periodIsValid, Ot as periodToQuery, Mt as reasonText, b as tokenValue, Me as useToast };

//# sourceMappingURL=index.js.map