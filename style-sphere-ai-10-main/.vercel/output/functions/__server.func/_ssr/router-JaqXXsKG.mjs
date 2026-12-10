import { i as __toESM } from "../_runtime.mjs";
import { t as __exportAll } from "./rolldown-runtime-D3KUYPsf.mjs";
import { t as QueryClient } from "../_libs/tanstack__query-core.mjs";
import { i as QueryClientProvider } from "../_libs/tanstack__react-query.mjs";
import { Ht as redirect, _ as createFileRoute, d as Scripts, f as HeadContent, g as lazyRouteComponent, h as Outlet, m as createRouter, v as createRootRouteWithContext, x as useRouter, y as Link } from "../_libs/@tanstack/react-router+[...].mjs";
import { m as require_react, p as require_jsx_runtime } from "../_libs/@react-three/drei+[...].mjs";
import { t as supabase } from "./client-CLoqDBe5.mjs";
import { t as Toaster$1 } from "../_libs/sonner.mjs";
// node_modules/.nitro/vite/services/ssr/assets/router-JaqXXsKG.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var styles_default = "/assets/styles-DbOQGH8b.css";
function reportLovableError(error, context = {}) {
	if (typeof window === "undefined") return;
	window.__lovableEvents?.captureException?.(error, {
		source: "react_error_boundary",
		route: window.location.pathname,
		...context
	}, {
		mechanism: "react_error_boundary",
		handled: false,
		severity: "error"
	});
	const message = error instanceof Response ? `Response ${error.status}${error.url ? ` at ${error.url}` : ""}` : error instanceof Error ? error.message : String(error);
	window.__lovableReportRuntimeError?.({
		message,
		stack: error instanceof Error ? error.stack : void 0,
		filename: window.location.pathname
	});
}
var AuthContext = (0, import_react.createContext)({
	session: null,
	user: null,
	loading: true
});
function AuthProvider({ children }) {
	const [session, setSession] = (0, import_react.useState)(null);
	const [loading, setLoading] = (0, import_react.useState)(true);
	(0, import_react.useEffect)(() => {
		const { data: sub } = supabase.auth.onAuthStateChange((_event, next) => {
			setSession(next);
			setLoading(false);
		});
		supabase.auth.getSession().then(({ data }) => {
			setSession(data.session);
			setLoading(false);
		});
		return () => sub.subscription.unsubscribe();
	}, []);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AuthContext.Provider, {
		value: {
			session,
			user: session?.user ?? null,
			loading
		},
		children
	});
}
function useAuth() {
	return (0, import_react.useContext)(AuthContext);
}
var Toaster = ({ ...props }) => {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Toaster$1, {
		className: "toaster group",
		toastOptions: { classNames: {
			toast: "group toast group-[.toaster]:bg-background group-[.toaster]:text-foreground group-[.toaster]:border-border group-[.toaster]:shadow-lg",
			description: "group-[.toast]:text-muted-foreground",
			actionButton: "group-[.toast]:bg-primary group-[.toast]:text-primary-foreground",
			cancelButton: "group-[.toast]:bg-muted group-[.toast]:text-muted-foreground"
		} },
		...props
	});
};
function NotFoundComponent() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "flex min-h-screen items-center justify-center bg-background px-4",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "max-w-md text-center",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "text-7xl font-bold text-foreground",
					children: "404"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "mt-4 text-xl font-semibold text-foreground",
					children: "Page not found"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-2 text-sm text-muted-foreground",
					children: "The page you're looking for doesn't exist or has been moved."
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mt-6",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
						to: "/",
						className: "inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90",
						children: "Go home"
					})
				})
			]
		})
	});
}
var ErrorComponent = ({ error, reset }) => {
	console.error(error);
	const router = useRouter();
	(0, import_react.useEffect)(() => {
		reportLovableError(error, { boundary: "tanstack_root_error_component" });
	}, [error]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "flex min-h-screen items-center justify-center bg-background px-4",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "max-w-md text-center",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "text-xl font-semibold tracking-tight text-foreground",
					children: "This page didn't load"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-2 text-sm text-muted-foreground",
					children: "Something went wrong on our end. You can try refreshing or head back home."
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-6 flex flex-wrap justify-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						onClick: () => {
							router.invalidate();
							reset();
						},
						className: "inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90",
						children: "Try again"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
						href: "/",
						className: "inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent",
						children: "Go home"
					})]
				})
			]
		})
	});
};
var Route$13 = createRootRouteWithContext()({
	head: () => ({
		meta: [
			{ charSet: "utf-8" },
			{
				name: "viewport",
				content: "width=device-width, initial-scale=1"
			},
			{ title: "DigiTwin — AI Digital Wardrobe" },
			{
				name: "description",
				content: "Digitize your closet, build a 3D avatar and get AI outfit recommendations."
			},
			{
				property: "og:title",
				content: "DigiTwin — AI Digital Wardrobe"
			},
			{
				property: "og:description",
				content: "Digitize your closet, build a 3D avatar and get AI outfit recommendations."
			},
			{
				property: "og:type",
				content: "website"
			},
			{
				name: "twitter:card",
				content: "summary_large_image"
			}
		],
		links: [
			{
				rel: "stylesheet",
				href: styles_default
			},
			{
				rel: "preconnect",
				href: "https://fonts.googleapis.com"
			},
			{
				rel: "preconnect",
				href: "https://fonts.gstatic.com",
				crossOrigin: "anonymous"
			},
			{
				rel: "stylesheet",
				href: "https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@600;700&family=Space+Grotesk:wght@400;500;600;700&family=DM+Sans:opsz,wght@9..40,300;9..40,400;9..40,500;9..40,600&display=swap"
			},
			{
				rel: "icon",
				href: "/favicon.ico",
				type: "image/x-icon"
			}
		]
	}),
	shellComponent: RootShell,
	component: RootComponent,
	notFoundComponent: NotFoundComponent,
	errorComponent: ErrorComponent
});
function RootShell({ children }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("html", {
		lang: "en",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("head", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(HeadContent, {}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("body", { children: [children, /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Scripts, {})] })]
	});
}
function RootComponent() {
	const { queryClient } = Route$13.useRouteContext();
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(QueryClientProvider, {
		client: queryClient,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AuthProvider, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Outlet, {}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Toaster, { position: "top-center" })] })
	});
}
var $$splitComponentImporter$11 = () => import("./routes-C_MtOzkW.mjs");
var Route$12 = createFileRoute("/")({
	head: () => ({ meta: [
		{ title: "DigiTwin — AI Digital Wardrobe & 3D Virtual Try-On" },
		{
			name: "description",
			content: "Digitize your wardrobe, build a 3D avatar, and get AI outfit recommendations based on weather, occasion and color theory."
		},
		{
			property: "og:title",
			content: "DigiTwin — AI Digital Wardrobe & 3D Virtual Try-On"
		},
		{
			property: "og:description",
			content: "Your intelligent fashion companion: digital closet, avatar try-on, and AI styling built for Gen Z."
		},
		{
			property: "og:type",
			content: "website"
		},
		{
			name: "twitter:card",
			content: "summary_large_image"
		}
	] }),
	component: lazyRouteComponent($$splitComponentImporter$11, "component")
});
var $$splitComponentImporter$10 = () => import("./route-DZf-ZM5Z.mjs");
var Route$11 = createFileRoute("/_authenticated")({
	ssr: false,
	beforeLoad: async ({ location }) => {
		const { data, error } = await supabase.auth.getUser();
		if (error || !data.user) throw redirect({ to: "/auth" });
		if (location.pathname !== "/preferences") {
			const { data: profile } = await supabase.from("profiles").select("preferences_completed").eq("id", data.user.id).maybeSingle();
			if (!profile?.preferences_completed) throw redirect({ to: "/preferences" });
		}
		return { user: data.user };
	},
	component: lazyRouteComponent($$splitComponentImporter$10, "component")
});
var $$splitComponentImporter$9 = () => import("./auth-B9sraStY.mjs");
var Route$10 = createFileRoute("/auth")({
	validateSearch: (search) => ({ mode: search.mode === "signup" || search.mode === "forgot" || search.mode === "login" ? search.mode : void 0 }),
	head: () => ({ meta: [
		{ title: "Sign in — DigiTwin AI Wardrobe" },
		{
			name: "description",
			content: "Create your DigiTwin account to digitize your wardrobe and build your 3D avatar."
		},
		{
			property: "og:title",
			content: "Sign in — DigiTwin AI Wardrobe"
		},
		{
			property: "og:description",
			content: "Log in or sign up to access your AI-powered digital closet."
		},
		{
			property: "og:type",
			content: "website"
		},
		{
			name: "twitter:card",
			content: "summary_large_image"
		}
	] }),
	component: lazyRouteComponent($$splitComponentImporter$9, "component")
});
var $$splitComponentImporter$8 = () => import("./reset-password-D28OEFNk.mjs");
var Route$9 = createFileRoute("/reset-password")({
	head: () => ({ meta: [
		{ title: "Set a new password — DigiTwin" },
		{
			name: "description",
			content: "Choose a new password for your DigiTwin wardrobe account."
		},
		{
			property: "og:title",
			content: "Set a new password — DigiTwin"
		},
		{
			property: "og:description",
			content: "Securely update your DigiTwin account password."
		},
		{
			property: "og:type",
			content: "website"
		},
		{
			name: "twitter:card",
			content: "summary_large_image"
		}
	] }),
	component: lazyRouteComponent($$splitComponentImporter$8, "component")
});
var BASE_URL = "";
var Route$8 = createFileRoute("/sitemap.xml")({ server: { handlers: { GET: async () => {
	const xml = [
		`<?xml version="1.0" encoding="UTF-8"?>`,
		`<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`,
		...[
			{
				path: "/",
				changefreq: "weekly",
				priority: "1.0"
			},
			{
				path: "/dashboard",
				changefreq: "daily",
				priority: "0.8"
			},
			{
				path: "/wardrobe",
				changefreq: "daily",
				priority: "0.8"
			},
			{
				path: "/outfits",
				changefreq: "daily",
				priority: "0.7"
			},
			{
				path: "/try-on",
				changefreq: "weekly",
				priority: "0.7"
			}
		].map((e) => [
			`  <url>`,
			`    <loc>${BASE_URL}${e.path}</loc>`,
			e.lastmod ? `    <lastmod>${e.lastmod}</lastmod>` : null,
			e.changefreq ? `    <changefreq>${e.changefreq}</changefreq>` : null,
			e.priority ? `    <priority>${e.priority}</priority>` : null,
			`  </url>`
		].filter(Boolean).join("\n")),
		`</urlset>`
	].join("\n");
	return new Response(xml, { headers: {
		"Content-Type": "application/xml",
		"Cache-Control": "public, max-age=3600"
	} });
} } } });
var $$splitComponentImporter$7 = () => import("./avatar-setup-NyrZpRRZ.mjs");
var Route$7 = createFileRoute("/_authenticated/avatar-setup")({
	head: () => ({ meta: [
		{ title: "Build Your 3D Twin — DigiTwin" },
		{
			name: "description",
			content: "Scan with Avaturn 3D Studio, upload a 360° video, or use Privacy Mode (face photo + measurements) to build your 3D twin."
		},
		{
			property: "og:title",
			content: "Build Your 3D Twin — DigiTwin"
		},
		{
			property: "og:description",
			content: "Choose Avaturn 3D Studio, 360° video scan, or Privacy-First face + measurements to generate your 3D twin."
		},
		{
			property: "og:type",
			content: "website"
		},
		{
			name: "twitter:card",
			content: "summary_large_image"
		}
	] }),
	component: lazyRouteComponent($$splitComponentImporter$7, "component")
});
var $$splitComponentImporter$6 = () => import("./consent-9DYBCugG.mjs");
var Route$6 = createFileRoute("/_authenticated/consent")({
	head: () => ({ meta: [
		{ title: "Privacy & Location — DigiTwin AI" },
		{
			name: "description",
			content: "Review how DigiTwin uses your wardrobe data and choose whether to share your location for weather-aware outfit picks."
		},
		{
			property: "og:title",
			content: "Privacy & Location — DigiTwin AI"
		},
		{
			property: "og:description",
			content: "Consent and location preferences for your DigiTwin digital wardrobe."
		},
		{
			property: "og:type",
			content: "website"
		},
		{
			name: "twitter:card",
			content: "summary_large_image"
		}
	] }),
	component: lazyRouteComponent($$splitComponentImporter$6, "component")
});
var $$splitComponentImporter$5 = () => import("./dashboard-LAgKPduC.mjs");
var Route$5 = createFileRoute("/_authenticated/dashboard")({
	head: () => ({ meta: [
		{ title: "Wardrobe Dashboard — DigiTwin AI" },
		{
			name: "description",
			content: "Your closet at a glance: totals, recently added pieces, weather-aware picks and today's AI fashion tip."
		},
		{
			property: "og:title",
			content: "Wardrobe Dashboard — DigiTwin AI"
		},
		{
			property: "og:description",
			content: "Totals, recently added pieces, weather-aware picks and daily AI styling tips."
		},
		{
			property: "og:type",
			content: "website"
		},
		{
			name: "twitter:card",
			content: "summary_large_image"
		}
	] }),
	component: lazyRouteComponent($$splitComponentImporter$5, "component")
});
var $$splitComponentImporter$4 = () => import("./outfits-Bpc3v88M.mjs");
var Route$4 = createFileRoute("/_authenticated/outfits")({
	head: () => ({ meta: [
		{ title: "Outfit History — DigiTwin AI" },
		{
			name: "description",
			content: "Every saved look shown on your own 3D model, with date, place, weather and mood."
		},
		{
			property: "og:title",
			content: "Outfit History — DigiTwin AI"
		},
		{
			property: "og:description",
			content: "Your outfit timeline, rendered on your 3D avatar."
		},
		{
			property: "og:type",
			content: "website"
		},
		{
			name: "twitter:card",
			content: "summary_large_image"
		}
	] }),
	component: lazyRouteComponent($$splitComponentImporter$4, "component")
});
var $$splitComponentImporter$3 = () => import("./preferences-CDyQpaqY.mjs");
var Route$3 = createFileRoute("/_authenticated/preferences")({
	head: () => ({ meta: [
		{ title: "Your style profile — DigiTwin" },
		{
			name: "description",
			content: "Choose what matters to you so DigiTwin can personalize your wardrobe."
		},
		{
			property: "og:title",
			content: "Your style profile — DigiTwin"
		},
		{
			property: "og:description",
			content: "Set your style preferences for a more personal wardrobe."
		},
		{
			property: "og:type",
			content: "website"
		},
		{
			name: "twitter:card",
			content: "summary_large_image"
		}
	] }),
	component: lazyRouteComponent($$splitComponentImporter$3, "component")
});
var $$splitComponentImporter$2 = () => import("./shared-closet-BpMkmzD5.mjs");
var Route$2 = createFileRoute("/_authenticated/shared-closet")({
	head: () => ({ meta: [
		{ title: "Shared closets — DigiTwin" },
		{
			name: "description",
			content: "Browse wardrobes shared with your DigiTwin account."
		},
		{
			property: "og:title",
			content: "Shared closets — DigiTwin"
		},
		{
			property: "og:description",
			content: "Clothing pieces your friends have chosen to share with you."
		},
		{
			property: "og:type",
			content: "website"
		},
		{
			name: "twitter:card",
			content: "summary_large_image"
		}
	] }),
	component: lazyRouteComponent($$splitComponentImporter$2, "component")
});
var $$splitComponentImporter$1 = () => import("./try-on-C4WX1Utj.mjs");
var Route$1 = createFileRoute("/_authenticated/try-on")({
	head: () => ({ meta: [
		{ title: "Virtual Try-On — DigiTwin" },
		{
			name: "description",
			content: "Dress your own 3D twin, swap pieces and save the looks that work."
		},
		{
			property: "og:title",
			content: "Virtual Try-On — DigiTwin"
		},
		{
			property: "og:description",
			content: "Dress your 3D avatar and save outfits without trying anything on."
		},
		{
			property: "og:type",
			content: "website"
		},
		{
			name: "twitter:card",
			content: "summary_large_image"
		}
	] }),
	component: lazyRouteComponent($$splitComponentImporter$1, "component")
});
var $$splitComponentImporter = () => import("./wardrobe-CpzLt5tA.mjs");
var Route = createFileRoute("/_authenticated/wardrobe")({
	head: () => ({ meta: [
		{ title: "My Wardrobe — DigiTwin" },
		{
			name: "description",
			content: "Every piece you own, tagged with color, season and wear count."
		},
		{
			property: "og:title",
			content: "My Wardrobe — DigiTwin"
		},
		{
			property: "og:description",
			content: "Browse your digitized closet by category, season and color."
		},
		{
			property: "og:type",
			content: "website"
		},
		{
			name: "twitter:card",
			content: "summary_large_image"
		}
	] }),
	component: lazyRouteComponent($$splitComponentImporter, "component")
});
var IndexRoute = Route$12.update({
	id: "/",
	path: "/",
	getParentRoute: () => Route$13
});
var AuthenticatedRouteRoute = Route$11.update({
	id: "/_authenticated",
	getParentRoute: () => Route$13
});
var AuthRoute = Route$10.update({
	id: "/auth",
	path: "/auth",
	getParentRoute: () => Route$13
});
var ResetPasswordRoute = Route$9.update({
	id: "/reset-password",
	path: "/reset-password",
	getParentRoute: () => Route$13
});
var SitemapDotxmlRoute = Route$8.update({
	id: "/sitemap.xml",
	path: "/sitemap.xml",
	getParentRoute: () => Route$13
});
var AuthenticatedRouteRouteChildren = {
	AuthenticatedAvatarSetupRoute: Route$7.update({
		id: "/avatar-setup",
		path: "/avatar-setup",
		getParentRoute: () => AuthenticatedRouteRoute
	}),
	AuthenticatedConsentRoute: Route$6.update({
		id: "/consent",
		path: "/consent",
		getParentRoute: () => AuthenticatedRouteRoute
	}),
	AuthenticatedDashboardRoute: Route$5.update({
		id: "/dashboard",
		path: "/dashboard",
		getParentRoute: () => AuthenticatedRouteRoute
	}),
	AuthenticatedOutfitsRoute: Route$4.update({
		id: "/outfits",
		path: "/outfits",
		getParentRoute: () => AuthenticatedRouteRoute
	}),
	AuthenticatedPreferencesRoute: Route$3.update({
		id: "/preferences",
		path: "/preferences",
		getParentRoute: () => AuthenticatedRouteRoute
	}),
	AuthenticatedSharedClosetRoute: Route$2.update({
		id: "/shared-closet",
		path: "/shared-closet",
		getParentRoute: () => AuthenticatedRouteRoute
	}),
	AuthenticatedTryOnRoute: Route$1.update({
		id: "/try-on",
		path: "/try-on",
		getParentRoute: () => AuthenticatedRouteRoute
	}),
	AuthenticatedWardrobeRoute: Route.update({
		id: "/wardrobe",
		path: "/wardrobe",
		getParentRoute: () => AuthenticatedRouteRoute
	})
};
var rootRouteChildren = {
	IndexRoute,
	AuthenticatedRouteRoute: AuthenticatedRouteRoute._addFileChildren(AuthenticatedRouteRouteChildren),
	AuthRoute,
	ResetPasswordRoute,
	SitemapDotxmlRoute
};
var routeTree = Route$13._addFileChildren(rootRouteChildren)._addFileTypes();
var router_exports = /* @__PURE__ */ __exportAll({ getRouter: () => getRouter });
var getRouter = () => {
	const queryClient = new QueryClient();
	return createRouter({
		routeTree,
		context: { queryClient },
		scrollRestoration: true,
		defaultPreloadStaleTime: 0
	});
};
export { Route$10 as n, useAuth as r, router_exports as t };
