// Cookies for phone verification at sign-up. The browser never says "my phone is verified": the server sets a
// signed, httpOnly proof cookie after Vonage confirms the code, and the sign-up action reads it.
import { cookies } from "next/headers";
import { readToken, signToken } from "@/lib/server/signed-token";

const PENDING = "bbh_phone_pending"; // { rid, phone } while a code is outstanding
const PROOF = "bbh_phone_proof"; // { phone } after the code was right
const opts = { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax" as const, path: "/" };

export async function setPendingPhone(requestId: string, phone: string) {
  (await cookies()).set(PENDING, signToken("phone_pending", { rid: requestId, phone }, 15 * 60), { ...opts, maxAge: 15 * 60 });
}
export async function readPendingPhone() {
  return readToken<{ rid: string; phone: string }>("phone_pending", (await cookies()).get(PENDING)?.value);
}
export async function setPhoneProof(phone: string) {
  const store = await cookies();
  store.delete(PENDING);
  store.set(PROOF, signToken("phone_proof", { phone }, 30 * 60), { ...opts, maxAge: 30 * 60 });
}
/** The verified phone (E.164 digits) if this browser just verified one, else null. */
export async function readPhoneProof(): Promise<string | null> {
  return readToken<{ phone: string }>("phone_proof", (await cookies()).get(PROOF)?.value)?.phone ?? null;
}
export async function clearPhoneProof() {
  (await cookies()).delete(PROOF);
}

/**
 * Link the SMS-verified phone to an account. Only called right after the email link was confirmed in this browser,
 * so the person has proven both the email and the phone. Stored in app_metadata, which only the server can write
 * (user_metadata is editable by the user, so a "verified" flag there could be faked).
 */
export async function bindVerifiedPhone(userId: string) {
  const phone = await readPhoneProof();
  if (!phone) return;
  const { createAdminSupabase } = await import("@/lib/server/supabase");
  const { error } = await createAdminSupabase().auth.admin.updateUserById(userId, {
    app_metadata: { verified_phone: phone, phone_verified_at: new Date().toISOString() },
  });
  if (error) console.error("bindVerifiedPhone failed", error.message);
  else await clearPhoneProof();
}

/** The account's verified phone (E.164 digits) from app_metadata, read fresh from Supabase. */
export async function getVerifiedPhone(userId: string): Promise<{ phone: string; at: string } | null> {
  const { createAdminSupabase } = await import("@/lib/server/supabase");
  const { data } = await createAdminSupabase().auth.admin.getUserById(userId);
  const m = data.user?.app_metadata ?? {};
  return typeof m.verified_phone === "string" && typeof m.phone_verified_at === "string" ? { phone: m.verified_phone, at: m.phone_verified_at } : null;
}
