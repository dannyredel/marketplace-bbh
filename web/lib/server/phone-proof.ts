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
