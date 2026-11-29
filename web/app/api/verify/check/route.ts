// POST /api/verify/check { code } — check the SMS code for the phone this browser asked about (pending cookie).
// On success sets a signed proof cookie that /signup reads; the phone number itself never comes from the client.
import { NextResponse, type NextRequest } from "next/server";
import { getTracking, logEvent } from "@/lib/server/tracking";
import { checkVerification } from "@/lib/server/vonage";
import { readPendingPhone, setPhoneProof } from "@/lib/server/phone-proof";

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => ({}));
  const code = String(body.code ?? "").replace(/\D/g, "");
  const pending = await readPendingPhone();
  if (!pending) return NextResponse.json({ ok: false, error: "expired" }, { status: 400 });

  const ok = await checkVerification(pending.rid, code);
  const { ref, anonId } = await getTracking();
  await logEvent({ name: "phone_verified", anon_id: anonId, ref, properties: { ok, purpose: "signup" } });
  if (!ok) return NextResponse.json({ ok: false, error: "wrong_code" }, { status: 400 });
  await setPhoneProof(pending.phone);
  return NextResponse.json({ ok: true });
}
