import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Sparkles, Mail, Loader2, ArrowLeft, RefreshCw, Eye, EyeOff } from "lucide-react";
import type { EmailOtpType } from "@supabase/supabase-js";
import { toast } from "sonner";
import { Aurora } from "@/components/Aurora";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";

export const Route = createFileRoute("/auth")({
  validateSearch: (search: Record<string, unknown>): { mode?: "login" | "signup" | "forgot" } => ({
    mode:
      search.mode === "signup" || search.mode === "forgot" || search.mode === "login"
        ? search.mode
        : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Sign in — DigiTwin AI Wardrobe" },
      {
        name: "description",
        content: "Create your DigiTwin account to digitize your wardrobe and build your 3D avatar.",
      },
      { property: "og:title", content: "Sign in — DigiTwin AI Wardrobe" },
      {
        property: "og:description",
        content: "Log in or sign up to access your AI-powered digital closet.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuthPage,
});

type Mode = "login" | "signup" | "forgot";

const FALLBACK_APP_URL = "http://localhost:3000";

function authRedirect(path: "/auth" | "/reset-password") {
  const baseUrl =
    typeof window !== "undefined" && window.location?.origin
      ? window.location.origin
      : FALLBACK_APP_URL;
  return new URL(path, baseUrl).toString();
}

function AuthPage() {
  const navigate = useNavigate();
  const { mode: initialMode } = Route.useSearch();
  const { session, loading } = useAuth();
  const [mode, setMode] = useState<Mode>(initialMode ?? "login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [sent, setSent] = useState<"verify" | "reset" | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const handledCallbackRef = useRef(false);

  // Handle incoming email confirmation / OAuth / error callbacks on /auth
  useEffect(() => {
    if (handledCallbackRef.current || typeof window === "undefined" || !isSupabaseConfigured)
      return;

    const url = new URL(window.location.href);
    const searchParams = url.searchParams;
    const hashParams = new URLSearchParams(url.hash.replace(/^#/, ""));

    const errorDesc =
      searchParams.get("error_description") ||
      hashParams.get("error_description") ||
      searchParams.get("error") ||
      hashParams.get("error");
    const tokenHash = searchParams.get("token_hash");
    const otpType = searchParams.get("type") as EmailOtpType | null;
    const code = searchParams.get("code");
    const accessToken = hashParams.get("access_token");
    const refreshToken = hashParams.get("refresh_token");

    if (!errorDesc && !tokenHash && !code && !accessToken) return;
    handledCallbackRef.current = true;

    const cleanUrl = () => {
      const clean = new URL(window.location.href);
      for (const key of [
        "code",
        "token_hash",
        "type",
        "error",
        "error_code",
        "error_description",
      ]) {
        clean.searchParams.delete(key);
      }
      clean.hash = "";
      window.history.replaceState({}, "", clean.pathname + clean.search);
    };

    if (errorDesc) {
      toast.error(errorDesc.replace(/\+/g, " "));
      cleanUrl();
      return;
    }

    setVerifying(true);
    void (async () => {
      try {
        if (tokenHash && otpType) {
          const { error } = await supabase.auth.verifyOtp({
            token_hash: tokenHash,
            type: otpType,
          });
          if (error) throw error;
          toast.success("Email confirmed! Signing you in...");
        } else if (code) {
          const { data: existing } = await supabase.auth.getSession();
          if (!existing.session) {
            const { error } = await supabase.auth.exchangeCodeForSession(code);
            if (error) throw error;
          }
          toast.success("Email confirmed! Signing you in...");
        } else if (accessToken && refreshToken) {
          const { data: existing } = await supabase.auth.getSession();
          if (!existing.session) {
            const { error } = await supabase.auth.setSession({
              access_token: accessToken,
              refresh_token: refreshToken,
            });
            if (error) throw error;
          }
          toast.success("Email confirmed! Signing you in...");
        }
      } catch (err) {
        toast.error(
          err instanceof Error
            ? err.message
            : "Verification link is invalid or has expired. Please request a new one.",
        );
      } finally {
        cleanUrl();
        setVerifying(false);
      }
    })();
  }, []);

  useEffect(() => {
    if (!loading && session) {
      void supabase
        .from("profiles")
        .select("preferences_completed")
        .eq("id", session.user.id)
        .maybeSingle()
        .then(
          ({ data }) =>
            navigate({
              to: data?.preferences_completed ? "/dashboard" : "/preferences",
              replace: true,
            }),
          () => navigate({ to: "/preferences", replace: true }),
        );
    }
  }, [loading, session, navigate]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!isSupabaseConfigured) {
      toast.error("Account sign-in is not available right now.");
      return;
    }
    setBusy(true);
    try {
      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            // Always send mobile users to the public app, not the temporary preview URL.
            emailRedirectTo: authRedirect("/auth"),
            data: { full_name: name },
          },
        });
        if (error) throw error;
        if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
          toast.info("An account with this email already exists. Please sign in.");
          setMode("login");
          return;
        }
        if (!data.session) {
          setSent("verify");
          setCooldown(45);
        } else {
          navigate({ to: "/preferences" });
        }
      } else if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) {
          const msg = error.message.toLowerCase();
          if (error.code === "email_not_confirmed" || msg.includes("email not confirmed")) {
            toast.info("Please confirm your email first — you can resend the link below.");
            setSent("verify");
            return;
          }
          throw error;
        }
        toast.success("Welcome back");
        navigate({ to: "/dashboard" });
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: authRedirect("/reset-password"),
        });
        if (error) throw error;
        setSent("reset");
        setCooldown(45);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  async function resend() {
    if (cooldown > 0 || busy) return;
    setBusy(true);
    try {
      if (sent === "verify") {
        const { error } = await supabase.auth.resend({
          type: "signup",
          email,
          options: { emailRedirectTo: authRedirect("/auth") },
        });
        if (error) throw error;
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: authRedirect("/reset-password"),
        });
        if (error) throw error;
      }
      toast.success("Email sent again — check your inbox");
      setCooldown(45);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not resend the email");
    } finally {
      setBusy(false);
    }
  }

  if (verifying) {
    return (
      <Shell>
        <div className="flex flex-col items-center py-6 text-center">
          <Loader2 className="mb-4 size-7 animate-spin text-primary" />
          <h1 className="font-display text-xl font-semibold">Confirming your email…</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Hold on a moment while we verify your account.
          </p>
        </div>
      </Shell>
    );
  }

  if (sent) {
    return (
      <Shell>
        <span className="cta mb-5 flex size-12 items-center justify-center rounded-2xl">
          <Mail className="size-5 text-primary-foreground" />
        </span>
        <h1 className="font-display text-2xl font-semibold">Check your inbox</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          {sent === "verify"
            ? `We sent a verification link to ${email}. Open it on this device and you'll land straight in your wardrobe.`
            : `We sent a password reset link to ${email}.`}
        </p>
        <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
          Nothing after a minute? Check spam/promotions, and make sure the address is spelled right.
        </p>

        <button
          onClick={resend}
          disabled={busy || cooldown > 0}
          className="cta mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full px-5 py-3.5 text-sm font-semibold text-primary-foreground disabled:opacity-60"
        >
          {busy ? <Loader2 className="size-4 animate-spin" /> : <RefreshCw className="size-4" />}
          {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend email"}
        </button>

        <button
          onClick={() => {
            setSent(null);
            setCooldown(0);
            setMode("login");
          }}
          className="glass mt-3 inline-flex w-full items-center justify-center gap-2 rounded-full px-5 py-3 text-sm"
        >
          <ArrowLeft className="size-4" /> Back to sign in
        </button>
      </Shell>
    );
  }

  return (
    <Shell>
      <h1 className="font-display text-2xl font-semibold">
        {mode === "signup"
          ? "Create your account"
          : mode === "login"
            ? "Welcome back"
            : "Reset password"}
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        {mode === "forgot"
          ? "We'll email you a secure link to set a new password."
          : "Your closet, your avatar, your AI stylist."}
      </p>

      <form onSubmit={submit} className="mt-6 flex flex-col gap-3">
        {mode === "signup" && (
          <Field label="Name">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
              className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            />
          </Field>
        )}
        <Field label="Email">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@email.com"
            className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
        </Field>
        {mode !== "forgot" && (
          <Field label="Password">
            <div className="flex items-center gap-2">
              <input
                type={showPassword ? "text" : "password"}
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
              />
              <button
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                title={showPassword ? "Hide password" : "Show password"}
                className="flex size-8 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:text-foreground"
              >
                {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
          </Field>
        )}

        <button
          type="submit"
          disabled={busy}
          className="cta mt-2 inline-flex items-center justify-center gap-2 rounded-full px-6 py-3.5 text-sm font-semibold text-primary-foreground disabled:opacity-60"
        >
          {busy && <Loader2 className="size-4 animate-spin" />}
          {mode === "signup" ? "Create account" : mode === "login" ? "Sign in" : "Send reset link"}
        </button>
      </form>

      <div className="mt-5 flex flex-col gap-2 text-sm text-muted-foreground">
        {mode !== "signup" && (
          <button
            onClick={() => setMode("signup")}
            className="text-left transition-colors hover:text-foreground"
          >
            New here? <span className="text-primary">Create an account</span>
          </button>
        )}
        {mode !== "login" && (
          <button
            onClick={() => setMode("login")}
            className="text-left transition-colors hover:text-foreground"
          >
            Already have an account? <span className="text-primary">Sign in</span>
          </button>
        )}
        {mode === "login" && (
          <button
            onClick={() => setMode("forgot")}
            className="text-left transition-colors hover:text-foreground"
          >
            Forgot your password?
          </button>
        )}
      </div>
    </Shell>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="glass block rounded-2xl px-4 py-3">
      <span className="mb-1 block text-[11px] uppercase tracking-wide text-muted-foreground">
        {label}
      </span>
      {children}
    </label>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative flex min-h-screen items-center justify-center p-5">
      <Aurora />
      <div className="glass w-full max-w-md rounded-4xl p-7">
        <Link to="/" className="mb-6 flex items-center gap-3">
          <span className="cta flex size-9 items-center justify-center rounded-2xl">
            <Sparkles className="size-4 text-primary-foreground" />
          </span>
          <span className="font-display text-base font-semibold tracking-tight">DigiTwin</span>
        </Link>
        {children}
      </div>
    </div>
  );
}
