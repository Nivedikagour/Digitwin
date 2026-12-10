import { i as __toESM } from "../_runtime.mjs";
import { b as useNavigate } from "../_libs/@tanstack/react-router+[...].mjs";
import { m as require_react, p as require_jsx_runtime } from "../_libs/@react-three/drei+[...].mjs";
import { B as ChartColumn, O as Lock, T as MapPin, U as ArrowRight, d as Sparkles, k as LoaderCircle, m as ShieldCheck, z as Check } from "../_libs/lucide-react.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { t as Aurora } from "./Aurora-Bwob112s.mjs";
import { r as useAuth } from "./router-JaqXXsKG.mjs";
import { n as requestLocation, r as saveConsent, t as getConsent } from "./consent-yeAcTX1u.mjs";
// node_modules/.nitro/vite/services/ssr/assets/consent-9DYBCugG.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function Toggle({ checked, onChange, label }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
		type: "button",
		role: "switch",
		"aria-checked": checked,
		"aria-label": label,
		onClick: () => onChange(!checked),
		className: `relative h-7 w-12 shrink-0 rounded-full border border-glass-border transition-colors ${checked ? "cta" : "bg-glass"}`,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: `absolute top-0.5 size-5 rounded-full bg-background shadow transition-all ${checked ? "left-6" : "left-0.5"}` })
	});
}
function ConsentScreen() {
	const { user } = useAuth();
	const navigate = useNavigate();
	const [privacy, setPrivacy] = (0, import_react.useState)(false);
	const [analytics, setAnalytics] = (0, import_react.useState)(true);
	const [locating, setLocating] = (0, import_react.useState)(false);
	const [coords, setCoords] = (0, import_react.useState)(null);
	const [busy, setBusy] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => {
		if (user && getConsent(user.id)) navigate({
			to: "/dashboard",
			replace: true
		});
	}, [user, navigate]);
	function persist(location, c) {
		if (!user) return;
		saveConsent(user.id, {
			privacy: true,
			analytics,
			location,
			coords: c ?? null,
			at: (/* @__PURE__ */ new Date()).toISOString()
		});
	}
	async function allowLocation() {
		setLocating(true);
		try {
			const c = await requestLocation();
			setCoords(c);
			toast.success("Location on — weather-aware picks unlocked");
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Couldn't get location");
		} finally {
			setLocating(false);
		}
	}
	function finish(location) {
		if (!privacy) {
			toast.error("Please accept the privacy terms to continue");
			return;
		}
		setBusy(true);
		persist(location, coords);
		navigate({ to: "/avatar-setup" });
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "relative min-h-screen",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Aurora, {}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "mx-auto flex min-h-screen max-w-lg flex-col gap-5 px-5 py-10",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "cta flex size-9 items-center justify-center rounded-2xl",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "size-4 text-primary-foreground" })
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "font-display text-lg font-semibold tracking-tight",
						children: "DigiTwin"
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "font-display text-2xl font-semibold tracking-tight",
					children: "Your data, your rules"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-1 text-sm text-muted-foreground",
					children: "Two quick choices before we build your wardrobe."
				})] }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "glass rounded-3xl p-5",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-start gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "glass flex size-10 shrink-0 items-center justify-center rounded-2xl",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { className: "size-5 text-primary" })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
									className: "font-display text-base font-semibold",
									children: "Privacy consent"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-1 text-xs leading-relaxed text-muted-foreground",
									children: "Your clothing photos, measurements and avatar scan stay private to your account. Profile details and clothing names are shared with our AI service for style suggestions; photos and scans are not sent for styling. You can delete your data anytime."
								})]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
							className: "mt-4 space-y-2 text-xs text-muted-foreground",
							children: [
								"Photos and scans stay in your private account storage",
								"Selected profile details and clothing names are sent to AI for styling suggestions",
								"Delete your account and everything goes with it"
							].map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
								className: "flex items-start gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "mt-0.5 size-3.5 shrink-0 text-primary" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t })]
							}, t))
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mt-4 flex items-center gap-3 rounded-2xl border border-glass-border bg-glass p-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, { className: "size-4 shrink-0 text-primary" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "flex-1 text-xs",
									htmlFor: "privacy-consent",
									children: "I agree to the Privacy Policy and Terms of Use"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Toggle, {
									checked: privacy,
									onChange: setPrivacy,
									label: "Accept privacy policy and terms"
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mt-2 flex items-center gap-3 rounded-2xl border border-glass-border bg-glass p-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChartColumn, { className: "size-4 shrink-0 text-primary" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "flex-1 text-xs",
									children: ["Share anonymous usage analytics to improve recommendations", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "ml-1 text-muted-foreground",
										children: "(optional)"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Toggle, {
									checked: analytics,
									onChange: setAnalytics,
									label: "Share usage analytics"
								})
							]
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "glass rounded-3xl p-5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-start gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "glass flex size-10 shrink-0 items-center justify-center rounded-2xl",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, { className: "size-5 text-primary" })
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "font-display text-base font-semibold",
								children: "Location access"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-1 text-xs leading-relaxed text-muted-foreground",
								children: "Used only to match today's weather and local occasions to your outfit picks. You can skip this and still use everything else."
							})]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: allowLocation,
						disabled: locating || !!coords,
						className: `mt-4 flex w-full items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-medium transition-all ${coords ? "bg-glass border border-glass-border" : "cta"}`,
						children: [locating ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "size-4 animate-spin" }) : coords ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "size-4 text-primary" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, { className: "size-4" }), coords ? "Location enabled" : locating ? "Requesting…" : "Allow location"]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-auto flex flex-col gap-2 pt-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						disabled: busy,
						onClick: () => finish(coords ? "granted" : "skipped"),
						className: "cta flex w-full items-center justify-center gap-2 rounded-2xl px-4 py-3.5 text-sm font-semibold disabled:opacity-60",
						children: ["Continue", /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "size-4" })]
					}), !coords && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => finish("denied"),
						className: "w-full rounded-2xl px-4 py-2.5 text-xs text-muted-foreground transition-colors hover:text-foreground",
						children: "Continue without location"
					})]
				})
			]
		})]
	});
}
export { ConsentScreen as component };
