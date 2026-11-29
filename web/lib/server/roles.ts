// Artist vs buyer. One email = one login; a person can be both. The role cookie only decides where a
// sign-in link lands (studio or "My requests"); what you can see is decided by your data (maker row, requests).
import { cookies } from "next/headers";

export const ROLE_COOKIE = "bbh_role";
export type Role = "artist" | "buyer";

export async function getRoleCookie(): Promise<Role | null> {
  const v = (await cookies()).get(ROLE_COOKIE)?.value;
  return v === "buyer" || v === "artist" ? v : null;
}


type SignedInUser = { user_metadata?: Record<string, unknown>; email_confirmed_at?: string | null; confirmed_at?: string | null } | null | undefined;

/** First sign-in = the email was confirmed just now (this very link). Returning users confirmed long ago. */
function isNewJoiner(user: SignedInUser): boolean {
  const confirmed = user?.email_confirmed_at ?? user?.confirmed_at;
  return !!confirmed && Date.now() - new Date(confirmed).getTime() < 10 * 60 * 1000;
}

/**
 * Where to land right after a sign-in link worked.
 * - New joiners (first sign-in) always land on the Mecenas home page.
 * - Returning users go where they asked, or by role: buyers to "My requests", artists to their studio.
 * The role cookie is missing when the link is opened in another browser (mail app, phone), so fall back to the
 * role they signed up with (user_metadata.first_role), and remember it in the cookie for next time.
 */
export async function landingAfterSignIn(next: string, user: SignedInUser): Promise<string> {
  const store = await cookies();
  let role = await getRoleCookie();
  if (!role) {
    const first = user?.user_metadata?.first_role;
    role = first === "buyer" || first === "artist" ? first : null;
    if (role) store.set(ROLE_COOKIE, role, { path: "/", maxAge: 60 * 60 * 24 * 30, sameSite: "lax" });
  }
  if (isNewJoiner(user)) return "/";
  if (next === "/dashboard" || next === "/studio") return role === "buyer" ? "/account" : "/studio";
  return next;
}
