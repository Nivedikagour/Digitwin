export type FaceQualityReport = {
  skinHex: string;
  brightness: number;
  width: number;
  height: number;
  lowLightWarning: boolean;
  lowResWarning: boolean;
};

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return `#${[clamp(r), clamp(g), clamp(b)].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}

/**
 * Samples the central facial region on an uploaded selfie to extract the user's true
 * skin tone hex and check lighting/resolution before invoking paid 3D avatar APIs.
 */
export async function analyzeFacePhoto(file: File): Promise<FaceQualityReport> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Could not decode face image"));
      el.src = url;
    });

    const width = img.naturalWidth || 0;
    const height = img.naturalHeight || 0;
    const sampleSize = 96;
    const canvas = document.createElement("canvas");
    canvas.width = sampleSize;
    canvas.height = sampleSize;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return {
        skinHex: "#d6a584",
        brightness: 128,
        width,
        height,
        lowLightWarning: false,
        lowResWarning: width < 256 || height < 256,
      };
    }

    ctx.drawImage(img, 0, 0, sampleSize, sampleSize);
    // Sample central 36% box (cheek / forehead / nose bridge zone)
    const start = Math.floor(sampleSize * 0.32);
    const span = Math.floor(sampleSize * 0.36);
    const data = ctx.getImageData(start, start, span, span).data;

    let rSum = 0;
    let gSum = 0;
    let bSum = 0;
    let lumSum = 0;
    let count = 0;

    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      // Exclude extreme shadows and specular highlights so skin pigment stays accurate
      if (lum > 35 && lum < 238) {
        rSum += r;
        gSum += g;
        bSum += b;
        lumSum += lum;
        count += 1;
      }
    }

    const avgR = count ? rSum / count : 214;
    const avgG = count ? gSum / count : 165;
    const avgB = count ? bSum / count : 132;
    const avgLum = count ? lumSum / count : 128;

    return {
      skinHex: rgbToHex(avgR, avgG, avgB),
      brightness: Math.round(avgLum),
      width,
      height,
      lowLightWarning: avgLum < 68,
      lowResWarning: width < 256 || height < 256,
    };
  } finally {
    URL.revokeObjectURL(url);
  }
}
