import { y as Link } from "../_libs/@tanstack/react-router+[...].mjs";
import { B as ChartColumn, C as Plane, U as ArrowRight, g as ScanFace, p as Shirt, r as WandSparkles } from "../_libs/lucide-react.mjs";
import { t as Aurora } from "./Aurora-Bwob112s.mjs";
import { p as require_jsx_runtime } from "../_libs/@react-three/drei+[...].mjs";
// node_modules/.nitro/vite/services/ssr/assets/routes-C_MtOzkW.js
var import_jsx_runtime = require_jsx_runtime();
var features = [
	{
		icon: ScanFace,
		title: "3D Avatar creation"
	},
	{
		icon: Shirt,
		title: "Upload pic for closet"
	},
	{
		icon: WandSparkles,
		title: "Styled by AI"
	},
	{
		icon: Plane,
		title: "Travel packing"
	},
	{
		icon: ChartColumn,
		title: "Closet analytics"
	}
];
function HangerMark() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", {
		viewBox: "0 0 24 24",
		"aria-hidden": "true",
		className: "size-4 md:size-[18px]",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
			d: "M12 7.2c0-1.4 1.1-2.5 2.5-2.5S17 5.8 17 7.2c0 1.1-.7 1.9-1.7 2.3L20.5 14c1.1.9.4 2.7-1 2.7h-15c-1.4 0-2.1-1.8-1-2.7l7-5.8",
			fill: "none",
			stroke: "currentColor",
			strokeWidth: "1.8",
			strokeLinecap: "round",
			strokeLinejoin: "round"
		})
	});
}
function Landing() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "relative min-h-screen",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Aurora, {}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
				className: "mx-auto flex max-w-7xl items-center justify-between p-4 md:p-5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "cta flex size-8 items-center justify-center rounded-xl md:size-9 md:rounded-2xl",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(HangerMark, {})
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-display text-base font-semibold tracking-tight md:text-lg",
							children: "DigiTwin"
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("nav", {
						className: "hidden items-center gap-7 text-sm text-muted-foreground md:flex",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
							href: "#features",
							className: "transition-colors hover:text-foreground",
							children: "Features"
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
							to: "/auth",
							className: "glass rounded-full px-3.5 py-2 text-sm font-medium transition-colors hover:text-primary md:px-4",
							children: "Log in"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
							to: "/auth",
							search: { mode: "signup" },
							className: "cta rounded-full px-3.5 py-2 text-sm font-semibold text-primary-foreground shadow-[var(--shadow-glow)] md:px-4",
							children: "Sign up"
						})]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "mx-auto grid max-w-7xl items-center gap-8 px-4 pb-12 pt-6 md:gap-10 md:px-5 md:pb-16 md:pt-8 lg:grid-cols-2 lg:pt-16",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "animate-rise",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
							className: "text-gradient mt-2 font-serif text-5xl font-semibold leading-[1.05] sm:text-6xl md:mt-5 md:text-7xl lg:text-8xl",
							children: "Style for every you"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-4 max-w-lg text-sm leading-relaxed text-muted-foreground md:mt-5 md:text-base",
							children: "Scan your clothes and build a lifelike 3D avatar — no more trying on a pile of clothes to find the one that works."
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mt-6 flex flex-wrap gap-3 md:mt-8",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
								to: "/dashboard",
								className: "cta group inline-flex items-center gap-2 rounded-full px-5 py-3 text-sm font-semibold text-primary-foreground shadow-[var(--shadow-glow)] transition-transform hover:-translate-y-0.5 md:px-6 md:py-3.5",
								children: ["Create your wardrobe", /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "size-4 transition-transform group-hover:translate-x-1" })]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
								to: "/try-on",
								className: "glass inline-flex items-center gap-2 rounded-full px-5 py-3 text-sm font-medium transition-transform hover:-translate-y-0.5 md:px-6 md:py-3.5",
								children: "See virtual try-on"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-4 text-[11px] text-muted-foreground md:mt-6 md:text-xs",
							children: "Free to start · Email sign-up with verification"
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "relative animate-float",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "overflow-hidden rounded-3xl border border-border bg-secondary/50 md:rounded-4xl",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
							src: "/wardrobe-showcase.png",
							alt: "Digital wardrobe with an avatar and organized clothing",
							width: 730,
							height: 625,
							className: "w-full rounded-3xl object-cover md:rounded-4xl"
						})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "absolute -left-2 bottom-8 hidden w-48 rounded-2xl border border-border bg-card p-3 sm:block md:-left-4 md:bottom-10 md:w-52 md:rounded-3xl md:p-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-[11px] text-muted-foreground md:text-xs",
							children: "Today's pick · 94% match"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-1 text-xs font-medium md:text-sm",
							children: "Tank + Cream Trousers + White Sneakers"
						})]
					})]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				id: "features",
				className: "mx-auto max-w-7xl px-4 py-12 md:px-5 md:py-16",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "max-w-xl font-serif text-3xl font-semibold leading-tight sm:text-4xl md:text-5xl",
					children: "Everything your closet has been missing"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 md:mt-10 md:gap-4",
					children: features.map((f) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "glass glass-hover hover:glass-hover-on flex items-center gap-3 rounded-2xl p-4 md:rounded-3xl md:p-5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "cta flex size-9 shrink-0 items-center justify-center rounded-xl md:size-10 md:rounded-2xl",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(f.icon, { className: "size-4 text-primary-foreground md:size-[18px]" })
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
							className: "text-sm font-semibold md:text-base",
							children: f.title
						})]
					}, f.title))
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("footer", {
				className: "mx-auto max-w-7xl px-4 pb-8 text-xs text-muted-foreground md:px-5 md:pb-10 md:text-sm",
				children: [
					"© ",
					(/* @__PURE__ */ new Date()).getFullYear(),
					" DigiTwin · Your intelligent fashion companion"
				]
			})
		]
	});
}
export { Landing as component };
