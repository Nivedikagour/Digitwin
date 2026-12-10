import { i as __toESM } from "../_runtime.mjs";
import { m as require_react, p as require_jsx_runtime } from "../_libs/@react-three/drei+[...].mjs";
import { n as useQuery, r as useQueries } from "../_libs/tanstack__react-query.mjs";
import { S as Play, d as Sparkles, r as WandSparkles, w as Pause } from "../_libs/lucide-react.mjs";
import { h as getWardrobeImageUrl } from "./wardrobe.api-DZCUlsYl.mjs";
// node_modules/.nitro/vite/services/ssr/assets/Avatar3D-C6lypL9g.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var AvatarScene3D = (0, import_react.lazy)(() => import("./AvatarScene3D-DvIm1-qU.mjs"));
function slotFor(category) {
	const value = category.toLowerCase();
	if (value.includes("upper") || value.includes("top") || value.includes("shirt")) return "top";
	if (value.includes("bottom") || value.includes("pant") || value.includes("skirt") || value.includes("trouser")) return "bottom";
	if (value.includes("foot") || value.includes("shoe") || value.includes("sneaker")) return "shoes";
	if (value.includes("outer") || value.includes("jacket") || value.includes("coat")) return "outer";
	if (value.includes("access")) return "accessory";
	return null;
}
function garmentsFrom(items) {
	const garments = {};
	for (const item of items) {
		const slot = slotFor(item.category);
		if (slot && !garments[slot]) garments[slot] = {
			id: item.id,
			name: item.name,
			color: item.swatch ?? "oklch(0.8 0.02 80)",
			imagePath: item.image_path,
			imageUrl: item.image_url
		};
	}
	return garments;
}
function normalizeSlot(value) {
	if (!value) return null;
	if (typeof value === "string") return { color: value };
	return value;
}
function Avatar3D({ profile, garments = {}, className = "", showControls = true, initialStyle, onStyleChange }) {
	const [mounted, setMounted] = (0, import_react.useState)(false);
	const [preset, setPreset] = (0, import_react.useState)("full");
	const [autoRotate, setAutoRotate] = (0, import_react.useState)(true);
	const [styleOverride, setStyleOverride] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => setMounted(true), []);
	const activeStyle = styleOverride ?? initialStyle ?? profile?.avatar_style ?? "realistic";
	function handleStyleToggle(next) {
		setStyleOverride(next);
		onStyleChange?.(next);
	}
	const avatarGlbPath = profile?.avatar_glb_path ?? null;
	const { data: resolvedAvatarGlb } = useQuery({
		queryKey: ["wardrobe-image", avatarGlbPath],
		queryFn: () => getWardrobeImageUrl(avatarGlbPath),
		enabled: !!avatarGlbPath && !avatarGlbPath.startsWith("/"),
		staleTime: 27e5
	});
	const avatarHeadPath = profile?.avatar_head_glb_path ?? null;
	const { data: resolvedHeadGlb } = useQuery({
		queryKey: ["wardrobe-image", avatarHeadPath],
		queryFn: () => getWardrobeImageUrl(avatarHeadPath),
		enabled: !!avatarHeadPath && !avatarHeadPath.startsWith("/"),
		staleTime: 27e5
	});
	const slotEntries = (0, import_react.useMemo)(() => {
		return [
			"top",
			"bottom",
			"outer",
			"shoes",
			"accessory"
		].map((key) => [key, normalizeSlot(garments[key])]).filter((entry) => entry[1] !== null);
	}, [garments]);
	const signedQueries = useQueries({ queries: slotEntries.map(([, spec]) => ({
		queryKey: ["wardrobe-image", spec.imagePath],
		queryFn: () => getWardrobeImageUrl(spec.imagePath ?? null),
		enabled: !!spec.imagePath && !spec.imageUrl,
		staleTime: 27e5
	})) });
	const resolvedGarments = (0, import_react.useMemo)(() => {
		const next = {};
		slotEntries.forEach(([slot, spec], index) => {
			next[slot] = {
				color: spec.color,
				name: spec.name,
				imageUrl: spec.imageUrl ?? signedQueries[index]?.data ?? null
			};
		});
		return next;
	}, [slotEntries, signedQueries]);
	const effectiveAvatarUrl = avatarGlbPath && avatarGlbPath.startsWith("/") ? avatarGlbPath : resolvedAvatarGlb ?? "/models/nivirobe-avatar.glb";
	const effectiveHeadUrl = avatarHeadPath && avatarHeadPath.startsWith("/") ? avatarHeadPath : resolvedHeadGlb ?? null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("figure", {
		className: `relative h-full w-full overflow-hidden ${className}`,
		"aria-label": "Interactive 3D fashion avatar",
		children: [
			showControls && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "absolute left-3 top-3 z-10 flex max-w-[calc(100%-6rem)] flex-wrap items-center gap-1.5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "inline-flex items-center rounded-full border border-border bg-card/85 p-0.5 backdrop-blur-md",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => handleStyleToggle("realistic"),
							className: `inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] transition-colors ${activeStyle === "realistic" ? "cta font-medium text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "size-2.5" }), " Realistic"]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => handleStyleToggle("stylized"),
							className: `inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] transition-colors ${activeStyle === "stylized" ? "cta font-medium text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(WandSparkles, { className: "size-2.5" }), " Korean AI"]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "inline-flex items-center rounded-full border border-border bg-card/85 p-0.5 backdrop-blur-md",
						children: [
							["full", "Full"],
							["upper", "Upper"],
							["face", "Face"]
						].map(([key, label]) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => setPreset(key),
							className: `rounded-full px-2.5 py-1 text-[10px] transition-colors ${preset === key ? "cta font-medium text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`,
							children: label
						}, key))
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => setAutoRotate((v) => !v),
						"aria-label": autoRotate ? "Pause rotation" : "Resume rotation",
						className: "flex size-7 items-center justify-center rounded-full border border-border bg-card/85 text-muted-foreground backdrop-blur-md transition-colors hover:text-foreground",
						children: autoRotate ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pause, { className: "size-3" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Play, { className: "size-3" })
					})
				]
			}),
			mounted ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_react.Suspense, {
				fallback: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex h-full items-center justify-center text-xs text-muted-foreground",
					children: "Preparing 3D view"
				}),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AvatarScene3D, {
					profile,
					garments: resolvedGarments,
					avatarUrl: effectiveAvatarUrl,
					headUrl: effectiveHeadUrl,
					cameraPreset: preset,
					autoRotate,
					avatarStyle: activeStyle
				})
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "flex h-full items-center justify-center text-xs text-muted-foreground",
				children: "Preparing 3D view"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("figcaption", {
				className: "pointer-events-none absolute bottom-3 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-full border border-border bg-card/85 px-3 py-1.5 text-[10px] text-muted-foreground backdrop-blur-md",
				children: ["Drag to rotate · Pinch to zoom", profile?.avatar_provider && profile.avatar_provider !== "mock" ? ` · ${profile.avatar_provider}` : ""]
			})
		]
	});
}
export { garmentsFrom as n, slotFor as r, Avatar3D as t };
