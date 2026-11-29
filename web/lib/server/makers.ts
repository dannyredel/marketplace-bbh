// Maker helpers for server code: current maker, slugs, categories.
import { createAdminSupabase, createServerSupabase } from "@/lib/server/supabase";

export async function getSessionUser() {
  const supabase = await createServerSupabase();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims) return null;
  return {
    id: claims.sub,
    email: typeof claims.email === "string" ? claims.email : null,
    meta: (claims.user_metadata ?? {}) as { ref?: string; privacy_accepted_at?: string; display_name?: string; verified_phone?: string; phone_verified_at?: string },
  };
}

/** The logged-in user's maker profile (any status), or null. */
export async function getCurrentMaker() {
  const user = await getSessionUser();
  if (!user) return { user: null, maker: null };
  const supabase = await createServerSupabase();
  const { data: maker } = await supabase.from("makers").select("*").eq("user_id", user.id).maybeSingle();
  return { user, maker };
}

export function slugify(text: string): string {
  return (
    text
      .normalize("NFKD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/ß/g, "ss")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 50) || "maker"
  );
}

/** A slug no other maker uses. Checked with the admin client, since pending makers are invisible to others. */
export async function uniqueSlug(base: string, ownMakerId?: string): Promise<string> {
  const admin = createAdminSupabase();
  const root = slugify(base);
  for (let i = 0; i < 50; i++) {
    const candidate = i === 0 ? root : `${root}-${i + 1}`;
    const { data } = await admin.from("makers").select("id").eq("slug", candidate).maybeSingle();
    if (!data || data.id === ownMakerId) return candidate;
  }
  return `${root}-${Date.now().toString(36)}`;
}

export async function getCategories() {
  const supabase = await createServerSupabase();
  const { data } = await supabase.from("categories").select("id, slug, name, parent_id, sort_order").order("sort_order");
  const all = data ?? [];
  const top = all.filter((c) => !c.parent_id);
  return top.map((t) => ({ ...t, children: all.filter((c) => c.parent_id === t.id) }));
}

export type CategoryTree = Awaited<ReturnType<typeof getCategories>>;

export function isAdmin(email: string | null | undefined): boolean {
  if (!email) return false;
  const list = (process.env.ADMIN_EMAILS ?? "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
  return list.includes(email.toLowerCase());
}
