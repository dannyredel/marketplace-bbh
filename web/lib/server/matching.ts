// Suggest artists for a brief, in two layers (research/2026-11-28-bandit-maker-ranking.md §7):
// 1. Fit: Gemini scores the plausible live artists 0-100 from their categories, bio, information sheet and pieces
//    (word overlap if Gemini is unavailable, so the page still works).
// 2. Decision: ranker.ts picks the slate by Thompson sampling (responsiveness, capacity, exploration) and returns
//    the propensity of every shown slot, which the route logs as `results_shown`.
import { createAdminSupabase } from "@/lib/server/supabase";
import { generateJson } from "@/lib/server/gemini";
import { parseCommissionInfo, completeness } from "@/lib/shared/commission-info";
import { formatEuro, pieceImageUrl } from "@/lib/shared/format";
import { rankSlate, SLATE_SIZE, type RankInput, type RankResult } from "@/lib/server/ranker";

export type BriefQuery = { description: string; medium?: string; mood?: string; colours?: string; imageNotes?: string };
export type Suggestion = {
  id: string;
  alias: string;
  slug: string;
  district: string | null;
  priceRange: string | null;
  image: string | null;
  reason: string;
  verified: boolean;
};

const MAX_CANDIDATES = 60;

async function candidates() {
  const admin = createAdminSupabase();
  const { data: makers } = await admin
    .from("makers")
    .select(
      "id, alias, slug, district, bio, price_min, price_max, takes_commissions, customisation_level, monthly_capacity, commission_info, phone_verified_at, maker_categories(categories(name)), pieces(title, materials, technique, style_words, image_path, sort_order)",
    )
    .eq("status", "live")
    .eq("takes_commissions", true)
    .limit(MAX_CANDIDATES);
  return (makers ?? []).map((m) => {
    const info = parseCommissionInfo(m.commission_info);
    const pieces = [...(m.pieces ?? [])].sort((a, b) => a.sort_order - b.sort_order);
    const text = [
      m.alias,
      (m.maker_categories ?? []).map((c) => c.categories?.name).join(", "),
      m.bio,
      info.answers.styles,
      info.answers.materials,
      info.answers.from_photos && `Works from photos: ${info.answers.from_photos}`,
      info.answers.will_not_do && `Won't do: ${info.answers.will_not_do}`,
      info.answers.sizes && `Sizes: ${info.answers.sizes}`,
      info.answers.price_guide && `Pricing: ${info.answers.price_guide}`,
      pieces
        .slice(0, 6)
        .map((p) => [p.title, p.materials?.join(" "), p.technique, p.style_words?.join(" ")].filter(Boolean).join(" "))
        .join("; "),
    ]
      .filter(Boolean)
      .join(" | ");
    return {
      suggestion: {
        id: m.id,
        alias: m.alias,
        slug: m.slug,
        district: m.district,
        priceRange:
          m.price_min != null || m.price_max != null
            ? [formatEuro(m.price_min), formatEuro(m.price_max)].filter(Boolean).join(" – ")
            : null,
        image: pieceImageUrl(pieces[0]?.image_path),
        reason: "",
        verified: !!m.phone_verified_at,
      } satisfies Suggestion,
      text: text.slice(0, 1500),
      sheet: completeness(info),
      capacity: m.monthly_capacity,
    };
  });
}

const words = (s: string) => new Set(s.toLowerCase().match(/[a-zà-ÿß]{4,}/g) ?? []);
const MAX_SCORED = 10;

type Candidate = Awaited<ReturnType<typeof candidates>>[number];
type Scored = { c: Candidate; fit: number; reason: string };

/** Fallback fit: word overlap with the brief (+ a little for a complete information sheet), scaled to 0-1. */
function fallbackScores(query: string, list: Candidate[]): Scored[] {
  const q = words(query);
  const raw = list.map((c) => {
    const w = words(c.text);
    let overlap = 0;
    for (const x of q) if (w.has(x)) overlap++;
    return { c, s: overlap + c.sheet / 200 };
  });
  const max = Math.max(...raw.map((r) => r.s), 1e-9);
  return raw
    .sort((a, b) => b.s - a.s)
    .slice(0, MAX_SCORED)
    .map(({ c, s }) => ({ c, fit: s / max, reason: "Works in a related medium and style." }));
}

async function geminiScores(query: string, list: Candidate[]): Promise<Scored[] | null> {
  const system = `You match a buyer's commission brief to independent artists on Mecenas (Berlin).
Score up to ${MAX_SCORED} artists who could plausibly make this piece, from 0 (poor fit) to 100 (ideal fit). Consider medium, subject, style, materials, what they say they won't do, and price if the brief mentions a budget. Leave out artists whose "Won't do" excludes the brief, and artists who clearly don't fit.
For each, give a short reason (max 18 words) addressed to the buyer, based only on the artist's data.
Reply as JSON: {"matches": [{"id": string, "fit": number, "reason": string}]}`;
  const catalogue = list.map((c) => `id=${c.suggestion.id} :: ${c.text}`).join("\n");
  const res = await generateJson<{ matches?: { id?: string; fit?: number; reason?: string }[] }>(system, [
    { role: "user", text: `BRIEF: ${query}\n\nARTISTS:\n${catalogue}` },
  ]);
  if (!res.ok) {
    if (res.error !== "not_configured") console.error("matching failed", res.error, res.detail);
    return null;
  }
  const byId = new Map(list.map((c) => [c.suggestion.id, c]));
  const seen = new Set<string>();
  const scored: Scored[] = [];
  for (const m of res.data.matches ?? []) {
    if (!m.id || !byId.has(m.id) || seen.has(m.id)) continue;
    seen.add(m.id);
    const fit = Math.min(1, Math.max(0, Number(m.fit ?? 50) / 100));
    scored.push({ c: byId.get(m.id)!, fit, reason: String(m.reason ?? "").slice(0, 200) || "A good fit for your brief." });
  }
  return scored.length ? scored.slice(0, MAX_SCORED) : null;
}

export async function suggestMakers(brief: BriefQuery, n = SLATE_SIZE, unit: string | null = null): Promise<{ makers: Suggestion[]; ranking: RankResult | null }> {
  const list = await candidates();
  if (list.length === 0) return { makers: [], ranking: null };
  const query = [brief.description, brief.medium, brief.mood, brief.colours, brief.imageNotes].filter(Boolean).join(". ");
  const scored =
    list.length <= 1
      ? list.map((c) => ({ c, fit: 0.5, reason: "Open for commissions." }))
      : ((await geminiScores(query, list)) ?? fallbackScores(query, list));

  const inputs: RankInput[] = scored.map(({ c, fit }) => ({
    id: c.suggestion.id,
    fit,
    verified: c.suggestion.verified,
    capacity: c.capacity,
  }));
  let ranking: RankResult | null = null;
  try {
    ranking = await rankSlate(inputs, n, unit);
  } catch (e) {
    console.error("ranker failed, using fit order", e);
  }
  const byId = new Map(scored.map((s) => [s.c.suggestion.id, s]));
  const order = ranking
    ? ranking.results.map((r) => r.maker_id)
    : [...scored].sort((a, b) => b.fit - a.fit).slice(0, n).map((s) => s.c.suggestion.id);
  const makers = order.map((id) => ({ ...byId.get(id)!.c.suggestion, reason: byId.get(id)!.reason }));
  return { makers, ranking };
}
