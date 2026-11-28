// Buyer images for briefs: their own uploads and AI renders, kept in the private `briefs` bucket.
// Paths are namespaced by visitor (anon id), so a visitor can only use their own files.
import { createAdminSupabase } from "@/lib/server/supabase";
import type { InlineImage } from "@/lib/server/gemini";

export const BUCKET = "briefs";
export const MAX_UPLOADS_PER_BRIEF = 6;
export const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

export type Folder = "uploads" | "renders";

export function ownsPath(path: string, folder: Folder, visitor: string): boolean {
  return path.startsWith(`${folder}/${visitor}/`) && !path.includes("..");
}

/** "data:image/jpeg;base64,...." → { mimeType, data }, or null if not an allowed image. */
export function parseDataUrl(dataUrl: string): InlineImage | null {
  const m = /^data:(image\/[a-z]+);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  if (!m || !TYPES[m[1]]) return null;
  if ((m[2].length * 3) / 4 > MAX_IMAGE_BYTES) return null;
  return { mimeType: m[1], data: m[2] };
}

/** Save an image and return its path plus a 1 h signed URL. */
export async function saveImage(folder: Folder, visitor: string, image: InlineImage) {
  const admin = createAdminSupabase();
  const path = `${folder}/${visitor}/${crypto.randomUUID()}.${TYPES[image.mimeType] ?? "png"}`;
  const { error } = await admin.storage
    .from(BUCKET)
    .upload(path, Buffer.from(image.data, "base64"), { contentType: image.mimeType });
  if (error) throw new Error(error.message);
  const { data } = await admin.storage.from(BUCKET).createSignedUrl(path, 60 * 60);
  return { path, url: data?.signedUrl ?? null };
}

/** Read a stored image back as base64, for sending to Gemini. */
export async function loadImage(path: string): Promise<InlineImage | null> {
  const { data, error } = await createAdminSupabase().storage.from(BUCKET).download(path);
  if (error || !data) return null;
  return { mimeType: data.type || "image/png", data: Buffer.from(await data.arrayBuffer()).toString("base64") };
}

/** How many times this visitor did `event` in the last 24 h (for daily limits). */
export async function countToday(event: string, visitor: string): Promise<number> {
  const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
  const { count } = await createAdminSupabase()
    .from("events")
    .select("id", { count: "exact", head: true })
    .eq("name", event)
    .eq("anon_id", visitor)
    .gte("created_at", since);
  return count ?? 0;
}
