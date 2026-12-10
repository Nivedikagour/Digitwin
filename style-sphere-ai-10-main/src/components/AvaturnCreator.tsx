import { useEffect, useRef, useState } from "react";
import { AvaturnSDK, type ExportAvatarResult } from "@avaturn/sdk";
import { Loader2, Sparkles, X } from "lucide-react";
import { toast } from "sonner";
import { createAvaturnSession } from "@/lib/avatar.functions";

function resolveStudioUrl(rawSubdomain?: string): string | null {
  const cleaned = (rawSubdomain || "")
    .trim()
    .replace(/^https?:\/\//i, "")
    .replace(/\/+$/, "");
  if (!cleaned || cleaned === "demo" || cleaned === "demo.avaturn.dev") return null;
  return cleaned.includes(".") ? `https://${cleaned}` : `https://${cleaned}.avaturn.dev`;
}

async function exportResultToGlbFile(result: ExportAvatarResult): Promise<File> {
  const response = await fetch(result.url);
  if (!response.ok) {
    throw new Error(`Failed to fetch exported 3D model (${response.status})`);
  }
  const blob = await response.blob();
  if (blob.size < 1024) {
    throw new Error("Exported 3D model was empty");
  }
  return new File([blob], `digitwin-${result.avatarId || Date.now()}.glb`, {
    type: "model/gltf-binary",
  });
}

export function AvaturnCreatorModal({
  onExported,
  onClose,
}: {
  onExported: (file: File, meta: { avatarId: string; gender: string }) => Promise<void>;
  onClose: () => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const onExportedRef = useRef(onExported);
  onExportedRef.current = onExported;
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    const sdk = new AvaturnSDK();

    async function mountSdk() {
      if (!containerRef.current) return;
      try {
        const session = await createAvaturnSession();
        const clientDomain = resolveStudioUrl(
          import.meta.env.VITE_AVATURN_SUBDOMAIN as string | undefined,
        );
        const url = !session.authenticated && clientDomain ? clientDomain : session.url;
        if (!active || !containerRef.current) return;

        await sdk.init(containerRef.current, {
          url,
          iframeClassName: "h-full w-full rounded-2xl border-0",
        });

        if (!active) return;
        setLoading(false);

        sdk.on("export", async (data: ExportAvatarResult) => {
          if (!data?.url) return;
          setSaving(true);
          try {
            const glbFile = await exportResultToGlbFile(data);
            await onExportedRef.current(glbFile, {
              avatarId: data.avatarId,
              gender: data.gender,
            });
          } catch (err) {
            toast.error(err instanceof Error ? err.message : "Could not import 3D twin");
            setSaving(false);
          }
        });
      } catch (err) {
        if (!active) return;
        setLoading(false);
        toast.error(err instanceof Error ? err.message : "Could not launch 3D Twin Studio");
      }
    }

    void mountSdk();

    return () => {
      active = false;
      try {
        sdk.destroy();
      } catch {
        // Ignore teardown errors on unmount
      }
    };
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/30 p-3 backdrop-blur-sm">
      <div className="glass relative flex h-[86vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl p-4 sm:p-5">
        <div className="mb-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="cta flex size-8 items-center justify-center rounded-xl">
              <Sparkles className="size-4 text-primary-foreground" />
            </span>
            <div>
              <h2 className="font-display text-sm font-semibold sm:text-base">
                DigiTwin 3D Studio
              </h2>
              <p className="text-[11px] text-muted-foreground">
                Scan your face or customize your look, then click Next to import into DigiTwin.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close 3D Studio"
            className="glass flex size-9 items-center justify-center rounded-full text-muted-foreground hover:text-foreground"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="relative flex-1 overflow-hidden rounded-2xl border border-border bg-secondary/40">
          {(loading || saving) && (
            <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-background/75 backdrop-blur-sm">
              <Loader2 className="size-6 animate-spin text-primary" />
              <p className="text-xs font-medium text-muted-foreground">
                {saving ? "Saving your 3D twin to DigiTwin…" : "Launching DigiTwin 3D Studio…"}
              </p>
            </div>
          )}
          <div ref={containerRef} className="h-full w-full" />
        </div>
      </div>
    </div>
  );
}
