import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Html, Lightformer, OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import { GLTFLoader, type GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import type {
  AvatarVisualStyle,
  CameraPreset,
  ResolvedGarmentSlot,
  ResolvedGarments,
} from "./Avatar3D";
import type { ProfileRow } from "@/lib/database.types";

const STUDIO_GLB_URL = "/models/studio-twin.glb";

const SKIN_TONE_HEX: Record<string, string> = {
  Fair: "#f3d5c3",
  Light: "#e8c0a6",
  Medium: "#d49f7d",
  Olive: "#bf8f69",
  Tan: "#a5704c",
  Deep: "#6e442c",
};

const HAIR_COLOR_HEX: Record<string, string> = {
  Black: "#1c191b",
  "Dark brown": "#382721",
  Brown: "#5b3e2e",
  Auburn: "#7b3928",
  Blonde: "#cfb07a",
  Grey: "#9c9ea4",
};

const EYE_COLOR_HEX: Record<string, string> = {
  Brown: "#4e3424",
  "Dark brown": "#2b1b14",
  Hazel: "#6b5a34",
  Green: "#3c694a",
  Blue: "#3b6594",
  Grey: "#6d757d",
};

/**
 * Converts CSS oklch(L C H) or any CSS color into a Three.js-safe #rrggbb hex string,
 * because THREE.Color does not parse oklch(...) and throws/breaks R3F rendering.
 */
function toThreeHex(raw: string | null | undefined, fallback = "#d6c8bc"): string {
  if (!raw) return fallback;
  const trimmed = raw.trim();
  if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(trimmed)) return trimmed;

  const match = trimmed.match(/^oklch\(\s*([\d.]+%?)\s+([\d.]+)\s+([\d.]+)(?:deg)?/i);
  if (match) {
    const lRaw = match[1];
    const L = lRaw.endsWith("%") ? parseFloat(lRaw) / 100 : parseFloat(lRaw);
    const C = parseFloat(match[2]);
    const H = (parseFloat(match[3]) * Math.PI) / 180;
    const a = C * Math.cos(H);
    const b = C * Math.sin(H);

    const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
    const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
    const s_ = L - 0.0894841775 * a - 1.291485548 * b;

    const l = l_ * l_ * l_;
    const m = m_ * m_ * m_;
    const s = s_ * s_ * s_;

    const linR = +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
    const linG = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
    const linB = -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s;

    const toSrgb = (v: number) => {
      const clamped = Math.max(0, Math.min(1, v));
      const gamma =
        clamped <= 0.0031308 ? 12.92 * clamped : 1.055 * Math.pow(clamped, 1 / 2.4) - 0.055;
      return Math.round(gamma * 255)
        .toString(16)
        .padStart(2, "0");
    };
    return `#${toSrgb(linR)}${toSrgb(linG)}${toSrgb(linB)}`;
  }

  try {
    const c = new THREE.Color(trimmed);
    return `#${c.getHexString()}`;
  } catch {
    return fallback;
  }
}

const CAMERA_PRESETS: Record<
  CameraPreset,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  full: { pos: [0, 0.25, 4.8], target: [0, 0.02, 0] },
  upper: { pos: [0, 0.55, 2.75], target: [0, 0.42, 0] },
  face: { pos: [0, 1.05, 1.85], target: [0, 0.98, 0] },
};

function resolveSkinColor(profile?: ProfileRow | null): string {
  if (profile?.avatar_skin_hex && /^#[0-9a-f]{6}$/i.test(profile.avatar_skin_hex)) {
    return profile.avatar_skin_hex;
  }
  if (profile?.skin_tone && profile.skin_tone in SKIN_TONE_HEX) {
    return SKIN_TONE_HEX[profile.skin_tone];
  }
  return "#e5bca3";
}

function resolveHairColor(profile?: ProfileRow | null): string {
  if (profile?.hair_color && profile.hair_color in HAIR_COLOR_HEX) {
    return HAIR_COLOR_HEX[profile.hair_color];
  }
  return "#2a1e1a";
}

function resolveEyeColor(profile?: ProfileRow | null): string {
  if (profile?.eye_color && profile.eye_color in EYE_COLOR_HEX) {
    return EYE_COLOR_HEX[profile.eye_color];
  }
  return "#36241b";
}

function computeBodyMetrics(profile?: ProfileRow | null) {
  const heightScale = profile?.height_cm
    ? Math.min(1.1, Math.max(0.9, profile.height_cm / 170))
    : 1;
  const chestRatio = profile?.chest_cm ? profile.chest_cm / 90 : 1;
  const waistRatio = profile?.waist_cm ? profile.waist_cm / 72 : 1;
  const hipsRatio = profile?.hips_cm ? profile.hips_cm / 96 : 1;
  const shoulderRatio = profile?.shoulder_cm ? profile.shoulder_cm / 41 : 1;

  const shape = (profile?.body_shape || "").toLowerCase();
  const isMale = (profile?.gender || "").toLowerCase().startsWith("m");

  let shoulderBias = isMale ? 1.12 : 0.98;
  let waistBias = isMale ? 1.08 : 0.9;
  let hipBias = isMale ? 0.92 : 1.04;

  if (shape.includes("hourglass")) {
    shoulderBias = 1.0;
    waistBias = 0.84;
    hipBias = 1.08;
  } else if (shape.includes("pear")) {
    shoulderBias = 0.93;
    waistBias = 0.9;
    hipBias = 1.14;
  } else if (shape.includes("inverted")) {
    shoulderBias = 1.12;
    waistBias = 0.94;
    hipBias = 0.94;
  } else if (shape.includes("athletic")) {
    shoulderBias = 1.08;
    waistBias = 0.95;
    hipBias = 0.98;
  } else if (shape.includes("oval")) {
    shoulderBias = 1.0;
    waistBias = 1.1;
    hipBias = 1.04;
  }

  const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
  const shoulderScale = clamp(shoulderRatio * shoulderBias, 0.86, 1.2);
  const chestScale = clamp(chestRatio * (isMale ? 1.05 : 1.0), 0.86, 1.2);
  const waistScale = clamp(waistRatio * waistBias, 0.78, 1.22);
  const hipScale = clamp(hipsRatio * hipBias, 0.86, 1.22);
  const widthScale = clamp((chestScale + shoulderScale + hipScale) / 3, 0.88, 1.16);

  return {
    heightScale,
    shoulderScale,
    chestScale,
    waistScale,
    hipScale,
    widthScale,
    isMale,
  };
}

/**
 * Loads a .glb / .gltf 3D model directly using Three.js GLTFLoader with CORS support
 * and clean fallback handling so invalid or expired URLs never break the canvas.
 */
function useGltfModel(url: string | null, fallbackUrl: string | null = null) {
  const [gltf, setGltf] = useState<GLTF | null>(null);
  const [progress, setProgress] = useState<number>(0);
  const [loadedUrl, setLoadedUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!url) {
      setGltf(null);
      setLoadedUrl(null);
      return;
    }

    let cancelled = false;
    const loader = new GLTFLoader();
    loader.setCrossOrigin("anonymous");
    setProgress(0);

    const loadTarget = (targetUrl: string, allowFallback: boolean) => {
      loader.load(
        targetUrl,
        (loaded) => {
          if (cancelled) return;
          setGltf(loaded);
          setLoadedUrl(targetUrl);
          setProgress(100);
        },
        (evt) => {
          if (cancelled || !evt.total) return;
          setProgress(Math.min(99, Math.round((evt.loaded / evt.total) * 100)));
        },
        () => {
          if (cancelled) return;
          if (allowFallback && fallbackUrl && targetUrl !== fallbackUrl) {
            loadTarget(fallbackUrl, false);
          } else {
            setGltf(null);
            setLoadedUrl(null);
          }
        },
      );
    };

    loadTarget(url, Boolean(fallbackUrl));

    return () => {
      cancelled = true;
    };
  }, [url, fallbackUrl]);

  return { gltf, progress, loadedUrl };
}

const COLOR_WORD_HEX: Array<[string, string]> = [
  ["black", "#1d1d21"],
  ["obsidian", "#18181b"],
  ["espresso", "#3d2820"],
  ["chocolate", "#4a2e23"],
  ["brown", "#6b4735"],
  ["camel", "#b88b61"],
  ["tan", "#c19870"],
  ["beige", "#d7c5ae"],
  ["cream", "#efe7d8"],
  ["ivory", "#f4efe6"],
  ["white", "#f6f5f2"],
  ["silver", "#c5c8ce"],
  ["charcoal", "#36383e"],
  ["grey", "#7d8088"],
  ["gray", "#7d8088"],
  ["navy", "#1f2c47"],
  ["denim", "#466794"],
  ["indigo", "#2e4470"],
  ["cobalt", "#2955a8"],
  ["blue", "#4b79b0"],
  ["sky", "#8cb6de"],
  ["burgundy", "#5c1d28"],
  ["maroon", "#5a1e26"],
  ["wine", "#68202c"],
  ["crimson", "#9e2431"],
  ["red", "#b32d34"],
  ["rust", "#a4492c"],
  ["terracotta", "#b65a42"],
  ["coral", "#dc7263"],
  ["blush", "#e4b4b6"],
  ["rose", "#c87b86"],
  ["pink", "#de8fa2"],
  ["magenta", "#a6306e"],
  ["plum", "#59284b"],
  ["purple", "#6e478c"],
  ["lavender", "#b6a2d4"],
  ["lilac", "#c2afd9"],
  ["emerald", "#24664b"],
  ["forest", "#254a36"],
  ["olive", "#5d663b"],
  ["sage", "#8ea086"],
  ["mint", "#9ec9b8"],
  ["green", "#3b6e4c"],
  ["mustard", "#c29232"],
  ["gold", "#c79e4f"],
  ["yellow", "#e3c159"],
  ["peach", "#e5a687"],
  ["orange", "#d16c37"],
];

function resolveNamedColor(rawText: string | null | undefined): string | null {
  if (!rawText) return null;
  const lower = rawText.toLowerCase();
  for (const [word, hex] of COLOR_WORD_HEX) {
    if (lower.includes(word)) return hex;
  }
  return null;
}

function makeLatheGeometry(points: Array<[number, number]>, segments = 36): THREE.LatheGeometry {
  const curve = new THREE.SplineCurve(points.map(([r, y]) => new THREE.Vector2(r, y)));
  const sampled = curve.getPoints(28);
  const geom = new THREE.LatheGeometry(sampled, segments);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Samples the dominant fabric color from the garment photo's center region (skipping
 * transparent cutout edges and neutral white/cream studio backdrops) without wrapping
 * rectangular product photos as billboards onto the 3D body.
 */
function useSampledGarmentColor(url: string | null | undefined): string | null {
  const [sampledHex, setSampledHex] = useState<string | null>(null);

  useEffect(() => {
    if (!url) {
      setSampledHex(null);
      return;
    }

    let cancelled = false;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      if (cancelled) return;
      try {
        const size = 28;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, size, size);
        const { data } = ctx.getImageData(0, 0, size, size);

        // Estimate background brightness from corner pixels
        const corners = [0, size - 1, (size - 1) * size, size * size - 1];
        let bgLuma = 0;
        let bgCount = 0;
        for (const idx of corners) {
          const a = data[idx * 4 + 3];
          if (a > 200) {
            bgLuma += (data[idx * 4] + data[idx * 4 + 1] + data[idx * 4 + 2]) / 3;
            bgCount += 1;
          }
        }
        const hasOpaqueLightBg = bgCount >= 3 && bgLuma / bgCount > 215;

        let rSum = 0;
        let gSum = 0;
        let bSum = 0;
        let count = 0;
        // Sample center crop [25%..75%] where garment sits
        const lo = Math.floor(size * 0.25);
        const hi = Math.ceil(size * 0.75);
        for (let y = lo; y < hi; y += 1) {
          for (let x = lo; x < hi; x += 1) {
            const i = (y * size + x) * 4;
            const r = data[i];
            const g = data[i + 1];
            const b = data[i + 2];
            const a = data[i + 3];
            if (a < 140) continue;
            const luma = (r + g + b) / 3;
            if (hasOpaqueLightBg && luma > 232) continue;
            rSum += r;
            gSum += g;
            bSum += b;
            count += 1;
          }
        }
        if (count > 4) {
          const toHex = (n: number) =>
            Math.max(0, Math.min(255, Math.round(n)))
              .toString(16)
              .padStart(2, "0");
          setSampledHex(`#${toHex(rSum / count)}${toHex(gSum / count)}${toHex(bSum / count)}`);
        } else {
          setSampledHex(null);
        }
      } catch {
        setSampledHex(null);
      }
    };
    img.onerror = () => {
      if (!cancelled) setSampledHex(null);
    };
    img.src = url;

    return () => {
      cancelled = true;
    };
  }, [url]);

  return sampledHex;
}

function resolveFabricFinish(fabric?: string | null): {
  roughness: number;
  sheen: number;
  metalness: number;
} {
  const f = (fabric || "").toLowerCase();
  if (f.includes("silk") || f.includes("satin") || f.includes("velvet")) {
    return { roughness: 0.34, sheen: 0.85, metalness: 0.04 };
  }
  if (f.includes("leather") || f.includes("faux") || f.includes("patent")) {
    return { roughness: 0.3, sheen: 0.2, metalness: 0.12 };
  }
  if (f.includes("denim") || f.includes("linen") || f.includes("canvas")) {
    return { roughness: 0.88, sheen: 0.08, metalness: 0.0 };
  }
  if (f.includes("knit") || f.includes("wool") || f.includes("cashmere")) {
    return { roughness: 0.9, sheen: 0.35, metalness: 0.0 };
  }
  return { roughness: 0.72, sheen: 0.22, metalness: 0.0 };
}

function GarmentDrape({
  slot,
  spec,
  waistBias = 1,
  hipBias = 1,
  shoulderBias = 1,
}: {
  slot: keyof ResolvedGarments;
  spec: ResolvedGarmentSlot;
  waistBias?: number;
  hipBias?: number;
  shoulderBias?: number;
}) {
  const sampledColor = useSampledGarmentColor(spec.imageUrl);
  const garmentColor = useMemo(() => {
    const named = resolveNamedColor(spec.colorName) ?? resolveNamedColor(spec.name);
    if (named) return named;
    if (sampledColor) return sampledColor;
    return toThreeHex(spec.color, "#d6c8bc");
  }, [spec.colorName, spec.name, spec.color, sampledColor]);

  const finish = useMemo(() => resolveFabricFinish(spec.fabric), [spec.fabric]);
  const lowerText = `${spec.name || ""} ${spec.category || ""}`.toLowerCase();

  const bodiceGeo = useMemo(() => {
    if (slot !== "top" && slot !== "outer") return null;
    const isOuter = slot === "outer";
    const isDress = !isOuter && (lowerText.includes("dress") || lowerText.includes("gown"));
    const isCrop = !isOuter && !isDress && lowerText.includes("crop");
    const isLongCoat =
      isOuter &&
      (lowerText.includes("coat") || lowerText.includes("trench") || lowerText.includes("long"));

    const ease = isOuter ? 0.022 : 0.011;
    if (isDress) {
      const isMaxi = lowerText.includes("maxi") || lowerText.includes("gown");
      const isMini = lowerText.includes("mini");
      const hemY = isMaxi ? 0.44 : isMini ? 1.04 : 0.76;
      const hemR = (isMaxi ? 0.34 : isMini ? 0.25 : 0.3) * hipBias;
      return makeLatheGeometry([
        [0.125 * shoulderBias, 1.945],
        [0.168 * shoulderBias, 1.88],
        [0.184 + ease, 1.77],
        [0.148 * waistBias + ease, 1.56],
        [0.194 * hipBias + ease, 1.32],
        [hemR, hemY],
      ]);
    }

    const hemY = isLongCoat ? 0.98 : isOuter ? 1.34 : isCrop ? 1.65 : 1.48;
    const hemR = isLongCoat
      ? 0.245 * hipBias
      : isOuter
        ? 0.205 * hipBias
        : isCrop
          ? 0.156 * waistBias
          : 0.175 * hipBias;

    return makeLatheGeometry([
      [0.128 * shoulderBias + (isOuter ? 0.01 : 0), 1.945],
      [0.174 * shoulderBias + ease, 1.88],
      [0.182 + ease, 1.77],
      [0.148 * waistBias + ease, 1.57],
      [hemR, hemY],
    ]);
  }, [slot, lowerText, waistBias, hipBias, shoulderBias]);

  const skirtGeo = useMemo(() => {
    if (slot !== "bottom") return null;
    const isSkirt =
      lowerText.includes("skirt") ||
      lowerText.includes("mini") ||
      lowerText.includes("midi") ||
      lowerText.includes("maxi");
    if (!isSkirt) return null;
    const isMaxi = lowerText.includes("maxi");
    const isMidi = lowerText.includes("midi");
    const hemY = isMaxi ? 0.42 : isMidi ? 0.74 : 1.04;
    const hemR = (isMaxi ? 0.33 : isMidi ? 0.285 : 0.245) * hipBias;
    return makeLatheGeometry([
      [0.146 * waistBias + 0.008, 1.56],
      [0.175 * hipBias + 0.01, 1.4],
      [0.202 * hipBias + 0.01, 1.26],
      [hemR, hemY],
    ]);
  }, [slot, lowerText, waistBias, hipBias]);

  const pelvisGeo = useMemo(() => {
    if (slot !== "bottom" || skirtGeo) return null;
    return makeLatheGeometry([
      [0.146 * waistBias + 0.009, 1.54],
      [0.172 * hipBias + 0.01, 1.4],
      [0.19 * hipBias + 0.01, 1.28],
      [0.125 * hipBias, 1.19],
    ]);
  }, [slot, skirtGeo, waistBias, hipBias]);

  const trouserLegGeo = useMemo(() => {
    if (slot !== "bottom" || skirtGeo) return null;
    const isShorts = lowerText.includes("short");
    const isWide =
      lowerText.includes("wide") ||
      lowerText.includes("palazzo") ||
      lowerText.includes("flare") ||
      lowerText.includes("baggy") ||
      lowerText.includes("cargo");
    if (isShorts) {
      return makeLatheGeometry(
        [
          [0.098 * hipBias, 1.23],
          [0.095 * hipBias, 1.06],
          [0.092 * hipBias, 0.9],
        ],
        24,
      );
    }
    const kneeR = isWide ? 0.088 : 0.072;
    const ankleR = isWide ? 0.096 : 0.056;
    return makeLatheGeometry(
      [
        [0.099 * hipBias, 1.23],
        [0.093 * hipBias, 0.96],
        [kneeR, 0.68],
        [kneeR * 0.98, 0.48],
        [ankleR, 0.12],
      ],
      24,
    );
  }, [slot, skirtGeo, lowerText, hipBias]);

  useEffect(() => {
    return () => {
      bodiceGeo?.dispose();
      skirtGeo?.dispose();
      pelvisGeo?.dispose();
      trouserLegGeo?.dispose();
    };
  }, [bodiceGeo, skirtGeo, pelvisGeo, trouserLegGeo]);

  if (slot === "top" || slot === "outer") {
    const isOuter = slot === "outer";
    const isSleeveless =
      !isOuter &&
      (lowerText.includes("tank") ||
        lowerText.includes("sleeveless") ||
        lowerText.includes("camisole") ||
        lowerText.includes("halter") ||
        lowerText.includes("strapless"));
    const isLongSleeve =
      isOuter ||
      lowerText.includes("long sleeve") ||
      lowerText.includes("sweater") ||
      lowerText.includes("hoodie") ||
      lowerText.includes("cardigan") ||
      lowerText.includes("sweatshirt") ||
      lowerText.includes("knit") ||
      lowerText.includes("shirt");

    return (
      <group>
        {bodiceGeo && (
          <mesh geometry={bodiceGeo} scale={[1, 1, 0.785]} castShadow receiveShadow>
            <meshPhysicalMaterial
              color={garmentColor}
              roughness={finish.roughness}
              sheen={finish.sheen}
              metalness={finish.metalness}
              clearcoat={0.04}
            />
          </mesh>
        )}
        {/* Structured front lapels for blazers / coats / jackets */}
        {isOuter && (
          <group position={[0, 1.66, 0.142]}>
            {[-0.052, 0.052].map((x) => (
              <mesh
                key={x}
                position={[x, 0.08, 0]}
                rotation={[0, 0, x < 0 ? -0.18 : 0.18]}
                castShadow
              >
                <boxGeometry args={[0.042, 0.34, 0.024]} />
                <meshPhysicalMaterial
                  color={garmentColor}
                  roughness={finish.roughness}
                  sheen={finish.sheen}
                />
              </mesh>
            ))}
          </group>
        )}
        {/* Fitted sleeves aligned along the GLB arm sockets */}
        {!isSleeveless &&
          [-1, 1].map((side) => (
            <group key={side} position={[side * 0.19, 1.98, 0]} rotation={[0, 0, side * -0.11]}>
              <mesh position={[0, isLongSleeve ? -0.17 : -0.1, 0]} castShadow receiveShadow>
                <capsuleGeometry
                  args={[isOuter ? 0.052 : 0.046, isLongSleeve ? 0.25 : 0.11, 10, 18]}
                />
                <meshPhysicalMaterial
                  color={garmentColor}
                  roughness={finish.roughness}
                  sheen={finish.sheen}
                  metalness={finish.metalness}
                />
              </mesh>
              {isLongSleeve && (
                <mesh
                  position={[side * 0.018, -0.43, 0.032]}
                  rotation={[-0.14, 0, side * 0.07]}
                  castShadow
                  receiveShadow
                >
                  <capsuleGeometry args={[isOuter ? 0.044 : 0.038, 0.22, 10, 18]} />
                  <meshPhysicalMaterial
                    color={garmentColor}
                    roughness={finish.roughness}
                    sheen={finish.sheen}
                    metalness={finish.metalness}
                  />
                </mesh>
              )}
            </group>
          ))}
      </group>
    );
  }

  if (slot === "bottom") {
    if (skirtGeo) {
      return (
        <mesh geometry={skirtGeo} scale={[1, 1, 0.82]} castShadow receiveShadow>
          <meshPhysicalMaterial
            color={garmentColor}
            roughness={finish.roughness}
            sheen={finish.sheen}
            metalness={finish.metalness}
          />
        </mesh>
      );
    }

    return (
      <group>
        {pelvisGeo && (
          <mesh geometry={pelvisGeo} scale={[1, 1, 0.79]} castShadow receiveShadow>
            <meshPhysicalMaterial
              color={garmentColor}
              roughness={finish.roughness}
              sheen={finish.sheen}
              metalness={finish.metalness}
            />
          </mesh>
        )}
        {trouserLegGeo &&
          [-0.095, 0.095].map((x) => (
            <mesh key={x} geometry={trouserLegGeo} position={[x, 0, 0]} castShadow receiveShadow>
              <meshPhysicalMaterial
                color={garmentColor}
                roughness={finish.roughness}
                sheen={finish.sheen}
                metalness={finish.metalness}
              />
            </mesh>
          ))}
      </group>
    );
  }

  if (slot === "shoes") {
    const isHeel =
      lowerText.includes("heel") || lowerText.includes("pump") || lowerText.includes("stiletto");
    return (
      <group>
        {[-0.095, 0.095].map((x) => (
          <group key={x} position={[x, 0.036, 0.044]}>
            {/* Crisp sole */}
            <mesh
              position={[0, -0.02, 0]}
              rotation={[Math.PI / 2, 0, 0]}
              scale={[1.0, 1.04, 0.34]}
              castShadow
            >
              <capsuleGeometry args={[0.042, 0.125, 8, 16]} />
              <meshPhysicalMaterial color={isHeel ? garmentColor : "#f6f3ee"} roughness={0.65} />
            </mesh>
            {/* Sculpted shoe upper */}
            <mesh
              position={[0, 0.005, 0.004]}
              rotation={[Math.PI / 2, 0, 0]}
              scale={[0.98, 1.0, 0.76]}
              castShadow
            >
              <capsuleGeometry args={[0.041, 0.12, 10, 16]} />
              <meshPhysicalMaterial
                color={garmentColor}
                roughness={0.45}
                metalness={finish.metalness}
              />
            </mesh>
            {isHeel && (
              <mesh position={[0, -0.015, -0.072]} castShadow>
                <cylinderGeometry args={[0.009, 0.006, 0.055, 10]} />
                <meshPhysicalMaterial color={garmentColor} roughness={0.3} />
              </mesh>
            )}
          </group>
        ))}
      </group>
    );
  }

  if (slot === "accessory") {
    return (
      <group position={[0.255, 1.32, 0.075]} rotation={[0, -0.25, 0.06]}>
        {/* Structured mini handbag */}
        <mesh castShadow>
          <boxGeometry args={[0.14, 0.12, 0.055]} />
          <meshPhysicalMaterial
            color={garmentColor}
            roughness={0.36}
            metalness={0.08}
            clearcoat={0.18}
          />
        </mesh>
        {/* Metallic handle / strap */}
        <mesh position={[0, 0.075, 0]} castShadow>
          <torusGeometry args={[0.042, 0.006, 10, 24, Math.PI]} />
          <meshStandardMaterial color="#d4b475" metalness={0.8} roughness={0.25} />
        </mesh>
      </group>
    );
  }

  return null;
}

function GltfHeadAttachment({
  url,
  yOffset,
  widthScale,
}: {
  url: string;
  yOffset: number;
  widthScale: number;
}) {
  const { gltf } = useGltfModel(url, null);

  const headFit = useMemo(() => {
    if (!gltf?.scene) return null;
    const clone = gltf.scene.clone(true);
    const box = new THREE.Box3().setFromObject(clone);
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    const scale = 0.35 / (size.y || 1);
    return {
      clone,
      scale,
      position: [-center.x * scale, -center.y * scale, -center.z * scale] as [
        number,
        number,
        number,
      ],
    };
  }, [gltf]);

  if (!headFit) return null;

  return (
    <group position={[0, yOffset, 0.015]} scale={[widthScale, 1, widthScale]}>
      <primitive object={headFit.clone} scale={headFit.scale} position={headFit.position} />
    </group>
  );
}

function GltfTwinActor({
  profile,
  garments,
  avatarUrl,
  headUrl,
  autoRotate,
  avatarStyle,
}: {
  profile?: ProfileRow | null;
  garments: ResolvedGarments;
  avatarUrl?: string | null;
  headUrl?: string | null;
  autoRotate: boolean;
  avatarStyle: AvatarVisualStyle;
}) {
  const group = useRef<THREE.Group>(null);
  const targetUrl = avatarUrl || STUDIO_GLB_URL;
  const { gltf, progress, loadedUrl } = useGltfModel(targetUrl, STUDIO_GLB_URL);
  const mixerRef = useRef<THREE.AnimationMixer | null>(null);
  const originalMaterialsRef = useRef<Map<THREE.Mesh, THREE.Material | THREE.Material[]>>(
    new Map(),
  );

  const isStylized = avatarStyle === "stylized";
  const isStudioBase = loadedUrl === STUDIO_GLB_URL;
  const metrics = useMemo(() => computeBodyMetrics(profile), [profile]);

  const scene = useMemo(() => {
    originalMaterialsRef.current.clear();
    if (!gltf?.scene) return null;
    const clone = gltf.scene.clone(true);
    clone.updateMatrixWorld(true);
    clone.traverse((object) => {
      if (object instanceof THREE.Mesh) {
        object.castShadow = true;
        object.receiveShadow = true;
        originalMaterialsRef.current.set(object, object.material);
      }
    });
    return clone;
  }, [gltf]);

  const fit = useMemo(() => {
    if (!scene) {
      return {
        scale: [1, 1, 1] as [number, number, number],
        position: [0, 0, 0] as [number, number, number],
      };
    }
    scene.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(scene);
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    const targetHeight = isStudioBase ? 2.52 : 2.85;
    const scaleY = (targetHeight * metrics.heightScale) / (size.y || 1);
    const scaleXZ = scaleY * metrics.widthScale;
    return {
      scale: [scaleXZ, scaleY, scaleXZ] as [number, number, number],
      position: [-center.x * scaleXZ, -box.min.y * scaleY, -center.z * scaleXZ] as [
        number,
        number,
        number,
      ],
    };
  }, [scene, isStudioBase, metrics.heightScale, metrics.widthScale]);

  // Hide stock head mesh/bone when a reconstructed 3D head GLB is attached
  useEffect(() => {
    if (!scene) return;
    const headNode =
      scene.getObjectByName("mixamorig:Head") ??
      scene.getObjectByName("mixamorigHead") ??
      scene.getObjectByName("Head");
    if (headNode) {
      headNode.visible = !headUrl;
    }
    return () => {
      if (headNode) headNode.visible = true;
    };
  }, [scene, headUrl]);

  // Apply user's real skin tone, hair color, eye color, and Korean Reels shader polish
  useEffect(() => {
    if (!scene) return;
    const skinColor = new THREE.Color(resolveSkinColor(profile));
    const hairColor = new THREE.Color(resolveHairColor(profile));
    const eyeColor = new THREE.Color(resolveEyeColor(profile));
    const lipColor = skinColor.clone().lerp(new THREE.Color("#c45b68"), isStylized ? 0.45 : 0.3);
    const createdMaterials: THREE.Material[] = [];

    scene.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      const orig = originalMaterialsRef.current.get(object);
      if (!orig) return;

      const baseMat = Array.isArray(orig) ? orig[0] : orig;
      if (!baseMat) return;
      const matName = `${object.name} ${baseMat.name}`.toLowerCase();

      // For external GLBs (Avaturn / Avatar SDK), keep original textured materials in realistic mode
      if (!isStudioBase && !isStylized) {
        object.material = orig;
        return;
      }

      const std = baseMat instanceof THREE.MeshStandardMaterial ? baseMat : null;

      if (matName.includes("iris") || matName.includes("pupil")) {
        const irisMat = new THREE.MeshPhysicalMaterial({
          color: eyeColor,
          roughness: 0.06,
          clearcoat: 1.0,
        });
        createdMaterials.push(irisMat);
        object.material = irisMat;
        return;
      }

      if (matName.includes("eye") || matName.includes("cornea")) {
        const eyeMat = new THREE.MeshPhysicalMaterial({
          color: std?.map ? std.color : "#fcfaf8",
          map: std?.map ?? null,
          roughness: 0.08,
          clearcoat: 1.0,
          clearcoatRoughness: 0.05,
        });
        createdMaterials.push(eyeMat);
        object.material = eyeMat;
        return;
      }

      if (matName.includes("lip")) {
        const lipMat = new THREE.MeshPhysicalMaterial({
          color: lipColor,
          roughness: 0.28,
          clearcoat: 0.35,
        });
        createdMaterials.push(lipMat);
        object.material = lipMat;
        return;
      }

      if (matName.includes("hair") || matName.includes("brow") || matName.includes("lash")) {
        const hairMat = new THREE.MeshPhysicalMaterial({
          color: hairColor,
          map: std?.map ?? null,
          roughness: isStylized ? 0.38 : 0.54,
          sheen: isStylized ? 0.6 : 0.25,
          sheenRoughness: 0.42,
          sheenColor: new THREE.Color("#f5ebff"),
        });
        createdMaterials.push(hairMat);
        object.material = hairMat;
        return;
      }

      const stylizedMat = new THREE.MeshPhysicalMaterial({
        color: std?.map ? std.color.clone().lerp(skinColor, 0.25) : skinColor,
        map: std?.map ?? null,
        normalMap: std?.normalMap ?? null,
        roughness: isStylized ? 0.36 : 0.48,
        metalness: 0.0,
        sheen: isStylized ? 0.58 : 0.22,
        sheenRoughness: 0.45,
        sheenColor: skinColor.clone().lerp(new THREE.Color("#ffe5d8"), 0.52),
        clearcoat: isStylized ? 0.08 : 0.02,
        clearcoatRoughness: 0.4,
      });
      createdMaterials.push(stylizedMat);
      object.material = stylizedMat;
    });

    return () => {
      createdMaterials.forEach((m) => m.dispose());
    };
  }, [scene, isStudioBase, isStylized, profile]);

  // Play embedded GLTF animation (if external avatar has one)
  useEffect(() => {
    if (!scene || !gltf?.animations?.length) return;
    const mixer = new THREE.AnimationMixer(scene);
    mixerRef.current = mixer;
    const action = mixer.clipAction(gltf.animations[0]);
    action.reset().fadeIn(0.35).play();
    action.timeScale = 0.2;
    return () => {
      mixer.stopAllAction();
      mixerRef.current = null;
    };
  }, [scene, gltf]);

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    mixerRef.current?.update(delta);
    if (!group.current) return;
    if (autoRotate) {
      group.current.rotation.y += delta * 0.13;
    }
    const t = state.clock.elapsedTime;
    group.current.position.y = -1.42 + Math.sin(t * 1.4) * 0.006;
  });

  if (!scene) {
    return (
      <Html center>
        <div className="whitespace-nowrap text-xs font-medium text-muted-foreground">
          Loading 3D twin · {progress}%
        </div>
      </Html>
    );
  }

  const activeSlots = (["bottom", "top", "outer", "shoes", "accessory"] as const).filter((slot) =>
    Boolean(garments[slot]),
  );
  const hasTop = Boolean(garments.top || garments.outer);
  const topLabel = `${garments.top?.name || ""} ${garments.top?.category || ""}`.toLowerCase();
  const hasDress = Boolean(
    garments.top && (topLabel.includes("dress") || topLabel.includes("gown")),
  );
  const hasBottom = Boolean(garments.bottom || hasDress);
  const baseGarmentColor = isStylized ? "#efe6dc" : "#dfd4c8";

  const garmentScaleY = isStudioBase ? fit.scale[1] : (2.85 * metrics.heightScale) / 2.5;
  const garmentScaleXZ = isStudioBase ? fit.scale[0] : garmentScaleY * metrics.widthScale;
  const waistBias = metrics.waistScale / (metrics.widthScale || 1);
  const hipBias = metrics.hipScale / (metrics.widthScale || 1);
  const shoulderBias = metrics.shoulderScale / (metrics.widthScale || 1);

  return (
    <group ref={group} position={[0, -1.42, 0]}>
      <primitive object={scene} scale={fit.scale} position={fit.position} />
      {headUrl && (
        <Suspense fallback={null}>
          <GltfHeadAttachment
            url={headUrl}
            yOffset={(isStudioBase ? 2.34 : 2.45) * metrics.heightScale}
            widthScale={metrics.widthScale}
          />
        </Suspense>
      )}
      <group
        scale={[garmentScaleXZ, garmentScaleY, garmentScaleXZ]}
        position={isStudioBase ? fit.position : [0, fit.position[1], 0]}
      >
        {isStudioBase && !hasTop && (
          <mesh position={[0, 1.72, 0]} scale={[1, 1, 0.785]} castShadow>
            <cylinderGeometry args={[0.165 * shoulderBias, 0.148 * waistBias, 0.36, 32]} />
            <meshPhysicalMaterial color={baseGarmentColor} roughness={0.78} />
          </mesh>
        )}
        {isStudioBase && !hasBottom && (
          <group>
            <mesh position={[0, 1.38, 0]} scale={[1, 1, 0.79]} castShadow>
              <cylinderGeometry args={[0.15 * waistBias, 0.19 * hipBias, 0.24, 28]} />
              <meshPhysicalMaterial color={baseGarmentColor} roughness={0.78} />
            </mesh>
            {[-0.095, 0.095].map((x) => (
              <mesh key={x} position={[x, 1.18, 0]} castShadow>
                <cylinderGeometry args={[0.092 * hipBias, 0.088 * hipBias, 0.14, 22]} />
                <meshPhysicalMaterial color={baseGarmentColor} roughness={0.78} />
              </mesh>
            ))}
          </group>
        )}
        {activeSlots.map((slot) => {
          const spec = garments[slot];
          if (!spec) return null;
          return (
            <GarmentDrape
              key={slot}
              slot={slot}
              spec={spec}
              waistBias={waistBias}
              hipBias={hipBias}
              shoulderBias={shoulderBias}
            />
          );
        })}
      </group>
    </group>
  );
}

function CameraRig({
  preset,
  controlsRef,
}: {
  preset: CameraPreset;
  controlsRef: React.RefObject<OrbitControlsImpl | null>;
}) {
  const { camera } = useThree();

  useEffect(() => {
    const config = CAMERA_PRESETS[preset];
    camera.position.set(...config.pos);
    if (controlsRef.current) {
      controlsRef.current.target.set(...config.target);
      controlsRef.current.update();
    }
  }, [preset, camera, controlsRef]);

  return null;
}

export default function AvatarScene3D({
  profile,
  garments,
  avatarUrl = null,
  headUrl = null,
  cameraPreset = "full",
  autoRotate = true,
  avatarStyle = "realistic",
}: {
  profile?: ProfileRow | null;
  garments: ResolvedGarments;
  avatarUrl?: string | null;
  headUrl?: string | null;
  cameraPreset?: CameraPreset;
  autoRotate?: boolean;
  avatarStyle?: AvatarVisualStyle;
}) {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const isStylized = avatarStyle === "stylized";

  return (
    <Canvas
      id="digitwin-3d-canvas"
      shadows
      dpr={[1, 1.5]}
      camera={{ position: CAMERA_PRESETS.full.pos, fov: 34 }}
      gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true }}
      onCreated={({ gl }) => {
        gl.outputColorSpace = THREE.SRGBColorSpace;
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = isStylized ? 1.09 : 1.04;
      }}
    >
      <ambientLight intensity={isStylized ? 1.0 : 0.85} />
      <directionalLight
        position={[3, 5, 4]}
        intensity={isStylized ? 2.0 : 2.2}
        color={isStylized ? "#fff6ee" : "#ffffff"}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />
      <directionalLight
        position={[-3, 2, 2]}
        intensity={isStylized ? 1.35 : 1.1}
        color={isStylized ? "#f4eaff" : "#ffffff"}
      />
      <Environment resolution={128}>
        <Lightformer
          intensity={isStylized ? 2.8 : 2.5}
          color={isStylized ? "#fff4eb" : "#ffffff"}
          position={[0, 4, 2]}
          scale={[5, 5, 1]}
        />
        <Lightformer
          intensity={isStylized ? 1.8 : 1.4}
          color={isStylized ? "#efe5ff" : "#ffffff"}
          position={[-4, 1, 1]}
          rotation-y={Math.PI / 2}
          scale={[5, 2, 1]}
        />
        <Lightformer
          intensity={isStylized ? 1.5 : 1.1}
          color={isStylized ? "#ffe6db" : "#ffffff"}
          position={[4, 2, -1]}
          rotation-y={-Math.PI / 2}
          scale={[4, 2, 1]}
        />
      </Environment>
      <mesh rotation-x={-Math.PI / 2} position={[0, -1.42, 0]} receiveShadow>
        <circleGeometry args={[2.1, 64]} />
        <meshStandardMaterial color="#e8dfd3" roughness={0.84} />
      </mesh>
      {isStylized && (
        <group position={[0, 0.05, -0.78]}>
          <mesh>
            <torusGeometry args={[1.38, 0.016, 12, 64, Math.PI]} />
            <meshStandardMaterial
              color="#fff6ec"
              emissive="#ffeedb"
              emissiveIntensity={1.25}
              roughness={0.2}
            />
          </mesh>
          <mesh position={[-1.38, -0.74, 0]}>
            <cylinderGeometry args={[0.016, 0.016, 1.48, 12]} />
            <meshStandardMaterial
              color="#fff6ec"
              emissive="#ffeedb"
              emissiveIntensity={1.25}
              roughness={0.2}
            />
          </mesh>
          <mesh position={[1.38, -0.74, 0]}>
            <cylinderGeometry args={[0.016, 0.016, 1.48, 12]} />
            <meshStandardMaterial
              color="#fff6ec"
              emissive="#ffeedb"
              emissiveIntensity={1.25}
              roughness={0.2}
            />
          </mesh>
        </group>
      )}
      <Suspense fallback={null}>
        <GltfTwinActor
          profile={profile}
          garments={garments}
          avatarUrl={avatarUrl}
          headUrl={headUrl}
          autoRotate={autoRotate}
          avatarStyle={avatarStyle}
        />
      </Suspense>
      <CameraRig preset={cameraPreset} controlsRef={controlsRef} />
      <OrbitControls
        ref={controlsRef}
        makeDefault
        enablePan={false}
        minDistance={1.4}
        maxDistance={6.2}
        minPolarAngle={Math.PI / 2.7}
        maxPolarAngle={Math.PI / 1.75}
        target={CAMERA_PRESETS.full.target}
      />
    </Canvas>
  );
}
