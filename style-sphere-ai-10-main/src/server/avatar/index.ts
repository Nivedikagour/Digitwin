import { avaturnAdapter } from "./avaturn.adapter";
import { avatarSdkAdapter } from "./avatarsdk.adapter";
import { analyzeUserAppearanceWithGemini } from "./gemini-polish";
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
  avatarsdk: avatarSdkAdapter,
  "sam3d-body": sam3dBodyAdapter,
};

function normalizeProviderId(raw?: string): AvatarProviderId {
  const cleaned = (raw || "avaturn").trim().toLowerCase();
  if (cleaned === "avatar sdk api" || cleaned === "avatar sdk" || cleaned === "avatar-sdk") {
    return "avatarsdk";
  }
  return cleaned in ADAPTERS ? (cleaned as AvatarProviderId) : "mock";
}

export function getConfiguredAvatarCapabilities() {
  const activeProvider = normalizeProviderId(process.env["AVATAR_PROVIDER"]);
  return {
    activeProvider,
    providers: {
      mock: true,
      keenface: keenFaceAdapter.isConfigured(),
      avaturn: avaturnAdapter.isConfigured(),
      avatarsdk: avatarSdkAdapter.isConfigured(),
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

  const envDefault = normalizeProviderId(process.env["AVATAR_PROVIDER"]);

  const baseOrder: AvatarProviderId[] =
    flow === "video"
      ? ["sam3d-body", "avaturn", "avatarsdk", "keenface", "mock"]
      : ["avaturn", "avatarsdk", "keenface", "mock"];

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
  const hasFrames = hasValidPhotoInput(input.extractedFrames);
  const detectedTraits =
    hasFrames && input.extractedFrames
      ? await analyzeUserAppearanceWithGemini(input.extractedFrames).catch(() => null)
      : null;

  const enrichedInput: VideoAvatarInput = {
    ...input,
    gender: input.gender ?? detectedTraits?.gender ?? null,
  };

  for (const adapter of chain) {
    if (adapter.id === "mock") {
      const targetStyle = input.avatarStyle ?? "stylized";
      const mockRes = await mockAvatarAdapter.generateFromVideo!(
        { ...enrichedInput, avatarStyle: targetStyle },
        supabase,
      );
      return {
        ...mockRes,
        detectedTraits: detectedTraits ?? undefined,
        fallbackChainUsed: [...attempted, "mock"],
        message:
          targetStyle === "stylized"
            ? "Your Korean Reels style 3D twin is ready!"
            : "Your 3D twin is ready!",
      };
    }

    if (
      (adapter.id === "avaturn" || adapter.id === "avatarsdk" || adapter.id === "keenface") &&
      !hasFrames
    ) {
      continue;
    }

    if (!adapter.generateFromVideo) continue;
    attempted.push(adapter.id);
    try {
      const result = await adapter.generateFromVideo(enrichedInput, supabase);
      if (result.ok && !result.fallbackToMock) {
        return {
          ...result,
          detectedTraits: detectedTraits ?? undefined,
          fallbackChainUsed: attempted,
        };
      }
    } catch (error) {
      const msg = error instanceof Error ? error.message : "error";
      console.warn(`[avatar:${adapter.id}] Video generation failed:`, msg);
    }
  }

  const fallbackRes = await mockAvatarAdapter.generateFromVideo!(
    { ...enrichedInput, avatarStyle: input.avatarStyle ?? "stylized" },
    supabase,
  );
  return {
    ...fallbackRes,
    detectedTraits: detectedTraits ?? undefined,
  };
}

export async function runPrivacyAvatarPipeline(
  input: PrivacyAvatarInput,
  supabase: AppSupabaseClient,
  preferredProvider?: AvatarProviderId,
): Promise<AvatarGenerationOutput> {
  const hasPhotos = hasValidPhotoInput(input.facePhotos);
  const detectedTraits = hasPhotos
    ? await analyzeUserAppearanceWithGemini(input.facePhotos).catch(() => null)
    : null;

  const enrichedInput: PrivacyAvatarInput = {
    ...input,
    skinHex: detectedTraits?.skinHex ?? input.skinHex,
    skinTone: input.skinTone ?? detectedTraits?.skinTone,
    hairStyle: input.hairStyle ?? detectedTraits?.hairStyle,
    hairColor: input.hairColor ?? detectedTraits?.hairColor,
    gender: input.gender ?? detectedTraits?.gender,
  };

  // If user entered measurements without uploading a photo, build the measurement-tailored
  // parametric 3D twin directly without calling photo-based 3D reconstruction.
  if (!hasPhotos) {
    const mockRes = await mockAvatarAdapter.generateFromFace!(
      { ...enrichedInput, avatarStyle: input.avatarStyle ?? "stylized" },
      supabase,
    );
    return {
      ...mockRes,
      fallbackChainUsed: ["mock"],
      message: "Your measurement-tailored 3D twin is ready!",
    };
  }

  const chain = buildFallbackChain(preferredProvider, "describe");
  const attempted: string[] = [];

  for (const adapter of chain) {
    if (adapter.id === "mock") {
      const targetStyle = input.avatarStyle ?? "stylized";
      const mockRes = await mockAvatarAdapter.generateFromFace!(
        { ...enrichedInput, avatarStyle: targetStyle },
        supabase,
      );
      return {
        ...mockRes,
        detectedTraits: detectedTraits ?? undefined,
        fallbackChainUsed: [...attempted, "mock"],
        message:
          targetStyle === "stylized"
            ? "Your Korean Reels style 3D twin is ready!"
            : "Your tailored 3D twin is ready!",
      };
    }

    if (!adapter.generateFromFace) continue;
    attempted.push(adapter.id);
    try {
      const result = await adapter.generateFromFace(enrichedInput, supabase);
      if (result.ok && !result.fallbackToMock) {
        return {
          ...result,
          detectedTraits: detectedTraits ?? undefined,
          fallbackChainUsed: attempted,
        };
      }
    } catch (error) {
      const msg = error instanceof Error ? error.message : "error";
      console.warn(`[avatar:${adapter.id}] Face generation failed:`, msg);
    }
  }

  const fallbackRes = await mockAvatarAdapter.generateFromFace!(
    { ...enrichedInput, avatarStyle: input.avatarStyle ?? "stylized" },
    supabase,
  );
  return {
    ...fallbackRes,
    detectedTraits: detectedTraits ?? undefined,
  };
}
