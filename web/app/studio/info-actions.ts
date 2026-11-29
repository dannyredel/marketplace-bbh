"use server";
// Artist information sheet + answering buyer questions. Uses the artist's own session (RLS + column grants).
import { redactContacts } from "@/lib/shared/no-contact";
import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/server/supabase";
import { getCurrentMaker } from "@/lib/server/makers";
import { logEvent } from "@/lib/server/tracking";
import { MAX_ANSWER, SHEET_QUESTIONS, parseCommissionInfo, toJson, type FaqItem } from "@/lib/shared/commission-info";

export async function saveCommissionInfo(formData: FormData) {
  const { user, maker } = await getCurrentMaker();
  if (!user) redirect("/login");
  if (!maker) redirect("/studio");

  const current = parseCommissionInfo(maker.commission_info);
  const answers: Record<string, string> = {};
  for (const q of SHEET_QUESTIONS) {
    const v = redactContacts(String(formData.get(q.id) ?? "").trim().slice(0, MAX_ANSWER)); // public: no contacts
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
    redirect("/studio?error=save#info-sheet");
  }
  await logEvent({
    name: "info_sheet_saved",
    user_id: user.id,
    side: "maker",
    entity_type: "maker",
    entity_id: maker.id,
    properties: { answered: Object.keys(answers).length, faq: faq.length },
  });
  redirect("/studio?saved=info#info-sheet");
}
