import { t as createServerRpc } from "./createServerRpc-D1WeggDt.mjs";
import { a as stringType, i as objectType } from "../_libs/zod.mjs";
import { i as createServerFn } from "./server-3N6MPjjx.mjs";
import { t as requireSupabaseAuth } from "./auth-middleware-DWWb8NtB.mjs";
// node_modules/.nitro/vite/services/ssr/assets/bg-remover.functions-DzQFCylr.js
var DEFAULT_API4AI_URL = "https://api4ai.cloud/img-bg-removal/v1/results";
var DEFAULT_RAPIDAPI_URL = "https://background-removal4.p.rapidapi.com/v1/results";
var DEFAULT_REMOVEBG_URL = "https://api.remove.bg/v1.0/removebg";
var DEFAULT_PHOTOROOM_URL = "https://sdk.photoroom.com/v1/segment";
function stripDataUrlPrefix(value) {
	const commaIdx = value.indexOf(",");
	if (value.startsWith("data:") && commaIdx !== -1) return value.slice(commaIdx + 1);
	return value;
}
function toBlobPart(bytes) {
	const copy = new Uint8Array(bytes.byteLength);
	copy.set(bytes);
	return copy.buffer;
}
async function callApi4Ai(endpoint, headers, input) {
	const form = new FormData();
	const blob = new Blob([toBlobPart(input.imageBytes)], { type: input.mimeType || "image/jpeg" });
	form.append("image", blob, input.fileName || "garment.jpg");
	const response = await fetch(endpoint, {
		method: "POST",
		headers,
		body: form
	});
	if (!response.ok) {
		const body = await response.text().catch(() => "");
		throw new Error(`API4AI returned ${response.status}: ${body.slice(0, 200)}`);
	}
	const firstResult = (await response.json()).results?.[0];
	if (firstResult?.status?.code !== "success") throw new Error(firstResult?.status?.message || "API4AI background removal did not succeed");
	const entity = firstResult.entities?.find((e) => typeof e.image === "string" && e.image.length > 0);
	if (!entity?.image) throw new Error("API4AI response did not contain a foreground image");
	return stripDataUrlPrefix(entity.image);
}
var ADAPTERS = {
	api4ai: {
		name: "api4ai",
		async removeBackground(input, apiKey) {
			return callApi4Ai(process.env["BG_REMOVER_API_URL"]?.trim() || DEFAULT_API4AI_URL, { "X-API-KEY": apiKey }, input);
		}
	},
	"api4ai-rapidapi": {
		name: "api4ai-rapidapi",
		async removeBackground(input, apiKey) {
			const endpoint = process.env["BG_REMOVER_API_URL"]?.trim() || DEFAULT_RAPIDAPI_URL;
			return callApi4Ai(endpoint, {
				"X-RapidAPI-Key": apiKey,
				"X-RapidAPI-Host": new URL(endpoint).host
			}, input);
		}
	},
	removebg: {
		name: "removebg",
		async removeBackground(input, apiKey) {
			const endpoint = process.env["BG_REMOVER_API_URL"]?.trim() || DEFAULT_REMOVEBG_URL;
			const form = new FormData();
			form.append("image_file", new Blob([toBlobPart(input.imageBytes)], { type: input.mimeType }), input.fileName || "garment.jpg");
			form.append("size", "auto");
			form.append("format", "png");
			const response = await fetch(endpoint, {
				method: "POST",
				headers: { "X-Api-Key": apiKey },
				body: form
			});
			if (!response.ok) {
				const body = await response.text().catch(() => "");
				throw new Error(`Remove.bg returned ${response.status}: ${body.slice(0, 200)}`);
			}
			const buffer = await response.arrayBuffer();
			return Buffer.from(buffer).toString("base64");
		}
	},
	photoroom: {
		name: "photoroom",
		async removeBackground(input, apiKey) {
			const endpoint = process.env["BG_REMOVER_API_URL"]?.trim() || DEFAULT_PHOTOROOM_URL;
			const form = new FormData();
			form.append("image_file", new Blob([toBlobPart(input.imageBytes)], { type: input.mimeType }), input.fileName || "garment.jpg");
			const response = await fetch(endpoint, {
				method: "POST",
				headers: { "x-api-key": apiKey },
				body: form
			});
			if (!response.ok) {
				const body = await response.text().catch(() => "");
				throw new Error(`Photoroom returned ${response.status}: ${body.slice(0, 200)}`);
			}
			const buffer = await response.arrayBuffer();
			return Buffer.from(buffer).toString("base64");
		}
	}
};
function resolveBgRemoverProvider() {
	const raw = (process.env["BG_REMOVER_PROVIDER"] || "api4ai").trim().toLowerCase();
	if (raw in ADAPTERS) return raw;
	return "api4ai";
}
function resolveBgRemoverApiKey() {
	return process.env["BG_REMOVER_API_KEY"]?.trim() || process.env["API4AI_API_KEY"]?.trim() || "";
}
/**
* Strips the background from an uploaded garment image and returns a base64-encoded PNG.
* Falls back gracefully when the API key is missing or the upstream provider errors.
*/
async function stripGarmentBackground(input) {
	const provider = resolveBgRemoverProvider();
	const apiKey = resolveBgRemoverApiKey();
	if (!apiKey) return {
		ok: false,
		provider,
		pngBase64: null,
		fallback: true,
		reason: "BG_REMOVER_API_KEY is not configured; using original garment image."
	};
	try {
		return {
			ok: true,
			provider,
			pngBase64: await ADAPTERS[provider].removeBackground(input, apiKey),
			fallback: false
		};
	} catch (error) {
		const message = error instanceof Error ? error.message : "Unknown background removal failure";
		console.warn(`[bg-remover:${provider}] Falling back to original image: ${message}`);
		return {
			ok: false,
			provider,
			pngBase64: null,
			fallback: true,
			reason: message
		};
	}
}
var MAX_IMAGE_BYTES = 0xc00000;
var bgRemovalInputSchema = objectType({
	imageBase64: stringType().min(1).max(2e7).optional(),
	mimeType: stringType().trim().max(100).optional(),
	fileName: stringType().trim().max(200).optional(),
	imageUrl: stringType().url().max(2e3).optional()
}).refine((val) => Boolean(val.imageBase64 || val.imageUrl), { message: "Provide either imageBase64 or imageUrl." });
function decodeBase64Payload(raw) {
	const commaIdx = raw.indexOf(",");
	const cleaned = raw.startsWith("data:") && commaIdx !== -1 ? raw.slice(commaIdx + 1) : raw;
	return new Uint8Array(Buffer.from(cleaned, "base64"));
}
async function fetchRemoteImage(url) {
	const parsed = new URL(url);
	if (parsed.protocol !== "https:" && parsed.protocol !== "http:") throw new Error("Only HTTP/HTTPS image URLs are supported.");
	const response = await fetch(url);
	if (!response.ok) throw new Error(`Could not fetch remote image (${response.status})`);
	const mimeType = response.headers.get("content-type")?.split(";")[0]?.trim() || "image/jpeg";
	if (!mimeType.startsWith("image/")) throw new Error("Remote URL did not return an image.");
	const buffer = await response.arrayBuffer();
	if (buffer.byteLength > MAX_IMAGE_BYTES) throw new Error("Remote image exceeds the 12 MB size limit.");
	return {
		bytes: new Uint8Array(buffer),
		mimeType
	};
}
var removeGarmentBackground_createServerFn_handler = createServerRpc({
	id: "5c168b2de97d5dc86069f823fbda3693dcbe7288a78cb543abfb67b4de5f86a0",
	name: "removeGarmentBackground",
	filename: "src/lib/bg-remover.functions.ts"
}, (opts) => removeGarmentBackground.__executeServer(opts));
var removeGarmentBackground = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator((input) => bgRemovalInputSchema.parse(input)).handler(removeGarmentBackground_createServerFn_handler, async ({ data }) => {
	try {
		let bytes;
		let mimeType = data.mimeType || "image/jpeg";
		if (data.imageBase64) bytes = decodeBase64Payload(data.imageBase64);
		else if (data.imageUrl) {
			const fetched = await fetchRemoteImage(data.imageUrl);
			bytes = fetched.bytes;
			mimeType = fetched.mimeType;
		} else throw new Error("No image data supplied.");
		if (bytes.byteLength === 0 || bytes.byteLength > MAX_IMAGE_BYTES) return {
			ok: false,
			provider: "api4ai",
			pngBase64: null,
			fallback: true,
			reason: "Image is empty or exceeds 12 MB."
		};
		return await stripGarmentBackground({
			imageBytes: bytes,
			mimeType,
			fileName: data.fileName
		});
	} catch (error) {
		return {
			ok: false,
			provider: "api4ai",
			pngBase64: null,
			fallback: true,
			reason: error instanceof Error ? error.message : "Could not process image"
		};
	}
});
export { removeGarmentBackground_createServerFn_handler };
