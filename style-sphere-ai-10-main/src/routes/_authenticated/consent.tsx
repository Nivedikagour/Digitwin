import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  ShieldCheck,
  MapPin,
  Sparkles,
  Check,
  ArrowRight,
  Loader2,
  Lock,
  BarChart3,
} from "lucide-react";
import { toast } from "sonner";
import { Aurora } from "@/components/Aurora";
import { useAuth } from "@/hooks/useAuth";
import { saveConsent, getConsent, requestLocation, type ConsentRecord } from "@/lib/consent";

export const Route = createFileRoute("/_authenticated/consent")({
  head: () => ({
    meta: [
      { title: "Privacy & Location — DigiTwin AI" },
      {
        name: "description",
        content:
          "Review how DigiTwin uses your wardrobe data and choose whether to share your location for weather-aware outfit picks.",
      },
      { property: "og:title", content: "Privacy & Location — DigiTwin AI" },
      {
        property: "og:description",
        content: "Consent and location preferences for your DigiTwin digital wardrobe.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ConsentScreen,
});

function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative h-7 w-12 shrink-0 rounded-full border border-glass-border transition-colors ${
        checked ? "cta" : "bg-glass"
      }`}
    >
      <span
        className={`absolute top-0.5 size-5 rounded-full bg-background shadow transition-all ${
          checked ? "left-6" : "left-0.5"
        }`}
      />
    </button>
  );
}

function ConsentScreen() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [privacy, setPrivacy] = useState(false);
  const [analytics, setAnalytics] = useState(true);
  const [locating, setLocating] = useState(false);
  const [coords, setCoords] = useState<{ lat: number; lon: number } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (user && getConsent(user.id)) navigate({ to: "/dashboard", replace: true });
  }, [user, navigate]);

  function persist(location: ConsentRecord["location"], c: ConsentRecord["coords"]) {
    if (!user) return;
    saveConsent(user.id, {
      privacy: true,
      analytics,
      location,
      coords: c ?? null,
      at: new Date().toISOString(),
    });
  }

  async function allowLocation() {
    setLocating(true);
    try {
      const c = await requestLocation();
      setCoords(c);
      toast.success("Location on — weather-aware picks unlocked");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't get location");
    } finally {
      setLocating(false);
    }
  }

  function finish(location: ConsentRecord["location"]) {
    if (!privacy) {
      toast.error("Please accept the privacy terms to continue");
      return;
    }
    setBusy(true);
    persist(location, coords);
    navigate({ to: "/avatar-setup" });
  }

  return (
    <div className="relative min-h-screen">
      <Aurora />
      <div className="mx-auto flex min-h-screen max-w-lg flex-col gap-5 px-5 py-10">
        <div className="flex items-center gap-3">
          <span className="cta flex size-9 items-center justify-center rounded-2xl">
            <Sparkles className="size-4 text-primary-foreground" />
          </span>
          <span className="font-display text-lg font-semibold tracking-tight">DigiTwin</span>
        </div>

        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight">
            Your data, your rules
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Two quick choices before we build your wardrobe.
          </p>
        </div>

        <section className="glass rounded-3xl p-5">
          <div className="flex items-start gap-3">
            <span className="glass flex size-10 shrink-0 items-center justify-center rounded-2xl">
              <ShieldCheck className="size-5 text-primary" />
            </span>
            <div className="min-w-0">
              <h2 className="font-display text-base font-semibold">Privacy consent</h2>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                Your clothing photos, measurements and avatar scan stay private to your account.
                Profile details and clothing names are shared with our AI service for style
                suggestions; photos and scans are not sent for styling. You can delete your data
                anytime.
              </p>
            </div>
          </div>

          <ul className="mt-4 space-y-2 text-xs text-muted-foreground">
            {[
              "Photos and scans stay in your private account storage",
              "Selected profile details and clothing names are sent to AI for styling suggestions",
              "Delete your account and everything goes with it",
            ].map((t) => (
              <li key={t} className="flex items-start gap-2">
                <Check className="mt-0.5 size-3.5 shrink-0 text-primary" />
                <span>{t}</span>
              </li>
            ))}
          </ul>

          <div className="mt-4 flex items-center gap-3 rounded-2xl border border-glass-border bg-glass p-3">
            <Lock className="size-4 shrink-0 text-primary" />
            <label className="flex-1 text-xs" htmlFor="privacy-consent">
              I agree to the Privacy Policy and Terms of Use
            </label>
            <Toggle
              checked={privacy}
              onChange={setPrivacy}
              label="Accept privacy policy and terms"
            />
          </div>

          <div className="mt-2 flex items-center gap-3 rounded-2xl border border-glass-border bg-glass p-3">
            <BarChart3 className="size-4 shrink-0 text-primary" />
            <span className="flex-1 text-xs">
              Share anonymous usage analytics to improve recommendations
              <span className="ml-1 text-muted-foreground">(optional)</span>
            </span>
            <Toggle checked={analytics} onChange={setAnalytics} label="Share usage analytics" />
          </div>
        </section>

        <section className="glass rounded-3xl p-5">
          <div className="flex items-start gap-3">
            <span className="glass flex size-10 shrink-0 items-center justify-center rounded-2xl">
              <MapPin className="size-5 text-primary" />
            </span>
            <div className="min-w-0">
              <h2 className="font-display text-base font-semibold">Location access</h2>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                Used only to match today's weather and local occasions to your outfit picks. You can
                skip this and still use everything else.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={allowLocation}
            disabled={locating || !!coords}
            className={`mt-4 flex w-full items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-medium transition-all ${
              coords ? "bg-glass border border-glass-border" : "cta"
            }`}
          >
            {locating ? (
              <Loader2 className="size-4 animate-spin" />
            ) : coords ? (
              <Check className="size-4 text-primary" />
            ) : (
              <MapPin className="size-4" />
            )}
            {coords ? "Location enabled" : locating ? "Requesting…" : "Allow location"}
          </button>
        </section>

        <div className="mt-auto flex flex-col gap-2 pt-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => finish(coords ? "granted" : "skipped")}
            className="cta flex w-full items-center justify-center gap-2 rounded-2xl px-4 py-3.5 text-sm font-semibold disabled:opacity-60"
          >
            Continue
            <ArrowRight className="size-4" />
          </button>
          {!coords && (
            <button
              type="button"
              onClick={() => finish("denied")}
              className="w-full rounded-2xl px-4 py-2.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
            >
              Continue without location
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
