// Read-only catalogue queries for the home, browse and artist directory pages. RLS applies (live artists only).
import { createServerSupabase } from "@/lib/server/supabase";
import { getCategories, type CategoryTree } from "@/lib/server/makers";
import type { MakerCardData, PieceCardData } from "@/components/catalog/cards";

const STOP = new Set(["the", "and", "for", "with", "from", "that", "this", "something", "looking", "want", "would", "like", "some", "into", "over", "above", "near"]);

/** Search words from free text: lowercase, 3+ letters, no stop words, max 6. Safe for PostgREST filters. */
export function searchWords(q: string | undefined): string[] {
  return [...new Set((q ?? "").toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) ?? [])].filter((w) => !STOP.has(w)).slice(0, 6);
}

/** A category slug (top level or child) → the category and all ids it covers (itself + children). */
export function resolveCategory(tree: CategoryTree, slug: string | undefined) {
  if (!slug) return null;
  for (const top of tree) {
    if (top.slug === slug) return { slug: top.slug, name: top.name, top, ids: [top.id, ...top.children.map((c) => c.id)] };
    const child = top.children.find((c) => c.slug === slug);
    if (child) return { slug: child.slug, name: child.name, top, ids: [child.id] };
  }
  return null;
}

async function idsInCategories(categoryIds: string[]) {
  const supabase = await createServerSupabase();
  const [{ data: pc }, { data: mc }] = await Promise.all([
    supabase.from("piece_categories").select("piece_id").in("category_id", categoryIds),
    supabase.from("maker_categories").select("maker_id").in("category_id", categoryIds),
  ]);
  return {
    pieceIds: [...new Set((pc ?? []).map((r) => r.piece_id))],
    makerIds: [...new Set((mc ?? []).map((r) => r.maker_id))],
  };
}

export async function listPieces(opts: { q?: string; categoryIds?: string[]; limit?: number } = {}): Promise<PieceCardData[]> {
  const supabase = await createServerSupabase();
  let query = supabase
    .from("pieces")
    .select("id, title, image_path, price, width_cm, height_cm, depth_cm, available, technique, created_at, makers!inner(alias, slug, status)")
    .eq("makers.status", "live")
    .order("created_at", { ascending: false })
    .limit(opts.limit ?? 48);

  if (opts.categoryIds?.length) {
    const { pieceIds, makerIds } = await idsInCategories(opts.categoryIds);
    const conds = [pieceIds.length && `id.in.(${pieceIds.join(",")})`, makerIds.length && `maker_id.in.(${makerIds.join(",")})`].filter(Boolean);
    if (!conds.length) return [];
    query = query.or(conds.join(","));
  }
  const words = searchWords(opts.q);
  if (words.length) {
    query = query.or(words.flatMap((w) => [`title.ilike.*${w}*`, `description.ilike.*${w}*`, `technique.ilike.*${w}*`]).join(","));
  }
  const { data, error } = await query;
  if (error && !/prerender/i.test(error.message)) console.error("listPieces failed", error.message);
  return (data ?? []).map((p) => ({ ...p, makers: p.makers ? { alias: p.makers.alias, slug: p.makers.slug } : null }));
}

export async function listMakers(opts: { q?: string; categoryIds?: string[]; limit?: number } = {}): Promise<MakerCardData[]> {
  const supabase = await createServerSupabase();
  let query = supabase
    .from("makers")
    .select("id, alias, slug, district, bio, price_min, price_max, lead_time_days, phone_verified_at, created_at, maker_categories(categories(name)), pieces(image_path, sort_order)")
    .eq("status", "live")
    .order("phone_verified_at", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false })
    .limit(opts.limit ?? 48);

  if (opts.categoryIds?.length) {
    const { makerIds } = await idsInCategories(opts.categoryIds);
    if (!makerIds.length) return [];
    query = query.in("id", makerIds);
  }
  const words = searchWords(opts.q);
  if (words.length) query = query.or(words.flatMap((w) => [`alias.ilike.*${w}*`, `bio.ilike.*${w}*`]).join(","));

  const { data, error } = await query;
  if (error && !/prerender/i.test(error.message)) console.error("listMakers failed", error.message);
  return (data ?? []).map((m) => ({
    id: m.id,
    alias: m.alias,
    slug: m.slug,
    district: m.district,
    bio: m.bio,
    price_min: m.price_min,
    price_max: m.price_max,
    lead_time_days: m.lead_time_days,
    phone_verified_at: m.phone_verified_at,
    categories: (m.maker_categories ?? []).map((c) => c.categories?.name).filter((n): n is string => !!n),
    images: [...(m.pieces ?? [])].sort((a, b) => a.sort_order - b.sort_order).map((p) => p.image_path),
  }));
}

/** Top-level categories with how many live artists work in each (for the home page tiles). */
export async function categoriesWithCounts() {
  const tree = await getCategories();
  const supabase = await createServerSupabase();
  const { data } = await supabase.from("maker_categories").select("maker_id, category_id, makers!inner(status)").eq("makers.status", "live");
  const counts = tree.map((top) => {
    const ids = new Set([top.id, ...top.children.map((c) => c.id)]);
    const makers = new Set((data ?? []).filter((r) => ids.has(r.category_id)).map((r) => r.maker_id));
    return { slug: top.slug, name: top.name, children: top.children.map((c) => c.name), artists: makers.size };
  });
  return { tree, counts };
}
