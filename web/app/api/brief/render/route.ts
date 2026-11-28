// POST /api/brief/render: turn a buyer's idea (plus their uploaded images) into a reference image,
// or refine the previous one. Contract for the frontend: web/lib/shared/BRIEF-RENDER.md
import { NextResponse, type NextRequest } from "next/server";
import { getTracking, logEvent } from "@/lib/server/tracking";
import { buildBriefPrompt, buildRefinePrompt, generateImage, type InlineImage } from "@/lib/server/gemini";
import { countToday, loadImage, MAX_UPLOADS_PER_BRIEF, ownsPath, saveImage } from "@/lib/server/brief-images";

export const maxDuration = 60; // image generation takes 5 to 30 s

const DAILY_LIMIT = 20; // renders per visitor per 24 h: keeps the bill predictable
const STATUS: Record<string, number> = {
  invalid_input: 400, photo_invalid: 400, rate_limited: 429,
  blocked: 422, no_image: 502, upstream: 502, timeout: 504, not_configured: 503, server: 500,
};

function fail(error: string) {
  return NextResponse.json({ ok: false, error }, { status: STATUS[error] ?? 400 });
}

function str(v: unknown, max: number) {
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

export async function POST(request: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return fail("invalid_input");
  }
  if (body.website) return NextResponse.json({ ok: true }); // honeypot

  const description = str(body.description, 1500);
  const refine = str(body.refine, 500);
  const previousPath = str(body.previousPath, 200);
  const isRefine = Boolean(refine && previousPath);
  if (!isRefine && description.length < 10) return fail("invalid_input");

  const { ref, anonId } = await getTracking();
  const visitor = anonId ?? "anonymous";
  if ((await countToday("brief_render", visitor)) >= DAILY_LIMIT) return fail("rate_limited");

  const images: InlineImage[] = [];
  let prompt: string;
  if (isRefine) {
    if (!ownsPath(previousPath, "renders", visitor)) return fail("invalid_input");
    const prev = await loadImage(previousPath);
    if (!prev) return fail("invalid_input");
    images.push(prev);
    prompt = buildRefinePrompt(refine);
  } else {
    // The buyer's own uploads (from /api/brief/upload), sent to Gemini as references.
    const paths = Array.isArray(body.imagePaths) ? body.imagePaths.map((p) => str(p, 200)).filter(Boolean) : [];
    if (paths.length > MAX_UPLOADS_PER_BRIEF || paths.some((p) => !ownsPath(p, "uploads", visitor))) return fail("photo_invalid");
    for (const p of paths) {
      const img = await loadImage(p);
      if (!img) return fail("photo_invalid");
      images.push(img);
    }
    prompt = buildBriefPrompt({
      description,
      medium: str(body.medium, 80),
      mood: str(body.mood, 80),
      colours: str(body.colours, 120),
      format: str(body.format, 80),
      imageNotes: str(body.imageNotes, 500),
    });
  }

  const result = await generateImage(prompt, images);
  await logEvent({
    name: "brief_render",
    anon_id: visitor,
    side: "buyer",
    ref,
    properties: {
      mode: isRefine ? "refine" : "new",
      images: isRefine ? 0 : images.length,
      ok: result.ok,
      error: result.ok ? null : result.error,
    },
  });
  if (!result.ok) {
    if (result.error !== "blocked") console.error("brief render failed", result.error, result.detail);
    return fail(result.error);
  }

  try {
    const saved = await saveImage("renders", visitor, result.image);
    return NextResponse.json({ ok: true, ...saved }, { status: 201 });
  } catch (e) {
    console.error("brief render upload failed", e);
    return fail("server");
  }
}
