import { i as __toESM } from "../_runtime.mjs";
import { y as Link } from "../_libs/@tanstack/react-router+[...].mjs";
import { m as require_react, p as require_jsx_runtime } from "../_libs/@react-three/drei+[...].mjs";
import { a as useQueryClient, n as useQuery } from "../_libs/tanstack__react-query.mjs";
import { H as ArrowUpRight, N as Heart, _ as Save, d as Sparkles, k as LoaderCircle, x as Plus, y as RotateCcw } from "../_libs/lucide-react.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { t as AppShell } from "./AppShell-DsklixhK.mjs";
import { n as garmentsFrom, r as slotFor, t as Avatar3D } from "./Avatar3D-C6lypL9g.mjs";
import { a as useProfile, n as useItems, o as useWardrobeMutations } from "./useWardrobe-BMQUcvVK.mjs";
import { r as useAuth } from "./router-JaqXXsKG.mjs";
import { t as useLiveWeather } from "./useLiveWeather-DZnDzuLT.mjs";
import { _ as saveProfile, h as getWardrobeImageUrl } from "./wardrobe.api-DZCUlsYl.mjs";
// node_modules/.nitro/vite/services/ssr/assets/try-on-C4WX1Utj.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var moods = [
	"Effortless",
	"Bold",
	"Comfort",
	"Sharp"
];
function TryOn() {
	const { user } = useAuth();
	const qc = useQueryClient();
	const { data: profile } = useProfile();
	const { data: items } = useItems();
	const { saveOutfit, setFavorite } = useWardrobeMutations();
	const { data: weather } = useLiveWeather();
	const [selected, setSelected] = (0, import_react.useState)([]);
	const [mood, setMood] = (0, import_react.useState)(moods[0]);
	const [title, setTitle] = (0, import_react.useState)("");
	async function handleStyleChange(nextStyle) {
		if (!user) return;
		try {
			await saveProfile(user.id, { avatar_style: nextStyle });
			await qc.invalidateQueries({ queryKey: ["profile", user.id] });
		} catch {}
	}
	const chosen = (0, import_react.useMemo)(() => items.filter((i) => selected.includes(i.id)), [items, selected]);
	const garments = (0, import_react.useMemo)(() => garmentsFrom(chosen), [chosen]);
	const toggle = (item) => {
		setSelected((prev) => {
			if (prev.includes(item.id)) return prev.filter((x) => x !== item.id);
			const targetSlot = slotFor(item.category);
			if (!targetSlot) return [...prev, item.id];
			return [...prev.filter((id) => {
				const existing = items.find((it) => it.id === id);
				return existing ? slotFor(existing.category) !== targetSlot : true;
			}), item.id];
		});
	};
	async function save() {
		if (!chosen.length) return;
		try {
			await saveOutfit.mutateAsync({
				title: title.trim() || `${mood} look`,
				mood,
				worn_on: (/* @__PURE__ */ new Date()).toISOString().slice(0, 10),
				place: weather?.city ?? null,
				weather: weather ? `${weather.tempC}°C · ${weather.description}` : null,
				item_ids: chosen.map((c) => c.id),
				pieces: chosen.map((c) => c.name)
			});
			toast.success("Look saved to your outfit history");
			setTitle("");
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Could not save look");
		}
	}
	const setupDone = !!profile?.avatar_mode;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AppShell, {
		title: "Virtual Try-On",
		subtitle: setupDone ? profile?.avatar_mode === "video" ? "3D twin from your 360° scan" : "3D twin from your face & measurements" : "Set up your 3D twin to personalize your fit",
		aside: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "rounded-3xl border border-border bg-card p-5",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "text-sm font-semibold",
					children: "Why this works"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-2 text-xs leading-relaxed text-muted-foreground",
					children: chosen.length < 2 ? "Pick at least two pieces to see the colour breakdown." : `${chosen.map((c) => c.color ?? c.name).join(", ")} sit close on the colour wheel, keeping contrast low and the silhouette long.`
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mt-4 flex flex-wrap gap-2",
					children: chosen.map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "size-8 rounded-full border border-border",
						style: { background: c.swatch ?? "oklch(0.85 0.02 80)" },
						title: c.color ?? c.name
					}, c.id))
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-5 border-t border-border pt-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-muted-foreground",
							children: "Name this look"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							value: title,
							onChange: (e) => setTitle(e.target.value),
							placeholder: "Quiet luxury brunch",
							className: "mt-2 w-full rounded-2xl border border-border bg-background px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-ring"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "mt-3 flex flex-wrap gap-2",
							children: moods.map((m) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								onClick: () => setMood(m),
								className: `rounded-full px-3 py-1.5 text-xs ${m === mood ? "cta text-primary-foreground" : "border border-border text-muted-foreground"}`,
								children: m
							}, m))
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							onClick: save,
							disabled: !chosen.length || saveOutfit.isPending,
							className: "cta mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-semibold text-primary-foreground disabled:opacity-50",
							children: [saveOutfit.isPending ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "size-4 animate-spin" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Save, { className: "size-4" }), "Save this look"]
						})
					]
				})
			]
		}),
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "relative overflow-hidden rounded-4xl border border-border bg-secondary/60",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-background/40 to-transparent" }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "absolute right-4 top-4 z-10 flex items-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
						to: "/avatar-setup",
						className: "inline-flex items-center gap-1.5 rounded-full border border-border bg-card/90 px-3 py-2 text-[11px] font-medium text-muted-foreground backdrop-blur-md transition-colors hover:text-foreground",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "size-3 text-primary" }), setupDone ? "Rebuild twin" : "Build 3D twin"]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						onClick: () => setSelected([]),
						"aria-label": "Reset look",
						className: "flex size-10 items-center justify-center rounded-full border border-border bg-card/90 text-muted-foreground transition-colors hover:text-foreground",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: "size-4" })
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "relative mx-auto flex h-[30rem] max-w-md items-end justify-center py-6",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Avatar3D, {
						profile,
						garments,
						onStyleChange: (style) => void handleStyleChange(style)
					}), chosen.slice(0, 3).map((c, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "pointer-events-none absolute flex items-center gap-2 rounded-full border border-border bg-card/90 px-3 py-1.5 text-[11px] shadow-sm",
						style: {
							top: `${22 + i * 24}%`,
							left: i % 2 === 0 ? "2%" : "auto",
							right: i % 2 === 0 ? "auto" : "2%"
						},
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "size-3 rounded-full",
								style: { background: c.swatch ?? "#ddd" }
							}),
							c.name,
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowUpRight, { className: "size-3 text-muted-foreground" })
						]
					}, c.id))]
				}),
				!setupDone && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "border-t border-border bg-card/70 px-5 py-4 text-sm",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-muted-foreground",
						children: "Previewing with the sample 3D twin. Build your own from a 360° video or Privacy-First face + measurements."
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
						to: "/avatar-setup",
						className: "cta mt-3 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold text-primary-foreground",
						children: "Set up my 3D twin"
					})]
				})
			]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "mt-5",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
				className: "mb-3 text-sm font-semibold text-muted-foreground",
				children: "Tap pieces to dress your 3D twin"
			}), items.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
				to: "/wardrobe",
				className: "flex flex-col items-center gap-2 rounded-3xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "size-5" }), "Your wardrobe is empty — add pieces to try them on."]
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "grid grid-cols-3 gap-3 sm:grid-cols-4",
				children: items.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TryOnPieceTile, {
					item,
					selected: selected.includes(item.id),
					onSelect: () => toggle(item),
					onToggleFavorite: () => setFavorite.mutate({
						id: item.id,
						favorite: !item.favorite
					})
				}, item.id))
			})]
		})]
	});
}
function TryOnPieceTile({ item, selected, onSelect, onToggleFavorite }) {
	const { data: signedImage } = useQuery({
		queryKey: ["wardrobe-image", item.image_path],
		queryFn: () => getWardrobeImageUrl(item.image_path),
		enabled: !!item.image_path,
		staleTime: 27e5
	});
	const img = item.image_url ?? signedImage;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: `relative rounded-2xl border p-2 transition-all ${selected ? "border-foreground/35 bg-card shadow-sm" : "border-border bg-card/50 opacity-80 hover:opacity-100"}`,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
			onClick: onSelect,
			className: "block w-full text-left",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "relative flex aspect-square items-center justify-center overflow-hidden rounded-xl bg-secondary/70",
					children: img ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
						src: img,
						alt: item.name,
						loading: "lazy",
						className: `size-full ${item.bg_removed || img.toLowerCase().includes(".png") ? "object-contain p-2" : "object-cover"}`
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "size-full rounded-xl",
						style: { background: item.swatch ?? "oklch(0.85 0.02 80)" }
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "mt-2 block truncate text-[11px] font-medium",
					children: item.name
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "block truncate text-[10px] text-muted-foreground",
					children: item.category
				})
			]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
			onClick: onToggleFavorite,
			"aria-label": item.favorite ? "Remove from favorites" : "Add to favorites",
			className: "absolute right-3 top-3 flex size-7 items-center justify-center rounded-full bg-background/80",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Heart, { className: `size-3 ${item.favorite ? "fill-primary text-primary" : "text-muted-foreground"}` })
		})]
	});
}
export { TryOn as component };
