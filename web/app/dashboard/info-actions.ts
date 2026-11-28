"use server";
// Artist information sheet + answering buyer questions. Uses the artist's own session (RLS + column grants).
import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/server/supabase";
import { getCurrentMaker } from "@/lib/server/makers";
import { logEvent } from "@/lib/server/tracking";
import { MAX_ANSWER, SHEET_QUESTIONS, parseCommissionInfo, toJson, type FaqItem } from "@/lib/shared/commission-info";

export async function saveCommissionInfo(formData: FormData) {
  const { user, maker } = await getCurrentMaker();
  if (!user) redirect("/login");
  if (!maker) redirect("/dashboard");

  const current = parseCommissionInfo(maker.commission_info);
  const answers: Record<string, string> = {};
  for (const q of SHEET_QUESTIONS) {
    const v = String(formData.get(q.id) ?? "").trim().slice(0, MAX_ANSWER);
    if (v) answers[q.id] = v;
  }
  // FAQ entries can be edited or removed from the same form.
  const faq: FaqItem[] = current.faq
    .map((f, i) => ({ q: f.q, a: String(formData.get(`faq_${i}`) ?? f.a).trim().slice(0, MAX_ANSWER) }))
    .filter((f) => f.a);

  const supabase = await createServerSupabase();
  const { error } = await supabase
    .from("makers")
    .update({ commission_info: toJson({ answers, faq }) as never })
    .eq("id", maker.id);
  if (error) {
    console.error("commission_info update failed", error.message);
    redirect("/dashboard?error=save#info-sheet");
  }
  await logEvent({
    name: "info_sheet_saved",
    user_id: user.id,
    side: "maker",
    entity_type: "maker",
    entity_id: maker.id,
    properties: { answered: Object.keys(answers).length, faq: faq.length },
  });
  redirect("/dashboard?saved=info#info-sheet");
}

/** Answer (or dismiss) a buyer question. Answers are added to the public FAQ so the assistant knows next time. */
export async function answerQuestion(formData: FormData) {
  const { user, maker } = await getCurrentMaker();
  if (!user) redirect("/login");
  if (!maker) redirect("/dashboard");

  const id = String(formData.get("id") ?? "");
  const dismiss = formData.get("action") === "dismiss";
  const answer = String(formData.get("answer") ?? "").trim().slice(0, MAX_ANSWER);
  if (!dismiss && !answer) redirect("/dashboard?error=answer_empty#questions");

  const supabase = await createServerSupabase();
  const { data: q } = await supabase
    .from("maker_questions")
    .select("id, question, status")
    .eq("id", id)
    .eq("maker_id", maker.id)
    .maybeSingle();
  if (!q || q.status !== "open") redirect("/dashboard?error=answer#questions");

  const now = new Date().toISOString();
  const { error } = await supabase
    .from("maker_questions")
    .update(dismiss ? { status: "dismissed", answered_at: now } : { status: "answered", answer, answered_at: now })
    .eq("id", q.id);
  if (error) {
    console.error("maker_questions update failed", error.message);
    redirect("/dashboard?error=answer#questions");
  }

  if (!dismiss) {
    const info = parseCommissionInfo(maker.commission_info);
    info.faq = [...info.faq, { q: q.question, a: answer }].slice(-30);
    await supabase.from("makers").update({ commission_info: toJson(info) as never }).eq("id", maker.id);
  }
  await logEvent({
    name: dismiss ? "question_dismissed" : "question_answered",
    user_id: user.id,
    side: "maker",
    entity_type: "maker_question",
    entity_id: q.id,
  });
  redirect(`/dashboard?saved=${dismiss ? "dismissed" : "answered"}#questions`);
}
