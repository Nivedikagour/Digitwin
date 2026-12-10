import { t as createServerRpc } from "./createServerRpc-D1WeggDt.mjs";
import { a as stringType, i as objectType, r as numberType } from "../_libs/zod.mjs";
import { i as createServerFn } from "./server-3N6MPjjx.mjs";
import { t as requireSupabaseAuth } from "./auth-middleware-DWWb8NtB.mjs";
// node_modules/.nitro/vite/services/ssr/assets/stylist.functions-9FpOmE_V.js
var stylistInputSchema = objectType({
	city: stringType().trim().max(100).nullable().optional(),
	weather: stringType().trim().max(120).nullable().optional(),
	tempC: numberType().min(-100).max(70).nullable().optional(),
	humidity: numberType().min(0).max(100).nullable().optional(),
	question: stringType().trim().max(500).nullable().optional()
});
var FALLBACK = {
	headline: "Keep it light and layered",
	tip: "Low contrast, high texture — linen against knit always reads expensive.",
	picks: []
};
var getStylistBrief_createServerFn_handler = createServerRpc({
	id: "4560cf9f7281713534b29d82f7b0c9aacf1fa882eef7e5863055202c9212351e",
	name: "getStylistBrief",
	filename: "src/lib/stylist.functions.ts"
}, (opts) => getStylistBrief.__executeServer(opts));
var getStylistBrief = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator((input) => stylistInputSchema.parse(input ?? {})).handler(getStylistBrief_createServerFn_handler, async ({ data, context }) => {
	const key = process.env["GEMINI_API_KEY"];
	if (!key) return FALLBACK;
	const [{ data: profile }, { data: wardrobe }] = await Promise.all([context.supabase.from("profiles").select("gender, country, shops, occupation, age, style_prefs").eq("id", context.userId).maybeSingle(), context.supabase.from("wardrobe_items").select("name").eq("user_id", context.userId).order("created_at", { ascending: false }).limit(40)]);
	const prompt = [
		"You are a Gen-Z fashion stylist for a digital wardrobe app.",
		data.city ? `User location: ${data.city}.` : "",
		profile?.country ? `User-selected country: ${profile.country}.` : "",
		profile?.gender && profile.gender !== "Prefer not to say" ? `Gender identity (avoid stereotypes): ${profile.gender}.` : "",
		profile?.occupation ? `Daily context/occupation: ${profile.occupation}.` : "",
		profile?.age ? `Age: ${profile.age}. Keep suggestions age-appropriate without stereotyping.` : "",
		profile?.shops?.length ? `Their usual shops: ${profile.shops.join(", ")}.` : "",
		profile?.style_prefs?.length ? `Preferred styles: ${profile.style_prefs.join(", ")}.` : "",
		data.weather ? `Weather right now: ${data.weather}, ${data.tempC ?? "?"}°C, humidity ${data.humidity ?? "?"}%.` : "",
		wardrobe?.length ? `Their wardrobe: ${wardrobe.map((item) => item.name).join(", ")}.` : "",
		data.question ? `They asked: "${data.question}".` : "",
		"Use current fashion trends relevant to their region and season.",
		"Reply as JSON only."
	].filter(Boolean).join(" ");
	const res = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.7-flash:generateContent", {
		method: "POST",
		headers: {
			"Content-Type": "application/json",
			"x-goog-api-key": key
		},
		body: JSON.stringify({
			contents: [{
				role: "user",
				parts: [{ text: prompt }]
			}],
			generationConfig: {
				responseMimeType: "application/json",
				responseSchema: {
					type: "OBJECT",
					properties: {
						headline: { type: "STRING" },
						tip: { type: "STRING" },
						picks: {
							type: "ARRAY",
							items: {
								type: "OBJECT",
								properties: {
									look: { type: "STRING" },
									why: { type: "STRING" },
									trend: { type: "STRING" }
								},
								required: [
									"look",
									"why",
									"trend"
								]
							}
						}
					},
					required: [
						"headline",
						"tip",
						"picks"
					]
				}
			}
		})
	});
	if (!res.ok) return FALLBACK;
	const text = (await res.json()).candidates?.[0]?.content?.parts?.[0]?.text;
	if (!text) return FALLBACK;
	try {
		const parsed = JSON.parse(text);
		return {
			headline: parsed.headline ?? FALLBACK.headline,
			tip: parsed.tip ?? FALLBACK.tip,
			picks: Array.isArray(parsed.picks) ? parsed.picks.slice(0, 3) : []
		};
	} catch {
		return FALLBACK;
	}
});
export { getStylistBrief_createServerFn_handler };
