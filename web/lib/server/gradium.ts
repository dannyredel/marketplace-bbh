// Gradium speech-to-text (one-shot POST). Server only: the key never reaches the browser.
// Docs: https://docs.gradium.ai/api-reference/endpoint/stt-post.md
// Body = raw audio; format from Content-Type (audio/wav, audio/pcm, audio/ogg). Response = NDJSON lines:
// {"type":"text","text":"…"} · {"type":"end_text",…} · {"type":"error","message":"…"}

const ENDPOINT = "https://api.gradium.ai/api/speech/asr";
export const LANGUAGES = ["en", "de", "fr", "es", "pt", "any"] as const;
export type Language = (typeof LANGUAGES)[number];

export type TranscribeResult =
  | { ok: true; text: string }
  | { ok: false; error: "not_configured" | "upstream" | "timeout" | "empty"; detail?: string };

export async function transcribe(audio: ArrayBuffer, contentType: string, language: Language): Promise<TranscribeResult> {
  const key = process.env.GRADIUM_API_KEY;
  if (!key) return { ok: false, error: "not_configured" };

  const url = `${ENDPOINT}?json_config=${encodeURIComponent(JSON.stringify({ language }))}`;
  let res: Response;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: { "x-api-key": key, "Content-Type": contentType },
      body: audio,
      signal: AbortSignal.timeout(50_000),
    });
  } catch (e) {
    const timeout = e instanceof Error && e.name === "TimeoutError";
    return { ok: false, error: timeout ? "timeout" : "upstream", detail: String(e) };
  }
  const body = await res.text();
  if (!res.ok) return { ok: false, error: "upstream", detail: `${res.status} ${body.slice(0, 300)}` };

  const parts: string[] = [];
  for (const line of body.split("\n")) {
    if (!line.trim()) continue;
    let msg: { type?: string; text?: string; message?: string };
    try {
      msg = JSON.parse(line);
    } catch {
      continue;
    }
    if (msg.type === "text" && msg.text) parts.push(msg.text.trim());
    if (msg.type === "error") return { ok: false, error: "upstream", detail: msg.message };
  }
  const text = parts.join(" ").replace(/\s+/g, " ").trim();
  return text ? { ok: true, text } : { ok: false, error: "empty" };
}
