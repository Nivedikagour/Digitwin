import { i as __toESM } from "../_runtime.mjs";
import { b as useNavigate, y as Link } from "../_libs/@tanstack/react-router+[...].mjs";
import { m as require_react, p as require_jsx_runtime } from "../_libs/@react-three/drei+[...].mjs";
import { E as Mail, F as Eye, I as EyeOff, W as ArrowLeft, b as RefreshCw, d as Sparkles, k as LoaderCircle } from "../_libs/lucide-react.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { t as Aurora } from "./Aurora-Bwob112s.mjs";
import { t as supabase } from "./client-CLoqDBe5.mjs";
import { n as Route$10, r as useAuth } from "./router-JaqXXsKG.mjs";
// node_modules/.nitro/vite/services/ssr/assets/auth-B9sraStY.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var FALLBACK_APP_URL = "http://localhost:3000";
function authRedirect(path) {
	const baseUrl = typeof window !== "undefined" && window.location?.origin ? window.location.origin : FALLBACK_APP_URL;
	return new URL(path, baseUrl).toString();
}
function AuthPage() {
	const navigate = useNavigate();
	const { mode: initialMode } = Route$10.useSearch();
	const { session, loading } = useAuth();
	const [mode, setMode] = (0, import_react.useState)(initialMode ?? "login");
	const [email, setEmail] = (0, import_react.useState)("");
	const [password, setPassword] = (0, import_react.useState)("");
	const [showPassword, setShowPassword] = (0, import_react.useState)(false);
	const [name, setName] = (0, import_react.useState)("");
	const [busy, setBusy] = (0, import_react.useState)(false);
	const [sent, setSent] = (0, import_react.useState)(null);
	const [cooldown, setCooldown] = (0, import_react.useState)(0);
	(0, import_react.useEffect)(() => {
		if (!loading && session) supabase.from("profiles").select("preferences_completed").eq("id", session.user.id).maybeSingle().then(({ data }) => navigate({
			to: data?.preferences_completed ? "/dashboard" : "/preferences",
			replace: true
		}));
	}, [
		loading,
		session,
		navigate
	]);
	(0, import_react.useEffect)(() => {
		if (cooldown <= 0) return;
		const t = setTimeout(() => setCooldown((c) => c - 1), 1e3);
		return () => clearTimeout(t);
	}, [cooldown]);
	async function submit(e) {
		e.preventDefault();
		setBusy(true);
		try {
			if (mode === "signup") {
				const { data, error } = await supabase.auth.signUp({
					email,
					password,
					options: {
						emailRedirectTo: authRedirect("/auth"),
						data: { full_name: name }
					}
				});
				if (error) throw error;
				if (!data.session) {
					setSent("verify");
					setCooldown(45);
				} else navigate({ to: "/preferences" });
			} else if (mode === "login") {
				const { error } = await supabase.auth.signInWithPassword({
					email,
					password
				});
				if (error) throw error;
				toast.success("Welcome back");
				navigate({ to: "/dashboard" });
			} else {
				const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: authRedirect("/reset-password") });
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
					options: { emailRedirectTo: authRedirect("/auth") }
				});
				if (error) throw error;
			} else {
				const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: authRedirect("/reset-password") });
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
	if (sent) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Shell, { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "cta mb-5 flex size-12 items-center justify-center rounded-2xl",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mail, { className: "size-5 text-primary-foreground" })
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
			className: "font-display text-2xl font-semibold",
			children: "Check your inbox"
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "mt-2 text-sm leading-relaxed text-muted-foreground",
			children: sent === "verify" ? `We sent a verification link to ${email}. Open it on this device and you'll land straight in your wardrobe.` : `We sent a password reset link to ${email}.`
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "mt-3 text-xs leading-relaxed text-muted-foreground",
			children: "Nothing after a minute? Check spam/promotions, and make sure the address is spelled right."
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
			onClick: resend,
			disabled: busy || cooldown > 0,
			className: "cta mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full px-5 py-3.5 text-sm font-semibold text-primary-foreground disabled:opacity-60",
			children: [busy ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "size-4 animate-spin" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "size-4" }), cooldown > 0 ? `Resend in ${cooldown}s` : "Resend email"]
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
			onClick: () => {
				setSent(null);
				setCooldown(0);
				setMode("login");
			},
			className: "glass mt-3 inline-flex w-full items-center justify-center gap-2 rounded-full px-5 py-3 text-sm",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeft, { className: "size-4" }), " Back to sign in"]
		})
	] });
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Shell, { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
			className: "font-display text-2xl font-semibold",
			children: mode === "signup" ? "Create your account" : mode === "login" ? "Welcome back" : "Reset password"
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "mt-2 text-sm text-muted-foreground",
			children: mode === "forgot" ? "We'll email you a secure link to set a new password." : "Your closet, your avatar, your AI stylist."
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
			onSubmit: submit,
			className: "mt-6 flex flex-col gap-3",
			children: [
				mode === "signup" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
					label: "Name",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						value: name,
						onChange: (e) => setName(e.target.value),
						placeholder: "Your name",
						className: "w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
					label: "Email",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "email",
						required: true,
						value: email,
						onChange: (e) => setEmail(e.target.value),
						placeholder: "you@email.com",
						className: "w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
					})
				}),
				mode !== "forgot" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
					label: "Password",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: showPassword ? "text" : "password",
							required: true,
							minLength: 6,
							value: password,
							onChange: (e) => setPassword(e.target.value),
							placeholder: "At least 6 characters",
							className: "min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => setShowPassword((visible) => !visible),
							"aria-label": showPassword ? "Hide password" : "Show password",
							title: showPassword ? "Hide password" : "Show password",
							className: "flex size-8 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:text-foreground",
							children: showPassword ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EyeOff, { className: "size-4" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "size-4" })
						})]
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "submit",
					disabled: busy,
					className: "cta mt-2 inline-flex items-center justify-center gap-2 rounded-full px-6 py-3.5 text-sm font-semibold text-primary-foreground disabled:opacity-60",
					children: [busy && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "size-4 animate-spin" }), mode === "signup" ? "Create account" : mode === "login" ? "Sign in" : "Send reset link"]
				})
			]
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "mt-5 flex flex-col gap-2 text-sm text-muted-foreground",
			children: [
				mode !== "signup" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					onClick: () => setMode("signup"),
					className: "text-left transition-colors hover:text-foreground",
					children: ["New here? ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-primary",
						children: "Create an account"
					})]
				}),
				mode !== "login" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					onClick: () => setMode("login"),
					className: "text-left transition-colors hover:text-foreground",
					children: ["Already have an account? ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-primary",
						children: "Sign in"
					})]
				}),
				mode === "login" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					onClick: () => setMode("forgot"),
					className: "text-left transition-colors hover:text-foreground",
					children: "Forgot your password?"
				})
			]
		})
	] });
}
function Field({ label, children }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
		className: "glass block rounded-2xl px-4 py-3",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "mb-1 block text-[11px] uppercase tracking-wide text-muted-foreground",
			children: label
		}), children]
	});
}
function Shell({ children }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "relative flex min-h-screen items-center justify-center p-5",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Aurora, {}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "glass w-full max-w-md rounded-4xl p-7",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
				to: "/",
				className: "mb-6 flex items-center gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "cta flex size-9 items-center justify-center rounded-2xl",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "size-4 text-primary-foreground" })
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "font-display text-base font-semibold tracking-tight",
					children: "DigiTwin"
				})]
			}), children]
		})]
	});
}
export { AuthPage as component };
