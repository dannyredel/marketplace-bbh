// POST /api/brief/upload: a buyer adds one of their own images to a brief (a photo of the subject,
// a style they like, the room it's for…). Contract: web/lib/shared/BRIEF-RENDER.md
import { NextResponse, type NextRequest } from "next/server";
import { getTracking, logEvent } from "@/lib/server/tracking";
import { countToday, parseDataUrl, saveImage } from "@/lib/server/brief-images";

const DAILY_LIMIT = 40; // uploads per visitor per 24 h

export async function POST(request: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_input" }, { status: 400 });
  }
  if (body.website) return NextResponse.json({ ok: true }); // honeypot

  const image = typeof body.image === "string" ? parseDataUrl(body.image) : null;
  if (!image) return NextResponse.json({ ok: false, error: "photo_invalid" }, { status: 400 });

  const { ref, anonId } = await getTracking();
  const visitor = anonId ?? "anonymous";
  if ((await countToday("brief_upload", visitor)) >= DAILY_LIMIT)
    return NextResponse.json({ ok: false, error: "rate_limited" }, { status: 429 });

  try {
    const saved = await saveImage("uploads", visitor, image);
    await logEvent({ name: "brief_upload", anon_id: visitor, side: "buyer", ref, properties: { type: image.mimeType } });
    return NextResponse.json({ ok: true, ...saved }, { status: 201 });
  } catch (e) {
    console.error("brief upload failed", e);
    return NextResponse.json({ ok: false, error: "server" }, { status: 500 });
  }
}
