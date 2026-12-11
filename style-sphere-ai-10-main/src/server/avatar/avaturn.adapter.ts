import { decodeBase64Bytes, isValidGlbBytes, toBlobPart, uploadAvatarGlb } from "./storage";
import type {
  AppSupabaseClient,
  AvatarGenerationOutput,
  AvatarProviderAdapter,
  FacePhotoInput,
  PrivacyAvatarInput,
  VideoAvatarInput,
} from "./types";

const AVATURN_API_BASE = "https://api.avaturn.me/api/v1";

type AvaturnUserResponse = { id?: string; user_id?: string };
type AvaturnSessionResponse = { url?: string; session_id?: string };
type AvaturnNewAvatarResponse = {
  id?: string;
  avatar_id?: string;
  upload_url?: string;
  url?: string;
};
type AvaturnStatusResponse = {
  id?: string;
  status?: string;
  ready?: boolean;
};
type AvaturnExportResponse = {
  status?: string;
  url?: string | null;
};

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getApiKey(): string {
  return process.env["AVATURN_API_KEY"]?.trim() || "";
}

async function createAvaturnUser(apiKey: string, externalId: string): Promise<string> {
  const res = await fetch(`${AVATURN_API_BASE}/users/new`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ external_id: externalId }),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Avaturn /users/new returned ${res.status}: ${text.slice(0, 180)}`);
  }
  const json = (await res.json()) as AvaturnUserResponse;
  const userId = json.id ?? json.user_id;
  if (!userId) throw new Error("Avaturn /users/new did not return a user id");
  return userId;
}

function resolveAvaturnDomainUrl(rawSubdomain?: string | null): string {
  const cleaned = (rawSubdomain || "demo")
    .trim()
    .replace(/^https?:\/\//i, "")
    .replace(/\/+$/, "");
  if (!cleaned) return "https://demo.avaturn.dev";
  if (cleaned.includes(".")) return `https://${cleaned}`;
  return `https://${cleaned}.avaturn.dev`;
}

/**
 * Creates an authenticated 3D Studio session URL when AVATURN_API_KEY is configured,
 * otherwise falls back to the configured subdomain (handling both "digirobe" and "digirobe.avaturn.dev").
 */
export async function createAvaturnSessionUrl(externalUserId: string): Promise<{
  url: string;
  authenticated: boolean;
}> {
  const rawSubdomain =
    process.env["AVATURN_SUBDOMAIN"] || process.env["VITE_AVATURN_SUBDOMAIN"] || "demo";
  const fallbackUrl = resolveAvaturnDomainUrl(rawSubdomain);
  const apiKey = getApiKey();

  if (!apiKey) {
    return { url: fallbackUrl, authenticated: false };
  }

  try {
    const avaturnUserId = await createAvaturnUser(apiKey, externalUserId);
    const res = await fetch(`${AVATURN_API_BASE}/sessions/new`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        user_id: avaturnUserId,
        type: "create",
        config: {
          body_selector: true,
        },
      }),
    });
    if (!res.ok) {
      return { url: fallbackUrl, authenticated: false };
    }
    const json = (await res.json()) as AvaturnSessionResponse;
    if (json.url) {
      return { url: json.url, authenticated: true };
    }
  } catch (error) {
    console.warn("[avaturn] Falling back to subdomain Web SDK URL:", error);
  }

  return { url: fallbackUrl, authenticated: false };
}

async function runAvaturnHeadlessPipeline(
  userId: string,
  photos: FacePhotoInput[],
  gender: string | null | undefined,
  avatarStyle: "realistic" | "stylized",
  supabase: AppSupabaseClient,
): Promise<AvatarGenerationOutput> {
  const apiKey = getApiKey();
  if (!apiKey) {
    throw new Error("AVATURN_API_KEY is not configured for headless REST reconstruction");
  }

  const front = photos.find((p) => p.angle === "front") ?? photos[0];
  if (!front) {
    throw new Error("At least one front photo/frame is required for Avaturn REST");
  }

  const frontBytes = decodeBase64Bytes(front.base64);
  if (frontBytes.byteLength < 1024) {
    throw new Error("Input photo is too small or invalid");
  }

  const avaturnUserId = await createAvaturnUser(apiKey, userId);

  // 1. Initialize avatar upload slot
  const initRes = await fetch(`${AVATURN_API_BASE}/avatars/new`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ user_id: avaturnUserId }),
  });

  if (!initRes.ok) {
    const errText = await initRes.text().catch(() => "");
    throw new Error(`Avaturn /avatars/new returned ${initRes.status}: ${errText.slice(0, 180)}`);
  }

  const initJson = (await initRes.json()) as AvaturnNewAvatarResponse;
  const avatarId = initJson.id ?? initJson.avatar_id;
  const uploadUrl = initJson.upload_url ?? initJson.url;
  if (!avatarId || !uploadUrl) {
    throw new Error("Avaturn /avatars/new did not return avatarId and upload_url");
  }

  // 2. Upload frontal + optional side images via multipart form
  const form = new FormData();
  form.append("body-type", gender?.toLowerCase().includes("female") ? "female" : "male");
  form.append("telephoto", "false");
  form.append(
    "image-frontal",
    new Blob([toBlobPart(frontBytes)], { type: front.mimeType || "image/jpeg" }),
    "frontal.jpg",
  );

  const side1 = photos.find((p) => p.angle === "left");
  const side2 = photos.find((p) => p.angle === "right");
  const s1Bytes = side1 ? decodeBase64Bytes(side1.base64) : frontBytes;
  const s2Bytes = side2 ? decodeBase64Bytes(side2.base64) : s1Bytes;
  const validS1 = s1Bytes.byteLength >= 1024 ? s1Bytes : frontBytes;
  const validS2 = s2Bytes.byteLength >= 1024 ? s2Bytes : validS1;

  // Avaturn REST requires image-frontal, image-side-1, and image-side-2
  form.append(
    "image-side-1",
    new Blob([toBlobPart(validS1)], { type: side1?.mimeType || front.mimeType || "image/jpeg" }),
    "side1.jpg",
  );
  form.append(
    "image-side-2",
    new Blob([toBlobPart(validS2)], { type: side2?.mimeType || front.mimeType || "image/jpeg" }),
    "side2.jpg",
  );

  const uploadRes = await fetch(uploadUrl, {
    method: "POST",
    body: form,
  });
  if (!uploadRes.ok) {
    const errText = await uploadRes.text().catch(() => "");
    throw new Error(`Avaturn photo upload failed (${uploadRes.status}): ${errText.slice(0, 180)}`);
  }

  // 3. Poll avatar status until ready, then trigger GLB export
  let ready = false;
  for (let attempt = 0; attempt < 15; attempt += 1) {
    await sleep(2000);
    const statusRes = await fetch(`${AVATURN_API_BASE}/avatars/${encodeURIComponent(avatarId)}`, {
      headers: { Authorization: `Bearer ${apiKey}` },
    });
    if (statusRes.ok) {
      const statusJson = (await statusRes.json()) as AvaturnStatusResponse;
      const st = (statusJson.status || "").toLowerCase();
      if (statusJson.ready || st === "ready" || st === "completed") {
        ready = true;
        break;
      }
      if (st === "failed" || st === "error") {
        throw new Error("Avaturn avatar processing failed");
      }
    }
  }

  if (!ready) {
    throw new Error("Avaturn avatar generation timed out");
  }

  let glbDownloadUrl: string | null = null;
  for (let attempt = 0; attempt < 12; attempt += 1) {
    const expRes = await fetch(
      `${AVATURN_API_BASE}/exports/new?avatar_id=${encodeURIComponent(avatarId)}`,
      {
        method: "POST",
        headers: { Authorization: `Bearer ${apiKey}` },
      },
    );
    if (expRes.ok) {
      const expJson = (await expRes.json()) as AvaturnExportResponse;
      if (expJson.status === "ready" && expJson.url) {
        glbDownloadUrl = expJson.url;
        break;
      }
    }
    await sleep(2000);
  }

  if (!glbDownloadUrl) {
    throw new Error("Avaturn GLB export did not return a download URL");
  }

  const glbRes = await fetch(glbDownloadUrl);
  if (!glbRes.ok) {
    throw new Error(`Failed to download Avaturn GLB (${glbRes.status})`);
  }
  const glbBytes = new Uint8Array(await glbRes.arrayBuffer());
  if (!isValidGlbBytes(glbBytes)) {
    throw new Error("Avaturn returned an invalid GLB file");
  }

  const glbPath = await uploadAvatarGlb(supabase, userId, "body", glbBytes);
  return {
    ok: true,
    provider: "avaturn",
    status: "ready",
    avatarStyle,
    avatarGlbPath: glbPath,
    jobId: avatarId,
    message: "Your 3D twin is ready!",
  };
}

export const avaturnAdapter: AvatarProviderAdapter = {
  id: "avaturn",

  isConfigured() {
    return Boolean(getApiKey());
  },

  async generateFromFace(
    input: PrivacyAvatarInput,
    supabase: AppSupabaseClient,
  ): Promise<AvatarGenerationOutput> {
    return runAvaturnHeadlessPipeline(
      input.userId,
      input.facePhotos,
      input.gender,
      input.avatarStyle ?? "realistic",
      supabase,
    );
  },

  async generateFromVideo(
    input: VideoAvatarInput,
    supabase: AppSupabaseClient,
  ): Promise<AvatarGenerationOutput> {
    const frames = input.extractedFrames ?? [];
    if (frames.length === 0) {
      throw new Error("No video frames available for Avaturn reconstruction");
    }
    return runAvaturnHeadlessPipeline(
      input.userId,
      frames,
      input.gender,
      input.avatarStyle ?? "realistic",
      supabase,
    );
  },
};
