import { L as ExternalLink, N as Heart, l as Trash2 } from "../_libs/lucide-react.mjs";
import { n as useQuery } from "../_libs/tanstack__react-query.mjs";
import { h as getWardrobeImageUrl } from "./wardrobe.api-DZCUlsYl.mjs";
import { p as require_jsx_runtime } from "../_libs/@react-three/drei+[...].mjs";
// node_modules/.nitro/vite/services/ssr/assets/ItemCard-BT0gPcqu.js
var import_jsx_runtime = require_jsx_runtime();
function ItemCard({ item, onToggleFavorite, onDelete, readOnly = false }) {
	const { data: signedImage } = useQuery({
		queryKey: ["wardrobe-image", item.image_path],
		queryFn: () => getWardrobeImageUrl(item.image_path),
		enabled: !!item.image_path,
		staleTime: 27e5
	});
	const img = item.image_url ?? signedImage;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
		className: "group relative rounded-3xl border border-border bg-card p-3 transition-transform duration-500 hover:-translate-y-1",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "relative aspect-square overflow-hidden rounded-2xl bg-secondary/70",
			children: [
				img ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
					src: img,
					alt: item.name,
					loading: "lazy",
					className: `absolute inset-0 size-full transition-transform duration-700 group-hover:scale-105 ${item.bg_removed || img.toLowerCase().includes(".png") ? "object-contain p-3 drop-shadow-sm" : "object-cover"}`
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "absolute inset-6 rounded-2xl transition-transform duration-700 group-hover:scale-105",
					style: { background: item.swatch ?? "oklch(0.85 0.02 80)" }
				}),
				item.bg_removed && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "pointer-events-none absolute bottom-2 left-2 rounded-full bg-background/80 px-2 py-0.5 text-[10px] font-medium text-foreground backdrop-blur-sm",
					children: "Cutout"
				}),
				!readOnly && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					onClick: () => onToggleFavorite?.(item),
					className: "absolute right-2 top-2 flex size-8 items-center justify-center rounded-full bg-background/70 transition-colors hover:bg-background",
					"aria-label": item.favorite ? "Remove from favorites" : "Add to favorites",
					"aria-pressed": item.favorite,
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Heart, { className: `size-3.5 ${item.favorite ? "fill-primary text-primary" : "text-muted-foreground"}` })
				}),
				!readOnly && onDelete && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					onClick: () => onDelete(item),
					className: "absolute left-2 top-2 flex size-8 items-center justify-center rounded-full bg-background/70 opacity-0 transition-opacity hover:bg-background group-hover:opacity-100",
					"aria-label": `Delete ${item.name}`,
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "size-3.5 text-muted-foreground" })
				})
			]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "px-1 pb-1 pt-3",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "truncate text-sm font-medium",
					children: item.name
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "truncate text-xs text-muted-foreground",
					children: [item.brand, item.color].filter(Boolean).join(" · ") || "Untagged"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-2 flex items-center justify-between text-[11px] text-muted-foreground",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "rounded-full bg-secondary px-2 py-0.5",
						children: item.season ?? item.category
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
						"Worn ",
						item.worn,
						"×"
					] })]
				}),
				item.source_url && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
					href: item.source_url,
					target: "_blank",
					rel: "noreferrer",
					className: "mt-3 inline-flex items-center gap-1.5 text-xs text-primary hover:underline",
					children: ["View product ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExternalLink, { className: "size-3" })]
				})
			]
		})]
	});
}
export { ItemCard as t };
