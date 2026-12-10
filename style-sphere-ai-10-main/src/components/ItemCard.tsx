import { useState } from "react";
import { ExternalLink, Heart, Trash2 } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import type { WardrobeItemRow } from "@/lib/database.types";
import { getWardrobeImageUrl } from "@/lib/wardrobe.api";

export function ItemCard({
  item,
  onToggleFavorite,
  onDelete,
  readOnly = false,
}: {
  item: WardrobeItemRow;
  onToggleFavorite?: (item: WardrobeItemRow) => void;
  onDelete?: (item: WardrobeItemRow) => void;
  readOnly?: boolean;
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
    <article className="group relative rounded-3xl border border-border bg-card p-3 transition-transform duration-500 hover:-translate-y-1">
      <div className="relative aspect-square overflow-hidden rounded-2xl bg-secondary/70">
        {img && !imgFailed ? (
          <img
            src={img}
            alt={item.name}
            loading="lazy"
            onError={() => setImgFailed(true)}
            className={`absolute inset-0 size-full transition-transform duration-700 group-hover:scale-105 ${
              item.bg_removed || img.toLowerCase().includes(".png")
                ? "object-contain p-3 drop-shadow-sm"
                : "object-cover"
            }`}
          />
        ) : (
          <div
            className="absolute inset-6 rounded-2xl transition-transform duration-700 group-hover:scale-105"
            style={{ background: item.swatch ?? "oklch(0.85 0.02 80)" }}
          />
        )}
        {item.bg_removed && (
          <span className="pointer-events-none absolute bottom-2 left-2 rounded-full bg-background/80 px-2 py-0.5 text-[10px] font-medium text-foreground backdrop-blur-sm">
            Cutout
          </span>
        )}
        {!readOnly && (
          <button
            onClick={() => onToggleFavorite?.(item)}
            className="absolute right-2 top-2 flex size-8 items-center justify-center rounded-full bg-background/70 transition-colors hover:bg-background"
            aria-label={item.favorite ? "Remove from favorites" : "Add to favorites"}
            aria-pressed={item.favorite}
          >
            <Heart
              className={`size-3.5 ${item.favorite ? "fill-primary text-primary" : "text-muted-foreground"}`}
            />
          </button>
        )}
        {!readOnly && onDelete && (
          <button
            onClick={() => onDelete(item)}
            className="absolute left-2 top-2 flex size-8 items-center justify-center rounded-full bg-background/70 opacity-0 transition-opacity hover:bg-background group-hover:opacity-100"
            aria-label={`Delete ${item.name}`}
          >
            <Trash2 className="size-3.5 text-muted-foreground" />
          </button>
        )}
      </div>
      <div className="px-1 pb-1 pt-3">
        <p className="truncate text-sm font-medium">{item.name}</p>
        <p className="truncate text-xs text-muted-foreground">
          {[item.brand, item.color].filter(Boolean).join(" · ") || "Untagged"}
        </p>
        <div className="mt-2 flex items-center justify-between text-[11px] text-muted-foreground">
          <span className="rounded-full bg-secondary px-2 py-0.5">
            {item.season ?? item.category}
          </span>
          <span>Worn {item.worn}×</span>
        </div>
        {item.source_url && (
          <a
            href={item.source_url}
            target="_blank"
            rel="noreferrer"
            className="mt-3 inline-flex items-center gap-1.5 text-xs text-primary hover:underline"
          >
            View product <ExternalLink className="size-3" />
          </a>
        )}
      </div>
    </article>
  );
}
