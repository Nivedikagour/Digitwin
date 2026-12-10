import type { AppSupabaseClient } from "./types";

export const SAMPLE_MOCK_AVATAR_URL = "/models/nivirobe-avatar.glb";

export function isValidGlbBytes(bytes: Uint8Array): boolean {
  if (bytes.byteLength < 64) return false;
  // Standard glTF binary magic header: "glTF" (0x67, 0x6C, 0x54, 0x46)
  return bytes[0] === 0x67 && bytes[1] === 0x6c && bytes[2] === 0x54 && bytes[3] === 0x46;
}

export function decodeBase64Bytes(raw: string): Uint8Array {
  const commaIdx = raw.indexOf(",");
  const cleaned = raw.startsWith("data:") && commaIdx !== -1 ? raw.slice(commaIdx + 1) : raw;
  return new Uint8Array(Buffer.from(cleaned, "base64"));
}

export function toBlobPart(bytes: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return copy.buffer;
}

export async function uploadAvatarGlb(
  supabase: AppSupabaseClient,
  userId: string,
  prefix: "body" | "head",
  glbBytes: Uint8Array,
): Promise<string> {
  const path = `${userId}/avatars/${prefix}-${crypto.randomUUID()}.glb`;
  const { error } = await supabase.storage.from("wardrobe").upload(path, toBlobPart(glbBytes), {
    contentType: "model/gltf-binary",
    upsert: false,
  });
  if (error) {
    throw new Error(`Failed to store generated GLB in Supabase Storage: ${error.message}`);
  }
  return path;
}
