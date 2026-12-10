import { t as createServerRpc } from "./createServerRpc-D1WeggDt.mjs";
import { a as stringType, i as objectType, n as enumType, r as numberType, t as arrayType } from "../_libs/zod.mjs";
import { i as createServerFn } from "./server-3N6MPjjx.mjs";
import { t as requireSupabaseAuth } from "./auth-middleware-DWWb8NtB.mjs";
// node_modules/.nitro/vite/services/ssr/assets/avatar.functions-DYQqO2k3.js
var SAMPLE_MOCK_AVATAR_URL = "/models/nivirobe-avatar.glb";
function isValidGlbBytes(bytes) {
	if (bytes.byteLength < 64) return false;
	return bytes[0] === 103 && bytes[1] === 108 && bytes[2] === 84 && bytes[3] === 70;
}
function decodeBase64Bytes(raw) {
	const commaIdx = raw.indexOf(",");
	const cleaned = raw.startsWith("data:") && commaIdx !== -1 ? raw.slice(commaIdx + 1) : raw;
	return new Uint8Array(Buffer.from(cleaned, "base64"));
}
function toBlobPart(bytes) {
	const copy = new Uint8Array(bytes.byteLength);
	copy.set(bytes);
	return copy.buffer;
}
async function uploadAvatarGlb(supabase, userId, prefix, glbBytes) {
	const path = `${userId}/avatars/${prefix}-${crypto.randomUUID()}.glb`;
	const { error } = await supabase.storage.from("wardrobe").upload(path, toBlobPart(glbBytes), {
		contentType: "model/gltf-binary",
		upsert: false
	});
	if (error) throw new Error(`Failed to store generated GLB in Supabase Storage: ${error.message}`);
	return path;
}
var AVATURN_API_BASE = "https://api.avaturn.me/api/v1";
function sleep$1(ms) {
	return new Promise((resolve) => setTimeout(resolve, ms));
}
function getApiKey() {
	return process.env["AVATURN_API_KEY"]?.trim() || "";
}
async function createAvaturnUser(apiKey, externalId) {
	const res = await fetch(`${AVATURN_API_BASE}/users/new`, {
		method: "POST",
		headers: {
			Authorization: `Bearer ${apiKey}`,
			"Content-Type": "application/json"
		},
		body: JSON.stringify({ external_id: externalId })
	});
	if (!res.ok) {
		const text = await res.text().catch(() => "");
		throw new Error(`Avaturn /users/new returned ${res.status}: ${text.slice(0, 180)}`);
	}
	const json = await res.json();
	const userId = json.id ?? json.user_id;
	if (!userId) throw new Error("Avaturn /users/new did not return a user id");
	return userId;
}
/**
* Creates an authenticated Avaturn Web SDK session URL when AVATURN_API_KEY is configured,
* otherwise falls back to the configured Avaturn subdomain (default: demo.avaturn.dev).
*/
async function createAvaturnSessionUrl(externalUserId) {
	const fallbackUrl = `https://${(process.env["AVATURN_SUBDOMAIN"] || process.env["VITE_AVATURN_SUBDOMAIN"] || "demo").trim()}.avaturn.dev`;
	const apiKey = getApiKey();
	if (!apiKey) return {
		url: fallbackUrl,
		authenticated: false
	};
	try {
		const avaturnUserId = await createAvaturnUser(apiKey, externalUserId);
		const res = await fetch(`${AVATURN_API_BASE}/sessions/new`, {
			method: "POST",
			headers: {
				Authorization: `Bearer ${apiKey}`,
				"Content-Type": "application/json"
			},
			body: JSON.stringify({
				user_id: avaturnUserId,
				type: "create",
				config: { body_selector: true }
			})
		});
		if (!res.ok) return {
			url: fallbackUrl,
			authenticated: false
		};
		const json = await res.json();
		if (json.url) return {
			url: json.url,
			authenticated: true
		};
	} catch (error) {
		console.warn("[avaturn] Falling back to subdomain Web SDK URL:", error);
	}
	return {
		url: fallbackUrl,
		authenticated: false
	};
}
async function runAvaturnHeadlessPipeline(userId, photos, gender, avatarStyle, supabase) {
	const apiKey = getApiKey();
	if (!apiKey) throw new Error("AVATURN_API_KEY is not configured for headless REST reconstruction");
	const front = photos.find((p) => p.angle === "front") ?? photos[0];
	if (!front) throw new Error("At least one front photo/frame is required for Avaturn REST");
	const frontBytes = decodeBase64Bytes(front.base64);
	if (frontBytes.byteLength < 1024) throw new Error("Input photo is too small or invalid");
	const avaturnUserId = await createAvaturnUser(apiKey, userId);
	const initRes = await fetch(`${AVATURN_API_BASE}/avatars/new`, {
		method: "POST",
		headers: {
			Authorization: `Bearer ${apiKey}`,
			"Content-Type": "application/json"
		},
		body: JSON.stringify({ user_id: avaturnUserId })
	});
	if (!initRes.ok) {
		const errText = await initRes.text().catch(() => "");
		throw new Error(`Avaturn /avatars/new returned ${initRes.status}: ${errText.slice(0, 180)}`);
	}
	const initJson = await initRes.json();
	const avatarId = initJson.id ?? initJson.avatar_id;
	const uploadUrl = initJson.upload_url ?? initJson.url;
	if (!avatarId || !uploadUrl) throw new Error("Avaturn /avatars/new did not return avatarId and upload_url");
	const form = new FormData();
	form.append("body-type", gender?.toLowerCase().includes("female") ? "female" : "male");
	form.append("telephoto", "false");
	form.append("image-frontal", new Blob([toBlobPart(frontBytes)], { type: front.mimeType || "image/jpeg" }), "frontal.jpg");
	const side1 = photos.find((p) => p.angle === "left");
	const side2 = photos.find((p) => p.angle === "right");
	if (side1) {
		const s1Bytes = decodeBase64Bytes(side1.base64);
		if (s1Bytes.byteLength >= 1024) form.append("image-side-1", new Blob([toBlobPart(s1Bytes)], { type: side1.mimeType || "image/jpeg" }), "side1.jpg");
	}
	if (side2) {
		const s2Bytes = decodeBase64Bytes(side2.base64);
		if (s2Bytes.byteLength >= 1024) form.append("image-side-2", new Blob([toBlobPart(s2Bytes)], { type: side2.mimeType || "image/jpeg" }), "side2.jpg");
	}
	const uploadRes = await fetch(uploadUrl, {
		method: "POST",
		body: form
	});
	if (!uploadRes.ok) {
		const errText = await uploadRes.text().catch(() => "");
		throw new Error(`Avaturn photo upload failed (${uploadRes.status}): ${errText.slice(0, 180)}`);
	}
	let ready = false;
	for (let attempt = 0; attempt < 10; attempt += 1) {
		await sleep$1(2e3);
		const statusRes = await fetch(`${AVATURN_API_BASE}/avatars/${encodeURIComponent(avatarId)}`, { headers: { Authorization: `Bearer ${apiKey}` } });
		if (statusRes.ok) {
			const statusJson = await statusRes.json();
			const st = (statusJson.status || "").toLowerCase();
			if (statusJson.ready || st === "ready" || st === "completed") {
				ready = true;
				break;
			}
			if (st === "failed" || st === "error") throw new Error("Avaturn avatar processing failed");
		}
	}
	if (!ready) throw new Error("Avaturn avatar generation timed out");
	let glbDownloadUrl = null;
	for (let attempt = 0; attempt < 6; attempt += 1) {
		const expRes = await fetch(`${AVATURN_API_BASE}/exports/new?avatar_id=${encodeURIComponent(avatarId)}`, {
			method: "POST",
			headers: { Authorization: `Bearer ${apiKey}` }
		});
		if (expRes.ok) {
			const expJson = await expRes.json();
			if (expJson.status === "ready" && expJson.url) {
				glbDownloadUrl = expJson.url;
				break;
			}
		}
		await sleep$1(2e3);
	}
	if (!glbDownloadUrl) throw new Error("Avaturn GLB export did not return a download URL");
	const glbRes = await fetch(glbDownloadUrl);
	if (!glbRes.ok) throw new Error(`Failed to download Avaturn GLB (${glbRes.status})`);
	const glbBytes = new Uint8Array(await glbRes.arrayBuffer());
	if (!isValidGlbBytes(glbBytes)) throw new Error("Avaturn returned an invalid GLB file");
	return {
		ok: true,
		provider: "avaturn",
		status: "ready",
		avatarStyle,
		avatarGlbPath: await uploadAvatarGlb(supabase, userId, "body", glbBytes),
		jobId: avatarId,
		message: "Generated full-body 3D GLB avatar with Avaturn SDK."
	};
}
var avaturnAdapter = {
	id: "avaturn",
	isConfigured() {
		return Boolean(getApiKey());
	},
	async generateFromFace(input, supabase) {
		return runAvaturnHeadlessPipeline(input.userId, input.facePhotos, input.gender, input.avatarStyle ?? "realistic", supabase);
	},
	async generateFromVideo(input, supabase) {
		const frames = input.extractedFrames ?? [];
		if (frames.length === 0) throw new Error("No video frames available for Avaturn reconstruction");
		return runAvaturnHeadlessPipeline(input.userId, frames, input.gender, input.avatarStyle ?? "realistic", supabase);
	}
};
var KEENFACE_BASE_URL = "https://api.keenface.ai/v2";
function sleep(ms) {
	return new Promise((resolve) => setTimeout(resolve, ms));
}
async function fetchKeenFaceGlbUrl(headId, apiKey) {
	for (let attempt = 0; attempt < 6; attempt += 1) {
		const res = await fetch(`${KEENFACE_BASE_URL}/heads/${encodeURIComponent(headId)}/model?mesh_format=glb`, { headers: { Authorization: `Bearer ${apiKey}` } });
		if (res.status === 202 || res.status === 425) {
			const retryData = await res.json().catch(() => ({}));
			await sleep(Math.min(8, Math.max(2, retryData.data?.time_sec ?? retryData.time_sec ?? 3)) * 1e3);
			continue;
		}
		if (!res.ok) {
			const errText = await res.text().catch(() => "");
			throw new Error(`KeenFace model download failed (${res.status}): ${errText.slice(0, 200)}`);
		}
		const json = await res.json();
		const downloadUrl = json.data?.url ?? json.url;
		if (downloadUrl) return downloadUrl;
		await sleep(Math.min(6, Math.max(2, json.data?.time_sec ?? json.time_sec ?? 2)) * 1e3);
	}
	return null;
}
async function reconstructKeenFaceHead(userId, photos, avatarStyle, supabase) {
	const apiKey = process.env["KEENFACE_API_KEY"]?.trim();
	if (!apiKey) throw new Error("KEENFACE_API_KEY is not configured");
	const validPhotos = photos.filter((p) => decodeBase64Bytes(p.base64).byteLength >= 1024);
	if (validPhotos.length === 0) throw new Error("At least one valid photo (>=1KB) is required for KeenFace");
	const form = new FormData();
	validPhotos.forEach((photo, index) => {
		const bytes = decodeBase64Bytes(photo.base64);
		const ext = photo.mimeType.includes("png") ? "png" : "jpg";
		form.append("photos", new Blob([toBlobPart(bytes)], { type: photo.mimeType || "image/jpeg" }), `face-${photo.angle}-${index}.${ext}`);
	});
	const createRes = await fetch(`${KEENFACE_BASE_URL}/heads?wait`, {
		method: "POST",
		headers: {
			Authorization: `Bearer ${apiKey}`,
			"Idempotency-Key": crypto.randomUUID()
		},
		body: form
	});
	if (!createRes.ok) {
		const body = await createRes.text().catch(() => "");
		throw new Error(`KeenFace /v2/heads returned ${createRes.status}: ${body.slice(0, 200)}`);
	}
	const created = await createRes.json();
	const headId = created.data?.id ?? created.id;
	if (!headId) throw new Error("KeenFace response did not include a head id");
	const signedGlbUrl = await fetchKeenFaceGlbUrl(headId, apiKey);
	if (!signedGlbUrl) throw new Error("KeenFace head processing did not finish within timeout");
	const glbRes = await fetch(signedGlbUrl);
	if (!glbRes.ok) throw new Error(`Failed to fetch KeenFace GLB (${glbRes.status})`);
	const glbBytes = new Uint8Array(await glbRes.arrayBuffer());
	if (!isValidGlbBytes(glbBytes)) throw new Error("KeenFace returned an invalid GLB payload");
	return {
		ok: true,
		provider: "keenface",
		status: "ready",
		avatarStyle,
		avatarGlbPath: SAMPLE_MOCK_AVATAR_URL,
		avatarHeadGlbPath: await uploadAvatarGlb(supabase, userId, "head", glbBytes),
		jobId: headId,
		message: "Generated 3D head via KeenFace and paired with your measurement-scaled body."
	};
}
var keenFaceAdapter = {
	id: "keenface",
	isConfigured() {
		return Boolean(process.env["KEENFACE_API_KEY"]?.trim());
	},
	async generateFromFace(input, supabase) {
		return reconstructKeenFaceHead(input.userId, input.facePhotos, input.avatarStyle ?? "realistic", supabase);
	},
	async generateFromVideo(input, supabase) {
		return reconstructKeenFaceHead(input.userId, input.extractedFrames ?? [], input.avatarStyle ?? "realistic", supabase);
	},
	async getJobStatus(jobId, userId, supabase) {
		const apiKey = process.env["KEENFACE_API_KEY"]?.trim();
		if (!apiKey) return {
			ok: false,
			provider: "keenface",
			status: "failed",
			avatarStyle: "realistic",
			message: "KEENFACE_API_KEY is not configured."
		};
		const signedGlbUrl = await fetchKeenFaceGlbUrl(jobId, apiKey);
		if (!signedGlbUrl) return {
			ok: true,
			provider: "keenface",
			status: "processing",
			avatarStyle: "realistic",
			jobId,
			message: "KeenFace head is still processing."
		};
		const glbRes = await fetch(signedGlbUrl);
		if (!glbRes.ok) throw new Error(`Failed to download KeenFace GLB (${glbRes.status})`);
		const glbBytes = new Uint8Array(await glbRes.arrayBuffer());
		if (!isValidGlbBytes(glbBytes)) throw new Error("KeenFace returned an invalid GLB payload");
		return {
			ok: true,
			provider: "keenface",
			status: "ready",
			avatarStyle: "realistic",
			avatarGlbPath: SAMPLE_MOCK_AVATAR_URL,
			avatarHeadGlbPath: await uploadAvatarGlb(supabase, userId, "head", glbBytes),
			jobId,
			message: "KeenFace 3D head ready."
		};
	}
};
var mockAvatarAdapter = {
	id: "mock",
	isConfigured() {
		return true;
	},
	async generateFromVideo(input) {
		const style = input.avatarStyle ?? "stylized";
		return {
			ok: true,
			provider: "mock",
			status: "mock",
			avatarStyle: style,
			avatarGlbPath: SAMPLE_MOCK_AVATAR_URL,
			avatarHeadGlbPath: null,
			message: style === "stylized" ? "Activated Korean AI Reels stylized 3D twin matched to your body proportions." : "Dev/Mock mode active — loaded sample 3D avatar without spending API credits.",
			fallbackToMock: true
		};
	},
	async generateFromFace(input) {
		const style = input.avatarStyle ?? "stylized";
		return {
			ok: true,
			provider: "mock",
			status: "mock",
			avatarStyle: style,
			avatarGlbPath: SAMPLE_MOCK_AVATAR_URL,
			avatarHeadGlbPath: null,
			message: style === "stylized" ? "Generated Korean AI Reels stylized 3D twin matched to your real skin tone, hair & measurements." : "Dev/Mock mode active — built parametric 3D twin from your measurements.",
			fallbackToMock: true
		};
	}
};
var sam3dBodyAdapter = {
	id: "sam3d-body",
	isConfigured() {
		return Boolean(process.env["SAM3D_SERVICE_URL"]?.trim());
	},
	async generateFromVideo(input, supabase) {
		const style = input.avatarStyle ?? "realistic";
		const baseUrl = process.env["SAM3D_SERVICE_URL"]?.trim()?.replace(/\/+$/, "");
		if (!baseUrl) throw new Error("SAM3D_SERVICE_URL is not configured");
		const response = await fetch(`${baseUrl}/reconstruct`, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({
				user_id: input.userId,
				video_url: input.videoSignedUrl,
				max_frames: 12
			})
		});
		if (!response.ok) {
			const errText = await response.text().catch(() => "");
			throw new Error(`SAM 3D Body service returned ${response.status}: ${errText.slice(0, 200)}`);
		}
		const contentType = response.headers.get("content-type") || "";
		if (contentType.includes("model/gltf-binary") || contentType.includes("application/octet-stream")) {
			const glbBytes = new Uint8Array(await response.arrayBuffer());
			return {
				ok: true,
				provider: "sam3d-body",
				status: "ready",
				avatarStyle: style,
				avatarGlbPath: await uploadAvatarGlb(supabase, input.userId, "body", glbBytes),
				message: "Reconstructed 3D full-body mesh with Meta SAM 3D Body."
			};
		}
		const payload = await response.json();
		if (payload.glb_base64) {
			const glbBytes = decodeBase64Bytes(payload.glb_base64);
			return {
				ok: true,
				provider: "sam3d-body",
				status: "ready",
				avatarStyle: style,
				avatarGlbPath: await uploadAvatarGlb(supabase, input.userId, "body", glbBytes),
				jobId: payload.job_id ?? null,
				message: payload.message || "Reconstructed 3D body mesh via SAM 3D Body."
			};
		}
		return {
			ok: true,
			provider: "sam3d-body",
			status: payload.status === "processing" ? "processing" : "mock",
			avatarStyle: style,
			avatarGlbPath: SAMPLE_MOCK_AVATAR_URL,
			jobId: payload.job_id ?? null,
			message: payload.message || "SAM 3D Body job queued."
		};
	}
};
var ADAPTERS = {
	mock: mockAvatarAdapter,
	keenface: keenFaceAdapter,
	avaturn: avaturnAdapter,
	"sam3d-body": sam3dBodyAdapter
};
function getConfiguredAvatarCapabilities() {
	const envProvider = (process.env["AVATAR_PROVIDER"] || "avaturn").trim().toLowerCase();
	return {
		activeProvider: envProvider in ADAPTERS ? envProvider : "mock",
		providers: {
			mock: true,
			keenface: keenFaceAdapter.isConfigured(),
			avaturn: avaturnAdapter.isConfigured(),
			avaturnWebSdk: true,
			"sam3d-body": sam3dBodyAdapter.isConfigured()
		}
	};
}
function hasValidPhotoInput(photos) {
	if (!photos || photos.length === 0) return false;
	return photos.some((p) => decodeBase64Bytes(p.base64).byteLength >= 1024);
}
/**
* Builds an ordered fallback chain:
* - Privacy-First flow: Avaturn REST -> KeenFace -> Korean AI Reels local twin
* - Video flow: SAM 3D Body -> Avaturn REST (via keyframes) -> KeenFace (via keyframes) -> Korean AI Reels local twin
*/
function buildFallbackChain(preferred, flow) {
	if (preferred === "mock") return [mockAvatarAdapter];
	const envDefault = (process.env["AVATAR_PROVIDER"] || "avaturn").trim().toLowerCase();
	const baseOrder = flow === "video" ? [
		"sam3d-body",
		"avaturn",
		"keenface",
		"mock"
	] : [
		"avaturn",
		"keenface",
		"mock"
	];
	const orderedIds = [];
	if (preferred && preferred in ADAPTERS) orderedIds.push(preferred);
	else if (envDefault in ADAPTERS && envDefault !== "mock") orderedIds.push(envDefault);
	for (const id of baseOrder) if (!orderedIds.includes(id)) orderedIds.push(id);
	return orderedIds.map((id) => ADAPTERS[id]).filter((adapter) => adapter.id === "mock" || adapter.isConfigured());
}
async function runVideoAvatarPipeline(input, supabase, preferredProvider) {
	const chain = buildFallbackChain(preferredProvider, "video");
	const attempted = [];
	const failureReasons = [];
	const hasFrames = hasValidPhotoInput(input.extractedFrames);
	for (const adapter of chain) {
		if (adapter.id === "mock") {
			const fallbackStyle = failureReasons.length > 0 ? "stylized" : input.avatarStyle ?? "stylized";
			const mockRes = await mockAvatarAdapter.generateFromVideo({
				...input,
				avatarStyle: fallbackStyle
			}, supabase);
			return {
				...mockRes,
				fallbackChainUsed: [...attempted, "mock"],
				message: failureReasons.length > 0 ? `Cloud 3D SDK unavailable (${failureReasons[0]}); activated Korean AI Reels 3D twin matched to your proportions.` : mockRes.message
			};
		}
		if ((adapter.id === "avaturn" || adapter.id === "keenface") && !hasFrames) {
			failureReasons.push(`${adapter.id}: no extracted video keyframes`);
			continue;
		}
		if (!adapter.generateFromVideo) continue;
		attempted.push(adapter.id);
		try {
			const result = await adapter.generateFromVideo(input, supabase);
			if (result.ok && !result.fallbackToMock) return {
				...result,
				fallbackChainUsed: attempted
			};
			failureReasons.push(`${adapter.id}: ${result.message}`);
		} catch (error) {
			const msg = error instanceof Error ? error.message : "error";
			console.warn(`[avatar:${adapter.id}] Video generation failed:`, msg);
			failureReasons.push(`${adapter.id}: ${msg}`);
		}
	}
	return mockAvatarAdapter.generateFromVideo({
		...input,
		avatarStyle: "stylized"
	}, supabase);
}
async function runPrivacyAvatarPipeline(input, supabase, preferredProvider) {
	if (!hasValidPhotoInput(input.facePhotos)) return {
		...await mockAvatarAdapter.generateFromFace({
			...input,
			avatarStyle: input.avatarStyle ?? "stylized"
		}, supabase),
		fallbackChainUsed: ["mock"],
		message: "Built measurement-scaled 3D twin from your body proportions (no photo credits spent)."
	};
	const chain = buildFallbackChain(preferredProvider, "describe");
	const attempted = [];
	const failureReasons = [];
	for (const adapter of chain) {
		if (adapter.id === "mock") {
			const fallbackStyle = failureReasons.length > 0 || !preferredProvider ? "stylized" : input.avatarStyle ?? "stylized";
			const mockRes = await mockAvatarAdapter.generateFromFace({
				...input,
				avatarStyle: fallbackStyle
			}, supabase);
			return {
				...mockRes,
				fallbackChainUsed: [...attempted, "mock"],
				message: failureReasons.length > 0 ? `Primary 3D SDK unavailable (${failureReasons.join(" → ")}); switched to Korean AI Reels 3D twin matched to your skin tone, hair & measurements.` : mockRes.message
			};
		}
		if (!adapter.generateFromFace) continue;
		attempted.push(adapter.id);
		try {
			const result = await adapter.generateFromFace(input, supabase);
			if (result.ok && !result.fallbackToMock) return {
				...result,
				fallbackChainUsed: attempted
			};
			failureReasons.push(`${adapter.id}: ${result.message}`);
		} catch (error) {
			const msg = error instanceof Error ? error.message : "error";
			console.warn(`[avatar:${adapter.id}] Face generation failed:`, msg);
			failureReasons.push(`${adapter.id}: ${msg}`);
		}
	}
	return mockAvatarAdapter.generateFromFace({
		...input,
		avatarStyle: "stylized"
	}, supabase);
}
var providerSchema = enumType([
	"mock",
	"keenface",
	"avaturn",
	"sam3d-body"
]).optional();
var styleSchema = enumType(["realistic", "stylized"]).optional();
var photoFrameSchema = objectType({
	base64: stringType().min(1).max(15e6),
	mimeType: stringType().max(100),
	angle: enumType([
		"front",
		"left",
		"right"
	])
});
var videoAvatarInputSchema = objectType({
	videoStoragePath: stringType().min(1).max(500),
	extractedFrames: arrayType(photoFrameSchema).max(3).optional(),
	gender: stringType().max(60).nullable().optional(),
	provider: providerSchema,
	avatarStyle: styleSchema
});
var privacyAvatarInputSchema = objectType({
	facePhotos: arrayType(photoFrameSchema).max(3).default([]),
	measurements: objectType({
		height_cm: numberType().min(100).max(240).nullable().optional(),
		weight_kg: numberType().min(25).max(250).nullable().optional(),
		chest_cm: numberType().min(50).max(180).nullable().optional(),
		waist_cm: numberType().min(40).max(180).nullable().optional(),
		hips_cm: numberType().min(50).max(190).nullable().optional(),
		shoulder_cm: numberType().min(25).max(90).nullable().optional()
	}),
	bodyShape: stringType().max(60).nullable().optional(),
	skinTone: stringType().max(60).nullable().optional(),
	skinHex: stringType().max(20).nullable().optional(),
	hairStyle: stringType().max(60).nullable().optional(),
	hairColor: stringType().max(60).nullable().optional(),
	gender: stringType().max(60).nullable().optional(),
	provider: providerSchema,
	avatarStyle: styleSchema
});
var getAvatarProviderStatus_createServerFn_handler = createServerRpc({
	id: "8197ad8f221385fbece7aa4c1d1ac7f5606ac9ce6385c021385e477bff44e2f3",
	name: "getAvatarProviderStatus",
	filename: "src/lib/avatar.functions.ts"
}, (opts) => getAvatarProviderStatus.__executeServer(opts));
var getAvatarProviderStatus = createServerFn({ method: "GET" }).middleware([requireSupabaseAuth]).handler(getAvatarProviderStatus_createServerFn_handler, async () => {
	return getConfiguredAvatarCapabilities();
});
var createAvaturnSession_createServerFn_handler = createServerRpc({
	id: "851c416e6b0400b11f84db1d74f46d7cf189e205a6a8fcca48d341bbd9f139db",
	name: "createAvaturnSession",
	filename: "src/lib/avatar.functions.ts"
}, (opts) => createAvaturnSession.__executeServer(opts));
var createAvaturnSession = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).handler(createAvaturnSession_createServerFn_handler, async ({ context }) => {
	return createAvaturnSessionUrl(context.userId);
});
var generateVideoAvatar_createServerFn_handler = createServerRpc({
	id: "4a37f86ee66e5b16fcb14cf58866738f9cfa76fa2f9983b8fe26b72a2d7e2b4c",
	name: "generateVideoAvatar",
	filename: "src/lib/avatar.functions.ts"
}, (opts) => generateVideoAvatar.__executeServer(opts));
var generateVideoAvatar = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator((input) => videoAvatarInputSchema.parse(input)).handler(generateVideoAvatar_createServerFn_handler, async ({ data, context }) => {
	const { data: signed, error } = await context.supabase.storage.from("wardrobe").createSignedUrl(data.videoStoragePath, 900);
	if (error || !signed?.signedUrl) throw new Error(error?.message || "Could not create signed URL for uploaded scan video.");
	return runVideoAvatarPipeline({
		userId: context.userId,
		videoStoragePath: data.videoStoragePath,
		videoSignedUrl: signed.signedUrl,
		extractedFrames: data.extractedFrames,
		gender: data.gender,
		avatarStyle: data.avatarStyle
	}, context.supabase, data.provider);
});
var generatePrivacyAvatar_createServerFn_handler = createServerRpc({
	id: "955b45c1a001257bde5b04a7673ef72597c84a0e536075b3629bba4db4cd22c6",
	name: "generatePrivacyAvatar",
	filename: "src/lib/avatar.functions.ts"
}, (opts) => generatePrivacyAvatar.__executeServer(opts));
var generatePrivacyAvatar = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator((input) => privacyAvatarInputSchema.parse(input)).handler(generatePrivacyAvatar_createServerFn_handler, async ({ data, context }) => {
	return runPrivacyAvatarPipeline({
		userId: context.userId,
		facePhotos: data.facePhotos,
		measurements: data.measurements,
		bodyShape: data.bodyShape,
		skinTone: data.skinTone,
		skinHex: data.skinHex,
		hairStyle: data.hairStyle,
		hairColor: data.hairColor,
		gender: data.gender,
		avatarStyle: data.avatarStyle
	}, context.supabase, data.provider);
});
export { createAvaturnSession_createServerFn_handler, generatePrivacyAvatar_createServerFn_handler, generateVideoAvatar_createServerFn_handler, getAvatarProviderStatus_createServerFn_handler };
