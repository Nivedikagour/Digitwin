import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Video,
  Ruler,
  ArrowRight,
  ArrowLeft,
  Check,
  ShieldCheck,
  Upload,
  Sparkles,
  Camera,
  Loader2,
  X,
  Wand2,
  AlertTriangle,
  ScanFace,
} from "lucide-react";
import { toast } from "sonner";
import { Aurora } from "@/components/Aurora";
import { AvaturnCreatorModal } from "@/components/AvaturnCreator";
import { useAuth } from "@/hooks/useAuth";
import { saveProfile, uploadToWardrobe } from "@/lib/wardrobe.api";
import {
  generatePrivacyAvatar,
  generateVideoAvatar,
  getAvatarProviderStatus,
} from "@/lib/avatar.functions";
import { fileToBase64 } from "@/lib/image-cutout";
import { analyzeFacePhoto, type FaceQualityReport } from "@/lib/face-analysis";
import { extractVideoFrames } from "@/lib/video-frames";
import type { AvatarProviderId, AvatarStyleMode } from "@/server/avatar/types";

export const Route = createFileRoute("/_authenticated/avatar-setup")({
  head: () => ({
    meta: [
      { title: "Build Your 3D Twin — DigiTwin" },
      {
        name: "description",
        content:
          "Scan with Avaturn 3D Studio, upload a 360° video, or use Privacy Mode (face photo + measurements) to build your 3D twin.",
      },
      { property: "og:title", content: "Build Your 3D Twin — DigiTwin" },
      {
        property: "og:description",
        content:
          "Choose Avaturn 3D Studio, 360° video scan, or Privacy-First face + measurements to generate your 3D twin.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AvatarSetup,
});

type Mode = null | "video" | "describe";
type ProviderChoice = "auto" | AvatarProviderId;

function AvatarSetup() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { user } = useAuth();
  const [mode, setMode] = useState<Mode>(null);
  const [showAvaturn, setShowAvaturn] = useState(false);

  const { data: capabilities } = useQuery({
    queryKey: ["avatar-provider-status"],
    queryFn: () => getAvatarProviderStatus(),
    staleTime: 5 * 60 * 1000,
  });

  const handleAvaturnExport = useCallback(
    async (glbFile: File, meta: { avatarId: string; gender: string }) => {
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
        onboarded: true,
      });
      await qc.invalidateQueries({ queryKey: ["profile", user.id] });
      toast.success("Avaturn 3D twin imported to DigiTwin!");
      setShowAvaturn(false);
      navigate({ to: "/try-on" });
    },
    [user, qc, navigate],
  );

  return (
    <div className="relative min-h-screen">
      <Aurora />
      <div className="mx-auto flex max-w-4xl flex-col px-5 py-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link to="/" className="flex items-center gap-3">
            <span className="cta flex size-9 items-center justify-center rounded-2xl">
              <Sparkles className="size-4 text-primary-foreground" />
            </span>
            <span className="font-display text-lg font-semibold tracking-tight">DigiTwin</span>
          </Link>
          <span className="glass inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs text-muted-foreground">
            <Sparkles className="size-3.5 text-primary" />
            Pipeline: Avaturn SDK → KeenFace → Korean AI
          </span>
        </div>

        {mode === null && (
          <ModeChooser onPick={setMode} onOpenAvaturn={() => setShowAvaturn(true)} />
        )}
        {mode === "video" && <VideoScan onBack={() => setMode(null)} capabilities={capabilities} />}
        {mode === "describe" && (
          <DescribeBody
            onBack={() => setMode(null)}
            capabilities={capabilities}
            onOpenAvaturn={() => setShowAvaturn(true)}
          />
        )}
      </div>

      {showAvaturn && (
        <AvaturnCreatorModal
          onExported={handleAvaturnExport}
          onClose={() => setShowAvaturn(false)}
        />
      )}
    </div>
  );
}

type Capabilities = Awaited<ReturnType<typeof getAvatarProviderStatus>> | undefined;

function StyleModeSelector({
  value,
  onChange,
}: {
  value: AvatarStyleMode;
  onChange: (style: AvatarStyleMode) => void;
}) {
  return (
    <div className="mt-6">
      <p className="text-xs text-muted-foreground">Avatar aesthetic</p>
      <div className="mt-2 grid gap-3 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => onChange("realistic")}
          className={`rounded-3xl border p-4 text-left transition-all ${
            value === "realistic" ? "cta border-transparent text-primary-foreground" : "glass"
          }`}
        >
          <div className="flex items-center gap-2 text-sm font-semibold">
            <Sparkles className="size-4" /> Mode A · Realistic 3D Twin
          </div>
          <p
            className={`mt-1 text-xs leading-relaxed ${
              value === "realistic" ? "text-primary-foreground/85" : "text-muted-foreground"
            }`}
          >
            Avaturn / KeenFace 3D twin with automatic Korean AI fallback if API fails.
          </p>
        </button>

        <button
          type="button"
          onClick={() => onChange("stylized")}
          className={`rounded-3xl border p-4 text-left transition-all ${
            value === "stylized" ? "cta border-transparent text-primary-foreground" : "glass"
          }`}
        >
          <div className="flex items-center gap-2 text-sm font-semibold">
            <Wand2 className="size-4" /> Mode B · Korean AI Reels Style
          </div>
          <p
            className={`mt-1 text-xs leading-relaxed ${
              value === "stylized" ? "text-primary-foreground/85" : "text-muted-foreground"
            }`}
          >
            Soft glowing 3D animation aesthetic retaining your true skin tone, hair & body fit.
          </p>
        </button>
      </div>
    </div>
  );
}

function ModeChooser({
  onPick,
  onOpenAvaturn,
}: {
  onPick: (m: Mode) => void;
  onOpenAvaturn: () => void;
}) {
  const options = [
    {
      id: "describe" as const,
      icon: Ruler,
      title: "Privacy-First (Face + Measurements)",
      body: "Upload a face photo and body measurements — or launch Avaturn Studio. Automatically falls back to KeenFace or Korean AI mode.",
      points: [
        "No full-body photo/video needed",
        "Avaturn → KeenFace → Korean AI cascade",
        "Saves credits when using measurements only",
      ],
    },
    {
      id: "video" as const,
      icon: Video,
      title: "Full 360° Body Video",
      body: "Upload a short 10–15s 360° turn video. Keyframes are extracted automatically in-browser for 3D reconstruction.",
      points: [
        "SAM 3D Body / Avaturn / KeenFace keyframes",
        "Korean AI Reels fallback included",
        "Replace anytime",
      ],
    },
  ];

  return (
    <div className="animate-rise mt-12">
      <span className="glass inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs text-muted-foreground">
        <Check className="size-3.5 text-primary" /> You&apos;re signed in
      </span>
      <h1 className="font-display mt-5 text-4xl font-semibold leading-tight sm:text-5xl">
        How should we build your 3D twin?
      </h1>
      <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted-foreground">
        Your 3D twin powers virtual try-on and fit predictions. Use Avaturn&apos;s live 3D scanner,
        upload a 360° video, or enter your face &amp; measurements.
      </p>

      <div className="glass mt-8 flex flex-col items-start justify-between gap-4 rounded-4xl p-6 sm:flex-row sm:items-center">
        <div className="flex items-start gap-4">
          <span className="cta flex size-12 shrink-0 items-center justify-center rounded-2xl">
            <ScanFace className="size-5 text-primary-foreground" />
          </span>
          <div>
            <h2 className="font-display text-lg font-semibold">
              Avaturn Live 3D Scan &amp; Builder
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Interactive selfie-to-3D `.glb` generator powered by Avaturn SDK — exports directly
              into DigiTwin&apos;s 3D Try-On stage.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenAvaturn}
          className="cta inline-flex shrink-0 items-center gap-2 rounded-full px-5 py-3 text-sm font-semibold text-primary-foreground shadow-[var(--shadow-glow)] transition-transform hover:-translate-y-0.5"
        >
          Launch Avaturn <ArrowRight className="size-4" />
        </button>
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        {options.map((o) => (
          <button
            key={o.id}
            onClick={() => onPick(o.id)}
            className="glass glass-hover hover:glass-hover-on group rounded-4xl p-6 text-left transition-transform hover:-translate-y-1"
          >
            <span className="cta mb-4 flex size-12 items-center justify-center rounded-2xl">
              <o.icon className="size-5 text-primary-foreground" />
            </span>
            <h2 className="font-display text-lg font-semibold">{o.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{o.body}</p>
            <ul className="mt-4 space-y-1.5">
              {o.points.map((p) => (
                <li key={p} className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Check className="size-3.5 text-primary" /> {p}
                </li>
              ))}
            </ul>
            <span className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-primary">
              Continue{" "}
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
            </span>
          </button>
        ))}
      </div>

      <Link
        to="/dashboard"
        className="mt-6 inline-block text-sm text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
      >
        Skip for now
      </Link>
    </div>
  );
}

function BackButton({ onBack }: { onBack: () => void }) {
  return (
    <button
      onClick={onBack}
      className="glass mt-8 inline-flex items-center gap-2 self-start rounded-full px-4 py-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
    >
      <ArrowLeft className="size-4" /> Back to options
    </button>
  );
}

function VideoScan({ onBack, capabilities }: { onBack: () => void; capabilities: Capabilities }) {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { user } = useAuth();
  const [video, setVideo] = useState<File | null>(null);
  const [provider, setProvider] = useState<ProviderChoice>("auto");
  const [avatarStyle, setAvatarStyle] = useState<AvatarStyleMode>("realistic");
  const [busy, setBusy] = useState(false);
  const [statusLabel, setStatusLabel] = useState("");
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
      const generated = await generateVideoAvatar({
        data: {
          videoStoragePath: path,
          extractedFrames,
          provider: provider === "auto" ? undefined : provider,
          avatarStyle,
        },
      });
      await saveProfile(user.id, {
        avatar_mode: "video",
        avatar_video_path: path,
        avatar_glb_path: generated.avatarGlbPath ?? "/models/nivirobe-avatar.glb",
        avatar_head_glb_path: generated.avatarHeadGlbPath ?? null,
        avatar_provider: generated.provider,
        avatar_status: generated.status,
        avatar_style: generated.avatarStyle,
        avatar_job_id: generated.jobId ?? null,
        onboarded: true,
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

  const videoProviders: Array<{ id: ProviderChoice; label: string; ready: boolean }> = [
    { id: "auto", label: "Auto Cascade (Recommended)", ready: true },
    {
      id: "sam3d-body",
      label: "Meta SAM 3D Body",
      ready: Boolean(capabilities?.providers["sam3d-body"]),
    },
    { id: "avaturn", label: "Avaturn REST", ready: Boolean(capabilities?.providers.avaturn) },
    {
      id: "keenface",
      label: "KeenFace Fallback",
      ready: Boolean(capabilities?.providers.keenface),
    },
    { id: "mock", label: "Local Korean AI / Mock", ready: true },
  ];

  return (
    <div className="animate-rise">
      <BackButton onBack={onBack} />
      <div className="glass mt-6 rounded-4xl p-5 sm:p-8">
        <h1 className="font-display text-3xl font-semibold">Upload your 360° body scan</h1>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground">
          Stand 2m from the camera in fitted clothing, then turn slowly for a full rotation. Key
          angles are extracted automatically before 3D reconstruction.
        </p>

        <StyleModeSelector value={avatarStyle} onChange={setAvatarStyle} />

        <div className="mt-6">
          <p className="text-xs text-muted-foreground">3D engine</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {videoProviders.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setProvider(item.id)}
                className={`rounded-full px-3.5 py-2 text-xs transition-colors ${
                  provider === item.id
                    ? "cta text-primary-foreground"
                    : "glass text-muted-foreground"
                }`}
              >
                {item.label} {!item.ready && "(auto-fallback)"}
              </button>
            ))}
          </div>
        </div>

        <label className="glass mt-6 flex cursor-pointer flex-col items-center justify-center rounded-3xl border border-dashed border-glass-border px-6 py-14 text-center transition-transform hover:-translate-y-0.5">
          <span className="cta mb-4 flex size-12 items-center justify-center rounded-2xl">
            <Upload className="size-5 text-primary-foreground" />
          </span>
          <span className="text-sm font-medium">{file ?? "Upload or record a 10–15s video"}</span>
          <span className="mt-1 text-xs text-muted-foreground">MP4 or MOV · up to 200MB</span>
          <input
            type="file"
            accept="video/*"
            className="hidden"
            onChange={(e) => setVideo(e.target.files?.[0] ?? null)}
          />
        </label>

        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          {[
            ["Even lighting", "Avoid backlight and harsh shadows."],
            ["Fitted clothing", "Loose layers hide your real silhouette."],
            ["Full body in frame", "Head to feet, phone at chest height."],
          ].map(([t, b]) => (
            <div key={t} className="glass rounded-3xl p-4">
              <p className="text-sm font-medium">{t}</p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{b}</p>
            </div>
          ))}
        </div>

        <p className="mt-6 flex items-center gap-2 text-xs text-muted-foreground">
          <ShieldCheck className="size-4 text-primary" />
          Your scan is saved securely in your private folder. You can replace or delete it anytime.
        </p>

        <button
          onClick={generate}
          className="cta mt-8 inline-flex items-center gap-2 rounded-full px-6 py-3.5 text-sm font-semibold text-primary-foreground shadow-[var(--shadow-glow)] transition-transform hover:-translate-y-0.5 disabled:opacity-50"
          disabled={!file || busy}
        >
          {busy ? <Loader2 className="size-4 animate-spin" /> : null}
          {busy ? statusLabel || "Building 3D twin…" : "Generate my 3D twin"}{" "}
          <ArrowRight className="size-4" />
        </button>
      </div>
    </div>
  );
}

const shapes = ["Hourglass", "Rectangle", "Pear", "Inverted triangle", "Oval", "Athletic"];
const skinTones = ["Fair", "Light", "Medium", "Olive", "Tan", "Deep"];
const faceShapes = ["Oval", "Round", "Heart", "Square", "Long"];
const eyeShapes = ["Almond", "Round", "Hooded", "Upturned"];
const eyeColors = ["Brown", "Dark brown", "Hazel", "Green", "Blue", "Grey"];
const hairStyles = ["Short", "Wavy", "Curly", "Straight", "Bun", "Braids", "Bald"];
const hairColors = ["Black", "Dark brown", "Brown", "Auburn", "Blonde", "Grey"];

const measureFields = [
  { key: "height_cm", label: "Height (cm)", ph: "175" },
  { key: "weight_kg", label: "Weight (kg)", ph: "68" },
  { key: "chest_cm", label: "Chest (cm)", ph: "94" },
  { key: "waist_cm", label: "Waist (cm)", ph: "78" },
  { key: "hips_cm", label: "Hips (cm)", ph: "98" },
  { key: "shoulder_cm", label: "Shoulders (cm)", ph: "45" },
] as const;

function DescribeBody({
  onBack,
  capabilities,
  onOpenAvaturn,
}: {
  onBack: () => void;
  capabilities: Capabilities;
  onOpenAvaturn: () => void;
}) {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { user } = useAuth();
  const [frontFace, setFrontFace] = useState<File | null>(null);
  const [sideFace, setSideFace] = useState<File | null>(null);
  const [frontPreview, setFrontPreview] = useState<string | null>(null);
  const [sidePreview, setSidePreview] = useState<string | null>(null);
  const [faceQuality, setFaceQuality] = useState<FaceQualityReport | null>(null);
  const [provider, setProvider] = useState<ProviderChoice>("auto");
  const [avatarStyle, setAvatarStyle] = useState<AvatarStyleMode>("realistic");
  const [shape, setShape] = useState(shapes[0]);
  const [tone, setTone] = useState(skinTones[2]);
  const [faceShape, setFaceShape] = useState(faceShapes[0]);
  const [eyeShape, setEyeShape] = useState(eyeShapes[0]);
  const [eyeColor, setEyeColor] = useState(eyeColors[0]);
  const [hairStyle, setHairStyle] = useState(hairStyles[0]);
  const [hairColor, setHairColor] = useState(hairColors[0]);
  const [facialFeatures, setFacialFeatures] = useState("");
  const [busy, setBusy] = useState(false);
  const [values, setValues] = useState<Record<string, string>>({});

  useEffect(() => {
    return () => {
      if (frontPreview) URL.revokeObjectURL(frontPreview);
      if (sidePreview) URL.revokeObjectURL(sidePreview);
    };
  }, [frontPreview, sidePreview]);

  async function onPickFace(angle: "front" | "left", file: File | null) {
    if (angle === "front") {
      if (frontPreview) URL.revokeObjectURL(frontPreview);
      setFrontFace(file);
      setFrontPreview(file ? URL.createObjectURL(file) : null);
      if (file) {
        try {
          const report = await analyzeFacePhoto(file);
          setFaceQuality(report);
        } catch {
          setFaceQuality(null);
        }
      } else {
        setFaceQuality(null);
      }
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
      const numbers = Object.fromEntries(
        measureFields
          .map((f) => [f.key, parseFloat(values[f.key] ?? "")])
          .filter(([, v]) => Number.isFinite(v as number)),
      ) as Record<string, number>;

      let facePath: string | null = null;
      const facePhotos: Array<{
        base64: string;
        mimeType: string;
        angle: "front" | "left" | "right";
      }> = [];
      if (frontFace) {
        facePath = await uploadToWardrobe(user.id, frontFace, "avatar-face");
        facePhotos.push({
          base64: await fileToBase64(frontFace),
          mimeType: frontFace.type || "image/jpeg",
          angle: "front",
        });
      }
      if (sideFace) {
        facePhotos.push({
          base64: await fileToBase64(sideFace),
          mimeType: sideFace.type || "image/jpeg",
          angle: "left",
        });
      }

      const generated = await generatePrivacyAvatar({
        data: {
          facePhotos,
          measurements: numbers,
          bodyShape: shape,
          skinTone: tone,
          skinHex: faceQuality?.skinHex ?? null,
          hairStyle,
          hairColor,
          provider: provider === "auto" ? undefined : provider,
          avatarStyle,
        },
      });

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
        ...numbers,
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

  const faceProviders: Array<{ id: ProviderChoice; label: string; ready: boolean }> = [
    { id: "auto", label: "Auto (Avaturn → KeenFace → Korean AI)", ready: true },
    { id: "avaturn", label: "Avaturn REST", ready: Boolean(capabilities?.providers.avaturn) },
    { id: "keenface", label: "KeenFace 3D Head", ready: Boolean(capabilities?.providers.keenface) },
    { id: "mock", label: "Korean AI Local / Mock", ready: true },
  ];

  return (
    <div className="animate-rise">
      <BackButton onBack={onBack} />
      <div className="glass mt-6 rounded-4xl p-5 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="font-display text-3xl font-semibold">Privacy-First Twin</h1>
          <button
            type="button"
            onClick={onOpenAvaturn}
            className="cta inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold text-primary-foreground"
          >
            <ScanFace className="size-3.5" /> Open Avaturn 3D Studio
          </button>
        </div>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground">
          Upload a clear face selfie and enter your measurements—or use Avaturn Studio above. If
          Avaturn REST is unavailable, DigiTwin falls back to KeenFace and Korean AI Reels mode.
        </p>

        <StyleModeSelector value={avatarStyle} onChange={setAvatarStyle} />

        <div className="mt-6">
          <p className="text-xs text-muted-foreground">3D avatar engine</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {faceProviders.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setProvider(item.id)}
                className={`rounded-full px-3.5 py-2 text-xs transition-colors ${
                  provider === item.id
                    ? "cta text-primary-foreground"
                    : "glass text-muted-foreground"
                }`}
              >
                {item.label} {!item.ready && "(auto-fallback)"}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-7 grid gap-4 sm:grid-cols-2">
          <div className="glass relative rounded-3xl p-4">
            <p className="text-xs font-medium">Front face photo (optional)</p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              Good lighting, neutral expression
            </p>
            {frontPreview ? (
              <div className="relative mt-3 aspect-square max-h-40 overflow-hidden rounded-2xl bg-secondary">
                <img
                  src={frontPreview}
                  alt="Front face preview"
                  className="size-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => void onPickFace("front", null)}
                  aria-label="Remove front photo"
                  className="absolute right-2 top-2 flex size-7 items-center justify-center rounded-full bg-background/80"
                >
                  <X className="size-3.5" />
                </button>
              </div>
            ) : (
              <label className="mt-3 flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-border py-8 text-xs text-muted-foreground hover:text-foreground">
                <Camera className="mb-2 size-5 text-primary" />
                Upload front selfie
                <input
                  type="file"
                  accept="image/*"
                  capture="user"
                  className="hidden"
                  onChange={(e) => void onPickFace("front", e.target.files?.[0] ?? null)}
                />
              </label>
            )}
            {faceQuality && (
              <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-border px-2 py-0.5">
                  <span
                    className="size-3 rounded-full border border-border"
                    style={{ background: faceQuality.skinHex }}
                  />
                  Detected skin tone
                </span>
                {(faceQuality.lowLightWarning || faceQuality.lowResWarning) && (
                  <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400">
                    <AlertTriangle className="size-3" />
                    {faceQuality.lowLightWarning ? "Low light" : "Low resolution"} — Korean AI mode
                    recommended
                  </span>
                )}
              </div>
            )}
          </div>

          <div className="glass relative rounded-3xl p-4">
            <p className="text-xs font-medium">Side profile (optional)</p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              Improves Avaturn &amp; KeenFace 3D depth
            </p>
            {sidePreview ? (
              <div className="relative mt-3 aspect-square max-h-40 overflow-hidden rounded-2xl bg-secondary">
                <img
                  src={sidePreview}
                  alt="Side profile preview"
                  className="size-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => void onPickFace("left", null)}
                  aria-label="Remove side photo"
                  className="absolute right-2 top-2 flex size-7 items-center justify-center rounded-full bg-background/80"
                >
                  <X className="size-3.5" />
                </button>
              </div>
            ) : (
              <label className="mt-3 flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-border py-8 text-xs text-muted-foreground hover:text-foreground">
                <Upload className="mb-2 size-5 text-primary" />
                Upload side angle
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => void onPickFace("left", e.target.files?.[0] ?? null)}
                />
              </label>
            )}
          </div>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {measureFields.map((f) => (
            <label key={f.key} className="block">
              <span className="text-xs text-muted-foreground">{f.label}</span>
              <input
                inputMode="decimal"
                placeholder={f.ph}
                value={values[f.key] ?? ""}
                onChange={(e) => setValues((v) => ({ ...v, [f.key]: e.target.value }))}
                className="glass mt-1.5 w-full rounded-2xl px-4 py-3 text-sm outline-none placeholder:text-muted-foreground focus:ring-2 focus:ring-ring"
              />
            </label>
          ))}
        </div>

        <p className="mt-8 text-xs text-muted-foreground">Body shape</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {shapes.map((s) => (
            <button
              key={s}
              onClick={() => setShape(s)}
              className={`rounded-full px-4 py-2 text-sm transition-colors ${
                shape === s
                  ? "cta text-primary-foreground"
                  : "glass text-muted-foreground hover:text-foreground"
              }`}
            >
              {s}
            </button>
          ))}
        </div>

        <div className="mt-8 border-t border-border pt-7">
          <h2 className="font-display text-xl font-semibold">Face and hair</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Preserved in both Realistic and Korean AI modes.
          </p>
          <ChoiceGroup
            label="Face shape"
            values={faceShapes}
            selected={faceShape}
            onSelect={setFaceShape}
          />
          <ChoiceGroup
            label="Eye shape"
            values={eyeShapes}
            selected={eyeShape}
            onSelect={setEyeShape}
          />
          <ChoiceGroup
            label="Eye color"
            values={eyeColors}
            selected={eyeColor}
            onSelect={setEyeColor}
          />
          <ChoiceGroup
            label="Hair style"
            values={hairStyles}
            selected={hairStyle}
            onSelect={setHairStyle}
          />
          <ChoiceGroup
            label="Hair color"
            values={hairColors}
            selected={hairColor}
            onSelect={setHairColor}
          />
          <label className="mt-6 block">
            <span className="text-xs text-muted-foreground">Distinctive facial details</span>
            <textarea
              value={facialFeatures}
              onChange={(event) => setFacialFeatures(event.target.value)}
              maxLength={180}
              rows={3}
              placeholder="For example: soft jawline, full brows, small nose, beauty mark near left cheek"
              className="mt-2 w-full resize-none rounded-2xl border border-border bg-background/70 px-4 py-3 text-sm outline-none placeholder:text-muted-foreground focus:ring-2 focus:ring-ring"
            />
          </label>
        </div>

        <p className="mt-6 text-xs text-muted-foreground">Skin tone</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {skinTones.map((s) => (
            <button
              key={s}
              onClick={() => setTone(s)}
              className={`rounded-full px-4 py-2 text-sm transition-colors ${
                tone === s
                  ? "cta text-primary-foreground"
                  : "glass text-muted-foreground hover:text-foreground"
              }`}
            >
              {s}
            </button>
          ))}
        </div>

        <button
          onClick={generate}
          disabled={busy}
          className="cta mt-8 inline-flex items-center gap-2 rounded-full px-6 py-3.5 text-sm font-semibold text-primary-foreground shadow-[var(--shadow-glow)] transition-transform hover:-translate-y-0.5 disabled:opacity-60"
        >
          {busy ? <Loader2 className="size-4 animate-spin" /> : null}
          {busy ? "Building 3D twin…" : "Generate my 3D twin"} <ArrowRight className="size-4" />
        </button>
      </div>
    </div>
  );
}

function ChoiceGroup({
  label,
  values,
  selected,
  onSelect,
}: {
  label: string;
  values: string[];
  selected: string;
  onSelect: (value: string) => void;
}) {
  return (
    <div className="mt-5">
      <p className="text-xs text-muted-foreground">{label}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {values.map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => onSelect(value)}
            className={`rounded-full px-3.5 py-2 text-xs transition-colors ${
              selected === value
                ? "cta text-primary-foreground"
                : "border border-border bg-background/60 text-muted-foreground hover:text-foreground"
            }`}
          >
            {value}
          </button>
        ))}
      </div>
    </div>
  );
}
