import { decodeBase64Bytes, isValidGlbBytes, toBlobPart, uploadAvatarGlb } from "./storage";
import type {
  AppSupabaseClient,
  AvatarGenerationOutput,
  AvatarProviderAdapter,
  AvatarStyleMode,
  FacePhotoInput,
  PrivacyAvatarInput,
  VideoAvatarInput,
} from "./types";

const AVATAR_SDK_BASE = "https://api.avatarsdk.com";

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getCredentials(): {
  directToken: string;
  clientId: string;
  clientSecret: string;
} {
  return {
    directToken: (
      process.env["AVATAR_SDK_API_KEY"] ||
      process.env["AVATAR_SDK_TOKEN"] ||
      process.env["AVATARSDK_API_KEY"] ||
      ""
    ).trim(),
    clientId: (
      process.env["AVATAR_SDK_CLIENT_ID"] ||
      process.env["AVATARSDK_CLIENT_ID"] ||
      ""
    ).trim(),
    clientSecret: (
      process.env["AVATAR_SDK_CLIENT_SECRET"] ||
      process.env["AVATARSDK_CLIENT_SECRET"] ||
      ""
    ).trim(),
  };
}

async function resolveAccessToken(): Promise<string> {
  const { directToken, clientId, clientSecret } = getCredentials();
  if (directToken) return directToken;
  if (!clientId || !clientSecret) {
    throw new Error("Avatar SDK credentials are not configured");
  }

  const basic = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");
  const tokenRes = await fetch(`${AVATAR_SDK_BASE}/o/token/`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${basic}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({ grant_type: "client_credentials" }),
  });

  if (!tokenRes.ok) {
    const errText = await tokenRes.text().catch(() => "");
    throw new Error(`Avatar SDK auth failed (${tokenRes.status}): ${errText.slice(0, 160)}`);
  }

  const json = (await tokenRes.json()) as { access_token?: string };
  if (!json.access_token) {
    throw new Error("Avatar SDK token response did not include access_token");
  }
  return json.access_token;
}

type AvatarSdkRecord = {
  code?: string;
  id?: string;
  status?: string;
  mesh?: string;
  exports?: string;
};

async function runAvatarSdkPipeline(
  userId: string,
  photos: FacePhotoInput[],
  avatarStyle: AvatarStyleMode,
  supabase: AppSupabaseClient,
): Promise<AvatarGenerationOutput> {
  const front = photos.find((p) => p.angle === "front") ?? photos[0];
  if (!front) {
    throw new Error("At least one front photo is required");
  }

  const frontBytes = decodeBase64Bytes(front.base64);
  if (frontBytes.byteLength < 1024) {
    throw new Error("Input photo is too small or invalid");
  }

  const token = await resolveAccessToken();
  const ext = front.mimeType.includes("png") ? "png" : "jpg";
  const form = new FormData();
  form.append("name", `digitwin-${userId.slice(0, 8)}`);
  form.append(
    "photo",
    new Blob([toBlobPart(frontBytes)], { type: front.mimeType || "image/jpeg" }),
    `selfie.${ext}`,
  );

  const createRes = await fetch(`${AVATAR_SDK_BASE}/avatars/`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  });

  if (!createRes.ok) {
    const body = await createRes.text().catch(() => "");
    throw new Error(`Avatar SDK /avatars/ returned ${createRes.status}: ${body.slice(0, 180)}`);
  }

  const created = (await createRes.json()) as AvatarSdkRecord;
  const avatarId = created.code ?? created.id;
  if (!avatarId) {
    throw new Error("Avatar SDK did not return an avatar identifier");
  }

  let status = (created.status || "").toLowerCase();
  for (let attempt = 0; attempt < 18; attempt += 1) {
    if (status === "completed" || status === "processed" || status === "ready") break;
    if (status === "failed" || status === "error") {
      throw new Error("Avatar SDK processing failed");
    }
    await sleep(2000);
    const pollRes = await fetch(`${AVATAR_SDK_BASE}/avatars/${encodeURIComponent(avatarId)}/`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (pollRes.ok) {
      const polled = (await pollRes.json()) as AvatarSdkRecord;
      status = (polled.status || "").toLowerCase();
    }
  }

  if (status !== "completed" && status !== "processed" && status !== "ready") {
    throw new Error("Avatar SDK generation timed out");
  }

  const modelRes = await fetch(`${AVATAR_SDK_BASE}/avatars/${encodeURIComponent(avatarId)}/model`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!modelRes.ok) {
    throw new Error(`Avatar SDK model download failed (${modelRes.status})`);
  }

  const glbBytes = new Uint8Array(await modelRes.arrayBuffer());
  if (!isValidGlbBytes(glbBytes)) {
    throw new Error("Avatar SDK returned an invalid GLB payload");
  }

  const glbPath = await uploadAvatarGlb(supabase, userId, "body", glbBytes);
  return {
    ok: true,
    provider: "avatarsdk",
    status: "ready",
    avatarStyle,
    avatarGlbPath: glbPath,
    jobId: avatarId,
    message: "Your 3D twin is ready!",
  };
}

export const avatarSdkAdapter: AvatarProviderAdapter = {
  id: "avatarsdk",

  isConfigured() {
    const { directToken, clientId, clientSecret } = getCredentials();
    return Boolean(directToken || (clientId && clientSecret));
  },

  async generateFromFace(
    input: PrivacyAvatarInput,
    supabase: AppSupabaseClient,
  ): Promise<AvatarGenerationOutput> {
    return runAvatarSdkPipeline(
      input.userId,
      input.facePhotos,
      input.avatarStyle ?? "realistic",
      supabase,
    );
  },

  async generateFromVideo(
    input: VideoAvatarInput,
    supabase: AppSupabaseClient,
  ): Promise<AvatarGenerationOutput> {
    return runAvatarSdkPipeline(
      input.userId,
      input.extractedFrames ?? [],
      input.avatarStyle ?? "realistic",
      supabase,
    );
  },
};
