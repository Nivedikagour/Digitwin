import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";

export type StylistPick = {
  look: string;
  why: string;
  trend: string;
};

export type StylistBrief = {
  headline: string;
  tip: string;
  picks: StylistPick[];
};

const stylistInputSchema = z.object({
  city: z.string().trim().max(100).nullable().optional(),
  weather: z.string().trim().max(120).nullable().optional(),
  tempC: z.number().min(-100).max(70).nullable().optional(),
  humidity: z.number().min(0).max(100).nullable().optional(),
  question: z.string().trim().max(500).nullable().optional(),
});

const FALLBACK: StylistBrief = {
  headline: "Keep it light and layered",
  tip: "Low contrast, high texture — linen against knit always reads expensive.",
  picks: [],
};

export const getStylistBrief = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => stylistInputSchema.parse(input ?? {}))
  .handler(async ({ data, context }): Promise<StylistBrief> => {
    const key = process.env["GEMINI_API_KEY"];
    if (!key) return FALLBACK;

    const [{ data: profile }, { data: wardrobe }] = await Promise.all([
      context.supabase.from("profiles").select("gender, country, shops, occupation, age, style_prefs").eq("id", context.userId).maybeSingle(),
      context.supabase.from("wardrobe_items").select("name").eq("user_id", context.userId).order("created_at", { ascending: false }).limit(40),
    ]);

    const prompt = [
      "You are a Gen-Z fashion stylist for a digital wardrobe app.",
      data.city ? `User location: ${data.city}.` : "",
      profile?.country ? `User-selected country: ${profile.country}.` : "",
      profile?.gender && profile.gender !== "Prefer not to say" ? `Gender identity (avoid stereotypes): ${profile.gender}.` : "",
      profile?.occupation ? `Daily context/occupation: ${profile.occupation}.` : "",
      profile?.age ? `Age: ${profile.age}. Keep suggestions age-appropriate without stereotyping.` : "",
      profile?.shops?.length ? `Their usual shops: ${profile.shops.join(", ")}.` : "",
      profile?.style_prefs?.length ? `Preferred styles: ${profile.style_prefs.join(", ")}.` : "",
      data.weather
        ? `Weather right now: ${data.weather}, ${data.tempC ?? "?"}°C, humidity ${data.humidity ?? "?"}%.`
        : "",
      wardrobe?.length ? `Their wardrobe: ${wardrobe.map((item) => item.name).join(", ")}.` : "",
      data.question ? `They asked: "${data.question}".` : "",
      "Use current fashion trends relevant to their region and season.",
      "Reply as JSON only.",
    ]
      .filter(Boolean)
      .join(" ");

    const res = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.7-flash:generateContent",
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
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
                      trend: { type: "STRING" },
                    },
                    required: ["look", "why", "trend"],
                  },
                },
              },
              required: ["headline", "tip", "picks"],
            },
          },
        }),
      },
    );

    if (!res.ok) return FALLBACK;
    const json = (await res.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const text = json.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) return FALLBACK;
    try {
      const parsed = JSON.parse(text) as StylistBrief;
      return {
        headline: parsed.headline ?? FALLBACK.headline,
        tip: parsed.tip ?? FALLBACK.tip,
        picks: Array.isArray(parsed.picks) ? parsed.picks.slice(0, 3) : [],
      };
    } catch {
      return FALLBACK;
    }
  });
