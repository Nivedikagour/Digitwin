import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Loader2,
  ShoppingBag,
  Sparkles,
  Shirt,
  Plane,
} from "lucide-react";
import { toast } from "sonner";
import { Aurora } from "@/components/Aurora";
import { useAuth } from "@/hooks/useAuth";
import { useProfile } from "@/hooks/useWardrobe";
import { saveProfile } from "@/lib/wardrobe.api";

export const Route = createFileRoute("/_authenticated/preferences")({
  head: () => ({
    meta: [
      { title: "Your style profile — DigiTwin" },
      {
        name: "description",
        content: "Choose what matters to you so DigiTwin can personalize your wardrobe.",
      },
      { property: "og:title", content: "Your style profile — DigiTwin" },
      {
        property: "og:description",
        content: "Set your style preferences for a more personal wardrobe.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Preferences,
});

const cards = [
  {
    icon: Shirt,
    title: "Your closet, digitally",
    copy: "Keep the pieces you own organized and easy to find.",
  },
  {
    icon: Sparkles,
    title: "A look that feels like you",
    copy: "Try combinations on your avatar and save the ones you love.",
  },
  {
    icon: Plane,
    title: "Ready for what’s next",
    copy: "Plan outfits around the weather, your plans, and your own wardrobe.",
  },
];
const shops = ["Zara", "H&M", "Uniqlo", "ASOS", "Nike", "Adidas", "Mango", "Other"];

function Preferences() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { user } = useAuth();
  const { data: profile, isLoading } = useProfile();
  const [step, setStep] = useState(0);
  const [gender, setGender] = useState("");
  const [country, setCountry] = useState("");
  const [occupation, setOccupation] = useState("");
  const [age, setAge] = useState("");
  const [selectedShops, setSelectedShops] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (profile?.preferences_completed) navigate({ to: "/dashboard", replace: true });
    if (!profile) return;
    setGender(profile.gender ?? "");
    setCountry(profile.country ?? "");
    setOccupation(profile.occupation ?? "");
    setAge(profile.age ? String(profile.age) : "");
    setSelectedShops(profile.shops ?? []);
  }, [profile, navigate]);

  async function finish() {
    if (!user) return;
    if (!gender || !country.trim() || !occupation.trim() || !age) {
      toast.error("Complete each field to personalize your closet.");
      return;
    }
    const numericAge = Number(age);
    if (!Number.isInteger(numericAge) || numericAge < 13 || numericAge > 120) {
      toast.error("Enter an age from 13 to 120.");
      return;
    }
    setBusy(true);
    try {
      await saveProfile(user.id, {
        gender,
        country: country.trim(),
        shops: selectedShops,
        occupation: occupation.trim(),
        age: numericAge,
        preferences_completed: true,
      });
      await qc.invalidateQueries({ queryKey: ["profile", user.id] });
      await navigate({ to: "/consent" });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save your preferences.");
    } finally {
      setBusy(false);
    }
  }

  const intro = step < cards.length ? cards[step] : null;
  const Icon = intro?.icon ?? ShoppingBag;

  return (
    <div className="relative min-h-screen">
      <Aurora />
      <main className="relative mx-auto flex min-h-screen w-full max-w-xl flex-col px-5 py-8 sm:justify-center">
        <div className="mb-8 flex items-center gap-3">
          <span className="cta flex size-9 items-center justify-center rounded-2xl">
            <Sparkles className="size-4" />
          </span>
          <span className="font-display text-lg font-semibold">DigiTwin</span>
        </div>
        {intro ? (
          <section className="glass animate-rise rounded-3xl p-7 sm:p-9" aria-live="polite">
            <div
              className="mb-7 flex items-center gap-2"
              aria-label={`Step ${step + 1} of ${cards.length + 1}`}
            >
              {cards.map((card, index) => (
                <span
                  key={card.title}
                  className={`h-1.5 flex-1 rounded-full ${index <= step ? "bg-primary" : "bg-border"}`}
                />
              ))}
              <span className="h-1.5 flex-1 rounded-full bg-border" />
            </div>
            <span className="glass flex size-12 items-center justify-center rounded-2xl">
              <Icon className="size-5 text-primary" />
            </span>
            <h1 className="mt-6 font-display text-2xl font-semibold">{intro.title}</h1>
            <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">
              {intro.copy}
            </p>
            <div className="mt-9 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setStep((current) => Math.max(0, current - 1))}
                disabled={step === 0}
                aria-label="Previous"
                className="flex size-10 items-center justify-center rounded-full border border-border text-muted-foreground disabled:opacity-30"
              >
                <ArrowLeft className="size-4" />
              </button>
              <button
                type="button"
                onClick={() => setStep((current) => current + 1)}
                className="cta inline-flex items-center gap-2 rounded-full px-5 py-3 text-sm font-semibold"
              >
                Next <ArrowRight className="size-4" />
              </button>
            </div>
          </section>
        ) : (
          <section className="glass animate-rise rounded-3xl p-6 sm:p-8">
            <div className="mb-6 flex items-center gap-2" aria-label="Your preferences">
              {cards.map((card, index) => (
                <span key={card.title} className="h-1.5 flex-1 rounded-full bg-primary" />
              ))}
              <span className="h-1.5 flex-1 rounded-full bg-primary" />
            </div>
            <h1 className="font-display text-2xl font-semibold">A little about you</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              This helps tailor the pieces and outfit ideas you see.
            </p>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <label className="text-xs text-muted-foreground">
                Gender
                <select
                  required
                  value={gender}
                  onChange={(event) => setGender(event.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-border bg-background px-3 py-3 text-sm text-foreground"
                >
                  <option value="">Choose</option>
                  <option>Woman</option>
                  <option>Man</option>
                  <option>Non-binary</option>
                  <option>Prefer not to say</option>
                </select>
              </label>
              <label className="text-xs text-muted-foreground">
                Country
                <input
                  required
                  value={country}
                  onChange={(event) => setCountry(event.target.value)}
                  placeholder="Your country"
                  className="mt-1.5 w-full rounded-xl border border-border bg-background px-3 py-3 text-sm text-foreground"
                />
              </label>
              <label className="text-xs text-muted-foreground">
                Occupation
                <input
                  required
                  value={occupation}
                  onChange={(event) => setOccupation(event.target.value)}
                  placeholder="Student, designer…"
                  className="mt-1.5 w-full rounded-xl border border-border bg-background px-3 py-3 text-sm text-foreground"
                />
              </label>
              <label className="text-xs text-muted-foreground">
                Age
                <input
                  required
                  type="number"
                  min="13"
                  max="120"
                  value={age}
                  onChange={(event) => setAge(event.target.value)}
                  placeholder="Age"
                  className="mt-1.5 w-full rounded-xl border border-border bg-background px-3 py-3 text-sm text-foreground"
                />
              </label>
            </div>
            <fieldset className="mt-5">
              <legend className="text-xs text-muted-foreground">
                Where do you usually shop?{" "}
                <span className="text-muted-foreground/70">Optional</span>
              </legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {shops.map((shop) => {
                  const checked = selectedShops.includes(shop);
                  return (
                    <button
                      type="button"
                      key={shop}
                      aria-pressed={checked}
                      onClick={() =>
                        setSelectedShops((current) =>
                          checked ? current.filter((entry) => entry !== shop) : [...current, shop],
                        )
                      }
                      className={`rounded-full border px-3 py-2 text-xs transition-colors ${checked ? "cta border-transparent" : "border-border text-muted-foreground"}`}
                    >
                      {checked && <Check className="mr-1 inline size-3" />}
                      {shop}
                    </button>
                  );
                })}
              </div>
            </fieldset>
            <div className="mt-7 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setStep(cards.length - 1)}
                className="inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm text-muted-foreground"
              >
                <ArrowLeft className="size-4" /> Back
              </button>
              <button
                type="button"
                onClick={finish}
                disabled={busy || isLoading}
                className="cta inline-flex items-center gap-2 rounded-full px-5 py-3 text-sm font-semibold disabled:opacity-60"
              >
                {busy ? <Loader2 className="size-4 animate-spin" /> : null}Continue{" "}
                <ArrowRight className="size-4" />
              </button>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
