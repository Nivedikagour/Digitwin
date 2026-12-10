export type BgRemoverProviderName = "api4ai" | "api4ai-rapidapi" | "removebg" | "photoroom";

export type BgRemovalResult =
  | {
      ok: true;
      provider: BgRemoverProviderName;
      pngBase64: string;
      fallback: false;
    }
  | {
      ok: false;
      provider: BgRemoverProviderName;
      pngBase64: null;
      fallback: true;
      reason: string;
    };

type BgRemoverInput = {
  imageBytes: Uint8Array;
  mimeType: string;
  fileName?: string;
};

interface BgRemoverAdapter {
  readonly name: BgRemoverProviderName;
  removeBackground(input: BgRemoverInput, apiKey: string): Promise<string>;
}

const DEFAULT_API4AI_URL = "https://api4ai.cloud/img-bg-removal/v1/results";
const DEFAULT_RAPIDAPI_URL = "https://background-removal4.p.rapidapi.com/v1/results";
const DEFAULT_REMOVEBG_URL = "https://api.remove.bg/v1.0/removebg";
const DEFAULT_PHOTOROOM_URL = "https://sdk.photoroom.com/v1/segment";

function stripDataUrlPrefix(value: string): string {
  const commaIdx = value.indexOf(",");
  if (value.startsWith("data:") && commaIdx !== -1) {
    return value.slice(commaIdx + 1);
  }
  return value;
}

function toBlobPart(bytes: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return copy.buffer;
}

type Api4AiResponse = {
  results?: Array<{
    status?: { code?: string; message?: string };
    entities?: Array<{ kind?: string; image?: string }>;
  }>;
};

async function callApi4Ai(
  endpoint: string,
  headers: Record<string, string>,
  input: BgRemoverInput,
): Promise<string> {
  const form = new FormData();
  const blob = new Blob([toBlobPart(input.imageBytes)], { type: input.mimeType || "image/jpeg" });
  form.append("image", blob, input.fileName || "garment.jpg");

  const response = await fetch(endpoint, {
    method: "POST",
    headers,
    body: form,
  });

  if (!response.ok) {
    const body = await response.text().catch(() => "");
    throw new Error(`API4AI returned ${response.status}: ${body.slice(0, 200)}`);
  }

  const payload = (await response.json()) as Api4AiResponse;
  const firstResult = payload.results?.[0];
  if (firstResult?.status?.code !== "success") {
    throw new Error(firstResult?.status?.message || "API4AI background removal did not succeed");
  }

  const entity = firstResult.entities?.find(
    (e) => typeof e.image === "string" && e.image.length > 0,
  );
  if (!entity?.image) {
    throw new Error("API4AI response did not contain a foreground image");
  }

  return stripDataUrlPrefix(entity.image);
}

const api4aiAdapter: BgRemoverAdapter = {
  name: "api4ai",
  async removeBackground(input, apiKey) {
    const endpoint = process.env["BG_REMOVER_API_URL"]?.trim() || DEFAULT_API4AI_URL;
    return callApi4Ai(endpoint, { "X-API-KEY": apiKey }, input);
  },
};

const api4aiRapidApiAdapter: BgRemoverAdapter = {
  name: "api4ai-rapidapi",
  async removeBackground(input, apiKey) {
    const endpoint = process.env["BG_REMOVER_API_URL"]?.trim() || DEFAULT_RAPIDAPI_URL;
    const host = new URL(endpoint).host;
    return callApi4Ai(
      endpoint,
      {
        "X-RapidAPI-Key": apiKey,
        "X-RapidAPI-Host": host,
      },
      input,
    );
  },
};

const removeBgAdapter: BgRemoverAdapter = {
  name: "removebg",
  async removeBackground(input, apiKey) {
    const endpoint = process.env["BG_REMOVER_API_URL"]?.trim() || DEFAULT_REMOVEBG_URL;
    const form = new FormData();
    form.append(
      "image_file",
      new Blob([toBlobPart(input.imageBytes)], { type: input.mimeType }),
      input.fileName || "garment.jpg",
    );
    form.append("size", "auto");
    form.append("format", "png");

    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "X-Api-Key": apiKey },
      body: form,
    });

    if (!response.ok) {
      const body = await response.text().catch(() => "");
      throw new Error(`Remove.bg returned ${response.status}: ${body.slice(0, 200)}`);
    }

    const buffer = await response.arrayBuffer();
    return Buffer.from(buffer).toString("base64");
  },
};

const photoroomAdapter: BgRemoverAdapter = {
  name: "photoroom",
  async removeBackground(input, apiKey) {
    const endpoint = process.env["BG_REMOVER_API_URL"]?.trim() || DEFAULT_PHOTOROOM_URL;
    const form = new FormData();
    form.append(
      "image_file",
      new Blob([toBlobPart(input.imageBytes)], { type: input.mimeType }),
      input.fileName || "garment.jpg",
    );

    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "x-api-key": apiKey },
      body: form,
    });

    if (!response.ok) {
      const body = await response.text().catch(() => "");
      throw new Error(`Photoroom returned ${response.status}: ${body.slice(0, 200)}`);
    }

    const buffer = await response.arrayBuffer();
    return Buffer.from(buffer).toString("base64");
  },
};

const ADAPTERS: Record<BgRemoverProviderName, BgRemoverAdapter> = {
  api4ai: api4aiAdapter,
  "api4ai-rapidapi": api4aiRapidApiAdapter,
  removebg: removeBgAdapter,
  photoroom: photoroomAdapter,
};

export function resolveBgRemoverProvider(): BgRemoverProviderName {
  const raw = (process.env["BG_REMOVER_PROVIDER"] || "api4ai").trim().toLowerCase();
  if (raw in ADAPTERS) return raw as BgRemoverProviderName;
  return "api4ai";
}

export function resolveBgRemoverApiKey(): string {
  return process.env["BG_REMOVER_API_KEY"]?.trim() || process.env["API4AI_API_KEY"]?.trim() || "";
}

/**
 * Strips the background from an uploaded garment image and returns a base64-encoded PNG.
 * Falls back gracefully when the API key is missing or the upstream provider errors.
 */
export async function stripGarmentBackground(input: BgRemoverInput): Promise<BgRemovalResult> {
  const provider = resolveBgRemoverProvider();
  const apiKey = resolveBgRemoverApiKey();

  if (!apiKey) {
    return {
      ok: false,
      provider,
      pngBase64: null,
      fallback: true,
      reason: "BG_REMOVER_API_KEY is not configured; using original garment image.",
    };
  }

  try {
    const adapter = ADAPTERS[provider];
    const pngBase64 = await adapter.removeBackground(input, apiKey);
    return {
      ok: true,
      provider,
      pngBase64,
      fallback: false,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown background removal failure";
    console.warn(`[bg-remover:${provider}] Falling back to original image: ${message}`);
    return {
      ok: false,
      provider,
      pngBase64: null,
      fallback: true,
      reason: message,
    };
  }
}
