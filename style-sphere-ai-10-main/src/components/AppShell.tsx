import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { LayoutDashboard, Shirt, Sparkles, UserRound, Layers, Search, LogOut } from "lucide-react";
import type { ReactNode } from "react";
import { Aurora } from "./Aurora";
import { supabase } from "@/lib/supabase";

const nav = [
  { label: "Home", to: "/dashboard", icon: LayoutDashboard },
  { label: "Wardrobe", to: "/wardrobe", icon: Shirt },
  { label: "Outfits", to: "/outfits", icon: Layers },
  { label: "Try-On", to: "/try-on", icon: UserRound },
];

export function AppShell({
  title,
  subtitle,
  children,
  aside,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
  aside?: ReactNode;
}) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  return (
    <div className="relative min-h-screen">
      <Aurora />
      <div className="mx-auto flex max-w-[110rem] gap-5 p-4 lg:p-6">
        <aside className="glass sticky top-6 hidden h-[calc(100vh-3rem)] w-64 shrink-0 flex-col rounded-3xl p-4 lg:flex">
          <Link to="/" className="mb-6 flex items-center gap-3 px-2 pt-2">
            <span className="cta flex size-9 items-center justify-center rounded-2xl">
              <Sparkles className="size-4 text-primary-foreground" />
            </span>
            <span className="font-display text-base font-semibold tracking-tight">DigiTwin</span>
          </Link>
          <nav className="flex flex-1 flex-col gap-1">
            {nav.map((n) => (
              <Link
                key={n.label}
                to={n.to}
                activeProps={{ className: "bg-glass border-glass-border text-foreground" }}
                className="flex items-center gap-3 rounded-2xl border border-transparent px-3 py-2.5 text-sm text-muted-foreground transition-all hover:bg-glass hover:text-foreground"
              >
                <n.icon className="size-4" />
                <span>{n.label}</span>
              </Link>
            ))}
          </nav>
        </aside>

        <div className="min-w-0 flex-1 pb-24 lg:pb-0">
          <header className="glass mb-5 flex items-center gap-3 rounded-3xl px-4 py-3">
            <div className="min-w-0 flex-1">
              <h1 className="font-display truncate text-lg font-semibold">{title}</h1>
              <p className="truncate text-xs text-muted-foreground">{subtitle}</p>
            </div>
            <div className="glass hidden items-center gap-2 rounded-full px-3 py-2 text-sm text-muted-foreground sm:flex">
              <Search className="size-4" />
              <input
                className="w-40 bg-transparent outline-none placeholder:text-muted-foreground"
                placeholder="Search your wardrobe"
              />
            </div>
            <button className="glass flex size-10 items-center justify-center rounded-full text-muted-foreground sm:hidden">
              <Search className="size-4" />
            </button>
            <button
              onClick={signOut}
              aria-label="Sign out"
              className="glass flex size-10 items-center justify-center rounded-full text-muted-foreground transition-colors hover:text-foreground"
            >
              <LogOut className="size-4" />
            </button>
          </header>

          <div className="flex flex-col gap-5 xl:flex-row">
            <main className="min-w-0 flex-1">{children}</main>
            {aside && <div className="w-full shrink-0 xl:w-80">{aside}</div>}
          </div>
        </div>
      </div>

      <nav className="glass fixed inset-x-3 bottom-3 z-40 flex items-center justify-around rounded-3xl px-2 py-2 lg:hidden">
        {nav.map((n) => (
          <Link
            key={n.label}
            to={n.to}
            activeProps={{ className: "text-foreground bg-glass" }}
            className="flex flex-1 flex-col items-center gap-1 rounded-2xl px-2 py-2 text-[10px] text-muted-foreground"
          >
            <n.icon className="size-5" />
            {n.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
