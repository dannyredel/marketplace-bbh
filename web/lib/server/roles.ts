// Artist vs buyer. One email = one login; a person can be both. The role cookie only decides where a
// sign-in link lands (studio or "My requests"); what you can see is decided by your data (maker row, requests).
import { cookies } from "next/headers";

export const ROLE_COOKIE = "bbh_role";
export type Role = "artist" | "buyer";

export async function getRoleCookie(): Promise<Role | null> {
  const v = (await cookies()).get(ROLE_COOKIE)?.value;
  return v === "buyer" || v === "artist" ? v : null;
}


/**
 * Where to land right after a sign-in link worked. The role cookie is missing when the link is opened in another
 * browser (mail app, phone), so fall back to the role they signed up with (user_metadata.first_role), and
 * remember it in the cookie for next time.
 */
export async function landingAfterSignIn(next: string, metadata: Record<string, unknown> | undefined): Promise<string> {
  const store = await cookies();
  let role = await getRoleCookie();
  if (!role) {
    const first = metadata?.first_role;
    role = first === "buyer" || first === "artist" ? first : null;
    if (role) store.set(ROLE_COOKIE, role, { path: "/", maxAge: 60 * 60 * 24 * 30, sameSite: "lax" });
  }
  if (next === "/dashboard" || next === "/studio") return role === "buyer" ? "/account" : "/studio";
  return next;
}
