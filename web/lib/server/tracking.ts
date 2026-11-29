// Channel tracking: every shared link carries ?ref=<channel>. The first ref a visitor arrives with
// is kept in a cookie and copied onto every row they create (makers, briefs, requests, matches, events).
import { cookies } from "next/headers";
import { createClient } from "@supabase/supabase-js";
import type { Database, Json } from "@/lib/shared/database.types";
import { isUuid } from "@/lib/shared/safe-path";

export const REF_COOKIE = "bbh_ref";
export const ANON_COOKIE = "bbh_anon";
export const REF_MAX_AGE = 60 * 60 * 24 * 90; // 90 days
export const ANON_MAX_AGE = 60 * 60 * 24 * 365;

/** Lowercase, letters/digits/dashes only, max 40 chars. Anything else is dropped. */
export function cleanRef(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const ref = raw.trim().toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 40);
  return ref || null;
}

/** Channel and anonymous id of the current visitor, for Server Components/Actions/Route Handlers. */
export async function getTracking() {
  const store = await cookies();
  return {
    ref: cleanRef(store.get(REF_COOKIE)?.value) ?? "direct",
    // Only a UUID (as set by proxy.ts) is trusted: it is used in storage paths and limits (no "../" tricks).
    anonId: isUuid(store.get(ANON_COOKIE)?.value) ? store.get(ANON_COOKIE)!.value : null,
  };
}

export type EventInput = {
  name: string;
  anon_id?: string | null;
  user_id?: string | null;
  side?: "maker" | "buyer" | "admin" | null;
  ref?: string | null;
  experiment?: string | null;
  arm?: string | null;
  entity_type?: string | null;
  entity_id?: string | null;
  properties?: Json;
};

/** Append one row to the events table. Never throws: tracking must not break the product. */
export async function logEvent(event: EventInput): Promise<void> {
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!key) return;
  try {
    const admin = createClient<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL!, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { error } = await admin.from("events").insert({ ...event, properties: event.properties ?? {} });
    if (error) console.error("logEvent failed", error.message);
  } catch (e) {
    console.error("logEvent failed", e);
  }
}
