// POST /api/verify/start { phone: "+491512345678" } — send a one-time code by SMS (Vonage Verify).
// Used by the sign-up phone step. 503 when Vonage isn't configured (the page then lets people continue without).
import { NextResponse, type NextRequest } from "next/server";
import { getTracking, logEvent } from "@/lib/server/tracking";
import { countToday } from "@/lib/server/brief-images";
import { isVonageConfigured, normalisePhone, startVerification } from "@/lib/server/vonage";
import { setPendingPhone } from "@/lib/server/phone-proof";

const DAILY_LIMIT = 6; // codes per visitor per 24 h: SMS costs money and can be abused (toll fraud)

export async function POST(request: NextRequest) {
  if (!isVonageConfigured()) return NextResponse.json({ ok: false, error: "not_configured" }, { status: 503 });
  const body = await request.json().catch(() => ({}));
  const phone = normalisePhone(String(body.phone ?? ""));
  if (!phone) return NextResponse.json({ ok: false, error: "invalid_phone" }, { status: 400 });

  const { ref, anonId } = await getTracking();
  const visitor = anonId ?? "anonymous";
  if ((await countToday("phone_code_sent", visitor)) >= DAILY_LIMIT)
    return NextResponse.json({ ok: false, error: "rate_limited" }, { status: 429 });

  const res = await startVerification(phone);
  await logEvent({ name: "phone_code_sent", anon_id: visitor, ref, properties: { ok: res.ok, purpose: "signup", country: phone.slice(0, 2) } });
  if (!res.ok) return NextResponse.json(res, { status: res.error === "invalid_phone" ? 400 : res.error === "in_progress" ? 409 : 502 });
  await setPendingPhone(res.requestId, phone);
  return NextResponse.json({ ok: true, requestId: res.requestId });
}
