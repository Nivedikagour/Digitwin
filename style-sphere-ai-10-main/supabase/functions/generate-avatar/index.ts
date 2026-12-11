// Supabase Edge Function (Deno runtime)
// Uses Supabase Secrets: AVATAR_SDK_CLIENT_ID and AVATAR_SDK_CLIENT_SECRET
// (plus Supabase's built-in SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY)

import { createClient } from "jsr:@supabase/supabase-js@2";

const AVATAR_SDK_BASE = "https://api.avatarsdk.com";

const corsHeaders: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function decodeBase64(raw: string): Uint8Array {
  const commaIdx = raw.indexOf(",");
  const cleaned = raw.startsWith("data:") && commaIdx !== -1 ? raw.slice(commaIdx + 1) : raw;
  const binary = atob(cleaned.trim());
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function isValidGlbBytes(bytes: Uint8Array): boolean {
  if (bytes.byteLength < 64) return false;
  // Standard glTF binary magic header: "glTF"
  return bytes[0] === 0x67 && bytes[1] === 0x6c && bytes[2] === 0x54 && bytes[3] === 0x46;
}

async function getAvatarSdkAccessToken(): Promise<string> {
  const directToken = (
    Deno.env.get("AVATAR_SDK_API_KEY") ??
    Deno.env.get("AVATAR_SDK_TOKEN") ??
    ""
  ).trim();
  if (directToken) return directToken;

  const clientId = (
    Deno.env.get("AVATAR_SDK_CLIENT_ID") ??
    Deno.env.get("AVATARSDK_CLIENT_ID") ??
    ""
  ).trim();
  const clientSecret = (
    Deno.env.get("AVATAR_SDK_CLIENT_SECRET") ??
    Deno.env.get("AVATARSDK_CLIENT_SECRET") ??
    ""
  ).trim();

  if (!clientId || !clientSecret) {
    throw new Error("Missing AVATAR_SDK_CLIENT_ID or AVATAR_SDK_CLIENT_SECRET in Supabase secrets");
  }

  const basic = btoa(`${clientId}:${clientSecret}`);
  const tokenRes = await fetch(`${AVATAR_SDK_BASE}/o/token/`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${basic}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({ grant_type: "client_credentials" }),
  });

  if (!tokenRes.ok) {
    const errText = await tokenRes.text().catch(() => "");
    throw new Error(`Token request failed (${tokenRes.status}): ${errText.slice(0, 160)}`);
  }

  const data = (await tokenRes.json()) as { access_token?: string };
  if (!data.access_token) {
    throw new Error("Token response did not contain access_token");
  }
  return data.access_token;
}

type AvatarSdkRecord = {
  code?: string;
  id?: string;
  status?: string;
};

type AvatarSdkExport = {
  code?: string;
  id?: string;
  files?: Array<{
    file?: string;
    url?: string;
  }>;
};

async function fetchGlbBytes(avatarId: string, token: string): Promise<Uint8Array> {
  const modelRes = await fetch(`${AVATAR_SDK_BASE}/avatars/${encodeURIComponent(avatarId)}/model`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (modelRes.ok) {
    const directBytes = new Uint8Array(await modelRes.arrayBuffer());
    if (isValidGlbBytes(directBytes)) return directBytes;
  }

  const exportsRes = await fetch(
    `${AVATAR_SDK_BASE}/avatars/${encodeURIComponent(avatarId)}/exports/`,
    {
      headers: { Authorization: `Bearer ${token}` },
    },
  );
  if (exportsRes.ok) {
    const exportsList = (await exportsRes.json().catch(() => [])) as AvatarSdkExport[];
    for (const exp of Array.isArray(exportsList) ? exportsList : []) {
      const expId = exp.code ?? exp.id;
      const fileUrl =
        exp.files?.find((f) => (f.url || f.file || "").toLowerCase().includes(".glb"))?.url ??
        exp.files?.find((f) => (f.url || f.file || "").toLowerCase().includes(".glb"))?.file ??
        (expId
          ? `${AVATAR_SDK_BASE}/avatars/${encodeURIComponent(avatarId)}/exports/${encodeURIComponent(expId)}/files/avatar/file/`
          : null);
      if (fileUrl) {
        const dl = await fetch(fileUrl, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (dl.ok) {
          const bytes = new Uint8Array(await dl.arrayBuffer());
          if (isValidGlbBytes(bytes)) return bytes;
        }
      }
    }
  }

  throw new Error("Model download failed or returned an invalid GLB");
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (req.method !== "POST") {
    return jsonResponse({ ok: false, error: "Method not allowed" }, 405);
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
    const authHeader = req.headers.get("Authorization") ?? "";

    if (!supabaseUrl || !supabaseAnonKey) {
      return jsonResponse({ ok: false, error: "Supabase environment variables missing" }, 500);
    }
    if (!authHeader.startsWith("Bearer ")) {
      return jsonResponse({ ok: false, error: "Missing Authorization header" }, 401);
    }

    const userClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const { data: userData, error: userError } = await userClient.auth.getUser();
    if (userError || !userData?.user) {
      return jsonResponse({ ok: false, error: "Unauthorized" }, 401);
    }
    const userId = userData.user.id;

    let photoBytes: Uint8Array | null = null;
    let mimeType = "image/jpeg";
    let gender: string | null = null;
    let avatarStyle: "realistic" | "stylized" = "realistic";

    const contentType = req.headers.get("content-type") ?? "";
    if (contentType.includes("multipart/form-data")) {
      const incoming = await req.formData();
      const file = incoming.get("photo");
      if (file instanceof File) {
        photoBytes = new Uint8Array(await file.arrayBuffer());
        mimeType = file.type || "image/jpeg";
      }
      const g = incoming.get("gender");
      if (typeof g === "string" && g.trim()) gender = g.trim();
      if (incoming.get("avatarStyle") === "stylized") avatarStyle = "stylized";
    } else {
      const payload = (await req.json().catch(() => ({}))) as {
        imageBase64?: string;
        mimeType?: string;
        gender?: string | null;
        avatarStyle?: "realistic" | "stylized";
        facePhotos?: Array<{ base64?: string; mimeType?: string; angle?: string }>;
      };

      const rawBase64 =
        payload.imageBase64 ??
        payload.facePhotos?.find((p) => p.angle === "front")?.base64 ??
        payload.facePhotos?.[0]?.base64;

      if (rawBase64) {
        photoBytes = decodeBase64(rawBase64);
      }
      mimeType =
        payload.mimeType ??
        payload.facePhotos?.find((p) => p.angle === "front")?.mimeType ??
        payload.facePhotos?.[0]?.mimeType ??
        "image/jpeg";
      gender = payload.gender ?? null;
      if (payload.avatarStyle === "stylized") avatarStyle = "stylized";
    }

    if (!photoBytes || photoBytes.byteLength < 1024) {
      return jsonResponse({ ok: false, error: "A valid front selfie photo is required" }, 400);
    }

    const token = await getAvatarSdkAccessToken();
    const ext = mimeType.includes("png") ? "png" : "jpg";
    const form = new FormData();
    form.append("name", `digitwin-${userId.slice(0, 8)}`);
    if (gender) {
      const lower = gender.toLowerCase();
      form.append(
        "pipeline_subtype",
        lower.includes("male") && !lower.includes("female") ? "male" : "female",
      );
    }
    form.append(
      "photo",
      new Blob([photoBytes.slice().buffer], { type: mimeType }),
      `selfie.${ext}`,
    );

    const createRes = await fetch(`${AVATAR_SDK_BASE}/avatars/`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: form,
    });
    if (!createRes.ok) {
      const errBody = await createRes.text().catch(() => "");
      return jsonResponse(
        {
          ok: false,
          error: `Avatar creation failed (${createRes.status}): ${errBody.slice(0, 160)}`,
        },
        502,
      );
    }

    const created = (await createRes.json()) as AvatarSdkRecord;
    const avatarId = created.code ?? created.id;
    if (!avatarId) {
      return jsonResponse({ ok: false, error: "No avatar ID returned" }, 502);
    }

    let status = (created.status ?? "").toLowerCase();
    for (let attempt = 0; attempt < 20; attempt += 1) {
      if (status === "completed" || status === "processed" || status === "ready") break;
      if (status === "failed" || status === "error") {
        return jsonResponse({ ok: false, error: "3D twin processing failed" }, 502);
      }
      await sleep(2000);
      const pollRes = await fetch(`${AVATAR_SDK_BASE}/avatars/${encodeURIComponent(avatarId)}/`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (pollRes.ok) {
        const polled = (await pollRes.json()) as AvatarSdkRecord;
        status = (polled.status ?? "").toLowerCase();
      }
    }

    if (status !== "completed" && status !== "processed" && status !== "ready") {
      return jsonResponse({ ok: false, error: "3D twin generation timed out" }, 504);
    }

    const glbBytes = await fetchGlbBytes(avatarId, token);

    const storageClient = supabaseServiceKey
      ? createClient(supabaseUrl, supabaseServiceKey, {
          auth: { persistSession: false, autoRefreshToken: false },
        })
      : userClient;

    const glbPath = `${userId}/avatars/body-${crypto.randomUUID()}.glb`;
    const { error: uploadError } = await storageClient.storage
      .from("wardrobe")
      .upload(glbPath, glbBytes, {
        contentType: "model/gltf-binary",
        upsert: false,
      });

    if (uploadError) {
      return jsonResponse(
        { ok: false, error: `Failed to store 3D model: ${uploadError.message}` },
        500,
      );
    }

    return jsonResponse({
      ok: true,
      status: "ready",
      avatarStyle,
      avatarGlbPath: glbPath,
      jobId: avatarId,
      message: "Your 3D twin is ready!",
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unexpected error generating 3D twin";
    return jsonResponse({ ok: false, error: message }, 500);
  }
});
