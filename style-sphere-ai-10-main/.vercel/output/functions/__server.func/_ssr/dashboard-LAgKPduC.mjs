import { y as Link } from "../_libs/@tanstack/react-router+[...].mjs";
import { P as Footprints, R as CloudSun, T as MapPin, U as ArrowRight, d as Sparkles, k as LoaderCircle, n as Watch, p as Shirt } from "../_libs/lucide-react.mjs";
import { t as AppShell } from "./AppShell-DsklixhK.mjs";
import { t as ItemCard } from "./ItemCard-BT0gPcqu.mjs";
import { n as garmentsFrom, t as Avatar3D } from "./Avatar3D-C6lypL9g.mjs";
import { a as useProfile, i as useOutfits, n as useItems, o as useWardrobeMutations } from "./useWardrobe-BMQUcvVK.mjs";
import { n as useStylistBrief, t as useLiveWeather } from "./useLiveWeather-DZnDzuLT.mjs";
import { p as require_jsx_runtime } from "../_libs/@react-three/drei+[...].mjs";
// node_modules/.nitro/vite/services/ssr/assets/dashboard-LAgKPduC.js
var import_jsx_runtime = require_jsx_runtime();
function Dashboard() {
	const { data: items } = useItems();
	const { data: outfits } = useOutfits();
	const { data: profile } = useProfile();
	const { setFavorite, removeItem } = useWardrobeMutations();
	const { data: weather, isLoading: weatherLoading, denied } = useLiveWeather();
	const { data: brief, isLoading: briefLoading } = useStylistBrief();
	const count = (match) => items.filter((i) => match(i.category.toLowerCase())).length;
	const stats = [
		{
			label: "Clothes",
			value: count((c) => c.includes("upper") || c.includes("bottom") || c.includes("outer")),
			icon: Shirt
		},
		{
			label: "Shoes",
			value: count((c) => c.includes("foot")),
			icon: Footprints
		},
		{
			label: "Accessories",
			value: count((c) => c.includes("access")),
			icon: Watch
		},
		{
			label: "Outfits saved",
			value: outfits.length,
			icon: Sparkles
		}
	];
	const subtitle = weather ? `${weather.tempC}°C · ${weather.description} in ${weather.city}` : denied ? "Turn on location for weather-aware picks" : "Reading your local weather…";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AppShell, {
		title: "Good morning",
		subtitle,
		aside: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RecommendationPanel, {
			picks: brief?.picks ?? [],
			loading: briefLoading
		}),
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "grid gap-4 sm:grid-cols-2 lg:grid-cols-4",
				children: stats.map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "glass glass-hover hover:glass-hover-on rounded-3xl p-5",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(s.icon, { className: "size-5 text-primary" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-display mt-4 text-3xl font-semibold",
							children: s.value
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-muted-foreground",
							children: s.label
						})
					]
				}, s.label))
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-5 grid gap-4 lg:grid-cols-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "glass rounded-3xl p-6 lg:col-span-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2 text-xs text-muted-foreground",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CloudSun, { className: "size-4 text-primary" }),
								" Weather recommendation",
								weather && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "ml-auto inline-flex items-center gap-1",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, { className: "size-3.5" }),
										" ",
										weather.city,
										weather.country ? `, ${weather.country}` : ""
									]
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "mt-3 text-xl font-semibold",
							children: briefLoading || weatherLoading ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "inline-flex items-center gap-2 text-muted-foreground",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "size-4 animate-spin" }), " Styling for today…"]
							}) : brief?.headline ?? "Turn on location for weather-aware picks"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-2 max-w-lg text-sm leading-relaxed text-muted-foreground",
							children: weather ? `Feels like ${weather.feelsLikeC}°C, humidity ${weather.humidity}%, wind ${weather.windKph} km/h. ${brief?.picks[0]?.why ?? ""}` : "Allow location access and DigiTwin will match today's weather and local trends to your wardrobe."
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
							to: "/try-on",
							className: "cta mt-5 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold text-primary-foreground",
							children: ["Try it on ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "size-4" })]
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "glass rounded-3xl p-6",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2 text-xs text-muted-foreground",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "size-4 text-primary" }), " Fashion tip of the day"]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-3 text-sm leading-relaxed",
						children: brief?.tip ?? "Keep contrast low and texture high — linen against knit always reads expensive."
					})]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "mt-6",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mb-3 flex items-center justify-between",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "text-lg font-semibold",
						children: "Recently added"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
						to: "/wardrobe",
						className: "text-sm text-muted-foreground transition-colors hover:text-foreground",
						children: "View wardrobe"
					})]
				}), items.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
					to: "/wardrobe",
					className: "flex flex-col items-center gap-2 rounded-3xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground",
					children: "Your wardrobe is empty — add your first piece and it shows up here."
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "grid gap-4 sm:grid-cols-2 lg:grid-cols-4",
					children: items.slice(0, 4).map((i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ItemCard, {
						item: i,
						onToggleFavorite: (it) => setFavorite.mutate({
							id: it.id,
							favorite: !it.favorite
						}),
						onDelete: (it) => removeItem.mutate(it.id)
					}, i.id))
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "mt-6",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "mb-3 text-lg font-semibold",
					children: "Recently worn"
				}), outfits.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "rounded-3xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground",
					children: "No saved looks yet — save one from Try-On to see it on your 3D model here."
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "grid gap-4 sm:grid-cols-2 lg:grid-cols-3",
					children: outfits.slice(0, 3).map((o) => {
						const worn = items.filter((i) => (o.item_ids ?? []).includes(i.id));
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "glass rounded-3xl p-4",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "h-48 rounded-2xl bg-secondary/60 py-3",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "flex h-full items-end justify-center",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Avatar3D, {
											profile,
											garments: garmentsFrom(worn)
										})
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
									className: "mt-3 text-sm font-semibold",
									children: o.title
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-muted-foreground",
									children: [o.place, o.weather].filter(Boolean).join(" · ") || o.mood
								})
							]
						}, o.id);
					})
				})]
			})
		]
	});
}
function RecommendationPanel({ picks, loading }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "flex flex-col gap-4",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "glass rounded-3xl p-5",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
				className: "text-sm font-semibold",
				children: "AI stylist picks"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-4 flex flex-col gap-4",
				children: [
					loading && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "inline-flex items-center gap-2 text-xs text-muted-foreground",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "size-3.5 animate-spin" }), " Reading today's trends…"]
					}),
					!loading && picks.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-muted-foreground",
						children: "Add pieces and allow location to get weather- and trend-aware picks."
					}),
					picks.map((r) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-2xl border border-glass-border p-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between text-xs text-muted-foreground",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Trending" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-primary",
									children: r.trend
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-2 text-sm font-medium",
								children: r.look
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-1.5 text-xs leading-relaxed text-muted-foreground",
								children: r.why
							})
						]
					}, r.look))
				]
			})]
		})
	});
}
export { Dashboard as component };
