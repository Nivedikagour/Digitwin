import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  Plus,
  Upload,
  Loader2,
  X,
  Camera,
  Link2,
  Store,
  UsersRound,
  Sparkles,
  RotateCcw,
} from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { ItemCard } from "@/components/ItemCard";
import { categories, itemCategories, seasons, swatches } from "@/data/wardrobe";
import { useItems, useWardrobeMutations } from "@/hooks/useWardrobe";
import { useAuth } from "@/hooks/useAuth";
import { getWardrobeImageUrl, uploadToWardrobe } from "@/lib/wardrobe.api";
import { useClosetShares } from "@/hooks/useWardrobe";
import {
  processGarmentCutout,
  processRemoteGarmentCutout,
  type CutoutProcessResult,
} from "@/lib/image-cutout";

export const Route = createFileRoute("/_authenticated/wardrobe")({
  head: () => ({
    meta: [
      { title: "My Wardrobe — DigiTwin" },
      {
        name: "description",
        content: "Every piece you own, tagged with color, season and wear count.",
      },
      { property: "og:title", content: "My Wardrobe — DigiTwin" },
      {
        property: "og:description",
        content: "Browse your digitized closet by category, season and color.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Wardrobe,
});

function Wardrobe() {
  const [active, setActive] = useState<string>("All");
  const [sourceTab, setSourceTab] = useState<"owned" | "online">("owned");
  const [adding, setAdding] = useState(false);
  const [sharing, setSharing] = useState(false);
  const { data: items, isLoading } = useItems();
  const { data: shares } = useClosetShares();
  const { setFavorite, removeItem } = useWardrobeMutations();

  const list = items.filter(
    (item) => item.source_type === sourceTab && (active === "All" || item.category === active),
  );

  return (
    <AppShell
      title="My Wardrobe"
      subtitle={`${items.length} piece${items.length === 1 ? "" : "s"} saved to your cloud closet`}
    >
      <div className="mb-5 flex items-center gap-2 border-b border-border pb-3">
        {(
          [
            ["owned", "Owned"],
            ["online", "Online finds"],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            onClick={() => setSourceTab(value)}
            className={`rounded-full px-4 py-2.5 text-sm ${sourceTab === value ? "cta font-medium" : "text-muted-foreground"}`}
          >
            {label}{" "}
            <span className="ml-1 opacity-70">
              {items.filter((item) => item.source_type === value).length}
            </span>
          </button>
        ))}
        <Link
          to="/shared-closet"
          className="ml-auto inline-flex items-center gap-2 rounded-full px-3 py-2 text-xs text-muted-foreground hover:text-foreground"
        >
          <UsersRound className="size-4" /> Shared with me
        </Link>
        <button
          type="button"
          onClick={() => setSharing(true)}
          className="inline-flex items-center gap-2 rounded-full border border-border px-3 py-2 text-xs"
        >
          <UsersRound className="size-4" /> Share
        </button>
      </div>

      <div className="mb-5 flex flex-wrap items-center gap-2">
        {categories.map((c) => (
          <button
            key={c}
            onClick={() => setActive(c)}
            className={`rounded-full px-4 py-2 text-sm transition-all ${
              active === c
                ? "cta font-medium text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {c}
          </button>
        ))}
        <button
          onClick={() => setAdding(true)}
          className="cta ml-auto inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium"
        >
          <Plus className="size-4" /> Add {sourceTab === "owned" ? "owned piece" : "online find"}
        </button>
      </div>

      {isLoading ? (
        <p className="inline-flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Loading your wardrobe…
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {list.length === 0 && (
            <div className="col-span-full border-t border-border py-12 text-center">
              <p className="font-display text-lg font-semibold">
                No {sourceTab === "owned" ? "owned pieces" : "online finds"} yet
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                Add a piece with an album photo, camera, web link, or store link.
              </p>
            </div>
          )}
          {list.map((i) => (
            <ItemCard
              key={i.id}
              item={i}
              onToggleFavorite={(it) => setFavorite.mutate({ id: it.id, favorite: !it.favorite })}
              onDelete={(it) => removeItem.mutate(it.id)}
            />
          ))}
        </div>
      )}

      {adding && <AddItemSheet defaultSource={sourceTab} onClose={() => setAdding(false)} />}
      {sharing && <ShareClosetSheet shares={shares} onClose={() => setSharing(false)} />}
    </AppShell>
  );
}

function AddItemSheet({
  defaultSource,
  onClose,
}: {
  defaultSource: "owned" | "online";
  onClose: () => void;
}) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const { addItem } = useWardrobeMutations();
  const [name, setName] = useState("");
  const [brand, setBrand] = useState("");
  const [category, setCategory] = useState<string>(itemCategories[0]);
  const [season, setSeason] = useState<string>(seasons[0]);
  const [swatch, setSwatch] = useState(swatches[0]);
  const [file, setFile] = useState<File | null>(null);
  const [cutout, setCutout] = useState<CutoutProcessResult | null>(null);
  const [useOriginal, setUseOriginal] = useState(false);
  const [removingBg, setRemovingBg] = useState(false);
  const [method, setMethod] = useState<"album" | "camera" | "web" | "online_store">(
    defaultSource === "online" ? "online_store" : "album",
  );
  const [sourceUrl, setSourceUrl] = useState("");
  const [remoteImageUrl, setRemoteImageUrl] = useState("");
  const [remotePreviewUrl, setRemotePreviewUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    return () => {
      if (cutout?.previewUrl) URL.revokeObjectURL(cutout.previewUrl);
      if (cutout?.originalPreviewUrl && cutout.originalPreviewUrl !== cutout.previewUrl) {
        URL.revokeObjectURL(cutout.originalPreviewUrl);
      }
      if (remotePreviewUrl) URL.revokeObjectURL(remotePreviewUrl);
    };
  }, [cutout, remotePreviewUrl]);

  async function handleFileSelect(selected: File | null) {
    setFile(selected);
    setCutout(null);
    setUseOriginal(false);
    if (!selected) return;

    setRemovingBg(true);
    const result = await processGarmentCutout(selected);
    setCutout(result);
    setRemovingBg(false);

    if (result.bgRemoved) {
      toast.success("Background removed automatically");
    } else if (result.fallback) {
      toast.info("Kept original photo (background removal unavailable)");
    }
  }

  async function handleRemoteImageCutout(silent = false) {
    const hasImgUrl = validHttpUrl(remoteImageUrl);
    const hasSourceUrl = validHttpUrl(sourceUrl);
    if (!hasImgUrl && !hasSourceUrl) {
      if (!silent) toast.error("Enter a valid product link or image URL first");
      return;
    }
    setRemovingBg(true);
    const result = await processRemoteGarmentCutout(
      hasImgUrl ? remoteImageUrl.trim() : undefined,
      hasSourceUrl ? sourceUrl.trim() : undefined,
      true,
    );
    setRemovingBg(false);
    if (result.resolvedImageUrl && !hasImgUrl) {
      setRemoteImageUrl(result.resolvedImageUrl);
    }
    if (result.processedFile && result.previewUrl) {
      setFile(result.processedFile);
      setRemotePreviewUrl(result.previewUrl);
      setCutout({
        processedFile: result.processedFile,
        originalFile: result.processedFile,
        previewUrl: result.previewUrl,
        originalPreviewUrl: result.previewUrl,
        bgRemoved: result.bgRemoved,
        fallback: result.fallback,
        provider: "api4ai",
      });
      if (!silent) {
        toast.success(result.bgRemoved ? "Product cutout ready" : "Product image fetched");
      }
    } else if (!silent) {
      toast.info(result.reason || "Could not auto-fetch image — you can upload a screenshot below");
    }
  }

  async function save() {
    if (!user || !name.trim() || removingBg) return;
    if ((method === "web" || method === "online_store") && !validHttpUrl(sourceUrl)) {
      toast.error("Add a valid product link beginning with https:// or http://");
      return;
    }
    setBusy(true);
    try {
      let uploadTarget = useOriginal
        ? (cutout?.originalFile ?? file)
        : (cutout?.processedFile ?? file);
      let resolvedRemoteUrl = validHttpUrl(remoteImageUrl) ? remoteImageUrl.trim() : null;
      let resolvedBgRemoved = Boolean(!useOriginal && cutout?.bgRemoved);

      // For online finds, auto-fetch the product/image URL on save if no image file is attached yet
      if (
        (method === "web" || method === "online_store") &&
        !uploadTarget &&
        (resolvedRemoteUrl || validHttpUrl(sourceUrl))
      ) {
        const fetched = await processRemoteGarmentCutout(
          resolvedRemoteUrl ?? undefined,
          validHttpUrl(sourceUrl) ? sourceUrl.trim() : undefined,
          true,
        );
        if (fetched.resolvedImageUrl) resolvedRemoteUrl = fetched.resolvedImageUrl;
        if (fetched.processedFile) {
          uploadTarget = fetched.processedFile;
          resolvedBgRemoved = fetched.bgRemoved;
        }
      }

      const image_path = uploadTarget
        ? await uploadToWardrobe(user.id, uploadTarget, "items")
        : null;
      if (image_path) {
        const signed = await getWardrobeImageUrl(image_path).catch(() => null);
        if (signed) {
          qc.setQueryData(["wardrobe-image", image_path], signed);
        }
      }
      const bg_removed = Boolean(resolvedBgRemoved && image_path);
      await addItem.mutateAsync({
        name: name.trim(),
        brand: brand.trim() || null,
        category,
        season,
        color: swatch.name,
        swatch: swatch.value,
        image_path,
        image_url: !image_path ? resolvedRemoteUrl : null,
        bg_removed,
        source_type: method === "album" || method === "camera" ? "owned" : "online",
        source_method: method,
        source_url: sourceUrl.trim() || null,
      });
      if (!image_path && !resolvedRemoteUrl && (method === "web" || method === "online_store")) {
        toast.info(
          "Saved without image — paste a Garment image URL or screenshot to show its photo.",
        );
      } else {
        toast.success(
          method === "album" || method === "camera"
            ? "Added to owned clothes"
            : "Added to online finds",
        );
      }
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save");
    } finally {
      setBusy(false);
    }
  }

  const activePreview = useOriginal
    ? cutout?.originalPreviewUrl
    : (cutout?.previewUrl ?? remotePreviewUrl);

  function handlePasteImage(e: React.ClipboardEvent) {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (const item of items) {
      if (item.type.startsWith("image/")) {
        const pasted = item.getAsFile();
        if (pasted) {
          e.preventDefault();
          void handleFileSelect(pasted);
          return;
        }
      }
    }
  }

  return (
    <div
      onPaste={handlePasteImage}
      className="fixed inset-0 z-50 flex items-end justify-center bg-foreground/20 p-3 backdrop-blur-sm sm:items-center"
    >
      <div className="glass max-h-[88vh] w-full max-w-lg overflow-y-auto rounded-3xl p-6">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold">
            Add {defaultSource === "owned" ? "owned piece" : "online find"}
          </h2>
          <button onClick={onClose} aria-label="Close" className="text-muted-foreground">
            <X className="size-5" />
          </button>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-2">
          {(
            [
              ["album", "Album", Upload],
              ["camera", "Camera", Camera],
              ["web", "Web link", Link2],
              ["online_store", "Online store", Store],
            ] as const
          ).map(([value, label, Icon]) => (
            <button
              key={value}
              type="button"
              onClick={() => {
                setMethod(value);
                setFile(null);
                setCutout(null);
                setUseOriginal(false);
              }}
              aria-pressed={method === value}
              className={`inline-flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs ${method === value ? "cta border-transparent" : "border-border text-muted-foreground"}`}
            >
              <Icon className="size-4" />
              {label}
            </button>
          ))}
        </div>

        <label className="mt-5 block">
          <span className="text-xs text-muted-foreground">Name</span>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Oversized boxy tee"
            className="glass mt-1.5 w-full rounded-2xl px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-ring"
          />
        </label>
        <label className="mt-3 block">
          <span className="text-xs text-muted-foreground">Brand (optional)</span>
          <input
            value={brand}
            onChange={(e) => setBrand(e.target.value)}
            className="glass mt-1.5 w-full rounded-2xl px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-ring"
          />
        </label>

        <p className="mt-4 text-xs text-muted-foreground">Category</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {itemCategories.map((c) => (
            <button
              key={c}
              onClick={() => setCategory(c)}
              className={`rounded-full px-3.5 py-2 text-xs ${category === c ? "cta text-primary-foreground" : "glass text-muted-foreground"}`}
            >
              {c}
            </button>
          ))}
        </div>

        <p className="mt-4 text-xs text-muted-foreground">Season</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {seasons.map((s) => (
            <button
              key={s}
              onClick={() => setSeason(s)}
              className={`rounded-full px-3.5 py-2 text-xs ${season === s ? "cta text-primary-foreground" : "glass text-muted-foreground"}`}
            >
              {s}
            </button>
          ))}
        </div>

        <p className="mt-4 text-xs text-muted-foreground">Colour · {swatch.name}</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {swatches.map((s) => (
            <button
              key={s.name}
              onClick={() => setSwatch(s)}
              aria-label={s.name}
              className={`size-8 rounded-full border transition-transform ${swatch.name === s.name ? "scale-110 border-foreground/40" : "border-border"}`}
              style={{ background: s.value }}
            />
          ))}
        </div>

        {method === "album" || method === "camera" ? (
          <div className="mt-5 space-y-3">
            <label className="glass flex cursor-pointer items-center gap-3 rounded-2xl px-4 py-3 text-sm text-muted-foreground">
              {method === "camera" ? <Camera className="size-4" /> : <Upload className="size-4" />}
              <span className="truncate">
                {file?.name ??
                  (method === "camera"
                    ? "Take a photo (auto background removal)"
                    : "Choose from album (auto background removal)")}
              </span>
              <input
                type="file"
                accept="image/*"
                capture={method === "camera" ? "environment" : undefined}
                className="hidden"
                onChange={(e) => void handleFileSelect(e.target.files?.[0] ?? null)}
              />
            </label>

            {(removingBg || activePreview) && (
              <div className="relative overflow-hidden rounded-2xl border border-border bg-secondary/50 p-3">
                <div className="relative mx-auto flex aspect-square max-h-48 items-center justify-center overflow-hidden rounded-xl bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.6),transparent)]">
                  {activePreview && (
                    <img
                      src={activePreview}
                      alt="Garment preview"
                      className={`size-full object-contain transition-opacity ${removingBg ? "opacity-45 blur-[1px]" : "opacity-100"}`}
                    />
                  )}
                  {removingBg && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-background/40 backdrop-blur-[2px]">
                      <div
                        className="absolute inset-0 bg-gradient-to-r from-transparent via-white/35 to-transparent"
                        style={{
                          backgroundSize: "200% 100%",
                          animation: "shimmer 1.6s linear infinite",
                        }}
                      />
                      <span className="glass relative z-10 inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium">
                        <Sparkles className="size-3.5 animate-pulse text-primary" />
                        Removing background…
                      </span>
                    </div>
                  )}
                </div>

                {!removingBg && cutout && (
                  <div className="mt-2 flex items-center justify-between text-[11px] text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5">
                      <Sparkles className="size-3 text-primary" />
                      {cutout.bgRemoved && !useOriginal
                        ? "Clean transparent PNG ready"
                        : useOriginal
                          ? "Using original photo"
                          : "Original photo kept"}
                    </span>
                    {cutout.bgRemoved && (
                      <button
                        type="button"
                        onClick={() => setUseOriginal((v) => !v)}
                        className="inline-flex items-center gap-1 text-foreground underline-offset-2 hover:underline"
                      >
                        <RotateCcw className="size-3" />
                        {useOriginal ? "Use cutout" : "Keep original"}
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="mt-5 space-y-3">
            <label className="block">
              <span className="text-xs text-muted-foreground">Product link</span>
              <div className="mt-1.5 flex gap-2">
                <input
                  type="url"
                  required
                  value={sourceUrl}
                  onChange={(event) => setSourceUrl(event.target.value)}
                  onBlur={() => {
                    if (validHttpUrl(sourceUrl) && !remoteImageUrl && !file) {
                      void handleRemoteImageCutout(true);
                    }
                  }}
                  placeholder="https://shop.example/item"
                  className="min-w-0 flex-1 rounded-2xl border border-border bg-background px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-ring"
                />
                <button
                  type="button"
                  disabled={removingBg || !validHttpUrl(sourceUrl)}
                  onClick={() => void handleRemoteImageCutout(false)}
                  className="glass shrink-0 rounded-2xl px-3.5 py-2 text-xs font-medium disabled:opacity-50"
                >
                  {removingBg ? <Loader2 className="size-4 animate-spin" /> : "Fetch photo"}
                </button>
              </div>
              <span className="mt-1 block text-[11px] text-muted-foreground">
                We&apos;ll automatically grab the product photo when available.
              </span>
            </label>
            <div className="block">
              <span className="text-xs text-muted-foreground">
                Garment image URL (optional · auto-cutout)
              </span>
              <div className="mt-1.5 flex gap-2">
                <input
                  type="url"
                  value={remoteImageUrl}
                  onChange={(e) => setRemoteImageUrl(e.target.value)}
                  placeholder="https://shop.example/shirt.jpg"
                  className="min-w-0 flex-1 rounded-2xl border border-border bg-background px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-ring"
                />
                <button
                  type="button"
                  disabled={
                    removingBg || (!validHttpUrl(remoteImageUrl) && !validHttpUrl(sourceUrl))
                  }
                  onClick={() => void handleRemoteImageCutout(false)}
                  className="glass rounded-2xl px-3.5 py-2 text-xs font-medium disabled:opacity-50"
                >
                  {removingBg ? <Loader2 className="size-4 animate-spin" /> : "Strip BG"}
                </button>
              </div>
            </div>
            <label className="glass flex cursor-pointer items-center gap-3 rounded-2xl px-4 py-2.5 text-xs text-muted-foreground">
              <Upload className="size-4" />
              <span className="truncate">
                {file?.name ?? "Or upload a product screenshot (auto background removal)"}
              </span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => void handleFileSelect(e.target.files?.[0] ?? null)}
              />
            </label>
            {(activePreview || (validHttpUrl(remoteImageUrl) && !removingBg)) && (
              <div className="rounded-2xl border border-border bg-secondary/50 p-3">
                <img
                  src={activePreview ?? remoteImageUrl.trim()}
                  alt="Online garment preview"
                  className="mx-auto max-h-36 object-contain"
                />
              </div>
            )}
          </div>
        )}

        <button
          onClick={save}
          disabled={busy || removingBg || !name.trim()}
          className="cta mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full px-6 py-3.5 text-sm font-semibold text-primary-foreground disabled:opacity-50"
        >
          {busy && <Loader2 className="size-4 animate-spin" />}
          {removingBg ? "Preparing cutout…" : "Save to wardrobe"}
        </button>
      </div>
    </div>
  );
}

function validHttpUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

function ShareClosetSheet({
  shares,
  onClose,
}: {
  shares: { id: string; invited_email: string; created_at: string }[];
  onClose: () => void;
}) {
  const { user } = useAuth();
  const { shareCloset, removeClosetShare } = useWardrobeMutations();
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);

  async function share() {
    if (!user || !email.includes("@")) return;
    setBusy(true);
    try {
      await shareCloset.mutateAsync({
        email,
        ownerLabel: user.user_metadata?.full_name || "Your friend",
      });
      setEmail("");
      toast.success("Closet shared with that DigiTwin account");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not share closet");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-foreground/20 p-3 backdrop-blur-sm sm:items-center">
      <div className="glass max-h-[88vh] w-full max-w-lg overflow-y-auto rounded-3xl p-6">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold">Share your closet</h2>
          <button onClick={onClose} aria-label="Close" className="text-muted-foreground">
            <X className="size-5" />
          </button>
        </div>
        <p className="mt-2 text-sm text-muted-foreground">
          Friends can view your saved pieces after signing in with this email. They can’t edit your
          closet.
        </p>
        <label className="mt-5 block">
          <span className="text-xs text-muted-foreground">Friend’s DigiTwin email</span>
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="friend@email.com"
            className="mt-1.5 w-full rounded-xl border border-border bg-background px-4 py-3 text-sm"
          />
        </label>
        <button
          type="button"
          onClick={share}
          disabled={busy || !email.includes("@")}
          className="cta mt-3 inline-flex w-full items-center justify-center gap-2 rounded-full px-4 py-3 text-sm font-semibold disabled:opacity-50"
        >
          {busy && <Loader2 className="size-4 animate-spin" />}Share closet
        </button>
        <p className="mt-3 text-center text-xs text-muted-foreground">
          After accepting, your friend can open this closet from “Shared with me.”
        </p>
        {shares.length > 0 && (
          <div className="mt-6 border-t border-border pt-4">
            <h3 className="text-xs font-medium">People with access</h3>
            <ul className="mt-2 space-y-2">
              {shares.map((share) => (
                <li key={share.id} className="flex items-center justify-between gap-3 text-sm">
                  <span className="truncate">{share.invited_email}</span>
                  <button
                    type="button"
                    onClick={() => removeClosetShare.mutate(share.id)}
                    aria-label={`Remove access for ${share.invited_email}`}
                    className="shrink-0 text-xs text-muted-foreground hover:text-foreground"
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
