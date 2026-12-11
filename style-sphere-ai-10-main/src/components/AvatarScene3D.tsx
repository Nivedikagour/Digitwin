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
  const hasBottom = Boolean(garments.bottom);
  const baseGarmentColor = isStylized ? "#efe6dc" : "#dfd4c8";

  return (
    <group ref={group} position={[0, -1.42, 0]}>
      <primitive object={scene} scale={fit.scale} position={fit.position} />
      {headUrl && (
        <Suspense fallback={null}>
          <GltfHeadAttachment
            url={headUrl}
            yOffset={isStudioBase ? 2.36 : 2.45}
            widthScale={metrics.widthScale}
          />
        </Suspense>
      )}
      {isStudioBase && !hasTop && (
        <mesh position={[0, 1.77, 0.004]} castShadow>
          <cylinderGeometry
            args={[0.195 * metrics.shoulderScale, 0.15 * metrics.waistScale, 0.52, 32]}
          />
          <meshPhysicalMaterial color={baseGarmentColor} roughness={0.78} />
        </mesh>
      )}
      {isStudioBase && !hasBottom && (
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
