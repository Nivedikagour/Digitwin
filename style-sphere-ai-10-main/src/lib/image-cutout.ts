import { removeGarmentBackground, resolveOnlineGarment } from "@/lib/bg-remover.functions";

export type CutoutProcessResult = {
  processedFile: File;
  originalFile: File;
  previewUrl: string;
  originalPreviewUrl: string;
  bgRemoved: boolean;
  fallback: boolean;
  provider: string;
  reason?: string;
};

export function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read image file"));
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      const idx = result.indexOf(",");
      resolve(idx !== -1 ? result.slice(idx + 1) : result);
    };
    reader.readAsDataURL(file);
  });
}

export function base64ToImageFile(base64: string, mimeType: string, originalName: string): File {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  const ext = mimeType.includes("png") ? "png" : mimeType.includes("webp") ? "webp" : "jpg";
  const baseName = originalName.replace(/\.[^.]+$/, "") || "garment";
  return new File([bytes], `${baseName}.${ext}`, { type: mimeType || "image/jpeg" });
}

export function base64PngToFile(pngBase64: string, originalName: string): File {
  return base64ToImageFile(
    pngBase64,
    "image/png",
    `${originalName.replace(/\.[^.]+$/, "")}-cutout`,
  );
}

export async function prepareFaceImageForUpload(file: File): Promise<File> {
  return prepareGarmentImageForUpload(file);
}

/**
 * Resizes and normalizes uploaded garment photos to a web-safe JPEG (<= 1280px)
 * so high-resolution phone photos don't exceed Vercel's 4.5MB serverless body limit
 * and non-JPEG formats always render reliably in browsers & Three.js.
 */
async function prepareGarmentImageForUpload(file: File): Promise<File> {
  if (typeof document === "undefined") return file;
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Could not decode image"));
      el.src = url;
    });
    const maxDim = 1280;
    const w = img.naturalWidth || 1;
    const h = img.naturalHeight || 1;
    const scale = Math.min(1, maxDim / Math.max(w, h));
    const targetW = Math.max(1, Math.round(w * scale));
    const targetH = Math.max(1, Math.round(h * scale));

    // Keep small standard PNG/JPEG/WebP files untouched unless oversized
    if (scale === 1 && file.size <= 1_400_000 && /^image\/(png|jpeg|webp)$/.test(file.type)) {
      return file;
    }

    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(img, 0, 0, targetW, targetH);

    const isPng = file.type === "image/png";
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, isPng ? "image/png" : "image/jpeg", 0.88),
    );
    if (!blob) return file;
    const baseName = file.name.replace(/\.[^.]+$/, "") || "garment";
    return new File([blob], `${baseName}.${isPng ? "png" : "jpg"}`, {
      type: blob.type,
    });
  } catch {
    return file;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function processGarmentCutout(file: File): Promise<CutoutProcessResult> {
  const normalizedFile = await prepareGarmentImageForUpload(file);
  const originalPreviewUrl = URL.createObjectURL(normalizedFile);
  try {
    const imageBase64 = await fileToBase64(normalizedFile);
    const result = await removeGarmentBackground({
      data: {
        imageBase64,
        mimeType: normalizedFile.type || "image/jpeg",
        fileName: normalizedFile.name,
      },
    });

    if (result.ok && result.pngBase64) {
      const processedFile = base64PngToFile(result.pngBase64, normalizedFile.name);
      const previewUrl = URL.createObjectURL(processedFile);
      return {
        processedFile,
        originalFile: normalizedFile,
        previewUrl,
        originalPreviewUrl,
        bgRemoved: true,
        fallback: false,
        provider: result.provider,
      };
    }

    return {
      processedFile: normalizedFile,
      originalFile: normalizedFile,
      previewUrl: originalPreviewUrl,
      originalPreviewUrl,
      bgRemoved: false,
      fallback: true,
      provider: result.provider,
      reason: result.ok ? undefined : result.reason,
    };
  } catch (error) {
    return {
      processedFile: normalizedFile,
      originalFile: normalizedFile,
      previewUrl: originalPreviewUrl,
      originalPreviewUrl,
      bgRemoved: false,
      fallback: true,
      provider: "api4ai",
      reason: error instanceof Error ? error.message : "Background removal failed",
    };
  }
}

export async function processRemoteGarmentCutout(
  imageUrl?: string,
  sourceUrl?: string,
  stripBg = true,
): Promise<{
  processedFile: File | null;
  previewUrl: string | null;
  resolvedImageUrl: string | null;
  bgRemoved: boolean;
  fallback: boolean;
  reason?: string;
}> {
  try {
    const result = await resolveOnlineGarment({
      data: {
        ...(imageUrl ? { imageUrl } : {}),
        ...(sourceUrl ? { sourceUrl } : {}),
        stripBg,
      },
    });
    if (result.ok && result.imageBase64) {
      const processedFile = base64ToImageFile(
        result.imageBase64,
        result.mimeType,
        result.bgRemoved ? "online-garment-cutout" : "online-garment",
      );
      return {
        processedFile,
        previewUrl: URL.createObjectURL(processedFile),
        resolvedImageUrl: result.resolvedImageUrl,
        bgRemoved: result.bgRemoved,
        fallback: !result.bgRemoved,
        reason: result.reason,
      };
    }
    return {
      processedFile: null,
      previewUrl: null,
      resolvedImageUrl: result.resolvedImageUrl,
      bgRemoved: false,
      fallback: true,
      reason: result.reason,
    };
  } catch (error) {
    return {
      processedFile: null,
      previewUrl: null,
      resolvedImageUrl: imageUrl ?? null,
      bgRemoved: false,
      fallback: true,
      reason: error instanceof Error ? error.message : "Could not fetch product image",
    };
  }
}
