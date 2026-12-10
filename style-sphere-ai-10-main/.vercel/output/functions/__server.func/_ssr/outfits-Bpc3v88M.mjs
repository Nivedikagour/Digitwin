import { y as Link } from "../_libs/@tanstack/react-router+[...].mjs";
import { G as Archive, R as CloudSun, T as MapPin, d as Sparkles, k as LoaderCircle, l as Trash2, y as RotateCcw } from "../_libs/lucide-react.mjs";
import { t as AppShell } from "./AppShell-DsklixhK.mjs";
import { n as garmentsFrom, t as Avatar3D } from "./Avatar3D-C6lypL9g.mjs";
import { a as useProfile, i as useOutfits, n as useItems, o as useWardrobeMutations, r as useOutfitBackups } from "./useWardrobe-BMQUcvVK.mjs";
import { r as useAuth } from "./router-JaqXXsKG.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { p as require_jsx_runtime } from "../_libs/@react-three/drei+[...].mjs";
// node_modules/.nitro/vite/services/ssr/assets/outfits-Bpc3v88M.js
var import_jsx_runtime = require_jsx_runtime();
function Outfits() {
	const { user } = useAuth();
	const { data: outfits } = useOutfits();
	const { data: backups } = useOutfitBackups();
	const { data: items } = useItems();
	const { data: profile } = useProfile();
	const { removeOutfit, createBackup, restoreBackup } = useWardrobeMutations();
	async function backup() {
		try {
			const created = await createBackup.mutateAsync(outfits);
			toast.success(`${created.outfit_count} saved look${created.outfit_count === 1 ? "" : "s"} backed up`);
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Could not back up outfits");
		}
	}
	async function restore(id) {
		try {
			const count = await restoreBackup.mutateAsync(id);
			toast.success(`${count} saved look${count === 1 ? "" : "s"} restored`);
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Could not restore this backup");
		}
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AppShell, {
		title: "Outfit History",
		subtitle: outfits.length ? `${outfits.length} look${outfits.length === 1 ? "" : "s"} saved` : "No looks saved yet",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mb-5 flex flex-wrap items-center gap-3 border-b border-border pb-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: backup,
					disabled: createBackup.isPending,
					className: "cta inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-medium disabled:opacity-50",
					children: [createBackup.isPending ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "size-4 animate-spin" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Archive, { className: "size-4" }), "Back up to cloud"]
				}), backups.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
					className: "ml-auto flex items-center gap-2 text-xs text-muted-foreground",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Restore backup" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
							defaultValue: "",
							onChange: (event) => {
								if (event.target.value) restore(event.target.value);
							},
							disabled: restoreBackup.isPending,
							className: "max-w-52 rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "",
								disabled: true,
								children: "Choose a backup"
							}), backups.map((backup) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
								value: backup.id,
								children: [
									new Date(backup.created_at).toLocaleDateString(),
									" · ",
									backup.outfit_count,
									" looks"
								]
							}, backup.id))]
						}),
						restoreBackup.isPending && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: "size-4 animate-spin" })
					]
				})]
			}),
			backups.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "-mt-3 mb-5 text-xs text-muted-foreground",
				children: ["Last cloud backup: ", new Date(backups[0].created_at).toLocaleString()]
			}),
			outfits.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "glass flex flex-col items-center gap-3 rounded-3xl p-10 text-center",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "size-6 text-primary" }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "text-lg font-semibold",
						children: "Nothing saved yet"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "max-w-sm text-sm text-muted-foreground",
						children: "Dress your 3D model in Try-On and save the look — it lands here with the date, place, weather and mood."
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
						to: "/try-on",
						className: "cta mt-2 rounded-full px-5 py-2.5 text-sm font-semibold text-primary-foreground",
						children: "Open Try-On"
					})
				]
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "grid gap-4 sm:grid-cols-2 xl:grid-cols-3",
				children: outfits.map((o) => {
					const worn = items.filter((i) => (o.item_ids ?? []).includes(i.id));
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
						className: "glass glass-hover hover:glass-hover-on rounded-3xl p-5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "relative h-64 overflow-hidden rounded-2xl bg-secondary/60",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "flex h-full items-end justify-center py-4",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Avatar3D, {
										profile,
										garments: garmentsFrom(worn)
									})
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									onClick: () => removeOutfit.mutate(o.id),
									"aria-label": `Delete ${o.title}`,
									className: "absolute right-3 top-3 flex size-8 items-center justify-center rounded-full bg-background/80 text-muted-foreground",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "size-3.5" })
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "mt-4 text-base font-semibold",
								children: o.title
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] text-muted-foreground",
								children: [
									o.worn_on && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "cta rounded-full px-2.5 py-1 font-medium text-primary-foreground",
										children: new Date(o.worn_on).toLocaleDateString(void 0, {
											month: "short",
											day: "numeric"
										})
									}),
									o.place && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "inline-flex items-center gap-1.5",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, { className: "size-3" }),
											" ",
											o.place
										]
									}),
									o.weather && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "inline-flex items-center gap-1.5",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CloudSun, { className: "size-3" }),
											" ",
											o.weather
										]
									}),
									o.mood && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Mood · ", o.mood] })
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "mt-3 flex flex-wrap gap-1.5",
								children: worn.map((w) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "size-5 rounded-full border border-border",
									style: { background: w.swatch ?? "oklch(0.85 0.02 80)" },
									title: w.name
								}, w.id))
							})
						]
					}, o.id);
				})
			})
		]
	});
}
export { Outfits as component };
