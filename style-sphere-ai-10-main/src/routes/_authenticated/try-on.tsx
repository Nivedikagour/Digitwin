import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Heart,
  ArrowUpRight,
  Loader2,
  Save,
  RotateCcw,
  Plus,
  Sparkles,
  Wand2,
  Download,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { Avatar3D, garmentsFrom, slotFor, type AvatarVisualStyle } from "@/components/Avatar3D";
import { useItems, useProfile, useWardrobeMutations } from "@/hooks/useWardrobe";
import { useAuth } from "@/hooks/useAuth";
import { useLiveWeather } from "@/hooks/useLiveWeather";
import { polishAvatarWithGemini } from "@/lib/avatar.functions";
import { getWardrobeImageUrl, saveProfile } from "@/lib/wardrobe.api";
import type { WardrobeItemRow } from "@/lib/database.types";

export const Route = createFileRoute("/_authenticated/try-on")({
  head: () => ({
    meta: [
      { title: "Virtual Try-On — DigiTwin" },
      {
        name: "description",
        content: "Dress your own 3D twin, swap pieces and save the looks that work.",
      },
      { property: "og:title", content: "Virtual Try-On — DigiTwin" },
      {
        property: "og:description",
        content: "Dress your 3D avatar and save outfits without trying anything on.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: TryOn,
});

const moods = ["Effortless", "Bold", "Comfort", "Sharp"];

async function renderStudioGradedSnapshot(snapshotBase64: string): Promise<string> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error("Could not decode 3D snapshot"));
    el.src = snapshotBase64;
  });
  const w = Math.max(720, img.naturalWidth || 720);
  const h = Math.max(900, img.naturalHeight || 900);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return snapshotBase64;

  // Warm Korean editorial studio gradient backdrop
  const bg = ctx.createRadialGradient(w * 0.5, h * 0.35, w * 0.08, w * 0.5, h * 0.5, w * 0.78);
  bg.addColorStop(0, "#fbf7f2");
  bg.addColorStop(0.6, "#efe5d9");
  bg.addColorStop(1, "#dfd1c2");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Soft studio arch glow
  ctx.save();
  ctx.strokeStyle = "rgba(255, 250, 244, 0.75)";
  ctx.lineWidth = 6;
  const archW = w * 0.62;
  const archH = h * 0.84;
  const archX = (w - archW) / 2;
  const archY = h * 0.08;
  ctx.beginPath();
  ctx.roundRect(archX, archY, archW, archH, archW / 2);
  ctx.stroke();
  ctx.restore();

  // Draw 3D twin snapshot with subtle warm studio contrast/brightness polish
  const scale = Math.min(w / (img.naturalWidth || w), h / (img.naturalHeight || h));
  const dw = (img.naturalWidth || w) * scale;
  const dh = (img.naturalHeight || h) * scale;
  ctx.save();
  ctx.filter = "contrast(1.06) saturate(1.08) brightness(1.03)";
  ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
  ctx.restore();

  return canvas.toDataURL("image/png");
}

function TryOn() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const { data: profile } = useProfile();
  const { data: items } = useItems();
  const { saveOutfit, setFavorite } = useWardrobeMutations();
  const { data: weather } = useLiveWeather();
  const [selected, setSelected] = useState<string[]>([]);
  const [mood, setMood] = useState(moods[0]);
  const [title, setTitle] = useState("");
  const [polishing, setPolishing] = useState(false);
  const [polishedRender, setPolishedRender] = useState<{
    imageDataUrl: string;
    caption: string;
  } | null>(null);

  async function handleStyleChange(nextStyle: AvatarVisualStyle) {
    if (!user) return;
    try {
      await saveProfile(user.id, { avatar_style: nextStyle });
      await qc.invalidateQueries({ queryKey: ["profile", user.id] });
    } catch {
      // Style still updates visually via local Avatar3D state
    }
  }

  async function handleReelsPolish() {
    if (polishing) return;
    setPolishing(true);
    try {
      const canvas = document.getElementById("digitwin-3d-canvas") as HTMLCanvasElement | null;
      const snapshotBase64 = canvas ? canvas.toDataURL("image/png") : null;
      const outfitDescriptions = chosen.map((c) =>
        [c.color, c.fabric, c.name, c.category].filter(Boolean).join(" "),
      );
      const res = await polishAvatarWithGemini({
        data: {
          snapshotBase64,
          style: profile?.avatar_style === "realistic" ? "realistic" : "stylized",
          outfitDescriptions,
        },
      });
      const finalImageUrl =
        res.imageDataUrl ??
        (snapshotBase64 ? await renderStudioGradedSnapshot(snapshotBase64) : null);
      if (!finalImageUrl) {
        throw new Error("Could not capture 3D stage image");
      }
      setPolishedRender({
        imageDataUrl: finalImageUrl,
        caption: res.caption,
      });
      toast.success("Polished your 3D Reels look!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not polish look right now");
    } finally {
      setPolishing(false);
    }
  }

  const chosen = useMemo(() => items.filter((i) => selected.includes(i.id)), [items, selected]);
  const garments = useMemo(() => garmentsFrom(chosen), [chosen]);

  const toggle = (item: WardrobeItemRow) => {
    setSelected((prev) => {
      if (prev.includes(item.id)) return prev.filter((x) => x !== item.id);
      const targetSlot = slotFor(item.category);
      if (!targetSlot) return [...prev, item.id];
      // Replace any existing piece in the same garment slot so outfits swap cleanly
      const filtered = prev.filter((id) => {
        const existing = items.find((it) => it.id === id);
        return existing ? slotFor(existing.category) !== targetSlot : true;
      });
      return [...filtered, item.id];
    });
  };

  async function save() {
    if (!chosen.length) return;
    try {
      await saveOutfit.mutateAsync({
        title: title.trim() || `${mood} look`,
        mood,
        worn_on: new Date().toISOString().slice(0, 10),
        place: weather?.city ?? null,
        weather: weather ? `${weather.tempC}°C · ${weather.description}` : null,
        item_ids: chosen.map((c) => c.id),
        pieces: chosen.map((c) => c.name),
      });
      toast.success("Look saved to your outfit history");
      setTitle("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save look");
    }
  }

  const setupDone = !!profile?.avatar_mode;

  return (
    <AppShell
      title="Virtual Try-On"
      subtitle={
        setupDone
          ? profile?.avatar_mode === "video"
            ? "3D twin from your 360° scan"
            : "3D twin from your face & measurements"
          : "Set up your 3D twin to personalize your fit"
      }
      aside={
        <div className="rounded-3xl border border-border bg-card p-5">
          <h2 className="text-sm font-semibold">Why this works</h2>
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
            {chosen.length < 2
              ? "Pick at least two pieces to see the colour breakdown."
              : `${chosen.map((c) => c.color ?? c.name).join(", ")} sit close on the colour wheel, keeping contrast low and the silhouette long.`}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {chosen.map((c) => (
              <span
                key={c.id}
                className="size-8 rounded-full border border-border"
                style={{ background: c.swatch ?? "oklch(0.85 0.02 80)" }}
                title={c.color ?? c.name}
              />
            ))}
          </div>

          <div className="mt-5 border-t border-border pt-4">
            <p className="text-xs text-muted-foreground">Name this look</p>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Quiet luxury brunch"
              className="mt-2 w-full rounded-2xl border border-border bg-background px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-ring"
            />
            <div className="mt-3 flex flex-wrap gap-2">
              {moods.map((m) => (
                <button
                  key={m}
                  onClick={() => setMood(m)}
                  className={`rounded-full px-3 py-1.5 text-xs ${m === mood ? "cta text-primary-foreground" : "border border-border text-muted-foreground"}`}
                >
                  {m}
                </button>
              ))}
            </div>
            <button
              onClick={save}
              disabled={!chosen.length || saveOutfit.isPending}
              className="cta mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-semibold text-primary-foreground disabled:opacity-50"
            >
              {saveOutfit.isPending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Save className="size-4" />
              )}
              Save this look
            </button>
          </div>
        </div>
      }
    >
      {/* Stage */}
      <div className="relative overflow-hidden rounded-4xl border border-border bg-secondary/60">
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-background/40 to-transparent" />

        <div className="absolute right-4 top-4 z-10 flex items-center gap-2">
          <button
            type="button"
            onClick={() => void handleReelsPolish()}
            disabled={polishing}
            className="cta inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-[11px] font-semibold text-primary-foreground shadow-sm disabled:opacity-60"
          >
            {polishing ? <Loader2 className="size-3 animate-spin" /> : <Wand2 className="size-3" />}
            {polishing ? "Polishing…" : "Reels Polish"}
          </button>
          <Link
            to="/avatar-setup"
            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card/90 px-3 py-2 text-[11px] font-medium text-muted-foreground backdrop-blur-md transition-colors hover:text-foreground"
          >
            <Sparkles className="size-3 text-primary" />
            {setupDone ? "Rebuild twin" : "Build 3D twin"}
          </Link>
          <button
            onClick={() => setSelected([])}
            aria-label="Reset look"
            className="flex size-10 items-center justify-center rounded-full border border-border bg-card/90 text-muted-foreground transition-colors hover:text-foreground"
          >
            <RotateCcw className="size-4" />
          </button>
        </div>

        <div className="relative mx-auto flex h-[30rem] max-w-md items-end justify-center py-6">
          <Avatar3D
            profile={profile}
            garments={garments}
            onStyleChange={(style) => void handleStyleChange(style)}
          />

          {chosen.slice(0, 3).map((c, i) => (
            <span
              key={c.id}
              className="pointer-events-none absolute flex items-center gap-2 rounded-full border border-border bg-card/90 px-3 py-1.5 text-[11px] shadow-sm"
              style={{
                top: `${22 + i * 24}%`,
                left: i % 2 === 0 ? "2%" : "auto",
                right: i % 2 === 0 ? "auto" : "2%",
              }}
            >
              <span className="size-3 rounded-full" style={{ background: c.swatch ?? "#ddd" }} />
              {c.name}
              <ArrowUpRight className="size-3 text-muted-foreground" />
            </span>
          ))}
        </div>

        {!setupDone && (
          <div className="border-t border-border bg-card/70 px-5 py-4 text-sm">
            <p className="text-muted-foreground">
              Customize your 3D twin from the Live 3D Studio, a 360° video, or your face photo and
              measurements.
            </p>
            <Link
              to="/avatar-setup"
              className="cta mt-3 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold text-primary-foreground"
            >
              Set up my 3D twin
            </Link>
          </div>
        )}
      </div>

      {polishedRender && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/35 p-4 backdrop-blur-sm">
          <div className="glass relative w-full max-w-md overflow-hidden rounded-4xl p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="cta flex size-8 items-center justify-center rounded-xl">
                  <Wand2 className="size-4 text-primary-foreground" />
                </span>
                <div>
                  <h3 className="font-display text-sm font-semibold">Korean Reels 3D Polish</h3>
                  <p className="text-[11px] text-muted-foreground">
                    Studio-lit look matching your twin &amp; outfit
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPolishedRender(null)}
                aria-label="Close polished render"
                className="glass flex size-8 items-center justify-center rounded-full text-muted-foreground hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            </div>
            <div className="overflow-hidden rounded-3xl border border-border bg-secondary">
              <img
                src={polishedRender.imageDataUrl}
                alt={polishedRender.caption}
                className="max-h-[60vh] w-full object-contain"
              />
            </div>
            {polishedRender.caption && (
              <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                {polishedRender.caption}
              </p>
            )}
            <div className="mt-4 flex items-center justify-end gap-2">
              <a
                href={polishedRender.imageDataUrl}
                download="digitwin-reels-look.png"
                className="cta inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 text-xs font-semibold text-primary-foreground"
              >
                <Download className="size-3.5" /> Download look
              </a>
            </div>
          </div>
        </div>
      )}

      {/* piece picker */}
      <div className="mt-5">
        <h2 className="mb-3 text-sm font-semibold text-muted-foreground">
          Tap pieces to dress your 3D twin
        </h2>
        {items.length === 0 ? (
          <Link
            to="/wardrobe"
            className="flex flex-col items-center gap-2 rounded-3xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground"
          >
            <Plus className="size-5" />
            Your wardrobe is empty — add pieces to try them on.
          </Link>
        ) : (
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
            {items.map((item) => (
              <TryOnPieceTile
                key={item.id}
                item={item}
                selected={selected.includes(item.id)}
                onSelect={() => toggle(item)}
                onToggleFavorite={() =>
                  setFavorite.mutate({ id: item.id, favorite: !item.favorite })
                }
              />
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}

function TryOnPieceTile({
  item,
  selected,
  onSelect,
  onToggleFavorite,
}: {
  item: WardrobeItemRow;
  selected: boolean;
  onSelect: () => void;
  onToggleFavorite: () => void;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const { data: signedImage } = useQuery({
    queryKey: ["wardrobe-image", item.image_path],
    queryFn: () => getWardrobeImageUrl(item.image_path),
    enabled: !!item.image_path,
    staleTime: 45 * 60 * 1000,
    retry: 2,
  });
  const img = (item.image_url || signedImage) ?? null;

  return (
    <div
      className={`relative rounded-2xl border p-2 transition-all ${
        selected
          ? "border-foreground/35 bg-card shadow-sm"
          : "border-border bg-card/50 opacity-80 hover:opacity-100"
      }`}
    >
      <button onClick={onSelect} className="block w-full text-left">
        <span className="relative flex aspect-square items-center justify-center overflow-hidden rounded-xl bg-secondary/70">
          {img && !imgFailed ? (
            <img
              src={img}
              alt={item.name}
              loading="lazy"
              onError={() => setImgFailed(true)}
              className={`size-full ${item.bg_removed || img.toLowerCase().includes(".png") ? "object-contain p-2" : "object-cover"}`}
            />
          ) : (
            <span
              className="size-full rounded-xl"
              style={{ background: item.swatch ?? "oklch(0.85 0.02 80)" }}
            />
          )}
        </span>
        <span className="mt-2 block truncate text-[11px] font-medium">{item.name}</span>
        <span className="block truncate text-[10px] text-muted-foreground">{item.category}</span>
      </button>
      <button
        onClick={onToggleFavorite}
        aria-label={item.favorite ? "Remove from favorites" : "Add to favorites"}
        className="absolute right-3 top-3 flex size-7 items-center justify-center rounded-full bg-background/80"
      >
        <Heart
          className={`size-3 ${item.favorite ? "fill-primary text-primary" : "text-muted-foreground"}`}
        />
      </button>
    </div>
  );
}
