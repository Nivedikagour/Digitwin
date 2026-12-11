import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  Environment,
  Html,
  Lightformer,
  OrbitControls,
  useAnimations,
  useGLTF,
  useProgress,
} from "@react-three/drei";
import * as THREE from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import type {
  AvatarVisualStyle,
  CameraPreset,
  ResolvedGarmentSlot,
  ResolvedGarments,
} from "./Avatar3D";
import type { ProfileRow } from "@/lib/database.types";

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

function Loader() {
  const { progress } = useProgress();
  return (
    <Html center>
      <div className="whitespace-nowrap text-xs font-medium text-muted-foreground">
        Preparing 3D twin · {Math.round(progress)}%
      </div>
    </Html>
  );
}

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

function useGarmentTexture(url: string | null | undefined): THREE.Texture | null {
  const [texture, setTexture] = useState<THREE.Texture | null>(null);

  useEffect(() => {
    if (!url) {
      setTexture(null);
      return;
    }

    let cancelled = false;
    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin("anonymous");
    loader.load(
      url,
      (loaded) => {
        if (cancelled) {
          loaded.dispose();
          return;
        }
        loaded.colorSpace = THREE.SRGBColorSpace;
        loaded.needsUpdate = true;
        setTexture(loaded);
      },
      undefined,
      () => {
        if (!cancelled) setTexture(null);
      },
    );

    return () => {
      cancelled = true;
    };
  }, [url]);

  useEffect(() => {
    return () => {
      texture?.dispose();
    };
  }, [texture]);

  return texture;
}

function GarmentDrape({
  slot,
  spec,
  widthScale,
  waistScale = 1,
  hipScale = 1,
  shoulderScale = 1,
}: {
  slot: keyof ResolvedGarments;
  spec: ResolvedGarmentSlot;
  widthScale: number;
  waistScale?: number;
  hipScale?: number;
  shoulderScale?: number;
}) {
  const texture = useGarmentTexture(spec.imageUrl);
  const hasTexture = Boolean(texture);
  const garmentColor = useMemo(() => toThreeHex(spec.color, "#d6c8bc"), [spec.color]);
  const lowerName = (spec.name || "").toLowerCase();

  if (slot === "top" || slot === "outer") {
    const isOuter = slot === "outer";
    const isDress = !isOuter && (lowerName.includes("dress") || lowerName.includes("gown"));
    const topRadius = (isOuter ? 0.248 : 0.222) * shoulderScale;
    const midRadius = (isOuter ? 0.222 : 0.19) * waistScale;
    const height = isDress ? 1.15 : isOuter ? 0.72 : 0.64;
    const yPos = isDress ? 1.52 : isOuter ? 1.76 : 1.78;

    return (
      <group position={[0, yPos, 0.01]}>
        <mesh castShadow>
          <cylinderGeometry args={[topRadius, isDress ? 0.33 * hipScale : midRadius, height, 28]} />
          <meshPhysicalMaterial
            color={garmentColor}
            roughness={0.76}
            clearcoat={0.04}
            transparent={hasTexture}
            opacity={hasTexture ? 0.92 : 1}
          />
        </mesh>
        {isOuter && (
          <>
            <mesh position={[-0.27 * shoulderScale, 0.06, 0]} rotation={[0, 0, 0.14]} castShadow>
              <cylinderGeometry args={[0.068, 0.056, 0.56, 16]} />
              <meshPhysicalMaterial color={garmentColor} roughness={0.76} />
            </mesh>
            <mesh position={[0.27 * shoulderScale, 0.06, 0]} rotation={[0, 0, -0.14]} castShadow>
              <cylinderGeometry args={[0.068, 0.056, 0.56, 16]} />
              <meshPhysicalMaterial color={garmentColor} roughness={0.76} />
            </mesh>
          </>
        )}
        {hasTexture && texture && (
          <mesh position={[0, 0, 0.025]}>
            <cylinderGeometry
              args={[
                topRadius * 1.04,
                (isDress ? 0.34 * hipScale : midRadius) * 1.04,
                height * 0.98,
                32,
                1,
                true,
                -Math.PI * 0.42,
                Math.PI * 0.84,
              ]}
            />
            <meshPhysicalMaterial
              map={texture}
              transparent
              alphaTest={0.12}
              roughness={0.72}
              clearcoat={0.05}
              side={THREE.DoubleSide}
            />
          </mesh>
        )}
      </group>
    );
  }

  if (slot === "bottom") {
    const isSkirt =
      lowerName.includes("skirt") || lowerName.includes("mini") || lowerName.includes("midi");
    const isShorts = lowerName.includes("short");
    const skirtHeight = lowerName.includes("midi") || lowerName.includes("maxi") ? 0.88 : 0.52;

    if (isSkirt) {
      return (
        <group position={[0, 1.38 - skirtHeight / 2, 0.01]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.2 * waistScale, 0.33 * hipScale, skirtHeight, 28]} />
            <meshPhysicalMaterial color={garmentColor} roughness={0.8} />
          </mesh>
          {hasTexture && texture && (
            <mesh position={[0, 0, 0.02]}>
              <cylinderGeometry
                args={[
                  0.215 * waistScale,
                  0.345 * hipScale,
                  skirtHeight,
                  32,
                  1,
                  true,
                  -Math.PI * 0.42,
                  Math.PI * 0.84,
                ]}
              />
              <meshPhysicalMaterial
                map={texture}
                transparent
                alphaTest={0.12}
                roughness={0.75}
                side={THREE.DoubleSide}
              />
            </mesh>
          )}
        </group>
      );
    }

    const legHeight = isShorts ? 0.38 : 0.96;
    const legY = isShorts ? 1.18 : 0.88;

    return (
      <group position={[0, legY, 0.01]}>
        <mesh position={[0, legHeight / 2 - 0.06, 0]} castShadow>
          <cylinderGeometry args={[0.205 * waistScale, 0.225 * hipScale, 0.16, 24]} />
          <meshPhysicalMaterial color={garmentColor} roughness={0.82} />
        </mesh>
        {[-0.105 * hipScale, 0.105 * hipScale].map((x) => (
          <mesh key={x} position={[x, -0.04, 0]} castShadow>
            <cylinderGeometry
              args={[0.098 * hipScale, (isShorts ? 0.092 : 0.072) * widthScale, legHeight, 20]}
            />
            <meshPhysicalMaterial color={garmentColor} roughness={0.82} />
          </mesh>
        ))}
        {hasTexture && texture && (
          <mesh position={[0, 0, 0.022]}>
            <cylinderGeometry
              args={[
                0.235 * hipScale,
                (isShorts ? 0.225 : 0.195) * widthScale,
                legHeight,
                32,
                1,
                true,
                -Math.PI * 0.42,
                Math.PI * 0.84,
              ]}
            />
            <meshPhysicalMaterial
              map={texture}
              transparent
              alphaTest={0.12}
              roughness={0.78}
              side={THREE.DoubleSide}
            />
          </mesh>
        )}
      </group>
    );
  }

  if (slot === "shoes") {
    return (
      <group position={[0, 0.055, 0.045]}>
        {[-0.11 * hipScale, 0.11 * hipScale].map((x) => (
          <mesh key={x} position={[x, 0, 0]} castShadow>
            <capsuleGeometry args={[0.052, 0.14, 8, 16]} />
            <meshPhysicalMaterial
              color={hasTexture ? "#ffffff" : garmentColor}
              map={texture ?? null}
              transparent={hasTexture}
              alphaTest={0.08}
              roughness={0.55}
            />
          </mesh>
        ))}
      </group>
    );
  }

  if (slot === "accessory") {
    return (
      <mesh position={[0.28 * shoulderScale, 1.38, 0.14]} castShadow>
        {hasTexture && texture ? (
          <>
            <planeGeometry args={[0.3, 0.3]} />
            <meshPhysicalMaterial
              map={texture}
              transparent
              alphaTest={0.08}
              side={THREE.DoubleSide}
            />
          </>
        ) : (
          <>
            <torusGeometry args={[0.085, 0.022, 12, 24]} />
            <meshPhysicalMaterial color={garmentColor} roughness={0.32} metalness={0.45} />
          </>
        )}
      </mesh>
    );
  }

  return null;
}

function ReconstructedHead({
  url,
  yOffset,
  widthScale,
}: {
  url: string;
  yOffset: number;
  widthScale: number;
}) {
  const { scene } = useGLTF(url);
  const headFit = useMemo(() => {
    const clone = scene.clone(true);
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
  }, [scene]);

  return (
    <group position={[0, yOffset, 0.015]} scale={[widthScale, 1, widthScale]}>
      <primitive object={headFit.clone} scale={headFit.scale} position={headFit.position} />
    </group>
  );
}

function HairSculpt({
  style,
  color,
  isStylized,
}: {
  style: string;
  color: string;
  isStylized: boolean;
}) {
  const lower = style.toLowerCase();
  if (lower === "bald") return null;

  const matProps = {
    color,
    roughness: isStylized ? 0.34 : 0.54,
    metalness: 0.04,
    sheen: isStylized ? 0.65 : 0.28,
    sheenRoughness: 0.4,
    sheenColor: new THREE.Color("#f5ebff"),
    clearcoat: isStylized ? 0.14 : 0.04,
    clearcoatRoughness: 0.35,
  };

  // Signature Korean-Reels curtain bangs / side-swept wisps
  const curtainBangs = (
    <>
      <mesh position={[-0.068, 0.055, 0.115]} rotation={[0.18, 0.28, 0.42]} castShadow>
        <capsuleGeometry args={[0.032, 0.095, 8, 16]} />
        <meshPhysicalMaterial {...matProps} />
      </mesh>
      <mesh position={[0.068, 0.055, 0.115]} rotation={[0.18, -0.28, -0.42]} castShadow>
        <capsuleGeometry args={[0.032, 0.095, 8, 16]} />
        <meshPhysicalMaterial {...matProps} />
      </mesh>
    </>
  );

  if (lower.includes("short")) {
    return (
      <group position={[0, 0.035, -0.015]}>
        <mesh scale={[1.05, 0.98, 1.07]} castShadow>
          <sphereGeometry args={[0.146, 32, 26, 0, Math.PI * 2, 0, Math.PI * 0.62]} />
          <meshPhysicalMaterial {...matProps} />
        </mesh>
        {curtainBangs}
      </group>
    );
  }

  if (lower.includes("bun")) {
    return (
      <group position={[0, 0.03, -0.01]}>
        <mesh scale={[1.05, 0.98, 1.07]} castShadow>
          <sphereGeometry args={[0.147, 32, 26, 0, Math.PI * 2, 0, Math.PI * 0.64]} />
          <meshPhysicalMaterial {...matProps} />
        </mesh>
        <mesh position={[0, 0.145, -0.095]} castShadow>
          <sphereGeometry args={[0.072, 24, 24]} />
          <meshPhysicalMaterial {...matProps} />
        </mesh>
        {curtainBangs}
      </group>
    );
  }

  // Long / Wavy / Straight / Curly / Braids: layered crown, curtain bangs, silky side strands, flowing back
  const isCurly = lower.includes("curly") || lower.includes("braid");
  const isWavy = lower.includes("wavy");
  const length = lower.includes("braid") ? 0.56 : 0.52;
  const sideWidth = isCurly ? 0.058 : isWavy ? 0.048 : 0.042;

  return (
    <group position={[0, 0.03, -0.01]}>
      <mesh scale={[1.07, 0.98, 1.09]} castShadow>
        <sphereGeometry args={[0.149, 32, 26, 0, Math.PI * 2, 0, Math.PI * 0.66]} />
        <meshPhysicalMaterial {...matProps} />
      </mesh>
      {curtainBangs}
      {/* Layered back volume */}
      <mesh position={[0, -length * 0.4, -0.088]} scale={[1.15, 1, 0.62]} castShadow>
        <capsuleGeometry args={[isCurly ? 0.145 : 0.125, length * 0.66, 12, 24]} />
        <meshPhysicalMaterial {...matProps} />
      </mesh>
      {/* Left & right silky cheek-framing locks */}
      <mesh
        position={[-0.122, -length * 0.34, 0.025]}
        rotation={[0.06, 0.08, 0.07]}
        scale={[0.8, 1, 0.85]}
        castShadow
      >
        <capsuleGeometry args={[sideWidth, length * 0.58, 10, 18]} />
        <meshPhysicalMaterial {...matProps} />
      </mesh>
      <mesh
        position={[0.122, -length * 0.34, 0.025]}
        rotation={[0.06, -0.08, -0.07]}
        scale={[0.8, 1, 0.85]}
        castShadow
      >
        <capsuleGeometry args={[sideWidth, length * 0.58, 10, 18]} />
        <meshPhysicalMaterial {...matProps} />
      </mesh>
    </group>
  );
}

function useSculptedLatheGeometry(points: Array<[number, number]>, segments = 48) {
  return useMemo(() => {
    const curve = new THREE.SplineCurve(points.map(([r, y]) => new THREE.Vector2(r, y)));
    const sampled = curve.getPoints(36);
    const geom = new THREE.LatheGeometry(sampled, segments);
    geom.computeVertexNormals();
    return geom;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(points), segments]);
}

function ParametricFashionTwin({
  profile,
  garments,
  headUrl,
  autoRotate,
  avatarStyle,
}: {
  profile?: ProfileRow | null;
  garments: ResolvedGarments;
  headUrl?: string | null;
  autoRotate: boolean;
  avatarStyle: AvatarVisualStyle;
}) {
  const group = useRef<THREE.Group>(null);
  const isStylized = avatarStyle === "stylized";
  const metrics = useMemo(() => computeBodyMetrics(profile), [profile]);
  const skinColor = useMemo(() => new THREE.Color(resolveSkinColor(profile)), [profile]);
  const hairColor = useMemo(() => resolveHairColor(profile), [profile]);
  const eyeColor = useMemo(() => resolveEyeColor(profile), [profile]);

  const lipColor = useMemo(() => {
    return skinColor.clone().lerp(new THREE.Color("#c45b68"), isStylized ? 0.48 : 0.32);
  }, [skinColor, isStylized]);

  const blushColor = useMemo(() => {
    return skinColor.clone().lerp(new THREE.Color("#f08c84"), isStylized ? 0.36 : 0.18);
  }, [skinColor, isStylized]);

  const skinMaterial = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: skinColor,
        roughness: isStylized ? 0.34 : 0.48,
        metalness: 0.0,
        sheen: isStylized ? 0.62 : 0.24,
        sheenRoughness: 0.44,
        sheenColor: skinColor.clone().lerp(new THREE.Color("#ffe5d8"), 0.55),
        clearcoat: isStylized ? 0.1 : 0.02,
        clearcoatRoughness: 0.4,
      }),
    [skinColor, isStylized],
  );

  useEffect(() => {
    return () => skinMaterial.dispose();
  }, [skinMaterial]);

  // Continuous smooth anatomical torso contour (clavicle -> chest -> tapered waist -> curved hips)
  const torsoGeometry = useSculptedLatheGeometry([
    [0.056, 2.08],
    [0.145 * metrics.shoulderScale, 2.0],
    [0.192 * metrics.shoulderScale, 1.9],
    [0.175 * metrics.chestScale, 1.77],
    [0.142 * metrics.waistScale, 1.56],
    [0.165 * metrics.hipScale, 1.4],
    [0.184 * metrics.hipScale, 1.28],
    [0.12 * metrics.hipScale, 1.18],
  ]);

  // Smooth sculpted leg contour (thigh -> knee -> calf -> ankle)
  const legGeometry = useSculptedLatheGeometry(
    [
      [0.088 * metrics.hipScale, 1.18],
      [0.082 * metrics.hipScale, 0.96],
      [0.058 * metrics.widthScale, 0.72],
      [0.062 * metrics.widthScale, 0.5],
      [0.044 * metrics.widthScale, 0.24],
      [0.036 * metrics.widthScale, 0.08],
    ],
    28,
  );

  // Tapered V-line head contour (crown -> temples -> cheekbones -> delicate V-chin)
  const headGeometry = useSculptedLatheGeometry(
    [
      [0.01, 0.165],
      [0.105, 0.13],
      [0.136, 0.055],
      [0.128, -0.02],
      [0.098, -0.09],
      [0.058, -0.142],
      [0.008, -0.162],
    ],
    40,
  );

  useEffect(() => {
    return () => {
      torsoGeometry.dispose();
      legGeometry.dispose();
      headGeometry.dispose();
    };
  }, [torsoGeometry, legGeometry, headGeometry]);

  const faceShapeScale = useMemo<[number, number, number]>(() => {
    const f = (profile?.face_shape || "").toLowerCase();
    if (f.includes("round")) return [1.05, 0.96, 1.0];
    if (f.includes("square")) return [1.04, 0.98, 1.02];
    if (f.includes("long")) return [0.92, 1.07, 0.98];
    if (f.includes("heart")) return [1.02, 1.0, 0.96];
    return [0.96, 1.02, 1.0];
  }, [profile?.face_shape]);

  useFrame((state, rawDelta) => {
    if (!group.current) return;
    const delta = Math.min(rawDelta, 0.05);
    if (autoRotate) {
      group.current.rotation.y += delta * 0.14;
    }
    const t = state.clock.elapsedTime;
    group.current.position.y = -1.42 + Math.sin(t * 1.4) * 0.007;
  });

  const activeSlots = (["bottom", "top", "outer", "shoes", "accessory"] as const).filter((slot) =>
    Boolean(garments[slot]),
  );

  const hasTop = Boolean(garments.top || garments.outer);
  const hasBottom = Boolean(garments.bottom);
  const baseGarmentColor = isStylized ? "#efe6dc" : "#dfd4c8";

  return (
    <group ref={group} position={[0, -1.42, 0]} scale={[1, metrics.heightScale, 1]}>
      {/* Head: either reconstructed 3D head GLB or sculpted Korean-Reels editorial head + hair */}
      {headUrl ? (
        <Suspense fallback={null}>
          <ReconstructedHead url={headUrl} yOffset={2.36} widthScale={metrics.widthScale} />
        </Suspense>
      ) : (
        <group position={[0, 2.34, 0.01]} scale={faceShapeScale}>
          {/* Sculpted V-line head */}
          <mesh
            geometry={headGeometry}
            scale={[0.98, 1, 0.96]}
            material={skinMaterial}
            castShadow
          />
          {/* Ears */}
          <mesh
            position={[-0.125, -0.012, -0.01]}
            scale={[0.38, 0.8, 0.55]}
            material={skinMaterial}
          >
            <sphereGeometry args={[0.03, 12, 12]} />
          </mesh>
          <mesh position={[0.125, -0.012, -0.01]} scale={[0.38, 0.8, 0.55]} material={skinMaterial}>
            <sphereGeometry args={[0.03, 12, 12]} />
          </mesh>
          {/* Soft Korean editorial cheek blush */}
          {[-0.068, 0.068].map((bx, i) => (
            <mesh key={i} position={[bx, -0.034, 0.102]} scale={[1.2, 0.75, 0.4]}>
              <sphereGeometry args={[0.022, 12, 12]} />
              <meshStandardMaterial
                color={blushColor}
                roughness={0.85}
                transparent
                opacity={0.45}
              />
            </mesh>
          ))}
          {/* Expressive glossy Korean 3D eyes + upper lash line + catchlights + brows */}
          {[-0.044, 0.044].map((ex, i) => (
            <group key={i} position={[ex, 0.016, 0.114]}>
              {/* Sclera */}
              <mesh scale={[1.22, 0.84, 0.52]}>
                <sphereGeometry args={[0.02, 18, 18]} />
                <meshPhysicalMaterial color="#fcfaf8" roughness={0.08} clearcoat={1} />
              </mesh>
              {/* Iris */}
              <mesh position={[0, -0.001, 0.008]} scale={[1, 1.05, 0.6]}>
                <sphereGeometry args={[0.012, 16, 16]} />
                <meshPhysicalMaterial color={eyeColor} roughness={0.06} clearcoat={1} />
              </mesh>
              {/* Pupil */}
              <mesh position={[0, -0.001, 0.013]}>
                <sphereGeometry args={[0.0055, 12, 12]} />
                <meshBasicMaterial color="#140f12" />
              </mesh>
              {/* Glossy Reels eye catchlights */}
              <mesh position={[0.0045, 0.005, 0.0155]}>
                <sphereGeometry args={[0.003, 8, 8]} />
                <meshBasicMaterial color="#ffffff" />
              </mesh>
              <mesh position={[-0.004, -0.004, 0.015]}>
                <sphereGeometry args={[0.0016, 8, 8]} />
                <meshBasicMaterial color="#ffffff" />
              </mesh>
              {/* Curved upper eyelash / eyeliner wing */}
              <mesh
                position={[0, 0.009, 0.004]}
                rotation={[0.2, 0, ex < 0 ? 0.1 : -0.1]}
                scale={[1.25, 0.45, 0.7]}
              >
                <torusGeometry args={[0.018, 0.0032, 8, 18, Math.PI]} />
                <meshStandardMaterial color="#1a1417" roughness={0.4} />
              </mesh>
              {/* Delicate arched brow */}
              <mesh position={[0, 0.032, -0.002]} rotation={[0, 0, ex < 0 ? 0.1 : -0.1]}>
                <capsuleGeometry args={[0.0038, 0.026, 4, 8]} />
                <meshStandardMaterial color={hairColor} roughness={0.65} />
              </mesh>
            </group>
          ))}
          {/* Refined petite nose bridge */}
          <mesh position={[0, -0.018, 0.125]} rotation={[0.14, 0, 0]} material={skinMaterial}>
            <capsuleGeometry args={[0.009, 0.024, 6, 12]} />
          </mesh>
          {/* Gradient rose-tinted lips */}
          <mesh position={[0, -0.072, 0.112]} scale={[1.35, 0.55, 0.65]}>
            <sphereGeometry args={[0.017, 16, 16]} />
            <meshPhysicalMaterial color={lipColor} roughness={0.26} clearcoat={0.38} />
          </mesh>
          {/* Tailored 3D Hair */}
          <HairSculpt
            style={profile?.hair_style || (metrics.isMale ? "Short" : "Wavy")}
            color={hairColor}
            isStylized={isStylized}
          />
        </group>
      )}

      {/* Slender Neck */}
      <mesh position={[0, 2.13, 0]} material={skinMaterial} castShadow>
        <cylinderGeometry args={[0.052, 0.06, 0.19, 24]} />
      </mesh>

      {/* Seamless sculpted torso (shoulders -> chest -> tapered waist -> hips) */}
      <mesh
        geometry={torsoGeometry}
        scale={[1, 1, 0.76 * (metrics.chestScale / metrics.shoulderScale)]}
        material={skinMaterial}
        castShadow
      />

      {/* Graceful poised arms + hands */}
      {[-1, 1].map((side) => (
        <group
          key={side}
          position={[side * 0.19 * metrics.shoulderScale, 1.98, 0]}
          rotation={[0.04, 0, side * -0.11]}
        >
          <mesh position={[0, -0.17, 0]} material={skinMaterial} castShadow>
            <capsuleGeometry args={[0.039 * metrics.widthScale, 0.27, 10, 18]} />
          </mesh>
          <mesh
            position={[side * 0.018, -0.45, 0.035]}
            rotation={[-0.14, 0, side * 0.07]}
            material={skinMaterial}
            castShadow
          >
            <capsuleGeometry args={[0.031 * metrics.widthScale, 0.25, 10, 18]} />
          </mesh>
          <mesh
            position={[side * 0.028, -0.63, 0.06]}
            scale={[0.78, 1.25, 0.55]}
            material={skinMaterial}
          >
            <sphereGeometry args={[0.034, 14, 14]} />
          </mesh>
        </group>
      ))}

      {/* Sculpted legs + feet */}
      {[-0.095 * metrics.hipScale, 0.095 * metrics.hipScale].map((x, idx) => (
        <group key={idx} position={[x, 0, 0]}>
          <mesh geometry={legGeometry} material={skinMaterial} castShadow />
          <mesh
            position={[0, 0.045, 0.045]}
            scale={[0.85, 0.75, 1.25]}
            material={skinMaterial}
            castShadow
          >
            <capsuleGeometry args={[0.042, 0.11, 8, 16]} />
          </mesh>
        </group>
      ))}

      {/* Clean minimalist studio base outfit when no wardrobe piece covers that slot */}
      {!hasTop && (
        <mesh position={[0, 1.77, 0.004]} castShadow>
          <cylinderGeometry
            args={[0.195 * metrics.shoulderScale, 0.15 * metrics.waistScale, 0.52, 32]}
          />
          <meshPhysicalMaterial color={baseGarmentColor} roughness={0.78} />
        </mesh>
      )}
      {!hasBottom && (
        <group position={[0, 1.25, 0.004]}>
          <mesh position={[0, 0.08, 0]} castShadow>
            <cylinderGeometry
              args={[0.155 * metrics.waistScale, 0.192 * metrics.hipScale, 0.22, 28]}
            />
            <meshPhysicalMaterial color={baseGarmentColor} roughness={0.78} />
          </mesh>
          {[-0.095 * metrics.hipScale, 0.095 * metrics.hipScale].map((x) => (
            <mesh key={x} position={[x, -0.07, 0]} castShadow>
              <cylinderGeometry
                args={[0.092 * metrics.hipScale, 0.084 * metrics.hipScale, 0.2, 22]}
              />
              <meshPhysicalMaterial color={baseGarmentColor} roughness={0.78} />
            </mesh>
          ))}
        </group>
      )}

      {/* Selected wardrobe pieces draped onto the twin */}
      {activeSlots.map((slot) => {
        const spec = garments[slot];
        if (!spec) return null;
        return (
          <GarmentDrape
            key={slot}
            slot={slot}
            spec={spec}
            widthScale={metrics.widthScale}
            waistScale={metrics.waistScale}
            hipScale={metrics.hipScale}
            shoulderScale={metrics.shoulderScale}
          />
        );
      })}
    </group>
  );
}

function ImportedGlbAvatar({
  profile,
  garments,
  avatarUrl,
  headUrl,
  autoRotate,
  avatarStyle,
}: {
  profile?: ProfileRow | null;
  garments: ResolvedGarments;
  avatarUrl: string;
  headUrl?: string | null;
  autoRotate: boolean;
  avatarStyle: AvatarVisualStyle;
}) {
  const group = useRef<THREE.Group>(null);
  const { scene, animations } = useGLTF(avatarUrl);
  const { actions } = useAnimations(animations, scene);
  const originalMaterialsRef = useRef<Map<THREE.Mesh, THREE.Material | THREE.Material[]>>(
    new Map(),
  );

  const metrics = useMemo(() => computeBodyMetrics(profile), [profile]);

  const fit = useMemo(() => {
    scene.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(scene);
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    const scaleY = (2.85 * metrics.heightScale) / (size.y || 1);
    const scaleXZ = scaleY * metrics.widthScale;
    scene.traverse((object) => {
      if (object instanceof THREE.Mesh) {
        object.castShadow = true;
        object.receiveShadow = true;
        if (!originalMaterialsRef.current.has(object)) {
          originalMaterialsRef.current.set(object, object.material);
        }
      }
    });
    return {
      scale: [scaleXZ, scaleY, scaleXZ] as [number, number, number],
      position: [-center.x * scaleXZ, -box.min.y * scaleY, -center.z * scaleXZ] as [
        number,
        number,
        number,
      ],
    };
  }, [scene, metrics.heightScale, metrics.widthScale]);

  useEffect(() => {
    const headBone =
      scene.getObjectByName("mixamorig:Head") ??
      scene.getObjectByName("mixamorigHead") ??
      scene.getObjectByName("Head");
    if (headBone) {
      if (headUrl) {
        headBone.scale.setScalar(0.0001);
      } else {
        headBone.scale.set(1, 1, 1);
      }
    }
    return () => {
      if (headBone) headBone.scale.set(1, 1, 1);
    };
  }, [scene, headUrl]);

  useEffect(() => {
    const skinColor = new THREE.Color(resolveSkinColor(profile));
    const hairColor = new THREE.Color(resolveHairColor(profile));
    const createdMaterials: THREE.Material[] = [];

    scene.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      const orig = originalMaterialsRef.current.get(object);
      if (!orig) return;

      if (avatarStyle !== "stylized") {
        object.material = orig;
        return;
      }

      const meshName = `${object.name} ${Array.isArray(orig) ? "" : orig.name}`.toLowerCase();
      const isEye =
        meshName.includes("eye") || meshName.includes("cornea") || meshName.includes("iris");
      const isHair =
        meshName.includes("hair") || meshName.includes("brow") || meshName.includes("lash");
      const baseMat = Array.isArray(orig) ? orig[0] : orig;
      if (!baseMat) return;

      if (isEye) {
        const eyeMat = new THREE.MeshPhysicalMaterial({
          color: baseMat instanceof THREE.MeshStandardMaterial ? baseMat.color : "#ffffff",
          map: baseMat instanceof THREE.MeshStandardMaterial ? baseMat.map : null,
          roughness: 0.08,
          clearcoat: 1.0,
          clearcoatRoughness: 0.05,
        });
        createdMaterials.push(eyeMat);
        object.material = eyeMat;
        return;
      }

      if (isHair) {
        const hairMat = new THREE.MeshPhysicalMaterial({
          color: hairColor,
          map: baseMat instanceof THREE.MeshStandardMaterial ? baseMat.map : null,
          roughness: 0.5,
          sheen: 0.4,
          sheenRoughness: 0.48,
          sheenColor: new THREE.Color("#f3e8ff"),
        });
        createdMaterials.push(hairMat);
        object.material = hairMat;
        return;
      }

      const std = baseMat instanceof THREE.MeshStandardMaterial ? baseMat : null;
      const stylizedMat = new THREE.MeshPhysicalMaterial({
        color: std?.map ? std.color.clone().lerp(skinColor, 0.28) : skinColor,
        map: std?.map ?? null,
        normalMap: std?.normalMap ?? null,
        roughness: 0.42,
        metalness: 0.0,
        sheen: 0.48,
        sheenRoughness: 0.5,
        sheenColor: skinColor.clone().lerp(new THREE.Color("#ffd9c8"), 0.45),
        clearcoat: 0.06,
        clearcoatRoughness: 0.45,
      });
      createdMaterials.push(stylizedMat);
      object.material = stylizedMat;
    });

    return () => {
      createdMaterials.forEach((m) => m.dispose());
    };
  }, [scene, avatarStyle, profile]);

  useEffect(() => {
    const action = Object.values(actions)[0];
    if (!action) return;
    action.reset().fadeIn(0.4).play();
    action.timeScale = 0.2;
    return () => {
      action.fadeOut(0.2);
    };
  }, [actions]);

  useFrame((_, rawDelta) => {
    if (!autoRotate) return;
    const delta = Math.min(rawDelta, 0.05);
    if (group.current) group.current.rotation.y += delta * 0.12;
  });

  const activeSlots = (["bottom", "top", "outer", "shoes", "accessory"] as const).filter((slot) =>
    Boolean(garments[slot]),
  );

  return (
    <group ref={group} position={[0, -1.42, 0]}>
      <primitive object={scene} scale={fit.scale} position={fit.position} />
      {headUrl && (
        <Suspense fallback={null}>
          <ReconstructedHead url={headUrl} yOffset={2.45} widthScale={metrics.widthScale} />
        </Suspense>
      )}
      {activeSlots.map((slot) => {
        const spec = garments[slot];
        if (!spec) return null;
        return (
          <GarmentDrape
            key={slot}
            slot={slot}
            spec={spec}
            widthScale={metrics.widthScale}
            waistScale={metrics.waistScale}
            hipScale={metrics.hipScale}
            shoulderScale={metrics.shoulderScale}
          />
        );
      })}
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
      <Suspense fallback={<Loader />}>
        {avatarUrl ? (
          <ImportedGlbAvatar
            profile={profile}
            garments={garments}
            avatarUrl={avatarUrl}
            headUrl={headUrl}
            autoRotate={autoRotate}
            avatarStyle={avatarStyle}
          />
        ) : (
          <ParametricFashionTwin
            profile={profile}
            garments={garments}
            headUrl={headUrl}
            autoRotate={autoRotate}
            avatarStyle={avatarStyle}
          />
        )}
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
