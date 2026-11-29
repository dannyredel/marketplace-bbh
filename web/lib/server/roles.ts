// Artist vs buyer. One email = one login; a person can be both. The role cookie only decides where a
// sign-in link lands (studio or "My requests"); what you can see is decided by your data (maker row, requests).
import { cookies } from "next/headers";

export const ROLE_COOKIE = "bbh_role";
/** Set by the brief page before sending someone to sign in, so they land back on their brief. */
export const RETURN_COOKIE = "bbh_return";
export type Role = "artist" | "buyer";

export async function getRoleCookie(): Promise<Role | null> {
  const v = (await cookies()).get(ROLE_COOKIE)?.value;
  return v === "buyer" || v === "artist" ? v : null;
}


type SignedInUser = { user_metadata?: Record<string, unknown> } | null | undefined;


/**
 * Where to land right after a sign-in link worked.
 * - Collectors (buyers) land on the Mecenas home page, or back on the brief they were sending.
 * - Creators (artists) land in their studio (or the page they asked for).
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
  if (role === "buyer") {
    // Signed in halfway through sending a brief? Go back to it (the draft is kept in the browser).
    const back = store.get(RETURN_COOKIE)?.value;
    if (back) {
      store.delete(RETURN_COOKIE);
      if (back.startsWith("/brief") && !back.startsWith("//")) return back;
    }
    return "/";
  }
  if (next === "/dashboard" || next === "/studio" || next === "/account") return "/studio";
  return next;
}
