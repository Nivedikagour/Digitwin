import { SAMPLE_MOCK_AVATAR_URL } from "./storage";
import type {
  AvatarGenerationOutput,
  AvatarProviderAdapter,
  PrivacyAvatarInput,
  VideoAvatarInput,
} from "./types";

export const mockAvatarAdapter: AvatarProviderAdapter = {
  id: "mock",

  isConfigured() {
    return true;
  },

  async generateFromVideo(input: VideoAvatarInput): Promise<AvatarGenerationOutput> {
    const style = input.avatarStyle ?? "stylized";
    return {
      ok: true,
      provider: "mock",
      status: "mock",
      avatarStyle: style,
      avatarGlbPath: SAMPLE_MOCK_AVATAR_URL,
      avatarHeadGlbPath: null,
      message:
        style === "stylized"
          ? "Activated Korean AI Reels stylized 3D twin matched to your body proportions."
          : "Dev/Mock mode active — loaded sample 3D avatar without spending API credits.",
      fallbackToMock: true,
    };
  },

  async generateFromFace(input: PrivacyAvatarInput): Promise<AvatarGenerationOutput> {
    const style = input.avatarStyle ?? "stylized";
    return {
      ok: true,
      provider: "mock",
      status: "mock",
      avatarStyle: style,
      avatarGlbPath: SAMPLE_MOCK_AVATAR_URL,
      avatarHeadGlbPath: null,
      message:
        style === "stylized"
          ? "Generated Korean AI Reels stylized 3D twin matched to your real skin tone, hair & measurements."
          : "Dev/Mock mode active — built parametric 3D twin from your measurements.",
      fallbackToMock: true,
    };
  },
};
