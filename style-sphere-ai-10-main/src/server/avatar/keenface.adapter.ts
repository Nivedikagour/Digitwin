import {
  SAMPLE_MOCK_AVATAR_URL,
  decodeBase64Bytes,
  isValidGlbBytes,
  toBlobPart,
  uploadAvatarGlb,
} from "./storage";
import type {
  AppSupabaseClient,
  AvatarGenerationOutput,
  AvatarProviderAdapter,
  AvatarStyleMode,
  FacePhotoInput,
  PrivacyAvatarInput,
  VideoAvatarInput,
} from "./types";

const KEENFACE_BASE_URL = "https://api.keenface.ai/v2";

type KeenFaceHeadResponse = {
  id?: string;
  status?: string;
  data?: { id?: string; status?: string; url?: string; time_sec?: number };
  url?: string;
  time_sec?: number;
};

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchKeenFaceGlbUrl(headId: string, apiKey: string): Promise<string | null> {
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const res = await fetch(
      `${KEENFACE_BASE_URL}/heads/${encodeURIComponent(headId)}/model?mesh_format=glb`,
      {
        headers: { Authorization: `Bearer ${apiKey}` },
      },
    );

    if (res.status === 202 || res.status === 425) {
      const retryData = (await res.json().catch(() => ({}))) as KeenFaceHeadResponse;
      const waitSec = Math.min(8, Math.max(2, retryData.data?.time_sec ?? retryData.time_sec ?? 3));
      await sleep(waitSec * 1000);
      continue;
    }

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      throw new Error(`KeenFace model download failed (${res.status}): ${errText.slice(0, 200)}`);
    }

    const json = (await res.json()) as KeenFaceHeadResponse;
    const downloadUrl = json.data?.url ?? json.url;
    if (downloadUrl) return downloadUrl;

    const waitSec = Math.min(6, Math.max(2, json.data?.time_sec ?? json.time_sec ?? 2));
    await sleep(waitSec * 1000);
  }
  return null;
}

async function reconstructKeenFaceHead(
  userId: string,
  photos: FacePhotoInput[],
  avatarStyle: AvatarStyleMode,
  supabase: AppSupabaseClient,
): Promise<AvatarGenerationOutput> {
  const apiKey = process.env["KEENFACE_API_KEY"]?.trim();
  if (!apiKey) {
    throw new Error("KEENFACE_API_KEY is not configured");
  }

  const validPhotos = photos.filter((p) => decodeBase64Bytes(p.base64).byteLength >= 1024);
  if (validPhotos.length === 0) {
    throw new Error("At least one valid photo (>=1KB) is required for KeenFace");
  }

  const form = new FormData();
  validPhotos.forEach((photo, index) => {
    const bytes = decodeBase64Bytes(photo.base64);
    const ext = photo.mimeType.includes("png") ? "png" : "jpg";
    form.append(
      "photos",
      new Blob([toBlobPart(bytes)], { type: photo.mimeType || "image/jpeg" }),
      `face-${photo.angle}-${index}.${ext}`,
    );
  });

  const createRes = await fetch(`${KEENFACE_BASE_URL}/heads?wait`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Idempotency-Key": crypto.randomUUID(),
    },
    body: form,
  });

  if (!createRes.ok) {
    const body = await createRes.text().catch(() => "");
    throw new Error(`KeenFace /v2/heads returned ${createRes.status}: ${body.slice(0, 200)}`);
  }

  const created = (await createRes.json()) as KeenFaceHeadResponse;
  const headId = created.data?.id ?? created.id;
  if (!headId) {
    throw new Error("KeenFace response did not include a head id");
  }

  const signedGlbUrl = await fetchKeenFaceGlbUrl(headId, apiKey);
  if (!signedGlbUrl) {
    throw new Error("KeenFace head processing did not finish within timeout");
  }

  const glbRes = await fetch(signedGlbUrl);
  if (!glbRes.ok) {
    throw new Error(`Failed to fetch KeenFace GLB (${glbRes.status})`);
  }
  const glbBytes = new Uint8Array(await glbRes.arrayBuffer());
  if (!isValidGlbBytes(glbBytes)) {
    throw new Error("KeenFace returned an invalid GLB payload");
  }

  const headPath = await uploadAvatarGlb(supabase, userId, "head", glbBytes);

  return {
    ok: true,
    provider: "keenface",
    status: "ready",
    avatarStyle,
    avatarGlbPath: SAMPLE_MOCK_AVATAR_URL,
    avatarHeadGlbPath: headPath,
    jobId: headId,
    message: "Generated 3D head via KeenFace and paired with your measurement-scaled body.",
  };
}

export const keenFaceAdapter: AvatarProviderAdapter = {
  id: "keenface",

  isConfigured() {
    return Boolean(process.env["KEENFACE_API_KEY"]?.trim());
  },

  async generateFromFace(
    input: PrivacyAvatarInput,
    supabase: AppSupabaseClient,
  ): Promise<AvatarGenerationOutput> {
    return reconstructKeenFaceHead(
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
    return reconstructKeenFaceHead(
      input.userId,
      input.extractedFrames ?? [],
      input.avatarStyle ?? "realistic",
      supabase,
    );
  },

  async getJobStatus(
    jobId: string,
    userId: string,
    supabase: AppSupabaseClient,
  ): Promise<AvatarGenerationOutput> {
    const apiKey = process.env["KEENFACE_API_KEY"]?.trim();
    if (!apiKey) {
      return {
        ok: false,
        provider: "keenface",
        status: "failed",
        avatarStyle: "realistic",
        message: "KEENFACE_API_KEY is not configured.",
      };
    }

    const signedGlbUrl = await fetchKeenFaceGlbUrl(jobId, apiKey);
    if (!signedGlbUrl) {
      return {
        ok: true,
        provider: "keenface",
        status: "processing",
        avatarStyle: "realistic",
        jobId,
        message: "KeenFace head is still processing.",
      };
    }

    const glbRes = await fetch(signedGlbUrl);
    if (!glbRes.ok) {
      throw new Error(`Failed to download KeenFace GLB (${glbRes.status})`);
    }
    const glbBytes = new Uint8Array(await glbRes.arrayBuffer());
    if (!isValidGlbBytes(glbBytes)) {
      throw new Error("KeenFace returned an invalid GLB payload");
    }
    const headPath = await uploadAvatarGlb(supabase, userId, "head", glbBytes);
    return {
      ok: true,
      provider: "keenface",
      status: "ready",
      avatarStyle: "realistic",
      avatarGlbPath: SAMPLE_MOCK_AVATAR_URL,
      avatarHeadGlbPath: headPath,
      jobId,
      message: "KeenFace 3D head ready.",
    };
  },
};
