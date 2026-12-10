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

const DEFAULT_AVATAR_URL = "/models/nivirobe-avatar.glb";

const SKIN_TONE_HEX: Record<string, string> = {
  Fair: "#f3d5c3",
  Light: "#e8c0a6",
  Medium: "#d49f7d",
  Olive: "#bf8f69",
  Tan: "#a5704c",
  Deep: "#6e442c",
};

const HAIR_COLOR_HEX: Record<string, string> = {
  Black: "#1e1b1d",
  "Dark brown": "#382721",
  Brown: "#5b3e2e",
  Auburn: "#7b3928",
  Blonde: "#cfb07a",
  Grey: "#9c9ea4",
};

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
  return "#d49f7d";
}

function resolveHairColor(profile?: ProfileRow | null): string | null {
  if (profile?.hair_color && profile.hair_color in HAIR_COLOR_HEX) {
    return HAIR_COLOR_HEX[profile.hair_color];
  }
  return null;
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
}: {
  slot: keyof ResolvedGarments;
  spec: ResolvedGarmentSlot;
  widthScale: number;
}) {
  const texture = useGarmentTexture(spec.imageUrl);
  const hasTexture = Boolean(texture);

  if (slot === "top" || slot === "outer") {
    const isOuter = slot === "outer";
    const radius = (isOuter ? 0.31 : 0.275) * widthScale;
    const height = isOuter ? 0.86 : 0.78;
    const yPos = isOuter ? 1.67 : 1.69;

    return (
      <group position={[0, yPos, 0.02]}>
        {hasTexture && texture ? (
          <>
            <mesh position={[0, 0, 0.015]} castShadow>
              <cylinderGeometry
                args={[radius, radius * 0.92, height, 32, 1, true, -Math.PI * 0.44, Math.PI * 0.88]}
              />
              <meshPhysicalMaterial
                map={texture}
                transparent
                alphaTest={0.08}
                roughness={0.78}
                clearcoat={0.04}
                side={THREE.DoubleSide}
                depthWrite={false}
              />
            </mesh>
            <mesh position={[0, 0, -0.015]} rotation={[0, Math.PI, 0]}>
              <cylinderGeometry
                args={[
                  radius * 0.99,
                  radius * 0.91,
                  height,
                  24,
                  1,
                  true,
                  -Math.PI * 0.42,
                  Math.PI * 0.84,
                ]}
              />
              <meshPhysicalMaterial
                color={spec.color}
                roughness={0.82}
                transparent
                opacity={isOuter ? 0.88 : 0.78}
                side={THREE.DoubleSide}
                depthWrite={false}
              />
            </mesh>
          </>
        ) : (
          <mesh
            scale={[
              widthScale * (isOuter ? 0.47 : 0.43),
              isOuter ? 0.56 : 0.52,
              isOuter ? 0.29 : 0.26,
            ]}
            castShadow
          >
            <capsuleGeometry args={[0.38, 0.68, 8, 20]} />
            <meshPhysicalMaterial
              color={spec.color}
              roughness={0.74}
              clearcoat={0.05}
              transparent
              opacity={0.84}
            />
          </mesh>
        )}
      </group>
    );
  }

  if (slot === "bottom") {
    return (
      <group position={[0, 0.96, 0.02]}>
        {hasTexture && texture ? (
          <mesh castShadow>
            <cylinderGeometry
              args={[
                0.255 * widthScale,
                0.23 * widthScale,
                0.92,
                32,
                1,
                true,
                -Math.PI * 0.45,
                Math.PI * 0.9,
              ]}
            />
            <meshPhysicalMaterial
              map={texture}
              transparent
              alphaTest={0.08}
              roughness={0.8}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
        ) : (
          <group>
            <mesh position={[-0.12 * widthScale, 0, 0]} castShadow>
              <cylinderGeometry args={[0.105 * widthScale, 0.085 * widthScale, 0.9, 16]} />
              <meshPhysicalMaterial
                color={spec.color}
                roughness={0.82}
                transparent
                opacity={0.86}
              />
            </mesh>
            <mesh position={[0.12 * widthScale, 0, 0]} castShadow>
              <cylinderGeometry args={[0.105 * widthScale, 0.085 * widthScale, 0.9, 16]} />
              <meshPhysicalMaterial
                color={spec.color}
                roughness={0.82}
                transparent
                opacity={0.86}
              />
            </mesh>
          </group>
        )}
      </group>
    );
  }

  if (slot === "shoes") {
    return (
      <group position={[0, 0.08, 0.06]}>
        {[-0.14 * widthScale, 0.14 * widthScale].map((x) => (
          <mesh key={x} position={[x, 0, 0]} castShadow>
            <boxGeometry args={[0.13, 0.1, 0.26]} />
            <meshPhysicalMaterial
              color={hasTexture ? "#ffffff" : spec.color}
              map={texture ?? null}
              transparent={hasTexture}
              alphaTest={0.08}
              roughness={0.65}
            />
          </mesh>
        ))}
      </group>
    );
  }

  if (slot === "accessory") {
    return (
      <mesh position={[0.28 * widthScale, 1.48, 0.16]} castShadow>
        {hasTexture && texture ? (
          <>
            <planeGeometry args={[0.32, 0.32]} />
            <meshPhysicalMaterial
              map={texture}
              transparent
              alphaTest={0.08}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </>
        ) : (
          <>
            <torusGeometry args={[0.09, 0.025, 12, 24]} />
            <meshPhysicalMaterial color={spec.color} roughness={0.35} metalness={0.45} />
          </>
        )}
      </mesh>
    );
  }

  return null;
}

function KeenFaceHead({ url, widthScale }: { url: string; widthScale: number }) {
  const { scene } = useGLTF(url);
  const headFit = useMemo(() => {
    const clone = scene.clone(true);
    const box = new THREE.Box3().setFromObject(clone);
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    const scale = 0.34 / (size.y || 1);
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
    <group position={[0, 2.45, 0.02]} scale={[widthScale, 1, widthScale]}>
      <primitive object={headFit.clone} scale={headFit.scale} position={headFit.position} />
    </group>
  );
}

function FashionAvatar({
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

  const heightScale = profile?.height_cm
    ? Math.min(1.1, Math.max(0.9, profile.height_cm / 172))
    : 1;
  const chestRatio = profile?.chest_cm ? profile.chest_cm / 92 : 1;
  const shoulderRatio = profile?.shoulder_cm ? profile.shoulder_cm / 44 : 1;
  const hipsRatio = profile?.hips_cm ? profile.hips_cm / 96 : 1;
  const widthScale = Math.min(1.15, Math.max(0.88, (chestRatio + shoulderRatio + hipsRatio) / 3));

  const fit = useMemo(() => {
    scene.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(scene);
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    const scaleY = (2.85 * heightScale) / (size.y || 1);
    const scaleXZ = scaleY * widthScale;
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
  }, [scene, heightScale, widthScale]);

  // Hide stock Mixamo head bone when a KeenFace 3D head GLB is mounted to avoid double-head clipping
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

  // Apply or restore Korean AI Reels look-dev shader preserving user's skin & hair colors
  useEffect(() => {
    const skinColor = new THREE.Color(resolveSkinColor(profile));
    const hairHex = resolveHairColor(profile);
    const hairColor = hairHex ? new THREE.Color(hairHex) : null;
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
      const isSkin =
        meshName.includes("skin") ||
        meshName.includes("head") ||
        meshName.includes("face") ||
        meshName.includes("body") ||
        meshName.includes("hand") ||
        meshName.includes("arm");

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
          color:
            hairColor ??
            (baseMat instanceof THREE.MeshStandardMaterial ? baseMat.color : "#2a201d"),
          map: baseMat instanceof THREE.MeshStandardMaterial ? baseMat.map : null,
          roughness: 0.56,
          sheen: 0.35,
          sheenRoughness: 0.5,
          sheenColor: new THREE.Color("#f3e8ff"),
        });
        createdMaterials.push(hairMat);
        object.material = hairMat;
        return;
      }

      // Soft luminous Korean 3D skin/body shading anchored to real skin tone
      const std = baseMat instanceof THREE.MeshStandardMaterial ? baseMat : null;
      const tintedColor = std?.map
        ? std.color.clone().lerp(skinColor, 0.32)
        : isSkin
          ? skinColor
          : (std?.color.clone().lerp(skinColor, 0.18) ?? skinColor);

      const stylizedMat = new THREE.MeshPhysicalMaterial({
        color: tintedColor,
        map: std?.map ?? null,
        normalMap: std?.normalMap ?? null,
        roughness: 0.44,
        metalness: 0.0,
        sheen: 0.48,
        sheenRoughness: 0.52,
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
    const action = actions.SambaDance ?? Object.values(actions)[0];
    if (!action) return;
    action.reset().fadeIn(0.4).play();
    action.timeScale = 0.18;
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
          <KeenFaceHead url={headUrl} widthScale={widthScale} />
        </Suspense>
      )}
      {activeSlots.map((slot) => {
        const spec = garments[slot];
        if (!spec) return null;
        return <GarmentDrape key={slot} slot={slot} spec={spec} widthScale={widthScale} />;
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
  avatarUrl = DEFAULT_AVATAR_URL,
  headUrl = null,
  cameraPreset = "full",
  autoRotate = true,
  avatarStyle = "realistic",
}: {
  profile?: ProfileRow | null;
  garments: ResolvedGarments;
  avatarUrl?: string;
  headUrl?: string | null;
  cameraPreset?: CameraPreset;
  autoRotate?: boolean;
  avatarStyle?: AvatarVisualStyle;
}) {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const isStylized = avatarStyle === "stylized";

  return (
    <Canvas
      shadows
      dpr={[1, 1.5]}
      camera={{ position: CAMERA_PRESETS.full.pos, fov: 34 }}
      gl={{ antialias: true, alpha: true }}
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
        <meshStandardMaterial color="beige" roughness={0.86} />
      </mesh>
      <Suspense fallback={<Loader />}>
        <FashionAvatar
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

useGLTF.preload(DEFAULT_AVATAR_URL);
