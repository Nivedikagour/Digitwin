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
      status: "ready",
      avatarStyle: style,
      avatarGlbPath: null,
      avatarHeadGlbPath: null,
      message:
        style === "stylized"
          ? "Your Korean Reels style 3D twin is ready!"
          : "Your 3D twin is ready!",
      fallbackToMock: true,
    };
  },

  async generateFromFace(input: PrivacyAvatarInput): Promise<AvatarGenerationOutput> {
    const style = input.avatarStyle ?? "stylized";
    return {
      ok: true,
      provider: "mock",
      status: "ready",
      avatarStyle: style,
      avatarGlbPath: null,
      avatarHeadGlbPath: null,
      message:
        style === "stylized"
          ? "Your Korean Reels style 3D twin is ready!"
          : "Your tailored 3D twin is ready!",
      fallbackToMock: true,
    };
  },
};
