// POST /api/voice/transcribe?lang=en|de|…|any — body: raw WAV audio (the page converts recordings to WAV).
// Returns the text so the buyer can check and edit it before sending. Contract: web/lib/shared/VOICE.md
import { NextResponse, type NextRequest } from "next/server";
import { getTracking, logEvent } from "@/lib/server/tracking";
import { countToday } from "@/lib/server/brief-images";
import { LANGUAGES, transcribe, type Language } from "@/lib/server/gradium";

export const maxDuration = 60;

const MAX_BYTES = 4 * 1024 * 1024; // Vercel request limit is 4.5 MB; ~85 s of 24 kHz mono WAV
const DAILY_LIMIT = 60; // voice notes per visitor per 24 h
const TYPES = ["audio/wav", "audio/ogg", "audio/opus"];
const STATUS: Record<string, number> = {
  invalid_audio: 400, too_long: 413, rate_limited: 429, empty: 422,
  upstream: 502, timeout: 504, not_configured: 503,
};

function fail(error: string) {
  return NextResponse.json({ ok: false, error }, { status: STATUS[error] ?? 400 });
}

export async function POST(request: NextRequest) {
  const contentType = (request.headers.get("content-type") ?? "").split(";")[0].trim();
  if (!TYPES.includes(contentType)) return fail("invalid_audio");
  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > MAX_BYTES) return fail("too_long");

  const lang = (request.nextUrl.searchParams.get("lang") ?? "any") as Language;
  const language: Language = LANGUAGES.includes(lang) ? lang : "any";

  const { ref, anonId } = await getTracking();
  const visitor = anonId ?? "anonymous";
  if ((await countToday("voice_transcribe", visitor)) >= DAILY_LIMIT) return fail("rate_limited");

  const audio = await request.arrayBuffer();
  if (audio.byteLength < 1000) return fail("invalid_audio");
  if (audio.byteLength > MAX_BYTES) return fail("too_long");

  const result = await transcribe(audio, contentType, language);
  await logEvent({
    name: "voice_transcribe",
    anon_id: visitor,
    side: "buyer",
    ref,
    properties: {
      bytes: audio.byteLength,
      language,
      where: request.nextUrl.searchParams.get("where") ?? null,
      ok: result.ok,
      error: result.ok ? null : result.error,
    },
  });
  if (!result.ok) {
    if (result.error !== "empty") console.error("transcribe failed", result.error, result.detail);
    return fail(result.error);
  }
  return NextResponse.json({ ok: true, text: result.text });
}
