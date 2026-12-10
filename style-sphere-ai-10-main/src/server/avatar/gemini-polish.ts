import type { DetectedAppearanceTraits, FacePhotoInput } from "./types";

const GEMINI_BASE = "https://generativelanguage.googleapis.com/v1beta/models";
const VISION_MODELS = [
  "gemini-3.7-flash",
  "gemini-3.6-flash",
  "gemini-3.5-flash",
  "gemini-3.5-flash-lite",
];
const IMAGE_MODELS = [
  "gemini-3.1-flash-image",
  "gemini-3.1-flash-lite-image",
  "gemini-2.5-flash-image",
];

function stripDataPrefix(raw: string): string {
  const idx = raw.indexOf(",");
  return raw.startsWith("data:") && idx !== -1 ? raw.slice(idx + 1) : raw;
}

/**
 * Uses Gemini Vision to extract accurate skin tone hex, hair style/color, face shape,
 * and eye attributes from a user selfie or 360° scan keyframe so the 3D twin matches
 * the real user instead of falling back to generic defaults.
 */
export async function analyzeUserAppearanceWithGemini(
  photos: FacePhotoInput[],
): Promise<DetectedAppearanceTraits | null> {
  const apiKey = process.env["GEMINI_API_KEY"]?.trim();
  const primary = photos.find((p) => p.angle === "front") ?? photos[0];
  if (!apiKey || !primary?.base64) return null;

  const base64Data = stripDataPrefix(primary.base64);
  if (base64Data.length < 256) return null;

  const prompt = [
    "Analyze this person's appearance for creating an accurate 3D fashion twin.",
    "Return JSON only matching the schema.",
    "For skinHex, estimate their true natural skin hex (e.g. #f2d2be for fair, #e5b89b for light warm, #c99472 for medium, #8d5839 for deep) compensating for room lighting.",
    "Pick the closest option for each enum field.",
  ].join(" ");

  for (const model of VISION_MODELS) {
    try {
      const res = await fetch(`${GEMINI_BASE}/${model}:generateContent`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          contents: [
            {
              role: "user",
              parts: [
                { text: prompt },
                {
                  inlineData: {
                    mimeType: primary.mimeType || "image/jpeg",
                    data: base64Data,
                  },
                },
              ],
            },
          ],
          generationConfig: {
            responseMimeType: "application/json",
            responseSchema: {
              type: "OBJECT",
              properties: {
                skinHex: { type: "STRING" },
                skinTone: {
                  type: "STRING",
                  enum: ["Fair", "Light", "Medium", "Olive", "Tan", "Deep"],
                },
                hairStyle: {
                  type: "STRING",
                  enum: ["Short", "Wavy", "Curly", "Straight", "Bun", "Braids", "Bald"],
                },
                hairColor: {
                  type: "STRING",
                  enum: ["Black", "Dark brown", "Brown", "Auburn", "Blonde", "Grey"],
                },
                faceShape: {
                  type: "STRING",
                  enum: ["Oval", "Round", "Heart", "Square", "Long"],
                },
                eyeShape: {
                  type: "STRING",
                  enum: ["Almond", "Round", "Hooded", "Upturned"],
                },
                eyeColor: {
                  type: "STRING",
                  enum: ["Brown", "Dark brown", "Hazel", "Green", "Blue", "Grey"],
                },
                gender: {
                  type: "STRING",
                  enum: ["Female", "Male", "Androgynous"],
                },
              },
              required: ["skinHex", "skinTone", "hairStyle", "hairColor", "gender"],
            },
          },
        }),
      });

      if (!res.ok) continue;
      const json = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      const text = json.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!text) continue;
      const parsed = JSON.parse(text) as DetectedAppearanceTraits;
      if (parsed.skinHex && !/^#[0-9a-f]{6}$/i.test(parsed.skinHex)) {
        delete parsed.skinHex;
      }
      return parsed;
    } catch {
      // Try next Gemini model
    }
  }

  return null;
}

export type PolishAvatarInput = {
  snapshotBase64?: string | null;
  facePhotoBase64?: string | null;
  facePhotoMimeType?: string | null;
  style: "realistic" | "stylized";
  skinTone?: string | null;
  skinHex?: string | null;
  hairStyle?: string | null;
  hairColor?: string | null;
  bodyShape?: string | null;
  gender?: string | null;
  outfitDescriptions: string[];
};

export type PolishAvatarResult = {
  imageDataUrl: string | null;
  caption: string;
  usedStudioFallback?: boolean;
};

/**
 * Polishes a 3D try-on snapshot using Gemini image generation into a Korean-Reels-style
 * or editorial studio 3D twin render while strictly preserving the user's true skin tone,
 * facial likeness, hair, and chosen outfit.
 */
export async function polishAvatarWithGeminiImage(
  input: PolishAvatarInput,
): Promise<PolishAvatarResult> {
  const apiKey = process.env["GEMINI_API_KEY"]?.trim();
  if (!apiKey) {
    throw new Error("AI studio polishing is not configured right now.");
  }

  const parts: Array<{ text?: string; inlineData?: { mimeType: string; data: string } }> = [];

  const appearanceLine = [
    input.gender ? `Gender presentation: ${input.gender}` : null,
    input.skinTone ? `Skin tone: ${input.skinTone}` : null,
    input.skinHex ? `Exact skin hex: ${input.skinHex}` : null,
    input.hairStyle || input.hairColor
      ? `Hair: ${[input.hairColor, input.hairStyle].filter(Boolean).join(" ")}`
      : null,
    input.bodyShape ? `Body silhouette: ${input.bodyShape}` : null,
  ]
    .filter(Boolean)
    .join("; ");

  const outfitLine =
    input.outfitDescriptions.length > 0
      ? `Wearing this exact outfit: ${input.outfitDescriptions.join(", ")}.`
      : "Wearing chic minimalist cream loungewear.";

  const aestheticPrompt =
    input.style === "stylized"
      ? "Render a polished, glossy Korean-Reels-style 3D digital fashion character portrait (editorial soft studio lighting, smooth cinematic 3D CGI look like trending Korean fashion reels, refined proportions, soft rim glow, clean cream studio backdrop)."
      : "Render a realistic, studio-lit 3D digital fashion twin portrait (natural skin texture, crisp fabric drape, editorial full-body studio lighting, clean cream backdrop).";

  const instructions = [
    aestheticPrompt,
    "CRITICAL: Keep the person's exact ethnicity, skin tone, facial features, and hair from the reference photo/traits—never alter their skin tone or race.",
    appearanceLine ? `Subject details: ${appearanceLine}.` : "",
    outfitLine,
    "Full or three-quarter body fashion pose, clean editorial framing, no watermarks or text.",
  ]
    .filter(Boolean)
    .join(" ");

  parts.push({ text: instructions });

  if (input.facePhotoBase64) {
    parts.push({
      inlineData: {
        mimeType: input.facePhotoMimeType || "image/jpeg",
        data: stripDataPrefix(input.facePhotoBase64),
      },
    });
  }

  if (input.snapshotBase64) {
    parts.push({
      inlineData: {
        mimeType: "image/png",
        data: stripDataPrefix(input.snapshotBase64),
      },
    });
  }

  let lastError = "Could not polish the 3D look right now.";

  for (const model of IMAGE_MODELS) {
    try {
      const res = await fetch(`${GEMINI_BASE}/${model}:generateContent`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          contents: [{ role: "user", parts }],
          generationConfig: {
            responseModalities: ["TEXT", "IMAGE"],
          },
        }),
      });

      if (!res.ok) {
        const body = await res.text().catch(() => "");
        lastError = `AI polish returned ${res.status}: ${body.slice(0, 140)}`;
        continue;
      }

      const json = (await res.json()) as {
        candidates?: Array<{
          content?: {
            parts?: Array<{
              text?: string;
              inlineData?: { mimeType?: string; data?: string };
            }>;
          };
        }>;
      };

      const candidateParts = json.candidates?.[0]?.content?.parts ?? [];
      const imgPart = candidateParts.find((p) => p.inlineData?.data);
      if (imgPart?.inlineData?.data) {
        const mime = imgPart.inlineData.mimeType || "image/png";
        const caption =
          candidateParts.find((p) => p.text)?.text?.trim() ||
          (input.style === "stylized"
            ? "Korean Reels 3D Studio Polish"
            : "Editorial 3D Twin Polish");
        return {
          imageDataUrl: `data:${mime};base64,${imgPart.inlineData.data}`,
          caption,
          usedStudioFallback: false,
        };
      }
    } catch (err) {
      lastError = err instanceof Error ? err.message : lastError;
    }
  }

  // Fallback when Gemini image-gen quota is 0 (free tier): use Gemini 3.7 Flash text/vision
  // to craft a Korean Reels styling note while the client renders a studio-graded snapshot.
  for (const model of VISION_MODELS) {
    try {
      const res = await fetch(`${GEMINI_BASE}/${model}:generateContent`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          contents: [
            {
              role: "user",
              parts: [
                {
                  text: `Write a short, chic 1-sentence Korean fashion reel caption for a 3D try-on look. ${outfitLine} Style: ${input.style}.`,
                },
              ],
            },
          ],
        }),
      });
      if (!res.ok) continue;
      const json = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      const caption = json.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
      if (caption) {
        return {
          imageDataUrl: null,
          caption,
          usedStudioFallback: true,
        };
      }
    } catch {
      // Try next vision model
    }
  }

  throw new Error(lastError);
}
