// Gemini image generation (Nano Banana / Gemini Flash Image) for buyer briefs.
// Plain fetch to the REST API: one endpoint, no SDK version to track. Server only: the key never reaches the browser.
// Docs: https://ai.google.dev/gemini-api/docs/image-generation

const API = "https://generativelanguage.googleapis.com/v1beta/models";
// Override with GEMINI_IMAGE_MODEL (pick the newest Flash Image model in AI Studio).
const DEFAULT_MODEL = "gemini-3.1-flash-image-preview";

export type InlineImage = { mimeType: string; data: string }; // base64, no data: prefix

export type RenderResult =
  | { ok: true; image: InlineImage; note: string | null }
  | { ok: false; error: "not_configured" | "blocked" | "no_image" | "upstream" | "timeout"; detail?: string };

type Part = { text?: string; inlineData?: InlineImage };

/** Ask Gemini for one image. `images` are sent before the text: a buyer's photo and/or the previous render to edit. */
export async function generateImage(prompt: string, images: InlineImage[] = []): Promise<RenderResult> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return { ok: false, error: "not_configured" };
  const model = process.env.GEMINI_IMAGE_MODEL || DEFAULT_MODEL;

  const parts: Part[] = [...images.map((inlineData) => ({ inlineData })), { text: prompt }];
  let res: Response;
  try {
    res = await fetch(`${API}/${model}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        contents: [{ role: "user", parts }],
        generationConfig: { responseModalities: ["TEXT", "IMAGE"] },
      }),
      signal: AbortSignal.timeout(55_000),
    });
  } catch (e) {
    const timeout = e instanceof Error && e.name === "TimeoutError";
    return { ok: false, error: timeout ? "timeout" : "upstream", detail: String(e) };
  }

  const body = await res.json().catch(() => null);
  if (!res.ok) return { ok: false, error: "upstream", detail: `${res.status} ${JSON.stringify(body?.error ?? body)}` };
  if (body?.promptFeedback?.blockReason) return { ok: false, error: "blocked", detail: body.promptFeedback.blockReason };

  const candidate = body?.candidates?.[0];
  const outParts: Part[] = candidate?.content?.parts ?? [];
  const image = outParts.find((p) => p.inlineData?.data)?.inlineData;
  if (!image) {
    const reason = candidate?.finishReason;
    return { ok: false, error: reason === "SAFETY" || reason === "PROHIBITED_CONTENT" ? "blocked" : "no_image", detail: reason };
  }
  const note = outParts.map((p) => p.text).filter(Boolean).join(" ").trim() || null;
  return { ok: true, image, note };
}

export type BriefFields = {
  description: string;
  medium?: string;
  mood?: string;
  colours?: string;
  format?: string;
  imageNotes?: string; // what the buyer wants taken from their uploaded images
};

/** Turns the brief form into a clear prompt, so buyers don't need to know how to prompt an AI. */
export function buildBriefPrompt(f: BriefFields): string {
  const lines = [
    "Create a reference visual for a commissioned artwork that a buyer will send to an independent artist.",
    `The buyer's idea: ${f.description}`,
    f.medium && `Medium / technique: ${f.medium}.`,
    f.mood && `Mood: ${f.mood}.`,
    f.colours && `Colours: ${f.colours}.`,
    f.format && `Format: ${f.format}.`,
    f.imageNotes && `About the attached images: ${f.imageNotes}`,
    "Show the artwork itself, straight on, filling the frame, on a plain neutral background. No text, no logos, no signature, no watermark.",
    "Any attached images are the buyer's own references (for example the subject, a style they like, colours, or the room it is for). Follow the buyer's notes about them; otherwise use them as references for subject and style.",
  ];
  return lines.filter(Boolean).join("\n");
}

export function buildRefinePrompt(instruction: string): string {
  return [
    "Edit the attached image (a reference visual for a commissioned artwork) as follows:",
    instruction,
    "Keep everything else the same. No text, no logos, no signature, no watermark.",
  ].join("\n");
}

// ---------------------------------------------------------------- text (JSON) for the assistant and matching
// Override with GEMINI_TEXT_MODEL; "gemini-flash-latest" always points at the current Flash model.
const DEFAULT_TEXT_MODEL = "gemini-flash-latest";

export type JsonResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: "not_configured" | "blocked" | "upstream" | "timeout" | "bad_json"; detail?: string };

/** One Gemini call that must return JSON. `system` sets the rules; `turns` is the conversation (user/model). */
export async function generateJson<T>(
  system: string,
  turns: { role: "user" | "model"; text: string }[],
  opts: { temperature?: number; timeoutMs?: number } = {},
): Promise<JsonResult<T>> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return { ok: false, error: "not_configured" };
  const model = process.env.GEMINI_TEXT_MODEL || DEFAULT_TEXT_MODEL;

  let res: Response;
  try {
    res = await fetch(`${API}/${model}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: turns.map((t) => ({ role: t.role, parts: [{ text: t.text }] })),
        generationConfig: { responseMimeType: "application/json", temperature: opts.temperature ?? 0.3 },
      }),
      signal: AbortSignal.timeout(opts.timeoutMs ?? 25_000),
    });
  } catch (e) {
    const timeout = e instanceof Error && e.name === "TimeoutError";
    return { ok: false, error: timeout ? "timeout" : "upstream", detail: String(e) };
  }
  const body = await res.json().catch(() => null);
  if (!res.ok) return { ok: false, error: "upstream", detail: `${res.status} ${JSON.stringify(body?.error ?? body)}` };
  if (body?.promptFeedback?.blockReason) return { ok: false, error: "blocked", detail: body.promptFeedback.blockReason };
  const text: string = (body?.candidates?.[0]?.content?.parts ?? []).map((p: Part) => p.text ?? "").join("");
  try {
    return { ok: true, data: JSON.parse(text.replace(/^```(?:json)?\s*|\s*```$/g, "")) as T };
  } catch {
    return { ok: false, error: "bad_json", detail: text.slice(0, 300) };
  }
}
