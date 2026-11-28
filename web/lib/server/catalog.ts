// Public catalogue queries (home, browse, artists). Uses the publishable key without cookies: RLS only
// returns live makers and their pieces, so nothing private or unapproved can leak here.
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/shared/database.types";

function publicClient() {
  return createClient<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export type Category = { id: string; slug: string; name: string; parent_id: string | null; sort_order: number };

export async function getAllCategories(): Promise<Category[]> {
  const { data } = await publicClient().from("categories").select("id, slug, name, parent_id, sort_order").order("sort_order");
  return data ?? [];
}

/** A category slug → its id plus all child ids (so "Wall art" includes Painting, Print, …). */
export function categoryIds(all: Category[], slug: string | undefined): string[] | null {
  if (!slug) return null;
  const cat = all.find((c) => c.slug === slug);
  if (!cat) return null;
  return [cat.id, ...all.filter((c) => c.parent_id === cat.id).map((c) => c.id)];
}

/** Strip characters that have meaning in PostgREST filter strings. */
function cleanQuery(q: string | undefined): string | null {
  const s = (q ?? "").replace(/[%*,()"'\\:]/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);
  return s.length >= 2 ? s : null;
}

export type PieceCard = {
  id: string;
  title: string;
  image_path: string | null;
  price: number | null;
  width_cm: number | null;
  height_cm: number | null;
  depth_cm: number | null;
  is_example: boolean;
  maker: { alias: string; slug: string; district: string | null; takes_commissions: boolean } | null;
};

export async function searchPieces(opts: { categorySlug?: string; q?: string; maxPrice?: number; limit?: number }, all?: Category[]) {
  const supabase = publicClient();
  const cats = all ?? (await getAllCategories());
  const ids = categoryIds(cats, opts.categorySlug);
  const q = cleanQuery(opts.q);

  let query = supabase
    .from("pieces")
    .select(
      `id, title, image_path, price, width_cm, height_cm, depth_cm, is_example, makers!inner(alias, slug, district, takes_commissions, status)${ids ? ", piece_categories!inner(category_id)" : ""}`,
    )
    .eq("makers.status", "live")
    .order("created_at", { ascending: false })
    .limit(opts.limit ?? 48);

  if (ids) query = query.in("piece_categories.category_id", ids);
  if (opts.maxPrice) query = query.lte("price", opts.maxPrice);

  if (q) {
    const words = q.toLowerCase().split(" ").filter((w) => w.length >= 3).slice(0, 5);
    // Pieces whose maker or category matches the words count too.
    const [{ data: makers }, catMatches] = await Promise.all([
      supabase.from("makers").select("id").eq("status", "live").or(`alias.ilike.%${q}%,bio.ilike.%${q}%`).limit(50),
      Promise.resolve(cats.filter((c) => words.some((w) => c.name.toLowerCase().includes(w))).map((c) => c.id)),
    ]);
    let catPieceIds: string[] = [];
    if (catMatches.length) {
      const { data } = await supabase.from("piece_categories").select("piece_id").in("category_id", catMatches).limit(200);
      catPieceIds = (data ?? []).map((r) => r.piece_id);
    }
    const ors = [`title.ilike.%${q}%`, `description.ilike.%${q}%`, `technique.ilike.%${q}%`];
    for (const w of words) ors.push(`title.ilike.%${w}%`, `description.ilike.%${w}%`, `technique.ilike.%${w}%`, `materials.cs.{${w}}`);
    if (makers?.length) ors.push(`maker_id.in.(${makers.map((m) => m.id).join(",")})`);
    if (catPieceIds.length) ors.push(`id.in.(${catPieceIds.slice(0, 150).join(",")})`);
    query = query.or(ors.join(","));
  }

  const { data, error } = await query;
  if (error) console.error("searchPieces failed", error.message);
  type Row = Omit<PieceCard, "maker"> & { makers: PieceCard["maker"] };
  return ((data ?? []) as unknown as Row[]).map(({ makers, ...p }) => ({ ...p, maker: makers }));
}

export type MakerCard = {
  id: string;
  alias: string;
  slug: string;
  bio: string | null;
  district: string | null;
  price_min: number | null;
  takes_commissions: boolean;
  lead_time_days: number | null;
  phone_verified_at: string | null;
  is_example: boolean;
  categories: string[];
  images: string[];
};

export async function searchMakers(opts: { categorySlug?: string; q?: string; limit?: number }, all?: Category[]): Promise<MakerCard[]> {
  const supabase = publicClient();
  const cats = all ?? (await getAllCategories());
  const ids = categoryIds(cats, opts.categorySlug);
  const q = cleanQuery(opts.q);

  let query = supabase
    .from("makers")
    .select(
      `id, alias, slug, bio, district, price_min, takes_commissions, lead_time_days, phone_verified_at, is_example, maker_categories${ids ? "!inner" : ""}(category_id, categories(name)), pieces(image_path, sort_order)`,
    )
    .eq("status", "live")
    .order("approved_at", { ascending: false, nullsFirst: false })
    .limit(opts.limit ?? 48);
  if (ids) query = query.in("maker_categories.category_id", ids);
  if (q) query = query.or(`alias.ilike.%${q}%,bio.ilike.%${q}%,district.ilike.%${q}%`);

  const { data, error } = await query;
  if (error) console.error("searchMakers failed", error.message);
  return (data ?? []).map((m) => ({
    id: m.id,
    alias: m.alias,
    slug: m.slug,
    bio: m.bio,
    district: m.district,
    price_min: m.price_min,
    takes_commissions: m.takes_commissions,
    lead_time_days: m.lead_time_days,
    phone_verified_at: m.phone_verified_at,
    is_example: m.is_example,
    categories: (m.maker_categories ?? []).map((c) => c.categories?.name).filter((n): n is string => !!n),
    images: [...(m.pieces ?? [])].sort((a, b) => a.sort_order - b.sort_order).map((p) => p.image_path).filter((p): p is string => !!p),
  }));
}

/** Per top-level category: how many live makers work in it and one cover image. */
export async function categoryOverview(all?: Category[]) {
  const supabase = publicClient();
  const cats = all ?? (await getAllCategories());
  const top = cats.filter((c) => !c.parent_id);
  const { data: links } = await supabase
    .from("maker_categories")
    .select("category_id, makers!inner(id, status)")
    .eq("makers.status", "live");
  const { data: pieceLinks } = await supabase
    .from("piece_categories")
    .select("category_id, pieces!inner(image_path, makers!inner(status))")
    .eq("pieces.makers.status", "live")
    .limit(500);

  return top.map((t) => {
    const ids = new Set([t.id, ...cats.filter((c) => c.parent_id === t.id).map((c) => c.id)]);
    const makers = new Set((links ?? []).filter((l) => ids.has(l.category_id)).map((l) => (l.makers as unknown as { id: string }).id));
    const cover = (pieceLinks ?? []).find((l) => ids.has(l.category_id) && (l.pieces as unknown as { image_path: string | null }).image_path);
    return {
      ...t,
      makerCount: makers.size,
      cover: cover ? (cover.pieces as unknown as { image_path: string }).image_path : null,
      children: cats.filter((c) => c.parent_id === t.id),
    };
  });
}
