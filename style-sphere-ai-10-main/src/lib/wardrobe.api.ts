import { supabase } from "./supabase";
import type { Json, OutfitRow, ProfileRow, WardrobeItemRow } from "./database.types";

const LOCAL_AVATAR_META_PREFIX = "digitwin_avatar_meta_";

type LocalAvatarMeta = Pick<
  ProfileRow,
  | "avatar_glb_path"
  | "avatar_head_glb_path"
  | "avatar_face_photo_path"
  | "avatar_provider"
  | "avatar_status"
  | "avatar_job_id"
  | "avatar_style"
  | "avatar_skin_hex"
>;

function readLocalAvatarMeta(userId: string): Partial<LocalAvatarMeta> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(`${LOCAL_AVATAR_META_PREFIX}${userId}`);
    return raw ? (JSON.parse(raw) as Partial<LocalAvatarMeta>) : {};
  } catch {
    return {};
  }
}

function writeLocalAvatarMeta(userId: string, patch: Partial<ProfileRow>) {
  if (typeof window === "undefined") return;
  const keys: (keyof LocalAvatarMeta)[] = [
    "avatar_glb_path",
    "avatar_head_glb_path",
    "avatar_face_photo_path",
    "avatar_provider",
    "avatar_status",
    "avatar_job_id",
    "avatar_style",
    "avatar_skin_hex",
  ];
  const existing = readLocalAvatarMeta(userId);
  const next = { ...existing };
  let changed = false;
  for (const key of keys) {
    if (key in patch) {
      next[key] = (patch[key] ?? null) as never;
      changed = true;
    }
  }
  if (changed) {
    try {
      window.localStorage.setItem(`${LOCAL_AVATAR_META_PREFIX}${userId}`, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }
}

function isMissingColumnError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const code = "code" in err ? String((err as { code?: unknown }).code) : "";
  const msg = "message" in err ? String((err as { message?: unknown }).message) : "";
  return code === "PGRST204" || /column .* does not exist|Could not find the .* column/i.test(msg);
}

export async function fetchProfile(userId: string) {
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const localMeta = readLocalAvatarMeta(userId);
  return {
    ...localMeta,
    ...(data as ProfileRow),
    avatar_glb_path: (data as ProfileRow).avatar_glb_path ?? localMeta.avatar_glb_path ?? null,
    avatar_head_glb_path:
      (data as ProfileRow).avatar_head_glb_path ?? localMeta.avatar_head_glb_path ?? null,
    avatar_face_photo_path:
      (data as ProfileRow).avatar_face_photo_path ?? localMeta.avatar_face_photo_path ?? null,
    avatar_provider: (data as ProfileRow).avatar_provider ?? localMeta.avatar_provider ?? null,
    avatar_status: (data as ProfileRow).avatar_status ?? localMeta.avatar_status ?? null,
    avatar_job_id: (data as ProfileRow).avatar_job_id ?? localMeta.avatar_job_id ?? null,
    avatar_style: (data as ProfileRow).avatar_style ?? localMeta.avatar_style ?? null,
    avatar_skin_hex: (data as ProfileRow).avatar_skin_hex ?? localMeta.avatar_skin_hex ?? null,
  } as ProfileRow;
}

export async function saveProfile(userId: string, patch: Partial<ProfileRow>) {
  writeLocalAvatarMeta(userId, patch);
  const { data, error } = await supabase
    .from("profiles")
    .upsert({ id: userId, ...patch, updated_at: new Date().toISOString() })
    .select()
    .single();
  if (!error) return data as ProfileRow;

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
    const retry = await supabase
      .from("profiles")
      .upsert({ id: userId, ...legacyPatch, updated_at: new Date().toISOString() })
      .select()
      .single();
    if (retry.error) throw retry.error;
    return { ...(retry.data as ProfileRow), ...readLocalAvatarMeta(userId) } as ProfileRow;
  }

  throw error;
}

export async function fetchItems(userId: string) {
  const { data, error } = await supabase
    .from("wardrobe_items")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as WardrobeItemRow[];
}

export async function fetchItemsForOwner(ownerId: string) {
  const { data, error } = await supabase
    .from("wardrobe_items")
    .select("*")
    .eq("user_id", ownerId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as WardrobeItemRow[];
}

export async function createItem(userId: string, item: Partial<WardrobeItemRow>) {
  const { data, error } = await supabase
    .from("wardrobe_items")
    .insert({ ...item, user_id: userId, name: item.name ?? "New piece" })
    .select()
    .single();
  if (!error) return data as WardrobeItemRow;

  if (isMissingColumnError(error) && "bg_removed" in item) {
    const legacyItem = { ...item };
    delete legacyItem.bg_removed;
    const retry = await supabase
      .from("wardrobe_items")
      .insert({ ...legacyItem, user_id: userId, name: legacyItem.name ?? "New piece" })
      .select()
      .single();
    if (retry.error) throw retry.error;
    return retry.data as WardrobeItemRow;
  }

  throw error;
}

export async function deleteItem(id: string) {
  const { error } = await supabase.from("wardrobe_items").delete().eq("id", id);
  if (error) throw error;
}

export async function toggleFavorite(id: string, favorite: boolean) {
  const { error } = await supabase.from("wardrobe_items").update({ favorite }).eq("id", id);
  if (error) throw error;
}

export async function fetchOutfits(userId: string) {
  const { data, error } = await supabase
    .from("outfits")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as OutfitRow[];
}

export async function createOutfit(userId: string, outfit: Partial<OutfitRow>) {
  const { data, error } = await supabase
    .from("outfits")
    .insert({ user_id: userId, title: outfit.title ?? "Saved look", ...outfit })
    .select()
    .single();
  if (error) throw error;
  return data as OutfitRow;
}

export async function deleteOutfit(id: string) {
  const { error } = await supabase.from("outfits").delete().eq("id", id);
  if (error) throw error;
}

export async function uploadToWardrobe(userId: string, file: File, folder = "items") {
  const ext = file.name.split(".").pop() ?? "bin";
  const path = `${userId}/${folder}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from("wardrobe").upload(path, file, {
    upsert: false,
    contentType: file.type || undefined,
  });
  if (error) throw error;
  return path;
}

export async function getWardrobeImageUrl(path: string | null) {
  if (!path) return null;
  if (path.startsWith("http://") || path.startsWith("https://") || path.startsWith("/")) {
    return path;
  }
  const { data, error } = await supabase.storage.from("wardrobe").createSignedUrl(path, 60 * 60);
  if (error) throw error;
  return data.signedUrl;
}

export async function createClosetShare(ownerId: string, email: string, ownerLabel: string) {
  const { data, error } = await supabase
    .from("closet_shares")
    .insert({
      owner_id: ownerId,
      invited_email: email.trim().toLowerCase(),
      owner_label: ownerLabel,
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function fetchClosetShares(ownerId: string) {
  const { data, error } = await supabase
    .from("closet_shares")
    .select("id, owner_id, invited_email, created_at")
    .eq("owner_id", ownerId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function fetchSharedOwners() {
  const { data, error } = await supabase
    .from("closet_shares")
    .select("owner_id, owner_label, invited_email")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function fetchSharedClosets(email: string) {
  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedEmail) return [];
  const { data: shares, error: shareError } = await supabase
    .from("closet_shares")
    .select("owner_id, owner_label, invited_email")
    .eq("invited_email", normalizedEmail)
    .order("created_at", { ascending: false });
  if (shareError) throw shareError;
  const results = await Promise.all(
    (shares ?? []).map(async (share) => ({
      ownerId: share.owner_id,
      label: share.owner_label,
      items: await fetchItemsForOwner(share.owner_id),
    })),
  );
  return results;
}

export async function deleteClosetShare(id: string) {
  const { error } = await supabase.from("closet_shares").delete().eq("id", id);
  if (error) throw error;
}

export async function createOutfitBackup(userId: string, outfits: OutfitRow[]) {
  const snapshot = JSON.parse(JSON.stringify(outfits)) as Json;
  const { data, error } = await supabase
    .from("outfit_backups")
    .insert({ user_id: userId, outfit_count: outfits.length, snapshot })
    .select("id, outfit_count, created_at")
    .single();
  if (error) throw error;
  return data;
}

export async function restoreOutfitBackup(snapshot: Json, userId: string) {
  if (!Array.isArray(snapshot)) throw new Error("This backup could not be restored.");
  const savedIds = snapshot.flatMap((entry) => {
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) return [];
    const id = (entry as Record<string, Json>).id;
    return typeof id === "string" ? [id] : [];
  });
  const { data: existing, error: existingError } = await supabase
    .from("outfits")
    .select("id")
    .eq("user_id", userId)
    .in("id", savedIds.length ? savedIds : ["00000000-0000-0000-0000-000000000000"]);
  if (existingError) throw existingError;
  const existingIds = new Set((existing ?? []).map((row) => row.id));
  const restored = snapshot.flatMap((entry) => {
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) return [];
    const row = entry as Record<string, Json>;
    if (typeof row.title !== "string" || (typeof row.id === "string" && existingIds.has(row.id)))
      return [];
    return [
      {
        ...(typeof row.id === "string" ? { id: row.id } : {}),
        user_id: userId,
        title: row.title,
        worn_on: typeof row.worn_on === "string" ? row.worn_on : null,
        place: typeof row.place === "string" ? row.place : null,
        weather: typeof row.weather === "string" ? row.weather : null,
        mood: typeof row.mood === "string" ? row.mood : null,
        item_ids: Array.isArray(row.item_ids)
          ? row.item_ids.filter((id): id is string => typeof id === "string")
          : [],
        pieces: Array.isArray(row.pieces)
          ? row.pieces.filter((piece): piece is string => typeof piece === "string")
          : [],
        why: typeof row.why === "string" ? row.why : null,
      },
    ];
  });
  if (!restored.length) return 0;
  const { error } = await supabase.from("outfits").insert(restored);
  if (error) throw error;
  return restored.length;
}

export async function fetchOutfitBackups() {
  const { data, error } = await supabase
    .from("outfit_backups")
    .select("id, outfit_count, created_at")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function fetchOutfitBackup(id: string) {
  const { data, error } = await supabase
    .from("outfit_backups")
    .select("snapshot")
    .eq("id", id)
    .single();
  if (error) throw error;
  return data.snapshot as Json;
}
