import { createFileRoute, Link } from "@tanstack/react-router";
import { Shirt, Wand2, Plane, ScanFace, BarChart3, ArrowRight } from "lucide-react";
import { Aurora } from "@/components/Aurora";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "DigiTwin — AI Digital Wardrobe & 3D Virtual Try-On" },
      {
        name: "description",
        content:
          "Digitize your wardrobe, build a 3D avatar, and get AI outfit recommendations based on weather, occasion and color theory.",
      },
      { property: "og:title", content: "DigiTwin — AI Digital Wardrobe & 3D Virtual Try-On" },
      {
        property: "og:description",
        content:
          "Your intelligent fashion companion: digital closet, avatar try-on, and AI styling built for Gen Z.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

const features = [
  { icon: ScanFace, title: "3D Avatar creation" },
  { icon: Shirt, title: "Upload pic for closet" },
  { icon: Wand2, title: "Styled by AI" },
  { icon: Plane, title: "Travel packing" },
  { icon: BarChart3, title: "Closet analytics" },
];

function HangerMark() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4 md:size-[18px]">
      <path
        d="M12 7.2c0-1.4 1.1-2.5 2.5-2.5S17 5.8 17 7.2c0 1.1-.7 1.9-1.7 2.3L20.5 14c1.1.9.4 2.7-1 2.7h-15c-1.4 0-2.1-1.8-1-2.7l7-5.8"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function Landing() {
  return (
    <div className="relative min-h-screen">
      <Aurora />

      <header className="mx-auto flex max-w-7xl items-center justify-between p-4 md:p-5">
        <div className="flex items-center gap-2.5">
          <span className="cta flex size-8 items-center justify-center rounded-xl md:size-9 md:rounded-2xl">
            <HangerMark />
          </span>
          <span className="font-display text-base font-semibold tracking-tight md:text-lg">
            DigiTwin
          </span>
        </div>
        <nav className="hidden items-center gap-7 text-sm text-muted-foreground md:flex">
          <a href="#features" className="transition-colors hover:text-foreground">
            Features
          </a>
        </nav>
        <div className="flex items-center gap-2">
          <Link
            to="/auth"
            className="glass rounded-full px-3.5 py-2 text-sm font-medium transition-colors hover:text-primary md:px-4"
          >
            Log in
          </Link>
          <Link
            to="/auth"
            search={{ mode: "signup" }}
            className="cta rounded-full px-3.5 py-2 text-sm font-semibold text-primary-foreground shadow-[var(--shadow-glow)] md:px-4"
          >
            Sign up
          </Link>
        </div>
      </header>

      <section className="mx-auto grid max-w-7xl items-center gap-8 px-4 pb-12 pt-6 md:gap-10 md:px-5 md:pb-16 md:pt-8 lg:grid-cols-2 lg:pt-16">
        <div className="animate-rise">
          <h1 className="text-gradient mt-2 font-serif text-5xl font-semibold leading-[1.05] sm:text-6xl md:mt-5 md:text-7xl lg:text-8xl">
            Style for every you
          </h1>
          <p className="mt-4 max-w-lg text-sm leading-relaxed text-muted-foreground md:mt-5 md:text-base">
            Scan your clothes and build a lifelike 3D avatar — no more trying on a pile of clothes
            to find the one that works.
          </p>
          <div className="mt-6 flex flex-wrap gap-3 md:mt-8">
            <Link
              to="/dashboard"
              className="cta group inline-flex items-center gap-2 rounded-full px-5 py-3 text-sm font-semibold text-primary-foreground shadow-[var(--shadow-glow)] transition-transform hover:-translate-y-0.5 md:px-6 md:py-3.5"
            >
              Create your wardrobe
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
            </Link>
            <Link
              to="/try-on"
              className="glass inline-flex items-center gap-2 rounded-full px-5 py-3 text-sm font-medium transition-transform hover:-translate-y-0.5 md:px-6 md:py-3.5"
            >
              See virtual try-on
            </Link>
          </div>
          <p className="mt-4 text-[11px] text-muted-foreground md:mt-6 md:text-xs">
            Free to start · Email sign-up with verification
          </p>
        </div>

        <div className="relative animate-float">
          <div className="overflow-hidden rounded-3xl border border-border bg-secondary/50 md:rounded-4xl">
            <img
              src="/wardrobe-showcase.png"
              alt="Digital wardrobe with an avatar and organized clothing"
              width={730}
              height={625}
              className="w-full rounded-3xl object-cover md:rounded-4xl"
            />
          </div>
          <div className="absolute -left-2 bottom-8 hidden w-48 rounded-2xl border border-border bg-card p-3 sm:block md:-left-4 md:bottom-10 md:w-52 md:rounded-3xl md:p-4">
            <p className="text-[11px] text-muted-foreground md:text-xs">
              Today&apos;s pick · 94% match
            </p>
            <p className="mt-1 text-xs font-medium md:text-sm">
              Tank + Cream Trousers + White Sneakers
            </p>
          </div>
        </div>
      </section>

      <section id="features" className="mx-auto max-w-7xl px-4 py-12 md:px-5 md:py-16">
        <h2 className="max-w-xl font-serif text-3xl font-semibold leading-tight sm:text-4xl md:text-5xl">
          Everything your closet has been missing
        </h2>
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 md:mt-10 md:gap-4">
          {features.map((f) => (
            <div
              key={f.title}
              className="glass glass-hover hover:glass-hover-on flex items-center gap-3 rounded-2xl p-4 md:rounded-3xl md:p-5"
            >
              <span className="cta flex size-9 shrink-0 items-center justify-center rounded-xl md:size-10 md:rounded-2xl">
                <f.icon className="size-4 text-primary-foreground md:size-[18px]" />
              </span>
              <h3 className="text-sm font-semibold md:text-base">{f.title}</h3>
            </div>
          ))}
        </div>
      </section>

      <footer className="mx-auto max-w-7xl px-4 pb-8 text-xs text-muted-foreground md:px-5 md:pb-10 md:text-sm">
        © {new Date().getFullYear()} DigiTwin · Your intelligent fashion companion
      </footer>
    </div>
  );
}
