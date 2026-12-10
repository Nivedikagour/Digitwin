import { i as __toESM } from "../_runtime.mjs";
import { y as Link } from "../_libs/@tanstack/react-router+[...].mjs";
import { m as require_react, p as require_jsx_runtime } from "../_libs/@react-three/drei+[...].mjs";
import { A as Link2, V as Camera, a as UsersRound, d as Sparkles, k as LoaderCircle, s as Upload, t as X, u as Store, x as Plus, y as RotateCcw } from "../_libs/lucide-react.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { t as AppShell } from "./AppShell-DsklixhK.mjs";
import { t as ItemCard } from "./ItemCard-BT0gPcqu.mjs";
import { n as useItems, o as useWardrobeMutations, t as useClosetShares } from "./useWardrobe-BMQUcvVK.mjs";
import { r as useAuth } from "./router-JaqXXsKG.mjs";
import { y as uploadToWardrobe } from "./wardrobe.api-DZCUlsYl.mjs";
import { n as processGarmentCutout, r as processRemoteGarmentCutout } from "./image-cutout-ll2g3z-K.mjs";
// node_modules/.nitro/vite/services/ssr/assets/wardrobe-CpzLt5tA.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var categories = [
	"All",
	"Upper Wear",
	"Bottom Wear",
	"Footwear",
	"Accessories",
	"Outerwear"
];
var itemCategories = categories.filter((c) => c !== "All");
var seasons = [
	"All Season",
	"Summer",
	"Winter",
	"Autumn",
	"Spring"
];
var swatches = [
	{
		name: "Off White",
		value: "oklch(0.96 0.01 90)"
	},
	{
		name: "Cream",
		value: "oklch(0.92 0.03 85)"
	},
	{
		name: "Sand",
		value: "oklch(0.86 0.04 78)"
	},
	{
		name: "Taupe",
		value: "oklch(0.7 0.03 70)"
	},
	{
		name: "Olive",
		value: "oklch(0.55 0.06 120)"
	},
	{
		name: "Navy",
		value: "oklch(0.35 0.07 260)"
	},
	{
		name: "Denim",
		value: "oklch(0.5 0.06 250)"
	},
	{
		name: "Black",
		value: "oklch(0.24 0.01 280)"
	},
	{
		name: "Grey",
		value: "oklch(0.7 0.01 260)"
	},
	{
		name: "Gold",
		value: "oklch(0.82 0.11 85)"
	}
];
function Wardrobe() {
	const [active, setActive] = (0, import_react.useState)("All");
	const [sourceTab, setSourceTab] = (0, import_react.useState)("owned");
	const [adding, setAdding] = (0, import_react.useState)(false);
	const [sharing, setSharing] = (0, import_react.useState)(false);
	const { data: items, isLoading } = useItems();
	const { data: shares } = useClosetShares();
	const { setFavorite, removeItem } = useWardrobeMutations();
	const list = items.filter((item) => item.source_type === sourceTab && (active === "All" || item.category === active));
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AppShell, {
		title: "My Wardrobe",
		subtitle: `${items.length} piece${items.length === 1 ? "" : "s"} saved to your cloud closet`,
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mb-5 flex items-center gap-2 border-b border-border pb-3",
				children: [
					[["owned", "Owned"], ["online", "Online finds"]].map(([value, label]) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => setSourceTab(value),
						className: `rounded-full px-4 py-2.5 text-sm ${sourceTab === value ? "cta font-medium" : "text-muted-foreground"}`,
						children: [
							label,
							" ",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "ml-1 opacity-70",
								children: items.filter((item) => item.source_type === value).length
							})
						]
					}, value)),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
						to: "/shared-closet",
						className: "ml-auto inline-flex items-center gap-2 rounded-full px-3 py-2 text-xs text-muted-foreground hover:text-foreground",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(UsersRound, { className: "size-4" }), " Shared with me"]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => setSharing(true),
						className: "inline-flex items-center gap-2 rounded-full border border-border px-3 py-2 text-xs",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(UsersRound, { className: "size-4" }), " Share"]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mb-5 flex flex-wrap items-center gap-2",
				children: [categories.map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					onClick: () => setActive(c),
					className: `rounded-full px-4 py-2 text-sm transition-all ${active === c ? "cta font-medium text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`,
					children: c
				}, c)), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					onClick: () => setAdding(true),
					className: "cta ml-auto inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "size-4" }),
						" Add ",
						sourceTab === "owned" ? "owned piece" : "online find"
					]
				})]
			}),
			isLoading ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "inline-flex items-center gap-2 text-sm text-muted-foreground",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "size-4 animate-spin" }), " Loading your wardrobe…"]
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4",
				children: [list.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "col-span-full border-t border-border py-12 text-center",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "font-display text-lg font-semibold",
						children: [
							"No ",
							sourceTab === "owned" ? "owned pieces" : "online finds",
							" yet"
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-1 text-sm text-muted-foreground",
						children: "Add a piece with an album photo, camera, web link, or store link."
					})]
				}), list.map((i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ItemCard, {
					item: i,
					onToggleFavorite: (it) => setFavorite.mutate({
						id: it.id,
						favorite: !it.favorite
					}),
					onDelete: (it) => removeItem.mutate(it.id)
				}, i.id))]
			}),
			adding && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AddItemSheet, {
				defaultSource: sourceTab,
				onClose: () => setAdding(false)
			}),
			sharing && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShareClosetSheet, {
				shares,
				onClose: () => setSharing(false)
			})
		]
	});
}
function AddItemSheet({ defaultSource, onClose }) {
	const { user } = useAuth();
	const { addItem } = useWardrobeMutations();
	const [name, setName] = (0, import_react.useState)("");
	const [brand, setBrand] = (0, import_react.useState)("");
	const [category, setCategory] = (0, import_react.useState)(itemCategories[0]);
	const [season, setSeason] = (0, import_react.useState)(seasons[0]);
	const [swatch, setSwatch] = (0, import_react.useState)(swatches[0]);
	const [file, setFile] = (0, import_react.useState)(null);
	const [cutout, setCutout] = (0, import_react.useState)(null);
	const [useOriginal, setUseOriginal] = (0, import_react.useState)(false);
	const [removingBg, setRemovingBg] = (0, import_react.useState)(false);
	const [method, setMethod] = (0, import_react.useState)(defaultSource === "online" ? "online_store" : "album");
	const [sourceUrl, setSourceUrl] = (0, import_react.useState)("");
	const [remoteImageUrl, setRemoteImageUrl] = (0, import_react.useState)("");
	const [remotePreviewUrl, setRemotePreviewUrl] = (0, import_react.useState)(null);
	const [busy, setBusy] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => {
		return () => {
			if (cutout?.previewUrl) URL.revokeObjectURL(cutout.previewUrl);
			if (cutout?.originalPreviewUrl && cutout.originalPreviewUrl !== cutout.previewUrl) URL.revokeObjectURL(cutout.originalPreviewUrl);
			if (remotePreviewUrl) URL.revokeObjectURL(remotePreviewUrl);
		};
	}, [cutout, remotePreviewUrl]);
	async function handleFileSelect(selected) {
		setFile(selected);
		setCutout(null);
		setUseOriginal(false);
		if (!selected) return;
		setRemovingBg(true);
		const result = await processGarmentCutout(selected);
		setCutout(result);
		setRemovingBg(false);
		if (result.bgRemoved) toast.success("Background removed automatically");
		else if (result.fallback) toast.info("Kept original photo (background removal unavailable)");
	}
	async function handleRemoteImageCutout() {
		if (!validHttpUrl(remoteImageUrl)) {
			toast.error("Enter a valid image URL starting with https:// or http://");
			return;
		}
		setRemovingBg(true);
		const result = await processRemoteGarmentCutout(remoteImageUrl.trim());
		setRemovingBg(false);
		if (result.processedFile && result.previewUrl) {
			setFile(result.processedFile);
			setRemotePreviewUrl(result.previewUrl);
			setCutout({
				processedFile: result.processedFile,
				originalFile: result.processedFile,
				previewUrl: result.previewUrl,
				originalPreviewUrl: result.previewUrl,
				bgRemoved: true,
				fallback: false,
				provider: "api4ai"
			});
			toast.success("Product image cutout ready");
		} else toast.info("Could not strip remote image — saving link as-is");
	}
	async function save() {
		if (!user || !name.trim() || removingBg) return;
		if ((method === "web" || method === "online_store") && !validHttpUrl(sourceUrl)) {
			toast.error("Add a valid product link beginning with https:// or http://");
			return;
		}
		setBusy(true);
		try {
			const uploadTarget = useOriginal ? cutout?.originalFile ?? file : cutout?.processedFile ?? file;
			const image_path = uploadTarget ? await uploadToWardrobe(user.id, uploadTarget, "items") : null;
			const bg_removed = Boolean(!useOriginal && cutout?.bgRemoved && image_path);
			await addItem.mutateAsync({
				name: name.trim(),
				brand: brand.trim() || null,
				category,
				season,
				color: swatch.name,
				swatch: swatch.value,
				image_path,
				image_url: !image_path && validHttpUrl(remoteImageUrl) ? remoteImageUrl.trim() : null,
				bg_removed,
				source_type: method === "album" || method === "camera" ? "owned" : "online",
				source_method: method,
				source_url: sourceUrl.trim() || null
			});
			toast.success(method === "album" || method === "camera" ? "Added to owned clothes" : "Added to online finds");
			onClose();
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Could not save");
		} finally {
			setBusy(false);
		}
	}
	const activePreview = useOriginal ? cutout?.originalPreviewUrl : cutout?.previewUrl ?? remotePreviewUrl;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "fixed inset-0 z-50 flex items-end justify-center bg-foreground/20 p-3 backdrop-blur-sm sm:items-center",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "glass max-h-[88vh] w-full max-w-lg overflow-y-auto rounded-3xl p-6",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-between",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
						className: "font-display text-lg font-semibold",
						children: ["Add ", defaultSource === "owned" ? "owned piece" : "online find"]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						onClick: onClose,
						"aria-label": "Close",
						className: "text-muted-foreground",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "size-5" })
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mt-5 grid grid-cols-2 gap-2",
					children: [
						[
							"album",
							"Album",
							Upload
						],
						[
							"camera",
							"Camera",
							Camera
						],
						[
							"web",
							"Web link",
							Link2
						],
						[
							"online_store",
							"Online store",
							Store
						]
					].map(([value, label, Icon]) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => {
							setMethod(value);
							setFile(null);
							setCutout(null);
							setUseOriginal(false);
						},
						"aria-pressed": method === value,
						className: `inline-flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs ${method === value ? "cta border-transparent" : "border-border text-muted-foreground"}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "size-4" }), label]
					}, value))
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
					className: "mt-5 block",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-xs text-muted-foreground",
						children: "Name"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						value: name,
						onChange: (e) => setName(e.target.value),
						placeholder: "Oversized boxy tee",
						className: "glass mt-1.5 w-full rounded-2xl px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-ring"
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
					className: "mt-3 block",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-xs text-muted-foreground",
						children: "Brand (optional)"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						value: brand,
						onChange: (e) => setBrand(e.target.value),
						className: "glass mt-1.5 w-full rounded-2xl px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-ring"
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-4 text-xs text-muted-foreground",
					children: "Category"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mt-2 flex flex-wrap gap-2",
					children: itemCategories.map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						onClick: () => setCategory(c),
						className: `rounded-full px-3.5 py-2 text-xs ${category === c ? "cta text-primary-foreground" : "glass text-muted-foreground"}`,
						children: c
					}, c))
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-4 text-xs text-muted-foreground",
					children: "Season"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mt-2 flex flex-wrap gap-2",
					children: seasons.map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						onClick: () => setSeason(s),
						className: `rounded-full px-3.5 py-2 text-xs ${season === s ? "cta text-primary-foreground" : "glass text-muted-foreground"}`,
						children: s
					}, s))
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "mt-4 text-xs text-muted-foreground",
					children: ["Colour · ", swatch.name]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mt-2 flex flex-wrap gap-2",
					children: swatches.map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						onClick: () => setSwatch(s),
						"aria-label": s.name,
						className: `size-8 rounded-full border transition-transform ${swatch.name === s.name ? "scale-110 border-foreground/40" : "border-border"}`,
						style: { background: s.value }
					}, s.name))
				}),
				method === "album" || method === "camera" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-5 space-y-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "glass flex cursor-pointer items-center gap-3 rounded-2xl px-4 py-3 text-sm text-muted-foreground",
						children: [
							method === "camera" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Camera, { className: "size-4" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Upload, { className: "size-4" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "truncate",
								children: file?.name ?? (method === "camera" ? "Take a photo (auto background removal)" : "Choose from album (auto background removal)")
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "file",
								accept: "image/*",
								capture: method === "camera" ? "environment" : void 0,
								className: "hidden",
								onChange: (e) => void handleFileSelect(e.target.files?.[0] ?? null)
							})
						]
					}), (removingBg || activePreview) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "relative overflow-hidden rounded-2xl border border-border bg-secondary/50 p-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "relative mx-auto flex aspect-square max-h-48 items-center justify-center overflow-hidden rounded-xl bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.6),transparent)]",
							children: [activePreview && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
								src: activePreview,
								alt: "Garment preview",
								className: `size-full object-contain transition-opacity ${removingBg ? "opacity-45 blur-[1px]" : "opacity-100"}`
							}), removingBg && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "absolute inset-0 flex flex-col items-center justify-center gap-2 bg-background/40 backdrop-blur-[2px]",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "absolute inset-0 bg-gradient-to-r from-transparent via-white/35 to-transparent",
									style: {
										backgroundSize: "200% 100%",
										animation: "shimmer 1.6s linear infinite"
									}
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "glass relative z-10 inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "size-3.5 animate-pulse text-primary" }), "Removing background…"]
								})]
							})]
						}), !removingBg && cutout && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mt-2 flex items-center justify-between text-[11px] text-muted-foreground",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "inline-flex items-center gap-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "size-3 text-primary" }), cutout.bgRemoved && !useOriginal ? "Clean transparent PNG ready" : useOriginal ? "Using original photo" : "Original photo kept (fallback)"]
							}), cutout.bgRemoved && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => setUseOriginal((v) => !v),
								className: "inline-flex items-center gap-1 text-foreground underline-offset-2 hover:underline",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: "size-3" }), useOriginal ? "Use cutout" : "Keep original"]
							})]
						})]
					})]
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-5 space-y-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-xs text-muted-foreground",
									children: "Product link"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "url",
									required: true,
									value: sourceUrl,
									onChange: (event) => setSourceUrl(event.target.value),
									placeholder: "https://shop.example/item",
									className: "mt-1.5 w-full rounded-2xl border border-border bg-background px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-ring"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "mt-1 block text-[11px] text-muted-foreground",
									children: "No store sign-in needed. Add the item details below."
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "block",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-xs text-muted-foreground",
								children: "Garment image URL (optional · auto-cutout)"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "mt-1.5 flex gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "url",
									value: remoteImageUrl,
									onChange: (e) => setRemoteImageUrl(e.target.value),
									placeholder: "https://shop.example/shirt.jpg",
									className: "min-w-0 flex-1 rounded-2xl border border-border bg-background px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-ring"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									disabled: removingBg || !validHttpUrl(remoteImageUrl),
									onClick: () => void handleRemoteImageCutout(),
									className: "glass rounded-2xl px-3.5 py-2 text-xs font-medium disabled:opacity-50",
									children: removingBg ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "size-4 animate-spin" }) : "Strip BG"
								})]
							})]
						}),
						remotePreviewUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "rounded-2xl border border-border bg-secondary/50 p-3",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
								src: remotePreviewUrl,
								alt: "Cutout preview",
								className: "mx-auto max-h-36 object-contain"
							})
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					onClick: save,
					disabled: busy || removingBg || !name.trim(),
					className: "cta mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full px-6 py-3.5 text-sm font-semibold text-primary-foreground disabled:opacity-50",
					children: [busy && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "size-4 animate-spin" }), removingBg ? "Preparing cutout…" : "Save to wardrobe"]
				})
			]
		})
	});
}
function validHttpUrl(value) {
	try {
		const url = new URL(value);
		return url.protocol === "https:" || url.protocol === "http:";
	} catch {
		return false;
	}
}
function ShareClosetSheet({ shares, onClose }) {
	const { user } = useAuth();
	const { shareCloset, removeClosetShare } = useWardrobeMutations();
	const [email, setEmail] = (0, import_react.useState)("");
	const [busy, setBusy] = (0, import_react.useState)(false);
	async function share() {
		if (!user || !email.includes("@")) return;
		setBusy(true);
		try {
			await shareCloset.mutateAsync({
				email,
				ownerLabel: user.user_metadata?.full_name || "Your friend"
			});
			setEmail("");
			toast.success("Closet shared with that DigiTwin account");
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Could not share closet");
		} finally {
			setBusy(false);
		}
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "fixed inset-0 z-50 flex items-end justify-center bg-foreground/20 p-3 backdrop-blur-sm sm:items-center",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "glass max-h-[88vh] w-full max-w-lg overflow-y-auto rounded-3xl p-6",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-between",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "font-display text-lg font-semibold",
						children: "Share your closet"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						onClick: onClose,
						"aria-label": "Close",
						className: "text-muted-foreground",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "size-5" })
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-2 text-sm text-muted-foreground",
					children: "Friends can view your saved pieces after signing in with this email. They can’t edit your closet."
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
					className: "mt-5 block",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-xs text-muted-foreground",
						children: "Friend’s DigiTwin email"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "email",
						value: email,
						onChange: (event) => setEmail(event.target.value),
						placeholder: "friend@email.com",
						className: "mt-1.5 w-full rounded-xl border border-border bg-background px-4 py-3 text-sm"
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: share,
					disabled: busy || !email.includes("@"),
					className: "cta mt-3 inline-flex w-full items-center justify-center gap-2 rounded-full px-4 py-3 text-sm font-semibold disabled:opacity-50",
					children: [busy && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "size-4 animate-spin" }), "Share closet"]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-3 text-center text-xs text-muted-foreground",
					children: "After accepting, your friend can open this closet from “Shared with me.”"
				}),
				shares.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-6 border-t border-border pt-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
						className: "text-xs font-medium",
						children: "People with access"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
						className: "mt-2 space-y-2",
						children: shares.map((share) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
							className: "flex items-center justify-between gap-3 text-sm",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "truncate",
								children: share.invited_email
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => removeClosetShare.mutate(share.id),
								"aria-label": `Remove access for ${share.invited_email}`,
								className: "shrink-0 text-xs text-muted-foreground hover:text-foreground",
								children: "Remove"
							})]
						}, share.id))
					})]
				})
			]
		})
	});
}
export { Wardrobe as component };
