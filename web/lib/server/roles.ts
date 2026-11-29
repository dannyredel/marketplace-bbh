// Artist vs buyer. One email = one login; a person can be both. The role cookie only decides where a
// sign-in link lands (studio or "My requests"); what you can see is decided by your data (maker row, requests).
import { cookies } from "next/headers";

export const ROLE_COOKIE = "bbh_role";
export type Role = "artist" | "buyer";

export async function getRoleCookie(): Promise<Role | null> {
  const v = (await cookies()).get(ROLE_COOKIE)?.value;
  return v === "buyer" || v === "artist" ? v : null;
}

/** The email template always links to next=/dashboard; send buyers to /account instead. */
export async function landingFor(next: string): Promise<string> {
  if (next === "/dashboard" && (await getRoleCookie()) === "buyer") return "/account";
  return next;
}
