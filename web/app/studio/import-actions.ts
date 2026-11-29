"use server";
// Import pieces from the artist's own website (see lib/server/site-import.ts).
import { randomUUID } from "node:crypto";
import { getCurrentMaker } from "@/lib/server/makers";
import { createServerSupabase } from "@/lib/server/supabase";
import { logEvent } from "@/lib/server/tracking";
import { downloadImage, findImages, titleFrom, type FoundImage } from "@/lib/server/site-import";
import { safeExt } from "@/lib/shared/safe-path";

export type ScanResult = { ok: true; images: (FoundImage & { title: string })[]; page: string } | { ok: false; error: string };

export async function scanSite(url: string): Promise<ScanResult> {
  const { maker } = await getCurrentMaker();
  if (!maker) return { ok: false, error: "not_logged_in" };
  if (/instagram\.com|tiktok\.com|facebook\.com/i.test(url)) return { ok: false, error: "social" };
  try {
    const { images, page } = await findImages(url);
    await logEvent({ name: "portfolio_import_scan", side: "maker", entity_type: "maker", entity_id: maker.id, properties: { found: images.length } });
    if (!images.length) return { ok: false, error: "none" };
    return { ok: true, page, images: images.map((i) => ({ ...i, title: titleFrom(i) })) };
  } catch (e) {
    const msg = e instanceof Error ? e.message : "";
    return { ok: false, error: msg === "bad_url" ? "bad_url" : "fetch" };
  }
}

export async function importImages(page: string, items: { url: string; title: string }[]): Promise<{ ok: boolean; imported: number; failed: number; error?: string }> {
  const { maker } = await getCurrentMaker();
  if (!maker) return { ok: false, imported: 0, failed: 0, error: "not_logged_in" };
  const supabase = await createServerSupabase();
  const { count } = await supabase.from("pieces").select("id", { count: "exact", head: true }).eq("maker_id", maker.id);
  const room = Math.max(0, 12 - (count ?? 0));
  const chosen = items.slice(0, room);

  let imported = 0;
  let order = count ?? 0;
  const results = await Promise.allSettled(
    chosen.map(async (item) => {
      const img = await downloadImage(item.url);
      const path = `${maker.id}/import-${randomUUID()}.${safeExt(img.ext)}`;
      // Upload as the signed-in maker: the storage policy only allows their own folder.
      const { error: upErr } = await supabase.storage.from("pieces").upload(path, img.buffer, { contentType: img.type });
      if (upErr) throw new Error(upErr.message);
      return { path, item };
    }),
  );
  for (const r of results) {
    if (r.status !== "fulfilled") continue;
    const { error } = await supabase.from("pieces").insert({
      maker_id: maker.id,
      title: (r.value.item.title || "Untitled").slice(0, 120),
      image_path: r.value.path,
      source_url: page,
      available: false,
      customisation: "variations",
      sort_order: order++,
    });
    if (!error) imported++;
    else console.error("import piece insert failed", error.message);
  }
  await logEvent({ name: "portfolio_import", side: "maker", entity_type: "maker", entity_id: maker.id, properties: { chosen: chosen.length, imported } });
  return { ok: imported > 0, imported, failed: chosen.length - imported, error: imported ? undefined : "download" };
}
