import { removeGarmentBackground } from "@/lib/bg-remover.functions";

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

export function base64PngToFile(pngBase64: string, originalName: string): File {
  const binary = atob(pngBase64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  const baseName = originalName.replace(/\.[^.]+$/, "") || "garment";
  return new File([bytes], `${baseName}-cutout.png`, { type: "image/png" });
}

export async function processGarmentCutout(file: File): Promise<CutoutProcessResult> {
  const originalPreviewUrl = URL.createObjectURL(file);
  try {
    const imageBase64 = await fileToBase64(file);
    const result = await removeGarmentBackground({
      data: {
        imageBase64,
        mimeType: file.type || "image/jpeg",
        fileName: file.name,
      },
    });

    if (result.ok && result.pngBase64) {
      const processedFile = base64PngToFile(result.pngBase64, file.name);
      const previewUrl = URL.createObjectURL(processedFile);
      return {
        processedFile,
        originalFile: file,
        previewUrl,
        originalPreviewUrl,
        bgRemoved: true,
        fallback: false,
        provider: result.provider,
      };
    }

    return {
      processedFile: file,
      originalFile: file,
      previewUrl: originalPreviewUrl,
      originalPreviewUrl,
      bgRemoved: false,
      fallback: true,
      provider: result.provider,
      reason: result.ok ? undefined : result.reason,
    };
  } catch (error) {
    return {
      processedFile: file,
      originalFile: file,
      previewUrl: originalPreviewUrl,
      originalPreviewUrl,
      bgRemoved: false,
      fallback: true,
      provider: "api4ai",
      reason: error instanceof Error ? error.message : "Background removal failed",
    };
  }
}

export async function processRemoteGarmentCutout(imageUrl: string): Promise<{
  processedFile: File | null;
  previewUrl: string | null;
  bgRemoved: boolean;
  fallback: boolean;
  reason?: string;
}> {
  try {
    const result = await removeGarmentBackground({
      data: { imageUrl },
    });
    if (result.ok && result.pngBase64) {
      const processedFile = base64PngToFile(result.pngBase64, "online-garment");
      return {
        processedFile,
        previewUrl: URL.createObjectURL(processedFile),
        bgRemoved: true,
        fallback: false,
      };
    }
    return {
      processedFile: null,
      previewUrl: null,
      bgRemoved: false,
      fallback: true,
      reason: result.ok ? undefined : result.reason,
    };
  } catch (error) {
    return {
      processedFile: null,
      previewUrl: null,
      bgRemoved: false,
      fallback: true,
      reason: error instanceof Error ? error.message : "Background removal failed",
    };
  }
}
