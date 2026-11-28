// POST /api/brief/render: turn a buyer's idea into a reference image, or refine the previous one.
// Contract for the frontend: web/lib/shared/BRIEF-RENDER.md
import { NextResponse, type NextRequest } from "next/server";
import { randomUUID } from "node:crypto";
import { createAdminSupabase } from "@/lib/server/supabase";
import { getTracking, logEvent } from "@/lib/server/tracking";
import {
  asksForArtistStyle, buildBriefPrompt, buildRefinePrompt, generateImage, type InlineImage,
} from "@/lib/server/gemini";

export const maxDuration = 60; // image generation takes 5 to 30 s

const BUCKET = "briefs"; // private bucket, server only
const DAILY_LIMIT = 20; // renders per visitor per 24 h: keeps the bill predictable
const MAX_PHOTO_BYTES = 4 * 1024 * 1024;
const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];
const STATUS: Record<string, number> = {
  invalid_input: 400, style_reference: 400, photo_invalid: 400, rate_limited: 429,
  blocked: 422, no_image: 502, upstream: 502, timeout: 504, not_configured: 503, server: 500,
};

function fail(error: string) {
  return NextResponse.json({ ok: false, error }, { status: STATUS[error] ?? 400 });
}

function str(v: unknown, max: number) {
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

/** "data:image/jpeg;base64,...." → { mimeType, data }, or null if not an allowed image. */
function parsePhoto(dataUrl: string): InlineImage | null {
  const m = /^data:(image\/[a-z]+);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  if (!m || !PHOTO_TYPES.includes(m[1])) return null;
  if ((m[2].length * 3) / 4 > MAX_PHOTO_BYTES) return null;
  return { mimeType: m[1], data: m[2] };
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
  if (asksForArtistStyle(`${description} ${refine}`)) return fail("style_reference");

  const { ref, anonId } = await getTracking();
  const visitor = anonId ?? "anonymous";
  const admin = createAdminSupabase();

  // Rate limit: count this visitor's renders in the last 24 h.
  const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
  const { count } = await admin
    .from("events")
    .select("id", { count: "exact", head: true })
    .eq("name", "brief_render")
    .eq("anon_id", visitor)
    .gte("created_at", since);
  if ((count ?? 0) >= DAILY_LIMIT) return fail("rate_limited");

  const images: InlineImage[] = [];
  let prompt: string;
  if (isRefine) {
    // Only this visitor's own renders can be refined.
    if (!previousPath.startsWith(`renders/${visitor}/`)) return fail("invalid_input");
    const { data: prev, error } = await admin.storage.from(BUCKET).download(previousPath);
    if (error || !prev) return fail("invalid_input");
    images.push({ mimeType: prev.type || "image/png", data: Buffer.from(await prev.arrayBuffer()).toString("base64") });
    prompt = buildRefinePrompt(refine);
  } else {
    const photo = str(body.photo, MAX_PHOTO_BYTES * 2);
    if (photo) {
      const parsed = parsePhoto(photo);
      if (!parsed) return fail("photo_invalid");
      images.push(parsed);
    }
    prompt = buildBriefPrompt({
      description,
      medium: str(body.medium, 80),
      mood: str(body.mood, 80),
      colours: str(body.colours, 120),
      format: str(body.format, 80),
    });
  }

  const result = await generateImage(prompt, images);
  await logEvent({
    name: "brief_render",
    anon_id: visitor,
    side: "buyer",
    ref,
    properties: { mode: isRefine ? "refine" : "new", with_photo: !isRefine && images.length > 0, ok: result.ok, error: result.ok ? null : result.error },
  });
  if (!result.ok) {
    if (result.error !== "blocked") console.error("brief render failed", result.error, result.detail);
    return fail(result.error);
  }

  const ext = result.image.mimeType === "image/jpeg" ? "jpg" : "png";
  const path = `renders/${visitor}/${randomUUID()}.${ext}`;
  const { error: upErr } = await admin.storage
    .from(BUCKET)
    .upload(path, Buffer.from(result.image.data, "base64"), { contentType: result.image.mimeType });
  if (upErr) {
    console.error("brief render upload failed", upErr.message);
    return fail("server");
  }
  const { data: signed } = await admin.storage.from(BUCKET).createSignedUrl(path, 60 * 60);
  return NextResponse.json({ ok: true, path, url: signed?.signedUrl ?? null }, { status: 201 });
}
