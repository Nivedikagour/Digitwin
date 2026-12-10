import { i as __toESM } from "../_runtime.mjs";
import { b as useNavigate } from "../_libs/@tanstack/react-router+[...].mjs";
import { m as require_react, p as require_jsx_runtime } from "../_libs/@react-three/drei+[...].mjs";
import { a as useQueryClient } from "../_libs/tanstack__react-query.mjs";
import { C as Plane, U as ArrowRight, W as ArrowLeft, d as Sparkles, f as ShoppingBag, k as LoaderCircle, p as Shirt, z as Check } from "../_libs/lucide-react.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { t as Aurora } from "./Aurora-Bwob112s.mjs";
import { r as useAuth } from "./router-JaqXXsKG.mjs";
import { a as useProfile } from "./useWardrobe-BMQUcvVK.mjs";
import { _ as saveProfile } from "./wardrobe.api-DZCUlsYl.mjs";
// node_modules/.nitro/vite/services/ssr/assets/preferences-CDyQpaqY.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var cards = [
	{
		icon: Shirt,
		title: "Your closet, digitally",
		copy: "Keep the pieces you own organized and easy to find."
	},
	{
		icon: Sparkles,
		title: "A look that feels like you",
		copy: "Try combinations on your avatar and save the ones you love."
	},
	{
		icon: Plane,
		title: "Ready for what’s next",
		copy: "Plan outfits around the weather, your plans, and your own wardrobe."
	}
];
var shops = [
	"Zara",
	"H&M",
	"Uniqlo",
	"ASOS",
	"Nike",
	"Adidas",
	"Mango",
	"Other"
];
function Preferences() {
	const navigate = useNavigate();
	const qc = useQueryClient();
	const { user } = useAuth();
	const { data: profile, isLoading } = useProfile();
	const [step, setStep] = (0, import_react.useState)(0);
	const [gender, setGender] = (0, import_react.useState)("");
	const [country, setCountry] = (0, import_react.useState)("");
	const [occupation, setOccupation] = (0, import_react.useState)("");
	const [age, setAge] = (0, import_react.useState)("");
	const [selectedShops, setSelectedShops] = (0, import_react.useState)([]);
	const [busy, setBusy] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => {
		if (profile?.preferences_completed) navigate({
			to: "/dashboard",
			replace: true
		});
		if (!profile) return;
		setGender(profile.gender ?? "");
		setCountry(profile.country ?? "");
		setOccupation(profile.occupation ?? "");
		setAge(profile.age ? String(profile.age) : "");
		setSelectedShops(profile.shops ?? []);
	}, [profile, navigate]);
	async function finish() {
		if (!user) return;
		if (!gender || !country.trim() || !occupation.trim() || !age) {
			toast.error("Complete each field to personalize your closet.");
			return;
		}
		const numericAge = Number(age);
		if (!Number.isInteger(numericAge) || numericAge < 13 || numericAge > 120) {
			toast.error("Enter an age from 13 to 120.");
			return;
		}
		setBusy(true);
		try {
			await saveProfile(user.id, {
				gender,
				country: country.trim(),
				shops: selectedShops,
				occupation: occupation.trim(),
				age: numericAge,
				preferences_completed: true
			});
			await qc.invalidateQueries({ queryKey: ["profile", user.id] });
			await navigate({ to: "/consent" });
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Could not save your preferences.");
		} finally {
			setBusy(false);
		}
	}
	const intro = step < cards.length ? cards[step] : null;
	const Icon = intro?.icon ?? ShoppingBag;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "relative min-h-screen",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Aurora, {}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
			className: "relative mx-auto flex min-h-screen w-full max-w-xl flex-col px-5 py-8 sm:justify-center",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mb-8 flex items-center gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "cta flex size-9 items-center justify-center rounded-2xl",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "size-4" })
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "font-display text-lg font-semibold",
					children: "DigiTwin"
				})]
			}), intro ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "glass animate-rise rounded-3xl p-7 sm:p-9",
				"aria-live": "polite",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mb-7 flex items-center gap-2",
						"aria-label": `Step ${step + 1} of ${cards.length + 1}`,
						children: [cards.map((card, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: `h-1.5 flex-1 rounded-full ${index <= step ? "bg-primary" : "bg-border"}` }, card.title)), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "h-1.5 flex-1 rounded-full bg-border" })]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "glass flex size-12 items-center justify-center rounded-2xl",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "size-5 text-primary" })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "mt-6 font-display text-2xl font-semibold",
						children: intro.title
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground",
						children: intro.copy
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-9 flex items-center justify-between",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => setStep((current) => Math.max(0, current - 1)),
							disabled: step === 0,
							"aria-label": "Previous",
							className: "flex size-10 items-center justify-center rounded-full border border-border text-muted-foreground disabled:opacity-30",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeft, { className: "size-4" })
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => setStep((current) => current + 1),
							className: "cta inline-flex items-center gap-2 rounded-full px-5 py-3 text-sm font-semibold",
							children: ["Next ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "size-4" })]
						})]
					})
				]
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "glass animate-rise rounded-3xl p-6 sm:p-8",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mb-6 flex items-center gap-2",
						"aria-label": "Your preferences",
						children: [cards.map((card, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "h-1.5 flex-1 rounded-full bg-primary" }, card.title)), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "h-1.5 flex-1 rounded-full bg-primary" })]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "font-display text-2xl font-semibold",
						children: "A little about you"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-1 text-sm text-muted-foreground",
						children: "This helps tailor the pieces and outfit ideas you see."
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-5 grid gap-4 sm:grid-cols-2",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "text-xs text-muted-foreground",
								children: ["Gender", /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									required: true,
									value: gender,
									onChange: (event) => setGender(event.target.value),
									className: "mt-1.5 w-full rounded-xl border border-border bg-background px-3 py-3 text-sm text-foreground",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "",
											children: "Choose"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { children: "Woman" }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { children: "Man" }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { children: "Non-binary" }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { children: "Prefer not to say" })
									]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "text-xs text-muted-foreground",
								children: ["Country", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									required: true,
									value: country,
									onChange: (event) => setCountry(event.target.value),
									placeholder: "Your country",
									className: "mt-1.5 w-full rounded-xl border border-border bg-background px-3 py-3 text-sm text-foreground"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "text-xs text-muted-foreground",
								children: ["Occupation", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									required: true,
									value: occupation,
									onChange: (event) => setOccupation(event.target.value),
									placeholder: "Student, designer…",
									className: "mt-1.5 w-full rounded-xl border border-border bg-background px-3 py-3 text-sm text-foreground"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "text-xs text-muted-foreground",
								children: ["Age", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									required: true,
									type: "number",
									min: "13",
									max: "120",
									value: age,
									onChange: (event) => setAge(event.target.value),
									placeholder: "Age",
									className: "mt-1.5 w-full rounded-xl border border-border bg-background px-3 py-3 text-sm text-foreground"
								})]
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("fieldset", {
						className: "mt-5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("legend", {
							className: "text-xs text-muted-foreground",
							children: [
								"Where do you usually shop?",
								" ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-muted-foreground/70",
									children: "Optional"
								})
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "mt-2 flex flex-wrap gap-2",
							children: shops.map((shop) => {
								const checked = selectedShops.includes(shop);
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									"aria-pressed": checked,
									onClick: () => setSelectedShops((current) => checked ? current.filter((entry) => entry !== shop) : [...current, shop]),
									className: `rounded-full border px-3 py-2 text-xs transition-colors ${checked ? "cta border-transparent" : "border-border text-muted-foreground"}`,
									children: [checked && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "mr-1 inline size-3" }), shop]
								}, shop);
							})
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-7 flex items-center justify-between",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => setStep(cards.length - 1),
							className: "inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm text-muted-foreground",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeft, { className: "size-4" }), " Back"]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: finish,
							disabled: busy || isLoading,
							className: "cta inline-flex items-center gap-2 rounded-full px-5 py-3 text-sm font-semibold disabled:opacity-60",
							children: [
								busy ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "size-4 animate-spin" }) : null,
								"Continue",
								" ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "size-4" })
							]
						})]
					})
				]
			})]
		})]
	});
}
export { Preferences as component };
