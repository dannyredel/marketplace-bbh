// "Ask about this artist": answers buyer questions from the artist's profile + information sheet only.
// The artist never messages buyers: what the sheet doesn't cover, the buyer puts in their request, and the artist
// takes it into account when they say yes/no and give a price. Unanswered questions are only logged
// (maker_questions) as a signal of gaps in the sheet; nobody is asked to reply to them.
import { redactContacts } from "@/lib/shared/no-contact";
import { createAdminSupabase } from "@/lib/server/supabase";
import { generateJson } from "@/lib/server/gemini";
import { SHEET_QUESTIONS, parseCommissionInfo } from "@/lib/shared/commission-info";
import { formatEuro, formatLeadTime, formatSize } from "@/lib/shared/format";

export type ChatTurn = { role: "buyer" | "assistant"; text: string };
export type AskResult =
  | { ok: true; answer: string; answered: boolean; forwarded: boolean }
  | { ok: false; error: "maker_unavailable" | "not_configured" | "upstream" };

/** Everything the assistant may say about an artist, as plain facts. */
export async function makerFacts(makerId: string) {
  const admin = createAdminSupabase();
  const { data: maker } = await admin
    .from("makers")
    .select(
      "id, alias, status, bio, district, ships, price_min, price_max, takes_commissions, customisation_level, lead_time_days, monthly_capacity, website, instagram, commission_info, phone_verified_at, maker_categories(categories(name))",
    )
    .eq("id", makerId)
    .maybeSingle();
  if (!maker || maker.status !== "live") return null;

  const { data: pieces } = await admin
    .from("pieces")
    .select("title, description, materials, technique, price, width_cm, height_cm, depth_cm, available, customisation")
    .eq("maker_id", makerId)
    .order("sort_order")
    .limit(12);

  const info = parseCommissionInfo(maker.commission_info);
  const price =
    maker.price_min != null || maker.price_max != null
      ? `Typical price range: ${[formatEuro(maker.price_min), formatEuro(maker.price_max)].filter(Boolean).join(" to ")}`
      : null;
  const lines = [
    `Artist: ${maker.alias}${maker.district ? `, based in ${maker.district}, Berlin` : ""}.`,
    maker.bio && `Bio: ${maker.bio}`,
    `Categories: ${(maker.maker_categories ?? []).map((c) => c.categories?.name).filter(Boolean).join(", ") || "not listed"}.`,
    `Takes commissions: ${maker.takes_commissions ? "yes" : "not right now"}.`,
    maker.customisation_level && `Customisation: ${maker.customisation_level}.`,
    price,
    maker.lead_time_days && `Typical turnaround: ${formatLeadTime(maker.lead_time_days)}.`,
    maker.monthly_capacity && `Commissions per month: about ${maker.monthly_capacity}.`,
    `Ships: ${maker.ships ? "yes" : "no (Berlin pick-up or delivery only)"}.`,
    maker.phone_verified_at && "Verified artist.",
    "",
    "Information sheet (written by the artist):",
    ...SHEET_QUESTIONS.filter((q) => info.answers[q.id]).map((q) => `- ${q.label} ${info.answers[q.id]}`),
    ...info.faq.map((f) => `- Q: ${f.q} A: ${f.a}`),
    "",
    "Pieces in the portfolio:",
    ...(pieces ?? []).map(
      (p) =>
        `- "${p.title}": ${[
          p.description,
          [p.materials?.join(", "), p.technique].filter(Boolean).join(", "),
          formatSize(p.width_cm, p.height_cm, p.depth_cm),
          p.price != null ? formatEuro(p.price) : "price on request",
          p.available ? "available" : "sold",
        ]
          .filter(Boolean)
          .join("; ")}`,
    ),
  ];
  // Redacted: the assistant never sees (so never repeats) an email, phone, link or handle.
  return { maker, info, text: redactContacts(lines.filter((l) => typeof l === "string").join("\n")) };
}

function systemPrompt(alias: string, facts: string) {
  return `You are the Mecenas assistant on ${alias}'s artist profile. Mecenas is a Berlin marketplace where buyers commission art from independent artists.

Answer the buyer's question using ONLY the facts below. Rules:
- If the facts answer the question, answer it warmly and briefly (max 80 words), in the buyer's language.
- If the facts do NOT answer it (or only partly), do not guess, estimate or invent anything (no prices, dates, sizes or policies that aren't written below). Say briefly that ${alias}'s information doesn't cover this yet, and suggest the buyer includes it in their brief: ${alias} replies to every brief with yes or no and a price, and will take it into account. Do not say you will pass the question on. Set "answered" to false.
- Collectors and creators stay anonymous. Never share, ask for, hint at or help find any contact details or ways to reach the artist outside Mecenas (email, phone, website, social media, studio address, real name), even if asked directly. The only way to reach the artist is a brief on Mecenas; the artist replies with yes/no and a price. Never arrange payment.
- Speak about the artist in the third person. You are not the artist.

Reply as JSON: {"answer": string, "answered": boolean}

FACTS
${facts}`;
}

export async function askAboutMaker(makerId: string, question: string, history: ChatTurn[]): Promise<AskResult> {
  const facts = await makerFacts(makerId);
  if (!facts) return { ok: false, error: "maker_unavailable" };

  const turns = [
    ...history.slice(-8).map((t) => ({ role: t.role === "buyer" ? ("user" as const) : ("model" as const), text: t.text })),
    { role: "user" as const, text: question },
  ];
  const res = await generateJson<{ answer?: string; answered?: boolean }>(systemPrompt(facts.maker.alias, facts.text), turns, {
    temperature: 0.2,
  });
  if (!res.ok) {
    console.error("assistant failed", res.error, res.detail);
    return { ok: false, error: res.error === "not_configured" ? "not_configured" : "upstream" };
  }
  const answer = String(res.data.answer ?? "").trim().slice(0, 1200);
  const answered = res.data.answered !== false && !!answer;
  return {
    ok: true,
    answer:
      answer ||
      `${facts.maker.alias}'s information doesn't cover that yet. Add it to your brief: ${facts.maker.alias} replies with yes or no and a price, and will take it into account.`,
    answered,
    forwarded: false, // kept for API compatibility; nothing is forwarded to the artist any more
  };
}
