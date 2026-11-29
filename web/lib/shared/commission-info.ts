// The artist information sheet: the questions buyers usually ask before commissioning.
// Artists fill it in from the dashboard at their own pace; the profile page shows it, and the
// "Ask about this artist" assistant answers only from it. Stored in makers.commission_info (jsonb):
// { <question id>: "answer", …, faq: [{ q, a }] } — faq grows from buyer questions the artist answered.

export type SheetQuestion = { id: string; label: string; hint: string; long?: boolean };
export type SheetSection = { title: string; questions: SheetQuestion[] };
export type FaqItem = { q: string; a: string };
export type CommissionInfo = { answers: Record<string, string>; faq: FaqItem[] };

export const SHEET: SheetSection[] = [
  {
    title: "Pricing and sizes",
    questions: [
      { id: "price_guide", long: true, label: "How do you price a commission?", hint: "e.g. from €250 for A3, €450 for 60 × 80 cm; what changes the price" },
      { id: "sizes", label: "What sizes can you make?", hint: "Smallest and largest, or standard sizes you work in" },
      { id: "deposit", label: "Do you ask for a deposit?", hint: "e.g. 30% to start, the rest on delivery. Payment is agreed directly with the buyer." },
    ],
  },
  {
    title: "How you work",
    questions: [
      { id: "process", long: true, label: "How does a commission work with you, step by step?", hint: "e.g. short call → sketch → approve → painting → photos before delivery" },
      { id: "revisions", label: "How many sketches or changes are included?", hint: "e.g. one sketch and two rounds of small changes" },
      { id: "progress", label: "Do you share progress photos?", hint: "" },
      { id: "turnaround", label: "How long does a piece usually take? Can you rush?", hint: "e.g. 3–4 weeks; rush in 10 days for +20%" },
      { id: "from_photos", label: "Do you work from photos (pets, people, places)?", hint: "What makes a good reference photo for you" },
    ],
  },
  {
    title: "Style and materials",
    questions: [
      { id: "styles", long: true, label: "What do you love making? What's your signature?", hint: "Subjects, styles and moods you're best at" },
      { id: "materials", long: true, label: "Materials and techniques", hint: "e.g. oil on linen, archival inks, hand-dyed wool" },
      { id: "will_not_do", long: true, label: "What won't you take on?", hint: "Helps us only send you briefs that fit" },
    ],
  },
  {
    title: "Delivery and care",
    questions: [
      { id: "delivery", long: true, label: "Collection, delivery and shipping", hint: "Pick-up in your studio, delivery in Berlin, shipping abroad, costs" },
      { id: "framing", label: "Is it framed or ready to hang?", hint: "" },
      { id: "care", label: "Care instructions", hint: "" },
    ],
  },
  {
    title: "Anything else",
    questions: [
      { id: "languages", label: "Languages you speak", hint: "e.g. English, German" },
      { id: "other", long: true, label: "Anything else buyers often ask you?", hint: "" },
    ],
  },
];

export const SHEET_QUESTIONS = SHEET.flatMap((s) => s.questions);
const IDS = new Set(SHEET_QUESTIONS.map((q) => q.id));
export const MAX_ANSWER = 1200;

/** Read the jsonb column safely, whatever is stored in it. */
export function parseCommissionInfo(raw: unknown): CommissionInfo {
  const obj = raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
  const answers: Record<string, string> = {};
  for (const id of IDS) {
    const v = obj[id];
    if (typeof v === "string" && v.trim()) answers[id] = v.trim().slice(0, MAX_ANSWER);
  }
  const faq = Array.isArray(obj.faq)
    ? obj.faq
        .filter((f): f is FaqItem => !!f && typeof f.q === "string" && typeof f.a === "string" && !!f.a.trim())
        .map((f) => ({ q: f.q.slice(0, 500), a: f.a.slice(0, MAX_ANSWER) }))
    : [];
  return { answers, faq };
}

export function toJson(info: CommissionInfo): Record<string, unknown> {
  return { ...info.answers, faq: info.faq };
}

/** 0–100: how much of the sheet is filled in (FAQ answers count a little extra, capped). */
export function completeness(info: CommissionInfo): number {
  const filled = Object.keys(info.answers).length;
  const score = (filled + Math.min(info.faq.length, 4) * 0.5) / SHEET_QUESTIONS.length;
  return Math.min(100, Math.round(score * 100));
}

/**
 * Starter questions for "Ask about this artist" that the assistant can actually answer: one per filled-in sheet
 * answer (most useful first), then the artist's own FAQ, then facts every profile has. Max `n`.
 */
export function suggestedQuestions(
  info: CommissionInfo,
  facts: { priceKnown: boolean; leadTimeKnown: boolean; district: string | null; takesCommissions: boolean },
  n = 4,
): string[] {
  const a = info.answers;
  const out: string[] = [];
  const add = (ok: unknown, q: string) => {
    if (ok && !out.includes(q)) out.push(q);
  };
  add(a.price_guide || facts.priceKnown, "How much does a commission cost?");
  add(a.turnaround || facts.leadTimeKnown, "How long does a commission take?");
  add(a.from_photos, "Can you work from my photos?");
  add(a.sizes, "What sizes can you make?");
  add(a.process, "How does a commission work with you?");
  add(a.delivery, "Do you deliver, or can I collect?");
  add(a.deposit, "Do you ask for a deposit?");
  add(a.revisions, "How many changes are included?");
  add(a.materials, "What materials do you use?");
  add(a.framing, "Does it come framed and ready to hang?");
  add(a.will_not_do, "Is there anything you don't take on?");
  for (const f of info.faq) add(true, f.q.length <= 70 ? f.q : `${f.q.slice(0, 67)}…`);
  add(facts.district, "Where is the studio?");
  add(true, facts.takesCommissions ? "Are you taking commissions right now?" : "When will you take commissions again?");
  return out.slice(0, n);
}
