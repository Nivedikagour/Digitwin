import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  getConfiguredAvatarCapabilities,
  runPrivacyAvatarPipeline,
  runVideoAvatarPipeline,
} from "@/server/avatar";
import { createAvaturnSessionUrl } from "@/server/avatar/avaturn.adapter";
import type { AvatarGenerationOutput } from "@/server/avatar/types";

const providerSchema = z.enum(["mock", "keenface", "avaturn", "sam3d-body"]).optional();
const styleSchema = z.enum(["realistic", "stylized"]).optional();

const photoFrameSchema = z.object({
  base64: z.string().min(1).max(15_000_000),
  mimeType: z.string().max(100),
  angle: z.enum(["front", "left", "right"]),
});

const videoAvatarInputSchema = z.object({
  videoStoragePath: z.string().min(1).max(500),
  extractedFrames: z.array(photoFrameSchema).max(3).optional(),
  gender: z.string().max(60).nullable().optional(),
  provider: providerSchema,
  avatarStyle: styleSchema,
});

const privacyAvatarInputSchema = z.object({
  facePhotos: z.array(photoFrameSchema).max(3).default([]),
  measurements: z.object({
    height_cm: z.number().min(100).max(240).nullable().optional(),
    weight_kg: z.number().min(25).max(250).nullable().optional(),
    chest_cm: z.number().min(50).max(180).nullable().optional(),
    waist_cm: z.number().min(40).max(180).nullable().optional(),
    hips_cm: z.number().min(50).max(190).nullable().optional(),
    shoulder_cm: z.number().min(25).max(90).nullable().optional(),
  }),
  bodyShape: z.string().max(60).nullable().optional(),
  skinTone: z.string().max(60).nullable().optional(),
  skinHex: z.string().max(20).nullable().optional(),
  hairStyle: z.string().max(60).nullable().optional(),
  hairColor: z.string().max(60).nullable().optional(),
  gender: z.string().max(60).nullable().optional(),
  provider: providerSchema,
  avatarStyle: styleSchema,
});

export const getAvatarProviderStatus = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async () => {
    return getConfiguredAvatarCapabilities();
  });

export const createAvaturnSession = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    return createAvaturnSessionUrl(context.userId);
  });

export const generateVideoAvatar = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => videoAvatarInputSchema.parse(input))
  .handler(async ({ data, context }): Promise<AvatarGenerationOutput> => {
    const { data: signed, error } = await context.supabase.storage
      .from("wardrobe")
      .createSignedUrl(data.videoStoragePath, 15 * 60);

    if (error || !signed?.signedUrl) {
      throw new Error(error?.message || "Could not create signed URL for uploaded scan video.");
    }

    return runVideoAvatarPipeline(
      {
        userId: context.userId,
        videoStoragePath: data.videoStoragePath,
        videoSignedUrl: signed.signedUrl,
        extractedFrames: data.extractedFrames,
        gender: data.gender,
        avatarStyle: data.avatarStyle,
      },
      context.supabase,
      data.provider,
    );
  });

export const generatePrivacyAvatar = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => privacyAvatarInputSchema.parse(input))
  .handler(async ({ data, context }): Promise<AvatarGenerationOutput> => {
    return runPrivacyAvatarPipeline(
      {
        userId: context.userId,
        facePhotos: data.facePhotos,
        measurements: data.measurements,
        bodyShape: data.bodyShape,
        skinTone: data.skinTone,
        skinHex: data.skinHex,
        hairStyle: data.hairStyle,
        hairColor: data.hairColor,
        gender: data.gender,
        avatarStyle: data.avatarStyle,
      },
      context.supabase,
      data.provider,
    );
  });
