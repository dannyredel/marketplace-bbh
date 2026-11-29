// POST /api/requests: a buyer asks one maker. Contract for the frontend: see web/lib/shared/REQUESTS.md
import { NextResponse, type NextRequest } from "next/server";
import { createRequest, type RequestSource } from "@/lib/server/requests";
import { getTracking } from "@/lib/server/tracking";
import { getOrigin } from "@/lib/server/origin";
import { getSessionUser } from "@/lib/server/makers";
import { linkBuyerContacts } from "@/lib/server/buyers";

const SOURCES: RequestSource[] = ["suggestion", "search", "profile", "piece"];
const STATUS: Record<string, number> = {
  invalid_email: 400, privacy: 400, invalid_input: 400, maker_unavailable: 404, duplicate: 409, rate_limited: 429, server: 500,
};

export async function POST(request: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_input" }, { status: 400 });
  }
  if (body.website) return NextResponse.json({ ok: true }); // honeypot field: bots fill it, people don't

  const source = SOURCES.includes(body.source as RequestSource) ? (body.source as RequestSource) : "profile";
  const { ref, anonId } = await getTracking();
  const result = await createRequest(
    {
      makerId: String(body.makerId ?? ""),
      pieceId: body.pieceId ? String(body.pieceId) : null,
      briefId: body.briefId ? String(body.briefId) : null,
      source,
      buyerName: String(body.buyerName ?? ""),
      buyerEmail: String(body.buyerEmail ?? ""),
      message: String(body.message ?? ""),
      privacyAccepted: body.privacyAccepted === true,
      ref,
      anonId,
    },
    await getOrigin(),
  );
  // Signed in with the same email? Attach it to their account so it shows under "My requests".
  const sessionUser = await getSessionUser();
  if (sessionUser?.email) await linkBuyerContacts(sessionUser.id, sessionUser.email);
  return NextResponse.json(result, { status: result.ok ? 201 : STATUS[result.error] ?? 400 });
}
