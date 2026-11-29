"use server";
// Maker onboarding: profile and pieces. Uses the user's own session (RLS + column grants decide what they may change).
import { redactContacts } from "@/lib/shared/no-contact";
import { redirect } from "next/navigation";
import { createAdminSupabase, createServerSupabase } from "@/lib/server/supabase";
import { getCurrentMaker, uniqueSlug } from "@/lib/server/makers";
import { isCreatorName } from "@/lib/shared/art-names";
import { getVerifiedPhone } from "@/lib/server/phone-proof";
import { getTracking, logEvent } from "@/lib/server/tracking";
import { isPiecePath } from "@/lib/shared/safe-path";

const str = (f: FormData, k: string, max = 500) => {
  const v = String(f.get(k) ?? "").trim().slice(0, max);
  return v || null;
};
const int = (f: FormData, k: string) => {
  const v = String(f.get(k) ?? "").trim();
  if (!v) return null;
  const n = Math.round(Number(v));
  return Number.isFinite(n) && n >= 0 ? n : null;
};
const num = (f: FormData, k: string) => {
  const v = String(f.get(k) ?? "").replace(",", ".").trim();
  if (!v) return null;
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? Math.round(n * 10) / 10 : null;
};
const list = (f: FormData, k: string) =>
  String(f.get(k) ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean)
    .slice(0, 10);
const cleanInstagram = (v: string | null) => (v ? v.replace(/^https?:\/\/(www\.)?instagram\.com\//i, "").replace(/^@/, "").replace(/\/.*$/, "") : null);
const cleanUrl = (v: string | null) => (v ? (/^https?:\/\//i.test(v) ? v : `https://${v}`) : null);

export async function saveProfile(formData: FormData) {
  const { user, maker } = await getCurrentMaker();
  if (!user) redirect("/login");

  // Studio names are generated (NamePicker), not typed. Existing artists may keep the name they already have.
  const alias = str(formData, "alias", 80);
  if (!alias || (!isCreatorName(alias) && alias !== maker?.alias)) redirect("/studio?error=alias");
  if (alias !== maker?.alias) {
    const { data: taken } = await createAdminSupabase().from("makers").select("id").eq("alias", alias).limit(1);
    if (taken?.length) redirect("/studio?error=alias_taken");
  }
  if (!maker && formData.get("pledge") !== "on") redirect("/studio?error=pledge");
  if (!maker && formData.get("consent") !== "on") redirect("/studio?error=consent");

  const priceMin = int(formData, "price_min");
  const priceMax = int(formData, "price_max");
  const now = new Date().toISOString();

  const fields = {
    alias,
    bio: redactContacts(str(formData, "bio", 1500)) || null, // public text: no contact details
    district: str(formData, "district", 60),
    ships: formData.get("ships") === "on",
    website: cleanUrl(str(formData, "website", 300)),
    instagram: cleanInstagram(str(formData, "instagram", 100)),
    price_min: priceMin,
    price_max: priceMin != null && priceMax != null && priceMax < priceMin ? priceMin : priceMax,
    takes_commissions: formData.get("takes_commissions") === "on",
    customisation_level: (str(formData, "customisation_level", 20) as "as-is" | "variations" | "fully-bespoke" | null) ?? null,
    lead_time_days: int(formData, "lead_time_weeks") != null ? int(formData, "lead_time_weeks")! * 7 : null,
    monthly_capacity: int(formData, "monthly_capacity"),
    how_clients_find_you: str(formData, "how_clients_find_you", 500),
    commission_income_share: (() => {
      const n = int(formData, "commission_income_share");
      return n == null ? null : Math.min(100, n);
    })(),
  };

  const supabase = await createServerSupabase();
  let makerId = maker?.id;

  if (!maker) {
    const { ref: cookieRef, anonId } = await getTracking();
    const ref = user.meta.ref ?? cookieRef;
    const { data, error } = await supabase
      .from("makers")
      .insert({ ...fields, user_id: user.id, slug: await uniqueSlug(alias), handmade_pledge_at: now, image_consent_at: now, ref })
      .select("id")
      .single();
    if (error || !data) {
      console.error("maker insert failed", error?.message);
      redirect("/studio?error=save");
    }
    makerId = data.id;
    await logEvent({ name: "signup", user_id: user.id, anon_id: anonId, side: "maker", ref, entity_type: "maker", entity_id: makerId });
  } else {
    const { error } = await supabase.from("makers").update(fields).eq("id", maker.id);
    if (error) {
      console.error("maker update failed", error.message);
      redirect("/studio?error=save");
    }
  }

  // Private contact details (never public).
  const { error: privError } = await supabase.from("maker_private").upsert({
    maker_id: makerId!,
    name: str(formData, "name", 120),
    contact_email: str(formData, "contact_email", 200)?.toLowerCase() ?? user.email,
    phone: str(formData, "phone", 40),
  });
  if (privError) console.error("maker_private upsert failed", privError.message);

  // Categories: replace the set.
  const categoryIds = formData.getAll("categories").map(String).filter(Boolean).slice(0, 12);
  await supabase.from("maker_categories").delete().eq("maker_id", makerId!);
  if (categoryIds.length) {
    const { error: catError } = await supabase
      .from("maker_categories")
      .insert(categoryIds.map((category_id) => ({ maker_id: makerId!, category_id })));
    if (catError) console.error("maker_categories insert failed", catError.message);
  }

  // Phone verified at sign-up (Vonage) → "Verified" badge. Makers can't set phone_verified_at themselves (column
  // grant), so the server does it, and keeps the number private in maker_private.
  // Read from app_metadata (server-written, not user-editable) so the badge cannot be faked.
  const verified = !maker?.phone_verified_at ? await getVerifiedPhone(user.id) : null;
  if (verified) {
    const admin = createAdminSupabase();
    await admin.from("makers").update({ phone_verified_at: verified.at }).eq("id", makerId!);
    await admin.from("maker_private").update({ phone: `+${verified.phone}` }).eq("maker_id", makerId!);
  }

  redirect(maker ? "/studio?saved=profile" : "/studio?welcome=1");
}

export type NewPiece = {
  title: string;
  description?: string;
  categoryId?: string;
  materials?: string;
  technique?: string;
  width?: string;
  height?: string;
  depth?: string;
  price?: string;
  available?: boolean;
  customisation?: string;
  sourceUrl?: string;
  imagePath: string;
};

/** Called from the client form after the image was uploaded to storage. */
export async function createPiece(input: NewPiece): Promise<{ ok: boolean; error?: string }> {
  const { user, maker } = await getCurrentMaker();
  if (!user || !maker) return { ok: false, error: "not_logged_in" };
  if (!input.title?.trim()) return { ok: false, error: "title" };
  if (!input.imagePath || !isPiecePath(input.imagePath, maker.id)) return { ok: false, error: "image" };

  const f = new FormData();
  for (const [k, v] of Object.entries(input)) if (v != null) f.set(k, String(v));

  const supabase = await createServerSupabase();
  const { count } = await supabase.from("pieces").select("id", { count: "exact", head: true }).eq("maker_id", maker.id);
  if ((count ?? 0) >= 12) return { ok: false, error: "too_many" };

  const { data: piece, error } = await supabase
    .from("pieces")
    .insert({
      maker_id: maker.id,
      title: redactContacts(input.title.trim().slice(0, 120)),
      description: redactContacts(str(f, "description", 1500)) || null,
      materials: list(f, "materials"),
      technique: str(f, "technique", 80),
      width_cm: num(f, "width"),
      height_cm: num(f, "height"),
      depth_cm: num(f, "depth"),
      price: int(f, "price"),
      available: input.available ?? false,
      customisation: (str(f, "customisation", 20) as "as-is" | "variations" | "fully-bespoke" | null) ?? null,
      source_url: cleanUrl(str(f, "sourceUrl", 300)),
      image_path: input.imagePath,
      sort_order: count ?? 0,
    })
    .select("id")
    .single();
  if (error || !piece) {
    console.error("piece insert failed", error?.message);
    return { ok: false, error: "save" };
  }
  if (input.categoryId) {
    const { error: catError } = await supabase.from("piece_categories").insert({ piece_id: piece.id, category_id: input.categoryId });
    if (catError) console.error("piece_categories insert failed", catError.message);
  }
  return { ok: true };
}

export async function deletePiece(formData: FormData) {
  const { maker } = await getCurrentMaker();
  if (!maker) redirect("/login");
  const id = String(formData.get("id") ?? "");
  const supabase = await createServerSupabase();
  const { data: piece } = await supabase.from("pieces").select("image_path").eq("id", id).eq("maker_id", maker.id).maybeSingle();
  await supabase.from("pieces").delete().eq("id", id).eq("maker_id", maker.id);
  // Only delete files inside this maker's own folder (never a path pointing elsewhere).
  if (piece?.image_path && isPiecePath(piece.image_path, maker.id)) {
    await supabase.storage.from("pieces").remove([piece.image_path]);
  }
  redirect("/studio?saved=deleted");
}
