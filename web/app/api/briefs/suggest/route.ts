// POST /api/briefs/suggest — artists who fit a brief. Contract: web/lib/shared/BRIEFS.md
import { NextResponse, type NextRequest } from "next/server";
import { getTracking, logEvent } from "@/lib/server/tracking";
import { countToday } from "@/lib/server/brief-images";
import { suggestMakers } from "@/lib/server/matching";
import { SLATE_SIZE } from "@/lib/server/ranker";
import { logExposure } from "@/lib/server/experiments";

export const maxDuration = 30;
const DAILY_LIMIT = 30;

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export async function POST(request: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_input" }, { status: 400 });
  }
  const description = str(body.description, 1500);
  if (description.length < 10) return NextResponse.json({ ok: false, error: "invalid_input" }, { status: 400 });

  const { ref, anonId } = await getTracking();
  const visitor = anonId ?? "anonymous";
  if ((await countToday("brief_suggest", visitor)) >= DAILY_LIMIT)
    return NextResponse.json({ ok: false, error: "rate_limited" }, { status: 429 });

  const { makers, ranking } = await suggestMakers({
    description,
    medium: str(body.medium, 80),
    mood: str(body.mood, 80),
    colours: str(body.colours, 120),
    imageNotes: str(body.imageNotes, 500),
  }, SLATE_SIZE, anonId);
  await logEvent({
    name: "brief_suggest",
    anon_id: visitor,
    side: "buyer",
    ref,
    properties: { shown: makers.map((m) => m.id) },
  });
  // Ranker log for off-policy evaluation (modelling/experiments/ope.py reads this shape).
  if (ranking) await logExposure("ranker", ranking.policy, anonId, ref);
  if (ranking)
    await logEvent({
      name: "results_shown",
      anon_id: visitor,
      side: "buyer",
      ref,
      experiment: "ranker",
      arm: ranking.policy,
      entity_type: "brief_suggest",
      properties: ranking,
    });
  return NextResponse.json({ ok: true, makers });
}
