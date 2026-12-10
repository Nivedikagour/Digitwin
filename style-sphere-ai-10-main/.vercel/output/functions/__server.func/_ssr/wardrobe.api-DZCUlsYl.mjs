import { t as supabase } from "./client-CLoqDBe5.mjs";
// node_modules/.nitro/vite/services/ssr/assets/wardrobe.api-DZCUlsYl.js
var LOCAL_AVATAR_META_PREFIX = "digitwin_avatar_meta_";
function readLocalAvatarMeta(userId) {
	if (typeof window === "undefined") return {};
	try {
		const raw = window.localStorage.getItem(`${LOCAL_AVATAR_META_PREFIX}${userId}`);
		return raw ? JSON.parse(raw) : {};
	} catch {
		return {};
	}
}
function writeLocalAvatarMeta(userId, patch) {
	if (typeof window === "undefined") return;
	const keys = [
		"avatar_glb_path",
		"avatar_head_glb_path",
		"avatar_face_photo_path",
		"avatar_provider",
		"avatar_status",
		"avatar_job_id",
		"avatar_style",
		"avatar_skin_hex"
	];
	const next = { ...readLocalAvatarMeta(userId) };
	let changed = false;
	for (const key of keys) if (key in patch) {
		next[key] = patch[key] ?? null;
		changed = true;
	}
	if (changed) try {
		window.localStorage.setItem(`${LOCAL_AVATAR_META_PREFIX}${userId}`, JSON.stringify(next));
	} catch {}
}
function isMissingColumnError(err) {
	if (!err || typeof err !== "object") return false;
	const code = "code" in err ? String(err.code) : "";
	const msg = "message" in err ? String(err.message) : "";
	return code === "PGRST204" || /column .* does not exist|Could not find the .* column/i.test(msg);
}
async function fetchProfile(userId) {
	const { data, error } = await supabase.from("profiles").select("*").eq("id", userId).maybeSingle();
	if (error) throw error;
	if (!data) return null;
	const localMeta = readLocalAvatarMeta(userId);
	return {
		...localMeta,
		...data,
		avatar_glb_path: data.avatar_glb_path ?? localMeta.avatar_glb_path ?? null,
		avatar_head_glb_path: data.avatar_head_glb_path ?? localMeta.avatar_head_glb_path ?? null,
		avatar_face_photo_path: data.avatar_face_photo_path ?? localMeta.avatar_face_photo_path ?? null,
		avatar_provider: data.avatar_provider ?? localMeta.avatar_provider ?? null,
		avatar_status: data.avatar_status ?? localMeta.avatar_status ?? null,
		avatar_job_id: data.avatar_job_id ?? localMeta.avatar_job_id ?? null,
		avatar_style: data.avatar_style ?? localMeta.avatar_style ?? null,
		avatar_skin_hex: data.avatar_skin_hex ?? localMeta.avatar_skin_hex ?? null
	};
}
async function saveProfile(userId, patch) {
	writeLocalAvatarMeta(userId, patch);
	const { data, error } = await supabase.from("profiles").upsert({
		id: userId,
		...patch,
		updated_at: (/* @__PURE__ */ new Date()).toISOString()
	}).select().single();
	if (!error) return data;
	if (isMissingColumnError(error)) {
		const legacyPatch = { ...patch };
		delete legacyPatch.avatar_glb_path;
		delete legacyPatch.avatar_head_glb_path;
		delete legacyPatch.avatar_face_photo_path;
		delete legacyPatch.avatar_provider;
		delete legacyPatch.avatar_status;
		delete legacyPatch.avatar_job_id;
		delete legacyPatch.avatar_style;
		delete legacyPatch.avatar_skin_hex;
		const retry = await supabase.from("profiles").upsert({
			id: userId,
			...legacyPatch,
			updated_at: (/* @__PURE__ */ new Date()).toISOString()
		}).select().single();
		if (retry.error) throw retry.error;
		return {
			...retry.data,
			...readLocalAvatarMeta(userId)
		};
	}
	throw error;
}
async function fetchItems(userId) {
	const { data, error } = await supabase.from("wardrobe_items").select("*").eq("user_id", userId).order("created_at", { ascending: false });
	if (error) throw error;
	return data ?? [];
}
async function fetchItemsForOwner(ownerId) {
	const { data, error } = await supabase.from("wardrobe_items").select("*").eq("user_id", ownerId).order("created_at", { ascending: false });
	if (error) throw error;
	return data ?? [];
}
async function createItem(userId, item) {
	const { data, error } = await supabase.from("wardrobe_items").insert({
		...item,
		user_id: userId,
		name: item.name ?? "New piece"
	}).select().single();
	if (!error) return data;
	if (isMissingColumnError(error) && "bg_removed" in item) {
		const legacyItem = { ...item };
		delete legacyItem.bg_removed;
		const retry = await supabase.from("wardrobe_items").insert({
			...legacyItem,
			user_id: userId,
			name: legacyItem.name ?? "New piece"
		}).select().single();
		if (retry.error) throw retry.error;
		return retry.data;
	}
	throw error;
}
async function deleteItem(id) {
	const { error } = await supabase.from("wardrobe_items").delete().eq("id", id);
	if (error) throw error;
}
async function toggleFavorite(id, favorite) {
	const { error } = await supabase.from("wardrobe_items").update({ favorite }).eq("id", id);
	if (error) throw error;
}
async function fetchOutfits(userId) {
	const { data, error } = await supabase.from("outfits").select("*").eq("user_id", userId).order("created_at", { ascending: false });
	if (error) throw error;
	return data ?? [];
}
async function createOutfit(userId, outfit) {
	const { data, error } = await supabase.from("outfits").insert({
		user_id: userId,
		title: outfit.title ?? "Saved look",
		...outfit
	}).select().single();
	if (error) throw error;
	return data;
}
async function deleteOutfit(id) {
	const { error } = await supabase.from("outfits").delete().eq("id", id);
	if (error) throw error;
}
async function uploadToWardrobe(userId, file, folder = "items") {
	const ext = file.name.split(".").pop() ?? "bin";
	const path = `${userId}/${folder}/${crypto.randomUUID()}.${ext}`;
	const { error } = await supabase.storage.from("wardrobe").upload(path, file, {
		upsert: false,
		contentType: file.type || void 0
	});
	if (error) throw error;
	return path;
}
async function getWardrobeImageUrl(path) {
	if (!path) return null;
	if (path.startsWith("http://") || path.startsWith("https://") || path.startsWith("/")) return path;
	const { data, error } = await supabase.storage.from("wardrobe").createSignedUrl(path, 3600);
	if (error) throw error;
	return data.signedUrl;
}
async function createClosetShare(ownerId, email, ownerLabel) {
	const { data, error } = await supabase.from("closet_shares").insert({
		owner_id: ownerId,
		invited_email: email.trim().toLowerCase(),
		owner_label: ownerLabel
	}).select().single();
	if (error) throw error;
	return data;
}
async function fetchClosetShares(ownerId) {
	const { data, error } = await supabase.from("closet_shares").select("id, owner_id, invited_email, created_at").eq("owner_id", ownerId).order("created_at", { ascending: false });
	if (error) throw error;
	return data ?? [];
}
async function fetchSharedClosets(email) {
	const normalizedEmail = email.trim().toLowerCase();
	if (!normalizedEmail) return [];
	const { data: shares, error: shareError } = await supabase.from("closet_shares").select("owner_id, owner_label, invited_email").eq("invited_email", normalizedEmail).order("created_at", { ascending: false });
	if (shareError) throw shareError;
	return await Promise.all((shares ?? []).map(async (share) => ({
		ownerId: share.owner_id,
		label: share.owner_label,
		items: await fetchItemsForOwner(share.owner_id)
	})));
}
async function deleteClosetShare(id) {
	const { error } = await supabase.from("closet_shares").delete().eq("id", id);
	if (error) throw error;
}
async function createOutfitBackup(userId, outfits) {
	const snapshot = JSON.parse(JSON.stringify(outfits));
	const { data, error } = await supabase.from("outfit_backups").insert({
		user_id: userId,
		outfit_count: outfits.length,
		snapshot
	}).select("id, outfit_count, created_at").single();
	if (error) throw error;
	return data;
}
async function restoreOutfitBackup(snapshot, userId) {
	if (!Array.isArray(snapshot)) throw new Error("This backup could not be restored.");
	const savedIds = snapshot.flatMap((entry) => {
		if (!entry || typeof entry !== "object" || Array.isArray(entry)) return [];
		const id = entry.id;
		return typeof id === "string" ? [id] : [];
	});
	const { data: existing, error: existingError } = await supabase.from("outfits").select("id").eq("user_id", userId).in("id", savedIds.length ? savedIds : ["00000000-0000-0000-0000-000000000000"]);
	if (existingError) throw existingError;
	const existingIds = new Set((existing ?? []).map((row) => row.id));
	const restored = snapshot.flatMap((entry) => {
		if (!entry || typeof entry !== "object" || Array.isArray(entry)) return [];
		const row = entry;
		if (typeof row.title !== "string" || typeof row.id === "string" && existingIds.has(row.id)) return [];
		return [{
			...typeof row.id === "string" ? { id: row.id } : {},
			user_id: userId,
			title: row.title,
			worn_on: typeof row.worn_on === "string" ? row.worn_on : null,
			place: typeof row.place === "string" ? row.place : null,
			weather: typeof row.weather === "string" ? row.weather : null,
			mood: typeof row.mood === "string" ? row.mood : null,
			item_ids: Array.isArray(row.item_ids) ? row.item_ids.filter((id) => typeof id === "string") : [],
			pieces: Array.isArray(row.pieces) ? row.pieces.filter((piece) => typeof piece === "string") : [],
			why: typeof row.why === "string" ? row.why : null
		}];
	});
	if (!restored.length) return 0;
	const { error } = await supabase.from("outfits").insert(restored);
	if (error) throw error;
	return restored.length;
}
async function fetchOutfitBackups() {
	const { data, error } = await supabase.from("outfit_backups").select("id, outfit_count, created_at").order("created_at", { ascending: false });
	if (error) throw error;
	return data ?? [];
}
async function fetchOutfitBackup(id) {
	const { data, error } = await supabase.from("outfit_backups").select("snapshot").eq("id", id).single();
	if (error) throw error;
	return data.snapshot;
}
export { saveProfile as _, deleteClosetShare as a, fetchClosetShares as c, fetchOutfitBackups as d, fetchOutfits as f, restoreOutfitBackup as g, getWardrobeImageUrl as h, createOutfitBackup as i, fetchItems as l, fetchSharedClosets as m, createItem as n, deleteItem as o, fetchProfile as p, createOutfit as r, deleteOutfit as s, createClosetShare as t, fetchOutfitBackup as u, toggleFavorite as v, uploadToWardrobe as y };
