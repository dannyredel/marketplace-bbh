// POST /api/makers/:id/ask — "Ask about this artist". Contract: web/lib/shared/ASSISTANT.md
import { NextResponse, type NextRequest } from "next/server";
import { createAdminSupabase } from "@/lib/server/supabase";
import { getTracking, logEvent } from "@/lib/server/tracking";
import { countToday } from "@/lib/server/brief-images";
import { askAboutMaker, type ChatTurn } from "@/lib/server/assistant";

export const maxDuration = 30;

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DAILY_LIMIT = 40; // questions per visitor per 24 h

export async function POST(request: NextRequest, ctx: RouteContext<"/api/makers/[id]/ask">) {
  const { id } = await ctx.params;
  if (!UUID_RE.test(id)) return NextResponse.json({ ok: false, error: "maker_unavailable" }, { status: 404 });

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_input" }, { status: 400 });
  }
  if (body.website) return NextResponse.json({ ok: true, answer: "", answered: true, forwarded: false }); // honeypot

  const question = typeof body.question === "string" ? body.question.trim().slice(0, 500) : "";
  if (question.length < 3) return NextResponse.json({ ok: false, error: "invalid_input" }, { status: 400 });
  const history: ChatTurn[] = Array.isArray(body.history)
    ? body.history
        .filter((t): t is ChatTurn => !!t && (t.role === "buyer" || t.role === "assistant") && typeof t.text === "string")
        .map((t) => ({ role: t.role, text: t.text.slice(0, 1200) }))
        .slice(-8)
    : [];

  const { ref, anonId } = await getTracking();
  const visitor = anonId ?? "anonymous";
  if ((await countToday("artist_question", visitor)) >= DAILY_LIMIT)
    return NextResponse.json({ ok: false, error: "rate_limited" }, { status: 429 });

  const result = await askAboutMaker(id, question, history);
  if (!result.ok) {
    const status = result.error === "maker_unavailable" ? 404 : result.error === "not_configured" ? 503 : 502;
    return NextResponse.json(result, { status });
  }

  // Log what the sheet couldn't answer (once per visitor per question per day): a signal of gaps in the sheet only;
  // the artist is not asked to reply (they only say yes/no and quote).
  if (!result.answered) {
    const admin = createAdminSupabase();
    const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
    const { count } = await admin
      .from("maker_questions")
      .select("id", { count: "exact", head: true })
      .eq("maker_id", id)
      .eq("anon_id", visitor)
      .ilike("question", question)
      .gte("created_at", since);
    if (!count) {
      const { error } = await admin.from("maker_questions").insert({ maker_id: id, question, anon_id: visitor, ref });
      if (error) console.error("maker_questions insert failed", error.message);
    }
  }

  await logEvent({
    name: "artist_question",
    anon_id: visitor,
    side: "buyer",
    ref,
    entity_type: "maker",
    entity_id: id,
    properties: { answered: result.answered, forwarded: result.forwarded, turn: history.length / 2 + 1 },
  });
  return NextResponse.json(result);
}
