// Suggest artists for a brief. Gemini ranks live artists from their categories, bio, information sheet and pieces;
// if Gemini is unavailable, a simple word-overlap score is used so the page still works.
import { createAdminSupabase } from "@/lib/server/supabase";
import { generateJson } from "@/lib/server/gemini";
import { parseCommissionInfo, completeness } from "@/lib/shared/commission-info";
import { formatEuro, pieceImageUrl } from "@/lib/shared/format";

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
      "id, alias, slug, district, bio, price_min, price_max, takes_commissions, customisation_level, commission_info, phone_verified_at, maker_categories(categories(name)), pieces(title, materials, technique, style_words, image_path, sort_order)",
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
    };
  });
}

const words = (s: string) => new Set(s.toLowerCase().match(/[a-zà-ÿß]{4,}/g) ?? []);

function fallbackRank(query: string, list: Awaited<ReturnType<typeof candidates>>, n: number): Suggestion[] {
  const q = words(query);
  return list
    .map((c) => {
      const w = words(c.text);
      let overlap = 0;
      for (const x of q) if (w.has(x)) overlap++;
      return { c, score: overlap + c.sheet / 200 };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, n)
    .map(({ c }) => ({ ...c.suggestion, reason: "Works in a related medium and style." }));
}

export async function suggestMakers(brief: BriefQuery, n = 5): Promise<Suggestion[]> {
  const list = await candidates();
  if (list.length === 0) return [];
  const query = [brief.description, brief.medium, brief.mood, brief.colours, brief.imageNotes].filter(Boolean).join(". ");
  if (list.length <= 1) return list.map((c) => ({ ...c.suggestion, reason: "Open for commissions." }));

  const system = `You match a buyer's commission brief to independent artists on Mecenas (Berlin).
Pick up to ${n} artists who could make this piece well, best first. Consider medium, subject, style, materials, what they say they won't do, and price if the brief mentions a budget. Do not pick artists whose "Won't do" excludes the brief.
For each, give a short reason (max 18 words) addressed to the buyer, based only on the artist's data.
Reply as JSON: {"matches": [{"id": string, "reason": string}]}`;
  const catalogue = list.map((c) => `id=${c.suggestion.id} :: ${c.text}`).join("\n");
  const res = await generateJson<{ matches?: { id?: string; reason?: string }[] }>(system, [
    { role: "user", text: `BRIEF: ${query}\n\nARTISTS:\n${catalogue}` },
  ]);
  if (!res.ok) {
    if (res.error !== "not_configured") console.error("matching failed", res.error, res.detail);
    return fallbackRank(query, list, n);
  }
  const byId = new Map(list.map((c) => [c.suggestion.id, c.suggestion]));
  const picked = (res.data.matches ?? [])
    .filter((m) => m.id && byId.has(m.id))
    .slice(0, n)
    .map((m) => ({ ...byId.get(m.id!)!, reason: String(m.reason ?? "").slice(0, 200) || "A good fit for your brief." }));
  return picked.length ? picked : fallbackRank(query, list, n);
}
