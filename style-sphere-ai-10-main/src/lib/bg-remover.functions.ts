import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { stripGarmentBackground, type BgRemovalResult } from "@/server/bg-remover";

const MAX_IMAGE_BYTES = 12 * 1024 * 1024;

const bgRemovalInputSchema = z
  .object({
    imageBase64: z.string().min(1).max(20_000_000).optional(),
    mimeType: z.string().trim().max(100).optional(),
    fileName: z.string().trim().max(200).optional(),
    imageUrl: z.string().url().max(2000).optional(),
  })
  .refine((val) => Boolean(val.imageBase64 || val.imageUrl), {
    message: "Provide either imageBase64 or imageUrl.",
  });

function decodeBase64Payload(raw: string): Uint8Array {
  const commaIdx = raw.indexOf(",");
  const cleaned = raw.startsWith("data:") && commaIdx !== -1 ? raw.slice(commaIdx + 1) : raw;
  return new Uint8Array(Buffer.from(cleaned, "base64"));
}

async function fetchRemoteImage(
  url: string,
  referer?: string,
): Promise<{ bytes: Uint8Array; mimeType: string }> {
  const parsed = new URL(url);
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new Error("Only HTTP/HTTPS image URLs are supported.");
  }
  const headers: Record<string, string> = {
    "User-Agent":
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
    Accept: "image/avif,image/webp,image/apng,image/*,*/*;q=0.8",
  };
  if (referer) {
    try {
      headers["Referer"] = new URL(referer).origin + "/";
    } catch {
      // ignore invalid referer
    }
  }
  const response = await fetch(url, { headers, redirect: "follow" });
  if (!response.ok) {
    throw new Error(`Could not fetch remote image (${response.status})`);
  }
  const mimeType = response.headers.get("content-type")?.split(";")[0]?.trim() || "image/jpeg";
  if (!mimeType.startsWith("image/")) {
    throw new Error("Remote URL did not return an image.");
  }
  const buffer = await response.arrayBuffer();
  if (buffer.byteLength > MAX_IMAGE_BYTES) {
    throw new Error("Remote image exceeds the 12 MB size limit.");
  }
  return { bytes: new Uint8Array(buffer), mimeType };
}

function extractProductImageFromHtml(html: string, baseUrl: string): string | null {
  const patterns = [
    /<meta[^>]+property=["']og:image(?::secure_url)?["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image(?::secure_url)?["']/i,
    /<meta[^>]+name=["']twitter:image(?::src)?["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+name=["']twitter:image(?::src)?["']/i,
    /<link[^>]+rel=["']image_src["'][^>]+href=["']([^"']+)["']/i,
    /"hiRes"\s*:\s*"(https?:\/\/[^"]+)"/i,
    /"large"\s*:\s*"(https?:\/\/[^"]+)"/i,
    /"image"\s*:\s*"(https?:\/\/[^"]+)"/i,
    /"image"\s*:\s*\[\s*"(https?:\/\/[^"]+)"/i,
  ];
  for (const re of patterns) {
    const match = html.match(re);
    const raw = match?.[1]?.trim();
    if (raw) {
      try {
        const normalized = raw.startsWith("//") ? `https:${raw}` : raw;
        return new URL(normalized.replace(/&amp;/g, "&"), baseUrl).toString();
      } catch {
        // try next
      }
    }
  }
  return null;
}

const resolveOnlineInputSchema = z
  .object({
    sourceUrl: z.string().url().max(2000).optional(),
    imageUrl: z.string().url().max(2000).optional(),
    stripBg: z.boolean().default(true),
  })
  .refine((val) => Boolean(val.sourceUrl || val.imageUrl), {
    message: "Provide a product link or image URL.",
  });

export type ResolveOnlineGarmentResult = {
  ok: boolean;
  resolvedImageUrl: string | null;
  imageBase64: string | null;
  mimeType: string;
  bgRemoved: boolean;
  reason?: string;
};

export const resolveOnlineGarment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => resolveOnlineInputSchema.parse(input))
  .handler(async ({ data }): Promise<ResolveOnlineGarmentResult> => {
    try {
      let targetImageUrl = data.imageUrl?.trim() || null;

      if (!targetImageUrl && data.sourceUrl) {
        const pageRes = await fetch(data.sourceUrl, {
          headers: {
            "User-Agent":
              "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
            Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
          },
          redirect: "follow",
        });
        if (pageRes.ok) {
          const contentType = pageRes.headers.get("content-type") || "";
          if (contentType.startsWith("image/")) {
            targetImageUrl = data.sourceUrl;
          } else {
            const html = await pageRes.text();
            targetImageUrl = extractProductImageFromHtml(html, data.sourceUrl);
          }
        }
      }

      if (!targetImageUrl) {
        return {
          ok: false,
          resolvedImageUrl: null,
          imageBase64: null,
          mimeType: "image/jpeg",
          bgRemoved: false,
          reason:
            "Could not detect a product image from that link — paste the image URL or upload a screenshot.",
        };
      }

      try {
        const fetched = await fetchRemoteImage(targetImageUrl, data.sourceUrl);
        if (data.stripBg) {
          const stripped = await stripGarmentBackground({
            imageBytes: fetched.bytes,
            mimeType: fetched.mimeType,
            fileName: "online-garment",
          });
          if (stripped.ok && stripped.pngBase64) {
            return {
              ok: true,
              resolvedImageUrl: targetImageUrl,
              imageBase64: stripped.pngBase64,
              mimeType: "image/png",
              bgRemoved: true,
            };
          }
        }

        return {
          ok: true,
          resolvedImageUrl: targetImageUrl,
          imageBase64: Buffer.from(fetched.bytes).toString("base64"),
          mimeType: fetched.mimeType,
          bgRemoved: false,
        };
      } catch {
        // Store blocked server-side fetch; return resolved image URL so browser <img> can still show it
        return {
          ok: true,
          resolvedImageUrl: targetImageUrl,
          imageBase64: null,
          mimeType: "image/jpeg",
          bgRemoved: false,
        };
      }
    } catch (error) {
      return {
        ok: false,
        resolvedImageUrl: data.imageUrl?.trim() || null,
        imageBase64: null,
        mimeType: "image/jpeg",
        bgRemoved: false,
        reason: error instanceof Error ? error.message : "Could not fetch product image",
      };
    }
  });

export const removeGarmentBackground = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => bgRemovalInputSchema.parse(input))
  .handler(async ({ data }): Promise<BgRemovalResult> => {
    try {
      let bytes: Uint8Array;
      let mimeType = data.mimeType || "image/jpeg";

      if (data.imageBase64) {
        bytes = decodeBase64Payload(data.imageBase64);
      } else if (data.imageUrl) {
        const fetched = await fetchRemoteImage(data.imageUrl);
        bytes = fetched.bytes;
        mimeType = fetched.mimeType;
      } else {
        throw new Error("No image data supplied.");
      }

      if (bytes.byteLength === 0 || bytes.byteLength > MAX_IMAGE_BYTES) {
        return {
          ok: false,
          provider: "api4ai",
          pngBase64: null,
          fallback: true,
          reason: "Image is empty or exceeds 12 MB.",
        };
      }

      return await stripGarmentBackground({
        imageBytes: bytes,
        mimeType,
        fileName: data.fileName,
      });
    } catch (error) {
      return {
        ok: false,
        provider: "api4ai",
        pngBase64: null,
        fallback: true,
        reason: error instanceof Error ? error.message : "Could not process image",
      };
    }
  });
