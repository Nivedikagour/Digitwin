import { avaturnAdapter } from "./avaturn.adapter";
import { keenFaceAdapter } from "./keenface.adapter";
import { mockAvatarAdapter } from "./mock.adapter";
import { sam3dBodyAdapter } from "./sam3d-body.adapter";
import { decodeBase64Bytes } from "./storage";
import type {
  AppSupabaseClient,
  AvatarGenerationOutput,
  AvatarProviderAdapter,
  AvatarProviderId,
  FacePhotoInput,
  PrivacyAvatarInput,
  VideoAvatarInput,
} from "./types";

const ADAPTERS: Record<AvatarProviderId, AvatarProviderAdapter> = {
  mock: mockAvatarAdapter,
  keenface: keenFaceAdapter,
  avaturn: avaturnAdapter,
  "sam3d-body": sam3dBodyAdapter,
};

export function getConfiguredAvatarCapabilities() {
  const envProvider = (process.env["AVATAR_PROVIDER"] || "avaturn")
    .trim()
    .toLowerCase() as AvatarProviderId;
  return {
    activeProvider: envProvider in ADAPTERS ? envProvider : "mock",
    providers: {
      mock: true,
      keenface: keenFaceAdapter.isConfigured(),
      avaturn: avaturnAdapter.isConfigured(),
      avaturnWebSdk: true,
      "sam3d-body": sam3dBodyAdapter.isConfigured(),
    },
  };
}

function hasValidPhotoInput(photos: FacePhotoInput[] | undefined): boolean {
  if (!photos || photos.length === 0) return false;
  return photos.some((p) => decodeBase64Bytes(p.base64).byteLength >= 1024);
}

/**
 * Builds an ordered fallback chain:
 * - Privacy-First flow: Avaturn REST -> KeenFace -> Korean AI Reels local twin
 * - Video flow: SAM 3D Body -> Avaturn REST (via keyframes) -> KeenFace (via keyframes) -> Korean AI Reels local twin
 */
function buildFallbackChain(
  preferred: AvatarProviderId | undefined,
  flow: "video" | "describe",
): AvatarProviderAdapter[] {
  if (preferred === "mock") {
    return [mockAvatarAdapter];
  }

  const envDefault = (process.env["AVATAR_PROVIDER"] || "avaturn")
    .trim()
    .toLowerCase() as AvatarProviderId;

  const baseOrder: AvatarProviderId[] =
    flow === "video"
      ? ["sam3d-body", "avaturn", "keenface", "mock"]
      : ["avaturn", "keenface", "mock"];

  const orderedIds: AvatarProviderId[] = [];
  if (preferred && preferred in ADAPTERS) orderedIds.push(preferred);
  else if (envDefault in ADAPTERS && envDefault !== "mock") orderedIds.push(envDefault);

  for (const id of baseOrder) {
    if (!orderedIds.includes(id)) orderedIds.push(id);
  }

  return orderedIds
    .map((id) => ADAPTERS[id])
    .filter((adapter) => adapter.id === "mock" || adapter.isConfigured());
}

export async function runVideoAvatarPipeline(
  input: VideoAvatarInput,
  supabase: AppSupabaseClient,
  preferredProvider?: AvatarProviderId,
): Promise<AvatarGenerationOutput> {
  const chain = buildFallbackChain(preferredProvider, "video");
  const attempted: string[] = [];
  const failureReasons: string[] = [];
  const hasFrames = hasValidPhotoInput(input.extractedFrames);

  for (const adapter of chain) {
    if (adapter.id === "mock") {
      const fallbackStyle =
        failureReasons.length > 0 ? "stylized" : (input.avatarStyle ?? "stylized");
      const mockRes = await mockAvatarAdapter.generateFromVideo!(
        { ...input, avatarStyle: fallbackStyle },
        supabase,
      );
      return {
        ...mockRes,
        fallbackChainUsed: [...attempted, "mock"],
        message:
          failureReasons.length > 0
            ? `Cloud 3D SDK unavailable (${failureReasons[0]}); activated Korean AI Reels 3D twin matched to your proportions.`
            : mockRes.message,
      };
    }

    // Credit-saving guard: never call KeenFace/Avaturn photo APIs without valid extracted frames
    if ((adapter.id === "avaturn" || adapter.id === "keenface") && !hasFrames) {
      failureReasons.push(`${adapter.id}: no extracted video keyframes`);
      continue;
    }

    if (!adapter.generateFromVideo) continue;
    attempted.push(adapter.id);
    try {
      const result = await adapter.generateFromVideo(input, supabase);
      if (result.ok && !result.fallbackToMock) {
        return { ...result, fallbackChainUsed: attempted };
      }
      failureReasons.push(`${adapter.id}: ${result.message}`);
    } catch (error) {
      const msg = error instanceof Error ? error.message : "error";
      console.warn(`[avatar:${adapter.id}] Video generation failed:`, msg);
      failureReasons.push(`${adapter.id}: ${msg}`);
    }
  }

  return mockAvatarAdapter.generateFromVideo!({ ...input, avatarStyle: "stylized" }, supabase);
}

export async function runPrivacyAvatarPipeline(
  input: PrivacyAvatarInput,
  supabase: AppSupabaseClient,
  preferredProvider?: AvatarProviderId,
): Promise<AvatarGenerationOutput> {
  const hasPhotos = hasValidPhotoInput(input.facePhotos);

  // Credit-saving guard: if user entered measurements without uploading a photo,
  // build the measurement-scaled Korean AI / parametric 3D twin without calling paid photo APIs.
  if (!hasPhotos) {
    const mockRes = await mockAvatarAdapter.generateFromFace!(
      { ...input, avatarStyle: input.avatarStyle ?? "stylized" },
      supabase,
    );
    return {
      ...mockRes,
      fallbackChainUsed: ["mock"],
      message:
        "Built measurement-scaled 3D twin from your body proportions (no photo credits spent).",
    };
  }

  const chain = buildFallbackChain(preferredProvider, "describe");
  const attempted: string[] = [];
  const failureReasons: string[] = [];

  for (const adapter of chain) {
    if (adapter.id === "mock") {
      const fallbackStyle =
        failureReasons.length > 0 || !preferredProvider
          ? "stylized"
          : (input.avatarStyle ?? "stylized");
      const mockRes = await mockAvatarAdapter.generateFromFace!(
        { ...input, avatarStyle: fallbackStyle },
        supabase,
      );
      return {
        ...mockRes,
        fallbackChainUsed: [...attempted, "mock"],
        message:
          failureReasons.length > 0
            ? `Primary 3D SDK unavailable (${failureReasons.join(" → ")}); switched to Korean AI Reels 3D twin matched to your skin tone, hair & measurements.`
            : mockRes.message,
      };
    }

    if (!adapter.generateFromFace) continue;
    attempted.push(adapter.id);
    try {
      const result = await adapter.generateFromFace(input, supabase);
      if (result.ok && !result.fallbackToMock) {
        return { ...result, fallbackChainUsed: attempted };
      }
      failureReasons.push(`${adapter.id}: ${result.message}`);
    } catch (error) {
      const msg = error instanceof Error ? error.message : "error";
      console.warn(`[avatar:${adapter.id}] Face generation failed:`, msg);
      failureReasons.push(`${adapter.id}: ${msg}`);
    }
  }

  return mockAvatarAdapter.generateFromFace!({ ...input, avatarStyle: "stylized" }, supabase);
}
