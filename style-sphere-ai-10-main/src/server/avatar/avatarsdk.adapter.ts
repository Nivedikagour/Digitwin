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
      process.env["AVATAR_SDK_API"] ||
      process.env["AVATAR_SDK_TOKEN"] ||
      process.env["AVATARSDK_API_KEY"] ||
      process.env["AVATARSDK_API"] ||
      process.env["AVATARSDK_TOKEN"] ||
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

type AvatarSdkExport = {
  code?: string;
  id?: string;
  status?: string;
  files?: Array<{
    identity?: string;
    file?: string;
    url?: string;
  }>;
};

async function fetchAvatarSdkGlbBytes(avatarId: string, token: string): Promise<Uint8Array> {
  // 1. Try direct /model endpoint first
  const modelRes = await fetch(`${AVATAR_SDK_BASE}/avatars/${encodeURIComponent(avatarId)}/model`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (modelRes.ok) {
    const directBytes = new Uint8Array(await modelRes.arrayBuffer());
    if (isValidGlbBytes(directBytes)) return directBytes;
  }

  // 2. Otherwise check / trigger /exports/ for GLB output
  const listRes = await fetch(
    `${AVATAR_SDK_BASE}/avatars/${encodeURIComponent(avatarId)}/exports/`,
    {
      headers: { Authorization: `Bearer ${token}` },
    },
  );
  if (listRes.ok) {
    const exportsList = (await listRes.json().catch(() => [])) as AvatarSdkExport[];
    for (const exp of Array.isArray(exportsList) ? exportsList : []) {
      const expId = exp.code ?? exp.id;
      const fileUrl =
        exp.files?.find((f) => (f.url || f.file || "").toLowerCase().includes(".glb"))?.url ??
        exp.files?.find((f) => (f.url || f.file || "").toLowerCase().includes(".glb"))?.file ??
        (expId
          ? `${AVATAR_SDK_BASE}/avatars/${encodeURIComponent(avatarId)}/exports/${encodeURIComponent(expId)}/files/avatar/file/`
          : null);
      if (fileUrl) {
        const dl = await fetch(fileUrl, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (dl.ok) {
          const bytes = new Uint8Array(await dl.arrayBuffer());
          if (isValidGlbBytes(bytes)) return bytes;
        }
      }
    }
  }

  throw new Error("Avatar SDK model download failed or returned an unsupported format");
}

async function runAvatarSdkPipeline(
  userId: string,
  photos: FacePhotoInput[],
  gender: string | null | undefined,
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

  const { directToken, clientId, clientSecret } = getCredentials();
  if (!directToken && !(clientId && clientSecret)) {
    // Delegate to the deployed Supabase Edge Function when secrets live in Supabase Functions
    const edgeFnName = (process.env["AVATAR_SDK_EDGE_FUNCTION"] || "generate-avatar").trim();
    const { data, error } = await supabase.functions.invoke(edgeFnName, {
      body: {
        imageBase64: front.base64,
        mimeType: front.mimeType || "image/jpeg",
        gender: gender ?? null,
        avatarStyle,
      },
    });
    if (error) {
      throw new Error(`Supabase function ${edgeFnName} failed: ${error.message}`);
    }
    const result = data as {
      ok?: boolean;
      avatarGlbPath?: string | null;
      jobId?: string | null;
      message?: string;
      error?: string;
    } | null;
    if (!result?.ok || !result.avatarGlbPath) {
      throw new Error(result?.error || "Supabase generate-avatar did not return avatarGlbPath");
    }
    return {
      ok: true,
      provider: "avatarsdk",
      status: "ready",
      avatarStyle,
      avatarGlbPath: result.avatarGlbPath,
      jobId: result.jobId ?? null,
      message: result.message || "Your 3D twin is ready!",
    };
  }

  const token = await resolveAccessToken();
  const ext = front.mimeType.includes("png") ? "png" : "jpg";
  const form = new FormData();
  form.append("name", `digitwin-${userId.slice(0, 8)}`);
  if (gender) {
    form.append(
      "pipeline_subtype",
      gender.toLowerCase().includes("male") && !gender.toLowerCase().includes("female")
        ? "male"
        : "female",
    );
  }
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

  const glbBytes = await fetchAvatarSdkGlbBytes(avatarId, token);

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
    return Boolean(
      directToken ||
      (clientId && clientSecret) ||
      process.env["AVATAR_SDK_EDGE_FUNCTION"] ||
      process.env["SUPABASE_URL"],
    );
  },

  async generateFromFace(
    input: PrivacyAvatarInput,
    supabase: AppSupabaseClient,
  ): Promise<AvatarGenerationOutput> {
    return runAvatarSdkPipeline(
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
    return runAvatarSdkPipeline(
      input.userId,
      input.extractedFrames ?? [],
      input.gender,
      input.avatarStyle ?? "realistic",
      supabase,
    );
  },
};
