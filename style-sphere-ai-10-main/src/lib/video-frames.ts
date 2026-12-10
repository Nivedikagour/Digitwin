import type { FacePhotoInput } from "@/server/avatar/types";

/**
 * Extracts up to 3 keyframes (front, left, right) from a user-uploaded 360° video
 * directly in the browser so Avaturn / KeenFace can reconstruct a 3D model without
 * requiring a local ffmpeg/GPU server.
 */
export async function extractVideoFrames(file: File): Promise<FacePhotoInput[]> {
  if (typeof document === "undefined") return [];

  const objectUrl = URL.createObjectURL(file);
  const video = document.createElement("video");
  video.muted = true;
  video.playsInline = true;
  video.preload = "auto";
  video.src = objectUrl;

  try {
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("Video metadata timeout")), 8000);
      video.onloadedmetadata = () => {
        clearTimeout(timer);
        resolve();
      };
      video.onerror = () => {
        clearTimeout(timer);
        reject(new Error("Unsupported video codec"));
      };
    });

    const duration = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 4;
    const width = Math.min(720, video.videoWidth || 512);
    const height = Math.max(
      256,
      Math.round((width / (video.videoWidth || 512)) * (video.videoHeight || 512)),
    );

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return [];

    const targets: Array<{ ratio: number; angle: FacePhotoInput["angle"] }> = [
      { ratio: 0.15, angle: "front" },
      { ratio: 0.45, angle: "left" },
      { ratio: 0.75, angle: "right" },
    ];

    const frames: FacePhotoInput[] = [];
    for (const target of targets) {
      const seekTime = Math.min(
        Math.max(0.1, duration * target.ratio),
        Math.max(0.1, duration - 0.1),
      );
      await new Promise<void>((resolve) => {
        const timer = setTimeout(resolve, 2500);
        video.onseeked = () => {
          clearTimeout(timer);
          resolve();
        };
        video.currentTime = seekTime;
      });

      ctx.drawImage(video, 0, 0, width, height);
      const dataUrl = canvas.toDataURL("image/jpeg", 0.88);
      const commaIdx = dataUrl.indexOf(",");
      const base64 = commaIdx !== -1 ? dataUrl.slice(commaIdx + 1) : dataUrl;
      if (base64.length > 1500) {
        frames.push({
          base64,
          mimeType: "image/jpeg",
          angle: target.angle,
        });
      }
    }

    return frames;
  } catch {
    return [];
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
