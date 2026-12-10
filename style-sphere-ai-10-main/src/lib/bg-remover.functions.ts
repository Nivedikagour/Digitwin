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

async function fetchRemoteImage(url: string): Promise<{ bytes: Uint8Array; mimeType: string }> {
  const parsed = new URL(url);
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new Error("Only HTTP/HTTPS image URLs are supported.");
  }
  const response = await fetch(url);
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
