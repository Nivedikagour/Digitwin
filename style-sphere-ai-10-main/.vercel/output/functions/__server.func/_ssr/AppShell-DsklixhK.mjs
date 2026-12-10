import { b as useNavigate, y as Link } from "../_libs/@tanstack/react-router+[...].mjs";
import { a as useQueryClient } from "../_libs/tanstack__react-query.mjs";
import { D as LogOut, M as Layers, d as Sparkles, h as Search, j as LayoutDashboard, o as UserRound, p as Shirt } from "../_libs/lucide-react.mjs";
import { t as Aurora } from "./Aurora-Bwob112s.mjs";
import { t as supabase } from "./client-CLoqDBe5.mjs";
import { p as require_jsx_runtime } from "../_libs/@react-three/drei+[...].mjs";
// node_modules/.nitro/vite/services/ssr/assets/AppShell-DsklixhK.js
var import_jsx_runtime = require_jsx_runtime();
var nav = [
	{
		label: "Home",
		to: "/dashboard",
		icon: LayoutDashboard
	},
	{
		label: "Wardrobe",
		to: "/wardrobe",
		icon: Shirt
	},
	{
		label: "Outfits",
		to: "/outfits",
		icon: Layers
	},
	{
		label: "Try-On",
		to: "/try-on",
		icon: UserRound
	}
];
function AppShell({ title, subtitle, children, aside }) {
	const navigate = useNavigate();
	const queryClient = useQueryClient();
	async function signOut() {
		await queryClient.cancelQueries();
		queryClient.clear();
		await supabase.auth.signOut();
		navigate({
			to: "/auth",
			replace: true
		});
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "relative min-h-screen",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Aurora, {}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mx-auto flex max-w-[110rem] gap-5 p-4 lg:p-6",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("aside", {
					className: "glass sticky top-6 hidden h-[calc(100vh-3rem)] w-64 shrink-0 flex-col rounded-3xl p-4 lg:flex",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
						to: "/",
						className: "mb-6 flex items-center gap-3 px-2 pt-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "cta flex size-9 items-center justify-center rounded-2xl",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "size-4 text-primary-foreground" })
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-display text-base font-semibold tracking-tight",
							children: "DigiTwin"
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("nav", {
						className: "flex flex-1 flex-col gap-1",
						children: nav.map((n) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
							to: n.to,
							activeProps: { className: "bg-glass border-glass-border text-foreground" },
							className: "flex items-center gap-3 rounded-2xl border border-transparent px-3 py-2.5 text-sm text-muted-foreground transition-all hover:bg-glass hover:text-foreground",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(n.icon, { className: "size-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: n.label })]
						}, n.label))
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "min-w-0 flex-1 pb-24 lg:pb-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
						className: "glass mb-5 flex items-center gap-3 rounded-3xl px-4 py-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0 flex-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
									className: "font-display truncate text-lg font-semibold",
									children: title
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "truncate text-xs text-muted-foreground",
									children: subtitle
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "glass hidden items-center gap-2 rounded-full px-3 py-2 text-sm text-muted-foreground sm:flex",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "size-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									className: "w-40 bg-transparent outline-none placeholder:text-muted-foreground",
									placeholder: "Search your wardrobe"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								className: "glass flex size-10 items-center justify-center rounded-full text-muted-foreground sm:hidden",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "size-4" })
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								onClick: signOut,
								"aria-label": "Sign out",
								className: "glass flex size-10 items-center justify-center rounded-full text-muted-foreground transition-colors hover:text-foreground",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LogOut, { className: "size-4" })
							})
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-col gap-5 xl:flex-row",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("main", {
							className: "min-w-0 flex-1",
							children
						}), aside && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "w-full shrink-0 xl:w-80",
							children: aside
						})]
					})]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("nav", {
				className: "glass fixed inset-x-3 bottom-3 z-40 flex items-center justify-around rounded-3xl px-2 py-2 lg:hidden",
				children: nav.map((n) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
					to: n.to,
					activeProps: { className: "text-foreground bg-glass" },
					className: "flex flex-1 flex-col items-center gap-1 rounded-2xl px-2 py-2 text-[10px] text-muted-foreground",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(n.icon, { className: "size-5" }), n.label]
				}, n.label))
			})
		]
	});
}
export { AppShell as t };
