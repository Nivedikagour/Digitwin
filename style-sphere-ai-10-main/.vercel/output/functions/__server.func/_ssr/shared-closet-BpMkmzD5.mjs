import { y as Link } from "../_libs/@tanstack/react-router+[...].mjs";
import { n as useQuery } from "../_libs/tanstack__react-query.mjs";
import { W as ArrowLeft, p as Shirt } from "../_libs/lucide-react.mjs";
import { t as AppShell } from "./AppShell-DsklixhK.mjs";
import { t as ItemCard } from "./ItemCard-BT0gPcqu.mjs";
import { r as useAuth } from "./router-JaqXXsKG.mjs";
import { m as fetchSharedClosets } from "./wardrobe.api-DZCUlsYl.mjs";
import { p as require_jsx_runtime } from "../_libs/@react-three/drei+[...].mjs";
// node_modules/.nitro/vite/services/ssr/assets/shared-closet-BpMkmzD5.js
var import_jsx_runtime = require_jsx_runtime();
function SharedCloset() {
	const { user } = useAuth();
	const { data: closets = [] } = useQuery({
		queryKey: ["shared-closets", user?.id],
		enabled: !!user,
		queryFn: () => fetchSharedClosets(user?.email ?? "")
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AppShell, {
		title: "Shared with me",
		subtitle: "Closets friends have chosen to share",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
			to: "/wardrobe",
			className: "mb-4 inline-flex items-center gap-2 text-sm text-muted-foreground",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeft, { className: "size-4" }), " My wardrobe"]
		}), !closets.length ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex flex-col items-center gap-3 border-t border-border py-16 text-center",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Shirt, { className: "size-7 text-primary" }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "font-display text-xl font-semibold",
					children: "No shared closets yet"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "max-w-sm text-sm text-muted-foreground",
					children: "When a friend shares their wardrobe with your sign-in email, it will appear here."
				})
			]
		}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "space-y-8",
			children: closets.map((closet) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
				className: "mb-3 font-display text-lg font-semibold",
				children: [closet.label, "’s closet"]
			}), closet.items.length ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4",
				children: closet.items.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ItemCard, {
					item,
					readOnly: true
				}, item.id))
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "border-t border-border py-5 text-sm text-muted-foreground",
				children: "This closet is empty for now."
			})] }, closet.ownerId))
		})]
	});
}
export { SharedCloset as component };
