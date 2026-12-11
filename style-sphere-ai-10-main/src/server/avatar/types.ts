import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

export type AvatarProviderId = "mock" | "keenface" | "avaturn" | "avatarsdk" | "sam3d-body";
export type AvatarStyleMode = "realistic" | "stylized";

export type FacePhotoInput = {
  base64: string;
  mimeType: string;
  angle: "front" | "left" | "right";
};

export type AvatarMeasurements = {
  height_cm?: number | null;
  weight_kg?: number | null;
  chest_cm?: number | null;
  waist_cm?: number | null;
  hips_cm?: number | null;
  shoulder_cm?: number | null;
};

export type VideoAvatarInput = {
  userId: string;
  videoStoragePath: string;
  videoSignedUrl: string;
  extractedFrames?: FacePhotoInput[];
  gender?: string | null;
  avatarStyle?: AvatarStyleMode;
};

export type PrivacyAvatarInput = {
  userId: string;
  facePhotos: FacePhotoInput[];
  measurements: AvatarMeasurements;
  bodyShape?: string | null;
  skinTone?: string | null;
  skinHex?: string | null;
  hairStyle?: string | null;
  hairColor?: string | null;
  gender?: string | null;
  avatarStyle?: AvatarStyleMode;
};

export type DetectedAppearanceTraits = {
  skinHex?: string | null;
  skinTone?: string | null;
  hairStyle?: string | null;
  hairColor?: string | null;
  faceShape?: string | null;
  eyeShape?: string | null;
  eyeColor?: string | null;
  gender?: string | null;
};

export type AvatarGenerationOutput = {
  ok: boolean;
  provider: AvatarProviderId;
  status: "ready" | "processing" | "mock" | "failed";
  avatarStyle: AvatarStyleMode;
  avatarGlbPath?: string | null;
  avatarHeadGlbPath?: string | null;
  jobId?: string | null;
  message: string;
  fallbackToMock?: boolean;
  fallbackChainUsed?: string[];
  detectedTraits?: DetectedAppearanceTraits;
};

export type AppSupabaseClient = SupabaseClient<Database>;

export interface AvatarProviderAdapter {
  readonly id: AvatarProviderId;
  isConfigured(): boolean;
  generateFromVideo?(
    input: VideoAvatarInput,
    supabase: AppSupabaseClient,
  ): Promise<AvatarGenerationOutput>;
  generateFromFace?(
    input: PrivacyAvatarInput,
    supabase: AppSupabaseClient,
  ): Promise<AvatarGenerationOutput>;
  getJobStatus?(
    jobId: string,
    userId: string,
    supabase: AppSupabaseClient,
  ): Promise<AvatarGenerationOutput>;
}
