import { i as __toESM } from "../_runtime.mjs";
import { b as useNavigate, y as Link } from "../_libs/@tanstack/react-router+[...].mjs";
import { m as require_react, p as require_jsx_runtime } from "../_libs/@react-three/drei+[...].mjs";
import { a as useQueryClient, n as useQuery } from "../_libs/tanstack__react-query.mjs";
import { U as ArrowRight, V as Camera, W as ArrowLeft, c as TriangleAlert, d as Sparkles, g as ScanFace, i as Video, k as LoaderCircle, m as ShieldCheck, r as WandSparkles, s as Upload, t as X, v as Ruler, z as Check } from "../_libs/lucide-react.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { t as Aurora } from "./Aurora-Bwob112s.mjs";
import { t as o } from "../_libs/avaturn__sdk.mjs";
import { t as createSsrRpc } from "./createSsrRpc-CYMrOxm6.mjs";
import { i as createServerFn } from "./server-3N6MPjjx.mjs";
import { t as requireSupabaseAuth } from "./auth-middleware-DWWb8NtB.mjs";
import { a as stringType, i as objectType, n as enumType, r as numberType, t as arrayType } from "../_libs/zod.mjs";
import { r as useAuth } from "./router-JaqXXsKG.mjs";
import { _ as saveProfile, y as uploadToWardrobe } from "./wardrobe.api-DZCUlsYl.mjs";
import { t as fileToBase64 } from "./image-cutout-ll2g3z-K.mjs";
// node_modules/.nitro/vite/services/ssr/assets/avatar-setup-NyrZpRRZ.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var providerSchema = enumType([
	"mock",
	"keenface",
	"avaturn",
	"sam3d-body"
]).optional();
var styleSchema = enumType(["realistic", "stylized"]).optional();
var photoFrameSchema = objectType({
	base64: stringType().min(1).max(15e6),
	mimeType: stringType().max(100),
	angle: enumType([
		"front",
		"left",
		"right"
	])
});
var videoAvatarInputSchema = objectType({
	videoStoragePath: stringType().min(1).max(500),
	extractedFrames: arrayType(photoFrameSchema).max(3).optional(),
	gender: stringType().max(60).nullable().optional(),
	provider: providerSchema,
	avatarStyle: styleSchema
});
var privacyAvatarInputSchema = objectType({
	facePhotos: arrayType(photoFrameSchema).max(3).default([]),
	measurements: objectType({
		height_cm: numberType().min(100).max(240).nullable().optional(),
		weight_kg: numberType().min(25).max(250).nullable().optional(),
		chest_cm: numberType().min(50).max(180).nullable().optional(),
		waist_cm: numberType().min(40).max(180).nullable().optional(),
		hips_cm: numberType().min(50).max(190).nullable().optional(),
		shoulder_cm: numberType().min(25).max(90).nullable().optional()
	}),
	bodyShape: stringType().max(60).nullable().optional(),
	skinTone: stringType().max(60).nullable().optional(),
	skinHex: stringType().max(20).nullable().optional(),
	hairStyle: stringType().max(60).nullable().optional(),
	hairColor: stringType().max(60).nullable().optional(),
	gender: stringType().max(60).nullable().optional(),
	provider: providerSchema,
	avatarStyle: styleSchema
});
var getAvatarProviderStatus = createServerFn({ method: "GET" }).middleware([requireSupabaseAuth]).handler(createSsrRpc("8197ad8f221385fbece7aa4c1d1ac7f5606ac9ce6385c021385e477bff44e2f3"));
var createAvaturnSession = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).handler(createSsrRpc("851c416e6b0400b11f84db1d74f46d7cf189e205a6a8fcca48d341bbd9f139db"));
var generateVideoAvatar = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator((input) => videoAvatarInputSchema.parse(input)).handler(createSsrRpc("4a37f86ee66e5b16fcb14cf58866738f9cfa76fa2f9983b8fe26b72a2d7e2b4c"));
var generatePrivacyAvatar = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator((input) => privacyAvatarInputSchema.parse(input)).handler(createSsrRpc("955b45c1a001257bde5b04a7673ef72597c84a0e536075b3629bba4db4cd22c6"));
async function exportResultToGlbFile(result) {
	const response = await fetch(result.url);
	if (!response.ok) throw new Error(`Failed to fetch exported Avaturn GLB (${response.status})`);
	const blob = await response.blob();
	if (blob.size < 1024) throw new Error("Avaturn exported an empty model");
	return new File([blob], `avaturn-${result.avatarId || Date.now()}.glb`, { type: "model/gltf-binary" });
}
function AvaturnCreatorModal({ onExported, onClose }) {
	const containerRef = (0, import_react.useRef)(null);
	const onExportedRef = (0, import_react.useRef)(onExported);
	onExportedRef.current = onExported;
	const [loading, setLoading] = (0, import_react.useState)(true);
	const [saving, setSaving] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => {
		let active = true;
		const sdk = new o();
		async function mountSdk() {
			if (!containerRef.current) return;
			try {
				const session = await createAvaturnSession();
				const clientSubdomain = "digirobe.avaturn.dev".trim();
				const url = !session.authenticated && true ? `https://${clientSubdomain}.avaturn.dev` : session.url;
				if (!active || !containerRef.current) return;
				await sdk.init(containerRef.current, {
					url,
					iframeClassName: "h-full w-full rounded-2xl border-0"
				});
				if (!active) return;
				setLoading(false);
				sdk.on("export", async (data) => {
					if (!data?.url) return;
					setSaving(true);
					try {
						const glbFile = await exportResultToGlbFile(data);
						await onExportedRef.current(glbFile, {
							avatarId: data.avatarId,
							gender: data.gender
						});
					} catch (err) {
						toast.error(err instanceof Error ? err.message : "Could not import Avaturn GLB");
						setSaving(false);
					}
				});
			} catch (err) {
				if (!active) return;
				setLoading(false);
				toast.error(err instanceof Error ? err.message : "Could not launch Avaturn Studio");
			}
		}
		mountSdk();
		return () => {
			active = false;
			try {
				sdk.destroy();
			} catch {}
		};
	}, []);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "fixed inset-0 z-50 flex items-center justify-center bg-foreground/30 p-3 backdrop-blur-sm",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "glass relative flex h-[86vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl p-4 sm:p-5",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mb-3 flex items-center justify-between gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "cta flex size-8 items-center justify-center rounded-xl",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "size-4 text-primary-foreground" })
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "font-display text-sm font-semibold sm:text-base",
						children: "Avaturn 3D Twin Studio"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-[11px] text-muted-foreground",
						children: "Scan your face or customize your body, then click Next to import directly into DigiTwin."
					})] })]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					onClick: onClose,
					"aria-label": "Close Avaturn Studio",
					className: "glass flex size-9 items-center justify-center rounded-full text-muted-foreground hover:text-foreground",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "size-4" })
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "relative flex-1 overflow-hidden rounded-2xl border border-border bg-secondary/40",
				children: [(loading || saving) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-background/75 backdrop-blur-sm",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "size-6 animate-spin text-primary" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs font-medium text-muted-foreground",
						children: saving ? "Saving your 3D GLB twin to DigiTwin…" : "Launching Avaturn 3D Studio…"
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					ref: containerRef,
					className: "h-full w-full"
				})]
			})]
		})
	});
}
function rgbToHex(r, g, b) {
	const clamp = (n) => Math.max(0, Math.min(255, Math.round(n)));
	return `#${[
		clamp(r),
		clamp(g),
		clamp(b)
	].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}
/**
* Samples the central facial region on an uploaded selfie to extract the user's true
* skin tone hex and check lighting/resolution before invoking paid 3D avatar APIs.
*/
async function analyzeFacePhoto(file) {
	const url = URL.createObjectURL(file);
	try {
		const img = await new Promise((resolve, reject) => {
			const el = new Image();
			el.onload = () => resolve(el);
			el.onerror = () => reject(/* @__PURE__ */ new Error("Could not decode face image"));
			el.src = url;
		});
		const width = img.naturalWidth || 0;
		const height = img.naturalHeight || 0;
		const sampleSize = 96;
		const canvas = document.createElement("canvas");
		canvas.width = sampleSize;
		canvas.height = sampleSize;
		const ctx = canvas.getContext("2d");
		if (!ctx) return {
			skinHex: "#d6a584",
			brightness: 128,
			width,
			height,
			lowLightWarning: false,
			lowResWarning: width < 256 || height < 256
		};
		ctx.drawImage(img, 0, 0, sampleSize, sampleSize);
		const start = Math.floor(sampleSize * .32);
		const span = Math.floor(sampleSize * .36);
		const data = ctx.getImageData(start, start, span, span).data;
		let rSum = 0;
		let gSum = 0;
		let bSum = 0;
		let lumSum = 0;
		let count = 0;
		for (let i = 0; i < data.length; i += 4) {
			const r = data[i];
			const g = data[i + 1];
			const b = data[i + 2];
			const lum = .2126 * r + .7152 * g + .0722 * b;
			if (lum > 35 && lum < 238) {
				rSum += r;
				gSum += g;
				bSum += b;
				lumSum += lum;
				count += 1;
			}
		}
		const avgR = count ? rSum / count : 214;
		const avgG = count ? gSum / count : 165;
		const avgB = count ? bSum / count : 132;
		const avgLum = count ? lumSum / count : 128;
		return {
			skinHex: rgbToHex(avgR, avgG, avgB),
			brightness: Math.round(avgLum),
			width,
			height,
			lowLightWarning: avgLum < 68,
			lowResWarning: width < 256 || height < 256
		};
	} finally {
		URL.revokeObjectURL(url);
	}
}
/**
* Extracts up to 3 keyframes (front, left, right) from a user-uploaded 360° video
* directly in the browser so Avaturn / KeenFace can reconstruct a 3D model without
* requiring a local ffmpeg/GPU server.
*/
async function extractVideoFrames(file) {
	if (typeof document === "undefined") return [];
	const objectUrl = URL.createObjectURL(file);
	const video = document.createElement("video");
	video.muted = true;
	video.playsInline = true;
	video.preload = "auto";
	video.src = objectUrl;
	try {
		await new Promise((resolve, reject) => {
			const timer = setTimeout(() => reject(/* @__PURE__ */ new Error("Video metadata timeout")), 8e3);
			video.onloadedmetadata = () => {
				clearTimeout(timer);
				resolve();
			};
			video.onerror = () => {
				clearTimeout(timer);
				reject(/* @__PURE__ */ new Error("Unsupported video codec"));
			};
		});
		const duration = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 4;
		const width = Math.min(720, video.videoWidth || 512);
		const height = Math.max(256, Math.round(width / (video.videoWidth || 512) * (video.videoHeight || 512)));
		const canvas = document.createElement("canvas");
		canvas.width = width;
		canvas.height = height;
		const ctx = canvas.getContext("2d");
		if (!ctx) return [];
		const targets = [
			{
				ratio: .15,
				angle: "front"
			},
			{
				ratio: .45,
				angle: "left"
			},
			{
				ratio: .75,
				angle: "right"
			}
		];
		const frames = [];
		for (const target of targets) {
			const seekTime = Math.min(Math.max(.1, duration * target.ratio), Math.max(.1, duration - .1));
			await new Promise((resolve) => {
				const timer = setTimeout(resolve, 2500);
				video.onseeked = () => {
					clearTimeout(timer);
					resolve();
				};
				video.currentTime = seekTime;
			});
			ctx.drawImage(video, 0, 0, width, height);
			const dataUrl = canvas.toDataURL("image/jpeg", .88);
			const commaIdx = dataUrl.indexOf(",");
			const base64 = commaIdx !== -1 ? dataUrl.slice(commaIdx + 1) : dataUrl;
			if (base64.length > 1500) frames.push({
				base64,
				mimeType: "image/jpeg",
				angle: target.angle
			});
		}
		return frames;
	} catch {
		return [];
	} finally {
		URL.revokeObjectURL(objectUrl);
	}
}
function AvatarSetup() {
	const navigate = useNavigate();
	const qc = useQueryClient();
	const { user } = useAuth();
	const [mode, setMode] = (0, import_react.useState)(null);
	const [showAvaturn, setShowAvaturn] = (0, import_react.useState)(false);
	const { data: capabilities } = useQuery({
		queryKey: ["avatar-provider-status"],
		queryFn: () => getAvatarProviderStatus(),
		staleTime: 3e5
	});
	const handleAvaturnExport = (0, import_react.useCallback)(async (glbFile, meta) => {
		if (!user) return;
		const glbPath = await uploadToWardrobe(user.id, glbFile, "avatars");
		await saveProfile(user.id, {
			avatar_mode: "describe",
			avatar_glb_path: glbPath,
			avatar_head_glb_path: null,
			avatar_provider: "avaturn",
			avatar_status: "ready",
			avatar_style: "realistic",
			avatar_job_id: meta.avatarId || null,
			onboarded: true
		});
		await qc.invalidateQueries({ queryKey: ["profile", user.id] });
		toast.success("Avaturn 3D twin imported to DigiTwin!");
		setShowAvaturn(false);
		navigate({ to: "/try-on" });
	}, [
		user,
		qc,
		navigate
	]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "relative min-h-screen",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Aurora, {}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mx-auto flex max-w-4xl flex-col px-5 py-10",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center justify-between gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
							to: "/",
							className: "flex items-center gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "cta flex size-9 items-center justify-center rounded-2xl",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "size-4 text-primary-foreground" })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-display text-lg font-semibold tracking-tight",
								children: "DigiTwin"
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "glass inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs text-muted-foreground",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "size-3.5 text-primary" }), "Pipeline: Avaturn SDK → KeenFace → Korean AI"]
						})]
					}),
					mode === null && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ModeChooser, {
						onPick: setMode,
						onOpenAvaturn: () => setShowAvaturn(true)
					}),
					mode === "video" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(VideoScan, {
						onBack: () => setMode(null),
						capabilities
					}),
					mode === "describe" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DescribeBody, {
						onBack: () => setMode(null),
						capabilities,
						onOpenAvaturn: () => setShowAvaturn(true)
					})
				]
			}),
			showAvaturn && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AvaturnCreatorModal, {
				onExported: handleAvaturnExport,
				onClose: () => setShowAvaturn(false)
			})
		]
	});
}
function StyleModeSelector({ value, onChange }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "mt-6",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "text-xs text-muted-foreground",
			children: "Avatar aesthetic"
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "mt-2 grid gap-3 sm:grid-cols-2",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
				type: "button",
				onClick: () => onChange("realistic"),
				className: `rounded-3xl border p-4 text-left transition-all ${value === "realistic" ? "cta border-transparent text-primary-foreground" : "glass"}`,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2 text-sm font-semibold",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "size-4" }), " Mode A · Realistic 3D Twin"]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: `mt-1 text-xs leading-relaxed ${value === "realistic" ? "text-primary-foreground/85" : "text-muted-foreground"}`,
					children: "Avaturn / KeenFace 3D twin with automatic Korean AI fallback if API fails."
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
				type: "button",
				onClick: () => onChange("stylized"),
				className: `rounded-3xl border p-4 text-left transition-all ${value === "stylized" ? "cta border-transparent text-primary-foreground" : "glass"}`,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2 text-sm font-semibold",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(WandSparkles, { className: "size-4" }), " Mode B · Korean AI Reels Style"]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: `mt-1 text-xs leading-relaxed ${value === "stylized" ? "text-primary-foreground/85" : "text-muted-foreground"}`,
					children: "Soft glowing 3D animation aesthetic retaining your true skin tone, hair & body fit."
				})]
			})]
		})]
	});
}
function ModeChooser({ onPick, onOpenAvaturn }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "animate-rise mt-12",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
				className: "glass inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs text-muted-foreground",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "size-3.5 text-primary" }), " You're signed in"]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
				className: "font-display mt-5 text-4xl font-semibold leading-tight sm:text-5xl",
				children: "How should we build your 3D twin?"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-4 max-w-xl text-sm leading-relaxed text-muted-foreground",
				children: "Your 3D twin powers virtual try-on and fit predictions. Use Avaturn's live 3D scanner, upload a 360° video, or enter your face & measurements."
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "glass mt-8 flex flex-col items-start justify-between gap-4 rounded-4xl p-6 sm:flex-row sm:items-center",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-start gap-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "cta flex size-12 shrink-0 items-center justify-center rounded-2xl",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ScanFace, { className: "size-5 text-primary-foreground" })
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "font-display text-lg font-semibold",
						children: "Avaturn Live 3D Scan & Builder"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-1 text-xs leading-relaxed text-muted-foreground",
						children: "Interactive selfie-to-3D `.glb` generator powered by Avaturn SDK — exports directly into DigiTwin's 3D Try-On stage."
					})] })]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: onOpenAvaturn,
					className: "cta inline-flex shrink-0 items-center gap-2 rounded-full px-5 py-3 text-sm font-semibold text-primary-foreground shadow-[var(--shadow-glow)] transition-transform hover:-translate-y-0.5",
					children: ["Launch Avaturn ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "size-4" })]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-5 grid gap-4 sm:grid-cols-2",
				children: [{
					id: "describe",
					icon: Ruler,
					title: "Privacy-First (Face + Measurements)",
					body: "Upload a face photo and body measurements — or launch Avaturn Studio. Automatically falls back to KeenFace or Korean AI mode.",
					points: [
						"No full-body photo/video needed",
						"Avaturn → KeenFace → Korean AI cascade",
						"Saves credits when using measurements only"
					]
				}, {
					id: "video",
					icon: Video,
					title: "Full 360° Body Video",
					body: "Upload a short 10–15s 360° turn video. Keyframes are extracted automatically in-browser for 3D reconstruction.",
					points: [
						"SAM 3D Body / Avaturn / KeenFace keyframes",
						"Korean AI Reels fallback included",
						"Replace anytime"
					]
				}].map((o) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					onClick: () => onPick(o.id),
					className: "glass glass-hover hover:glass-hover-on group rounded-4xl p-6 text-left transition-transform hover:-translate-y-1",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "cta mb-4 flex size-12 items-center justify-center rounded-2xl",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(o.icon, { className: "size-5 text-primary-foreground" })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "font-display text-lg font-semibold",
							children: o.title
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-2 text-sm leading-relaxed text-muted-foreground",
							children: o.body
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
							className: "mt-4 space-y-1.5",
							children: o.points.map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
								className: "flex items-center gap-2 text-xs text-muted-foreground",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "size-3.5 text-primary" }),
									" ",
									p
								]
							}, p))
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "mt-5 inline-flex items-center gap-2 text-sm font-medium text-primary",
							children: [
								"Continue",
								" ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "size-4 transition-transform group-hover:translate-x-1" })
							]
						})
					]
				}, o.id))
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
				to: "/dashboard",
				className: "mt-6 inline-block text-sm text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline",
				children: "Skip for now"
			})
		]
	});
}
function BackButton({ onBack }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
		onClick: onBack,
		className: "glass mt-8 inline-flex items-center gap-2 self-start rounded-full px-4 py-2 text-sm text-muted-foreground transition-colors hover:text-foreground",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeft, { className: "size-4" }), " Back to options"]
	});
}
function VideoScan({ onBack, capabilities }) {
	const navigate = useNavigate();
	const qc = useQueryClient();
	const { user } = useAuth();
	const [video, setVideo] = (0, import_react.useState)(null);
	const [provider, setProvider] = (0, import_react.useState)("auto");
	const [avatarStyle, setAvatarStyle] = (0, import_react.useState)("realistic");
	const [busy, setBusy] = (0, import_react.useState)(false);
	const [statusLabel, setStatusLabel] = (0, import_react.useState)("");
	const file = video?.name ?? null;
	async function generate() {
		if (!user || !video) return;
		setBusy(true);
		try {
			setStatusLabel("Extracting 360° keyframes…");
			const extractedFrames = await extractVideoFrames(video);
			setStatusLabel("Uploading scan…");
			const path = await uploadToWardrobe(user.id, video, "avatar");
			setStatusLabel("Reconstructing 3D model…");
			const generated = await generateVideoAvatar({ data: {
				videoStoragePath: path,
				extractedFrames,
				provider: provider === "auto" ? void 0 : provider,
				avatarStyle
			} });
			await saveProfile(user.id, {
				avatar_mode: "video",
				avatar_video_path: path,
				avatar_glb_path: generated.avatarGlbPath ?? "/models/nivirobe-avatar.glb",
				avatar_head_glb_path: generated.avatarHeadGlbPath ?? null,
				avatar_provider: generated.provider,
				avatar_status: generated.status,
				avatar_style: generated.avatarStyle,
				avatar_job_id: generated.jobId ?? null,
				onboarded: true
			});
			await qc.invalidateQueries({ queryKey: ["profile", user.id] });
			toast.success(generated.message);
			navigate({ to: "/try-on" });
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Upload failed");
		} finally {
			setBusy(false);
			setStatusLabel("");
		}
	}
	const videoProviders = [
		{
			id: "auto",
			label: "Auto Cascade (Recommended)",
			ready: true
		},
		{
			id: "sam3d-body",
			label: "Meta SAM 3D Body",
			ready: Boolean(capabilities?.providers["sam3d-body"])
		},
		{
			id: "avaturn",
			label: "Avaturn REST",
			ready: Boolean(capabilities?.providers.avaturn)
		},
		{
			id: "keenface",
			label: "KeenFace Fallback",
			ready: Boolean(capabilities?.providers.keenface)
		},
		{
			id: "mock",
			label: "Local Korean AI / Mock",
			ready: true
		}
	];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "animate-rise",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BackButton, { onBack }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "glass mt-6 rounded-4xl p-5 sm:p-8",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "font-display text-3xl font-semibold",
					children: "Upload your 360° body scan"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground",
					children: "Stand 2m from the camera in fitted clothing, then turn slowly for a full rotation. Key angles are extracted automatically before 3D reconstruction."
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StyleModeSelector, {
					value: avatarStyle,
					onChange: setAvatarStyle
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-6",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-muted-foreground",
						children: "3D engine"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mt-2 flex flex-wrap gap-2",
						children: videoProviders.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => setProvider(item.id),
							className: `rounded-full px-3.5 py-2 text-xs transition-colors ${provider === item.id ? "cta text-primary-foreground" : "glass text-muted-foreground"}`,
							children: [
								item.label,
								" ",
								!item.ready && "(auto-fallback)"
							]
						}, item.id))
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
					className: "glass mt-6 flex cursor-pointer flex-col items-center justify-center rounded-3xl border border-dashed border-glass-border px-6 py-14 text-center transition-transform hover:-translate-y-0.5",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "cta mb-4 flex size-12 items-center justify-center rounded-2xl",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Upload, { className: "size-5 text-primary-foreground" })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-sm font-medium",
							children: file ?? "Upload or record a 10–15s video"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "mt-1 text-xs text-muted-foreground",
							children: "MP4 or MOV · up to 200MB"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "file",
							accept: "video/*",
							className: "hidden",
							onChange: (e) => setVideo(e.target.files?.[0] ?? null)
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mt-6 grid gap-3 sm:grid-cols-3",
					children: [
						["Even lighting", "Avoid backlight and harsh shadows."],
						["Fitted clothing", "Loose layers hide your real silhouette."],
						["Full body in frame", "Head to feet, phone at chest height."]
					].map(([t, b]) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "glass rounded-3xl p-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm font-medium",
							children: t
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-1 text-xs leading-relaxed text-muted-foreground",
							children: b
						})]
					}, t))
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "mt-6 flex items-center gap-2 text-xs text-muted-foreground",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { className: "size-4 text-primary" }), "Your scan is saved securely in your private folder. You can replace or delete it anytime."]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					onClick: generate,
					className: "cta mt-8 inline-flex items-center gap-2 rounded-full px-6 py-3.5 text-sm font-semibold text-primary-foreground shadow-[var(--shadow-glow)] transition-transform hover:-translate-y-0.5 disabled:opacity-50",
					disabled: !file || busy,
					children: [
						busy ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "size-4 animate-spin" }) : null,
						busy ? statusLabel || "Building 3D twin…" : "Generate my 3D twin",
						" ",
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "size-4" })
					]
				})
			]
		})]
	});
}
var shapes = [
	"Hourglass",
	"Rectangle",
	"Pear",
	"Inverted triangle",
	"Oval",
	"Athletic"
];
var skinTones = [
	"Fair",
	"Light",
	"Medium",
	"Olive",
	"Tan",
	"Deep"
];
var faceShapes = [
	"Oval",
	"Round",
	"Heart",
	"Square",
	"Long"
];
var eyeShapes = [
	"Almond",
	"Round",
	"Hooded",
	"Upturned"
];
var eyeColors = [
	"Brown",
	"Dark brown",
	"Hazel",
	"Green",
	"Blue",
	"Grey"
];
var hairStyles = [
	"Short",
	"Wavy",
	"Curly",
	"Straight",
	"Bun",
	"Braids",
	"Bald"
];
var hairColors = [
	"Black",
	"Dark brown",
	"Brown",
	"Auburn",
	"Blonde",
	"Grey"
];
var measureFields = [
	{
		key: "height_cm",
		label: "Height (cm)",
		ph: "175"
	},
	{
		key: "weight_kg",
		label: "Weight (kg)",
		ph: "68"
	},
	{
		key: "chest_cm",
		label: "Chest (cm)",
		ph: "94"
	},
	{
		key: "waist_cm",
		label: "Waist (cm)",
		ph: "78"
	},
	{
		key: "hips_cm",
		label: "Hips (cm)",
		ph: "98"
	},
	{
		key: "shoulder_cm",
		label: "Shoulders (cm)",
		ph: "45"
	}
];
function DescribeBody({ onBack, capabilities, onOpenAvaturn }) {
	const navigate = useNavigate();
	const qc = useQueryClient();
	const { user } = useAuth();
	const [frontFace, setFrontFace] = (0, import_react.useState)(null);
	const [sideFace, setSideFace] = (0, import_react.useState)(null);
	const [frontPreview, setFrontPreview] = (0, import_react.useState)(null);
	const [sidePreview, setSidePreview] = (0, import_react.useState)(null);
	const [faceQuality, setFaceQuality] = (0, import_react.useState)(null);
	const [provider, setProvider] = (0, import_react.useState)("auto");
	const [avatarStyle, setAvatarStyle] = (0, import_react.useState)("realistic");
	const [shape, setShape] = (0, import_react.useState)(shapes[0]);
	const [tone, setTone] = (0, import_react.useState)(skinTones[2]);
	const [faceShape, setFaceShape] = (0, import_react.useState)(faceShapes[0]);
	const [eyeShape, setEyeShape] = (0, import_react.useState)(eyeShapes[0]);
	const [eyeColor, setEyeColor] = (0, import_react.useState)(eyeColors[0]);
	const [hairStyle, setHairStyle] = (0, import_react.useState)(hairStyles[0]);
	const [hairColor, setHairColor] = (0, import_react.useState)(hairColors[0]);
	const [facialFeatures, setFacialFeatures] = (0, import_react.useState)("");
	const [busy, setBusy] = (0, import_react.useState)(false);
	const [values, setValues] = (0, import_react.useState)({});
	(0, import_react.useEffect)(() => {
		return () => {
			if (frontPreview) URL.revokeObjectURL(frontPreview);
			if (sidePreview) URL.revokeObjectURL(sidePreview);
		};
	}, [frontPreview, sidePreview]);
	async function onPickFace(angle, file) {
		if (angle === "front") {
			if (frontPreview) URL.revokeObjectURL(frontPreview);
			setFrontFace(file);
			setFrontPreview(file ? URL.createObjectURL(file) : null);
			if (file) try {
				const report = await analyzeFacePhoto(file);
				setFaceQuality(report);
			} catch {
				setFaceQuality(null);
			}
			else setFaceQuality(null);
		} else {
			if (sidePreview) URL.revokeObjectURL(sidePreview);
			setSideFace(file);
			setSidePreview(file ? URL.createObjectURL(file) : null);
		}
	}
	async function generate() {
		if (!user) return;
		setBusy(true);
		try {
			const numbers = Object.fromEntries(measureFields.map((f) => [f.key, parseFloat(values[f.key] ?? "")]).filter(([, v]) => Number.isFinite(v)));
			let facePath = null;
			const facePhotos = [];
			if (frontFace) {
				facePath = await uploadToWardrobe(user.id, frontFace, "avatar-face");
				facePhotos.push({
					base64: await fileToBase64(frontFace),
					mimeType: frontFace.type || "image/jpeg",
					angle: "front"
				});
			}
			if (sideFace) facePhotos.push({
				base64: await fileToBase64(sideFace),
				mimeType: sideFace.type || "image/jpeg",
				angle: "left"
			});
			const generated = await generatePrivacyAvatar({ data: {
				facePhotos,
				measurements: numbers,
				bodyShape: shape,
				skinTone: tone,
				skinHex: faceQuality?.skinHex ?? null,
				hairStyle,
				hairColor,
				provider: provider === "auto" ? void 0 : provider,
				avatarStyle
			} });
			await saveProfile(user.id, {
				avatar_mode: "describe",
				body_shape: shape,
				skin_tone: tone,
				face_shape: faceShape,
				eye_shape: eyeShape,
				eye_color: eyeColor,
				hair_style: hairStyle,
				hair_color: hairColor,
				facial_features: facialFeatures.trim() || null,
				avatar_face_photo_path: facePath,
				avatar_glb_path: generated.avatarGlbPath ?? "/models/nivirobe-avatar.glb",
				avatar_head_glb_path: generated.avatarHeadGlbPath ?? null,
				avatar_provider: generated.provider,
				avatar_status: generated.status,
				avatar_style: generated.avatarStyle,
				avatar_skin_hex: faceQuality?.skinHex ?? null,
				avatar_job_id: generated.jobId ?? null,
				onboarded: true,
				...numbers
			});
			await qc.invalidateQueries({ queryKey: ["profile", user.id] });
			toast.success(generated.message);
			navigate({ to: "/try-on" });
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Could not save");
		} finally {
			setBusy(false);
		}
	}
	const faceProviders = [
		{
			id: "auto",
			label: "Auto (Avaturn → KeenFace → Korean AI)",
			ready: true
		},
		{
			id: "avaturn",
			label: "Avaturn REST",
			ready: Boolean(capabilities?.providers.avaturn)
		},
		{
			id: "keenface",
			label: "KeenFace 3D Head",
			ready: Boolean(capabilities?.providers.keenface)
		},
		{
			id: "mock",
			label: "Korean AI Local / Mock",
			ready: true
		}
	];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "animate-rise",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BackButton, { onBack }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "glass mt-6 rounded-4xl p-5 sm:p-8",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center justify-between gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "font-display text-3xl font-semibold",
						children: "Privacy-First Twin"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: onOpenAvaturn,
						className: "cta inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold text-primary-foreground",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ScanFace, { className: "size-3.5" }), " Open Avaturn 3D Studio"]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground",
					children: "Upload a clear face selfie and enter your measurements—or use Avaturn Studio above. If Avaturn REST is unavailable, DigiTwin falls back to KeenFace and Korean AI Reels mode."
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StyleModeSelector, {
					value: avatarStyle,
					onChange: setAvatarStyle
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-6",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-muted-foreground",
						children: "3D avatar engine"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mt-2 flex flex-wrap gap-2",
						children: faceProviders.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => setProvider(item.id),
							className: `rounded-full px-3.5 py-2 text-xs transition-colors ${provider === item.id ? "cta text-primary-foreground" : "glass text-muted-foreground"}`,
							children: [
								item.label,
								" ",
								!item.ready && "(auto-fallback)"
							]
						}, item.id))
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-7 grid gap-4 sm:grid-cols-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "glass relative rounded-3xl p-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs font-medium",
								children: "Front face photo (optional)"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-0.5 text-[11px] text-muted-foreground",
								children: "Good lighting, neutral expression"
							}),
							frontPreview ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "relative mt-3 aspect-square max-h-40 overflow-hidden rounded-2xl bg-secondary",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
									src: frontPreview,
									alt: "Front face preview",
									className: "size-full object-cover"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => void onPickFace("front", null),
									"aria-label": "Remove front photo",
									className: "absolute right-2 top-2 flex size-7 items-center justify-center rounded-full bg-background/80",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "size-3.5" })
								})]
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "mt-3 flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-border py-8 text-xs text-muted-foreground hover:text-foreground",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Camera, { className: "mb-2 size-5 text-primary" }),
									"Upload front selfie",
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "file",
										accept: "image/*",
										capture: "user",
										className: "hidden",
										onChange: (e) => void onPickFace("front", e.target.files?.[0] ?? null)
									})
								]
							}),
							faceQuality && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "mt-2.5 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "inline-flex items-center gap-1.5 rounded-full border border-border px-2 py-0.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "size-3 rounded-full border border-border",
										style: { background: faceQuality.skinHex }
									}), "Detected skin tone"]
								}), (faceQuality.lowLightWarning || faceQuality.lowResWarning) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "inline-flex items-center gap-1 text-amber-600 dark:text-amber-400",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "size-3" }),
										faceQuality.lowLightWarning ? "Low light" : "Low resolution",
										" — Korean AI mode recommended"
									]
								})]
							})
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "glass relative rounded-3xl p-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs font-medium",
								children: "Side profile (optional)"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-0.5 text-[11px] text-muted-foreground",
								children: "Improves Avaturn & KeenFace 3D depth"
							}),
							sidePreview ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "relative mt-3 aspect-square max-h-40 overflow-hidden rounded-2xl bg-secondary",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
									src: sidePreview,
									alt: "Side profile preview",
									className: "size-full object-cover"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => void onPickFace("left", null),
									"aria-label": "Remove side photo",
									className: "absolute right-2 top-2 flex size-7 items-center justify-center rounded-full bg-background/80",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "size-3.5" })
								})]
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "mt-3 flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-border py-8 text-xs text-muted-foreground hover:text-foreground",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Upload, { className: "mb-2 size-5 text-primary" }),
									"Upload side angle",
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "file",
										accept: "image/*",
										className: "hidden",
										onChange: (e) => void onPickFace("left", e.target.files?.[0] ?? null)
									})
								]
							})
						]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mt-8 grid gap-4 sm:grid-cols-2",
					children: measureFields.map((f) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "block",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-xs text-muted-foreground",
							children: f.label
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							inputMode: "decimal",
							placeholder: f.ph,
							value: values[f.key] ?? "",
							onChange: (e) => setValues((v) => ({
								...v,
								[f.key]: e.target.value
							})),
							className: "glass mt-1.5 w-full rounded-2xl px-4 py-3 text-sm outline-none placeholder:text-muted-foreground focus:ring-2 focus:ring-ring"
						})]
					}, f.key))
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-8 text-xs text-muted-foreground",
					children: "Body shape"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mt-2 flex flex-wrap gap-2",
					children: shapes.map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						onClick: () => setShape(s),
						className: `rounded-full px-4 py-2 text-sm transition-colors ${shape === s ? "cta text-primary-foreground" : "glass text-muted-foreground hover:text-foreground"}`,
						children: s
					}, s))
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-8 border-t border-border pt-7",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "font-display text-xl font-semibold",
							children: "Face and hair"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-1 text-xs text-muted-foreground",
							children: "Preserved in both Realistic and Korean AI modes."
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChoiceGroup, {
							label: "Face shape",
							values: faceShapes,
							selected: faceShape,
							onSelect: setFaceShape
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChoiceGroup, {
							label: "Eye shape",
							values: eyeShapes,
							selected: eyeShape,
							onSelect: setEyeShape
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChoiceGroup, {
							label: "Eye color",
							values: eyeColors,
							selected: eyeColor,
							onSelect: setEyeColor
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChoiceGroup, {
							label: "Hair style",
							values: hairStyles,
							selected: hairStyle,
							onSelect: setHairStyle
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChoiceGroup, {
							label: "Hair color",
							values: hairColors,
							selected: hairColor,
							onSelect: setHairColor
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "mt-6 block",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-xs text-muted-foreground",
								children: "Distinctive facial details"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
								value: facialFeatures,
								onChange: (event) => setFacialFeatures(event.target.value),
								maxLength: 180,
								rows: 3,
								placeholder: "For example: soft jawline, full brows, small nose, beauty mark near left cheek",
								className: "mt-2 w-full resize-none rounded-2xl border border-border bg-background/70 px-4 py-3 text-sm outline-none placeholder:text-muted-foreground focus:ring-2 focus:ring-ring"
							})]
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-6 text-xs text-muted-foreground",
					children: "Skin tone"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mt-2 flex flex-wrap gap-2",
					children: skinTones.map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						onClick: () => setTone(s),
						className: `rounded-full px-4 py-2 text-sm transition-colors ${tone === s ? "cta text-primary-foreground" : "glass text-muted-foreground hover:text-foreground"}`,
						children: s
					}, s))
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					onClick: generate,
					disabled: busy,
					className: "cta mt-8 inline-flex items-center gap-2 rounded-full px-6 py-3.5 text-sm font-semibold text-primary-foreground shadow-[var(--shadow-glow)] transition-transform hover:-translate-y-0.5 disabled:opacity-60",
					children: [
						busy ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "size-4 animate-spin" }) : null,
						busy ? "Building 3D twin…" : "Generate my 3D twin",
						" ",
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "size-4" })
					]
				})
			]
		})]
	});
}
function ChoiceGroup({ label, values, selected, onSelect }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "mt-5",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "text-xs text-muted-foreground",
			children: label
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "mt-2 flex flex-wrap gap-2",
			children: values.map((value) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				onClick: () => onSelect(value),
				className: `rounded-full px-3.5 py-2 text-xs transition-colors ${selected === value ? "cta text-primary-foreground" : "border border-border bg-background/60 text-muted-foreground hover:text-foreground"}`,
				children: value
			}, value))
		})]
	});
}
export { AvatarSetup as component };
