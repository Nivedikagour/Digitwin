import { SAMPLE_MOCK_AVATAR_URL, decodeBase64Bytes, uploadAvatarGlb } from "./storage";
import type {
  AppSupabaseClient,
  AvatarGenerationOutput,
  AvatarProviderAdapter,
  VideoAvatarInput,
} from "./types";

type Sam3dResponse = {
  glb_base64?: string;
  job_id?: string;
  status?: string;
  message?: string;
};

export const sam3dBodyAdapter: AvatarProviderAdapter = {
  id: "sam3d-body",

  isConfigured() {
    return Boolean(process.env["SAM3D_SERVICE_URL"]?.trim());
  },

  async generateFromVideo(
    input: VideoAvatarInput,
    supabase: AppSupabaseClient,
  ): Promise<AvatarGenerationOutput> {
    const style = input.avatarStyle ?? "realistic";
    const baseUrl = process.env["SAM3D_SERVICE_URL"]?.trim()?.replace(/\/+$/, "");
    if (!baseUrl) {
      throw new Error("SAM3D_SERVICE_URL is not configured");
    }

    const response = await fetch(`${baseUrl}/reconstruct`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        user_id: input.userId,
        video_url: input.videoSignedUrl,
        max_frames: 12,
      }),
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => "");
      throw new Error(`SAM 3D Body service returned ${response.status}: ${errText.slice(0, 200)}`);
    }

    const contentType = response.headers.get("content-type") || "";
    if (
      contentType.includes("model/gltf-binary") ||
      contentType.includes("application/octet-stream")
    ) {
      const glbBytes = new Uint8Array(await response.arrayBuffer());
      const glbPath = await uploadAvatarGlb(supabase, input.userId, "body", glbBytes);
      return {
        ok: true,
        provider: "sam3d-body",
        status: "ready",
        avatarStyle: style,
        avatarGlbPath: glbPath,
        message: "Reconstructed 3D full-body mesh with Meta SAM 3D Body.",
      };
    }

    const payload = (await response.json()) as Sam3dResponse;
    if (payload.glb_base64) {
      const glbBytes = decodeBase64Bytes(payload.glb_base64);
      const glbPath = await uploadAvatarGlb(supabase, input.userId, "body", glbBytes);
      return {
        ok: true,
        provider: "sam3d-body",
        status: "ready",
        avatarStyle: style,
        avatarGlbPath: glbPath,
        jobId: payload.job_id ?? null,
        message: payload.message || "Reconstructed 3D body mesh via SAM 3D Body.",
      };
    }

    return {
      ok: true,
      provider: "sam3d-body",
      status: payload.status === "processing" ? "processing" : "mock",
      avatarStyle: style,
      avatarGlbPath: SAMPLE_MOCK_AVATAR_URL,
      jobId: payload.job_id ?? null,
      message: payload.message || "SAM 3D Body job queued.",
    };
  },
};
