import { t as createSsrRpc } from "./createSsrRpc-CYMrOxm6.mjs";
import { i as createServerFn } from "./server-3N6MPjjx.mjs";
import { a as stringType, i as objectType } from "../_libs/zod.mjs";
import { t as requireSupabaseAuth } from "./auth-middleware-DWWb8NtB.mjs";
// node_modules/.nitro/vite/services/ssr/assets/image-cutout-ll2g3z-K.js
var bgRemovalInputSchema = objectType({
	imageBase64: stringType().min(1).max(2e7).optional(),
	mimeType: stringType().trim().max(100).optional(),
	fileName: stringType().trim().max(200).optional(),
	imageUrl: stringType().url().max(2e3).optional()
}).refine((val) => Boolean(val.imageBase64 || val.imageUrl), { message: "Provide either imageBase64 or imageUrl." });
var removeGarmentBackground = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator((input) => bgRemovalInputSchema.parse(input)).handler(createSsrRpc("5c168b2de97d5dc86069f823fbda3693dcbe7288a78cb543abfb67b4de5f86a0"));
function fileToBase64(file) {
	return new Promise((resolve, reject) => {
		const reader = new FileReader();
		reader.onerror = () => reject(/* @__PURE__ */ new Error("Could not read image file"));
		reader.onload = () => {
			const result = typeof reader.result === "string" ? reader.result : "";
			const idx = result.indexOf(",");
			resolve(idx !== -1 ? result.slice(idx + 1) : result);
		};
		reader.readAsDataURL(file);
	});
}
function base64PngToFile(pngBase64, originalName) {
	const binary = atob(pngBase64);
	const bytes = new Uint8Array(binary.length);
	for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
	const baseName = originalName.replace(/\.[^.]+$/, "") || "garment";
	return new File([bytes], `${baseName}-cutout.png`, { type: "image/png" });
}
async function processGarmentCutout(file) {
	const originalPreviewUrl = URL.createObjectURL(file);
	try {
		const result = await removeGarmentBackground({ data: {
			imageBase64: await fileToBase64(file),
			mimeType: file.type || "image/jpeg",
			fileName: file.name
		} });
		if (result.ok && result.pngBase64) {
			const processedFile = base64PngToFile(result.pngBase64, file.name);
			return {
				processedFile,
				originalFile: file,
				previewUrl: URL.createObjectURL(processedFile),
				originalPreviewUrl,
				bgRemoved: true,
				fallback: false,
				provider: result.provider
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
			reason: result.ok ? void 0 : result.reason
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
			reason: error instanceof Error ? error.message : "Background removal failed"
		};
	}
}
async function processRemoteGarmentCutout(imageUrl) {
	try {
		const result = await removeGarmentBackground({ data: { imageUrl } });
		if (result.ok && result.pngBase64) {
			const processedFile = base64PngToFile(result.pngBase64, "online-garment");
			return {
				processedFile,
				previewUrl: URL.createObjectURL(processedFile),
				bgRemoved: true,
				fallback: false
			};
		}
		return {
			processedFile: null,
			previewUrl: null,
			bgRemoved: false,
			fallback: true,
			reason: result.ok ? void 0 : result.reason
		};
	} catch (error) {
		return {
			processedFile: null,
			previewUrl: null,
			bgRemoved: false,
			fallback: true,
			reason: error instanceof Error ? error.message : "Background removal failed"
		};
	}
}
export { processGarmentCutout as n, processRemoteGarmentCutout as r, fileToBase64 as t };
