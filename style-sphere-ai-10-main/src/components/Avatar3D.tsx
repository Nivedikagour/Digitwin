import { Component, lazy, Suspense, useEffect, useMemo, useState, type ReactNode } from "react";
import { useQueries, useQuery } from "@tanstack/react-query";
import { Pause, Play, Sparkles, Wand2 } from "lucide-react";
import type { ProfileRow, WardrobeItemRow } from "@/lib/database.types";
import { getWardrobeImageUrl } from "@/lib/wardrobe.api";

const AvatarScene3D = lazy(() => import("./AvatarScene3D"));

class SceneErrorBoundary extends Component<
  { children: ReactNode; resetKey: string },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidUpdate(prevProps: { resetKey: string }) {
    if (prevProps.resetKey !== this.props.resetKey && this.state.hasError) {
      this.setState({ hasError: false });
    }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full flex-col items-center justify-center gap-2 p-4 text-center text-xs text-muted-foreground">
          <p>Could not render 3D look right now.</p>
          <button
            type="button"
            onClick={() => this.setState({ hasError: false })}
            className="glass rounded-full px-3 py-1.5 text-[11px] text-foreground"
          >
            Reload 3D view
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export type GarmentSlotSpec = {
  id?: string;
  name?: string;
  category?: string;
  color: string;
  colorName?: string | null;
  fabric?: string | null;
  imagePath?: string | null;
  imageUrl?: string | null;
};

export type Garments = {
  top?: string | GarmentSlotSpec | null;
  bottom?: string | GarmentSlotSpec | null;
  shoes?: string | GarmentSlotSpec | null;
  outer?: string | GarmentSlotSpec | null;
  accessory?: string | GarmentSlotSpec | null;
};

export type ResolvedGarmentSlot = {
  color: string;
  colorName?: string | null;
  fabric?: string | null;
  category?: string;
  imageUrl?: string | null;
  name?: string;
};

export type ResolvedGarments = Partial<Record<keyof Garments, ResolvedGarmentSlot>>;

export type CameraPreset = "full" | "upper" | "face";
export type AvatarVisualStyle = "realistic" | "stylized";

export function slotFor(category: string): keyof Garments | null {
  const value = category.toLowerCase();
  if (value.includes("upper") || value.includes("top") || value.includes("shirt")) return "top";
  if (
    value.includes("bottom") ||
    value.includes("pant") ||
    value.includes("skirt") ||
    value.includes("trouser")
  ) {
    return "bottom";
  }
  if (value.includes("foot") || value.includes("shoe") || value.includes("sneaker")) return "shoes";
  if (value.includes("outer") || value.includes("jacket") || value.includes("coat")) return "outer";
  if (value.includes("access")) return "accessory";
  return null;
}

export function garmentsFrom(items: WardrobeItemRow[]): Garments {
  const garments: Garments = {};
  for (const item of items) {
    const slot = slotFor(item.category);
    if (slot && !garments[slot]) {
      garments[slot] = {
        id: item.id,
        name: item.name,
        category: item.category,
        color: item.swatch ?? "oklch(0.8 0.02 80)",
        colorName: item.color,
        fabric: item.fabric,
        imagePath: item.image_path,
        imageUrl: item.image_url,
      };
    }
  }
  return garments;
}

function normalizeSlot(value: string | GarmentSlotSpec | null | undefined): GarmentSlotSpec | null {
  if (!value) return null;
  if (typeof value === "string") return { color: value };
  return value;
}

export function Avatar3D({
  profile,
  garments = {},
  className = "",
  showControls = true,
  initialStyle,
  onStyleChange,
}: {
  profile?: ProfileRow | null;
  garments?: Garments;
  className?: string;
  showControls?: boolean;
  initialStyle?: AvatarVisualStyle;
  onStyleChange?: (style: AvatarVisualStyle) => void;
}) {
  const [mounted, setMounted] = useState(false);
  const [preset, setPreset] = useState<CameraPreset>("full");
  const [autoRotate, setAutoRotate] = useState(true);
  const [styleOverride, setStyleOverride] = useState<AvatarVisualStyle | null>(null);

  useEffect(() => setMounted(true), []);

  const activeStyle: AvatarVisualStyle =
    styleOverride ?? initialStyle ?? profile?.avatar_style ?? "realistic";

  function handleStyleToggle(next: AvatarVisualStyle) {
    setStyleOverride(next);
    onStyleChange?.(next);
  }

  const avatarGlbPath = profile?.avatar_glb_path ?? null;
  const isLegacySample =
    avatarGlbPath === "/models/nivirobe-avatar.glb" ||
    (profile?.avatar_provider === "mock" && !avatarGlbPath?.includes("/avatars/")) ||
    (profile?.avatar_provider === "keenface" && avatarGlbPath === "/models/nivirobe-avatar.glb");

  const { data: resolvedAvatarGlb } = useQuery({
    queryKey: ["wardrobe-image", avatarGlbPath],
    queryFn: () => getWardrobeImageUrl(avatarGlbPath),
    enabled: !!avatarGlbPath && !avatarGlbPath.startsWith("/") && !isLegacySample,
    staleTime: 45 * 60 * 1000,
  });

  const avatarHeadPath = profile?.avatar_head_glb_path ?? null;
  const { data: resolvedHeadGlb } = useQuery({
    queryKey: ["wardrobe-image", avatarHeadPath],
    queryFn: () => getWardrobeImageUrl(avatarHeadPath),
    enabled: !!avatarHeadPath && !avatarHeadPath.startsWith("/"),
    staleTime: 45 * 60 * 1000,
  });

  const slotEntries = useMemo(() => {
    const keys: (keyof Garments)[] = ["top", "bottom", "outer", "shoes", "accessory"];
    return keys
      .map((key) => [key, normalizeSlot(garments[key])] as const)
      .filter((entry): entry is [keyof Garments, GarmentSlotSpec] => entry[1] !== null);
  }, [garments]);

  const signedQueries = useQueries({
    queries: slotEntries.map(([, spec]) => ({
      queryKey: ["wardrobe-image", spec.imagePath],
      queryFn: () => getWardrobeImageUrl(spec.imagePath ?? null),
      enabled: !!spec.imagePath && !spec.imageUrl,
      staleTime: 45 * 60 * 1000,
    })),
  });

  const resolvedGarments = useMemo<ResolvedGarments>(() => {
    const next: ResolvedGarments = {};
    slotEntries.forEach(([slot, spec], index) => {
      next[slot] = {
        color: spec.color,
        colorName: spec.colorName,
        fabric: spec.fabric,
        category: spec.category,
        name: spec.name,
        imageUrl: spec.imageUrl ?? signedQueries[index]?.data ?? null,
      };
    });
    return next;
  }, [slotEntries, signedQueries]);

  const effectiveAvatarUrl: string | null = isLegacySample
    ? null
    : avatarGlbPath && avatarGlbPath.startsWith("/")
      ? avatarGlbPath
      : (resolvedAvatarGlb ?? null);

  const effectiveHeadUrl =
    avatarHeadPath && avatarHeadPath.startsWith("/") ? avatarHeadPath : (resolvedHeadGlb ?? null);

  return (
    <figure
      className={`relative h-full w-full overflow-hidden ${className}`}
      aria-label="Interactive 3D fashion avatar"
    >
      {showControls && (
        <div className="absolute left-3 top-3 z-10 flex max-w-[calc(100%-6rem)] flex-wrap items-center gap-1.5">
          <div className="inline-flex items-center rounded-full border border-border bg-card/85 p-0.5 backdrop-blur-md">
            <button
              type="button"
              onClick={() => handleStyleToggle("realistic")}
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] transition-colors ${
                activeStyle === "realistic"
                  ? "cta font-medium text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Sparkles className="size-2.5" /> Realistic
            </button>
            <button
              type="button"
              onClick={() => handleStyleToggle("stylized")}
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] transition-colors ${
                activeStyle === "stylized"
                  ? "cta font-medium text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Wand2 className="size-2.5" /> Korean Reels
            </button>
          </div>

          <div className="inline-flex items-center rounded-full border border-border bg-card/85 p-0.5 backdrop-blur-md">
            {(
              [
                ["full", "Full"],
                ["upper", "Upper"],
                ["face", "Face"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setPreset(key)}
                className={`rounded-full px-2.5 py-1 text-[10px] transition-colors ${
                  preset === key
                    ? "cta font-medium text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setAutoRotate((v) => !v)}
            aria-label={autoRotate ? "Pause rotation" : "Resume rotation"}
            className="flex size-7 items-center justify-center rounded-full border border-border bg-card/85 text-muted-foreground backdrop-blur-md transition-colors hover:text-foreground"
          >
            {autoRotate ? <Pause className="size-3" /> : <Play className="size-3" />}
          </button>
        </div>
      )}

      {mounted ? (
        <SceneErrorBoundary resetKey={JSON.stringify(resolvedGarments)}>
          <Suspense
            fallback={
              <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
                Preparing 3D view
              </div>
            }
          >
            <AvatarScene3D
              profile={profile}
              garments={resolvedGarments}
              avatarUrl={effectiveAvatarUrl}
              headUrl={effectiveHeadUrl}
              cameraPreset={preset}
              autoRotate={autoRotate}
              avatarStyle={activeStyle}
            />
          </Suspense>
        </SceneErrorBoundary>
      ) : (
        <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
          Preparing 3D view
        </div>
      )}
      <figcaption className="pointer-events-none absolute bottom-3 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-full border border-border bg-card/85 px-3 py-1.5 text-[10px] text-muted-foreground backdrop-blur-md">
        Drag to rotate · Pinch to zoom
      </figcaption>
    </figure>
  );
}
