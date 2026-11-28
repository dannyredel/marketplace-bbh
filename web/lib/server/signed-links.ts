// One-click accept/decline links for makers: no login needed, but the link can't be forged or reused for
// another request, because it carries an HMAC of (request id, action, expiry) signed with ACCEPT_LINK_SECRET.
import { createHmac, timingSafeEqual } from "node:crypto";

export type RequestAction = "accept" | "decline";
const VALID_DAYS = 14;

function sign(requestId: string, action: RequestAction, expires: number): string {
  const secret = process.env.ACCEPT_LINK_SECRET;
  if (!secret) throw new Error("ACCEPT_LINK_SECRET is not set");
  return createHmac("sha256", secret).update(`${requestId}.${action}.${expires}`).digest("base64url");
}

export function signedRequestLink(origin: string, requestId: string, action: RequestAction): string {
  const expires = Math.floor(Date.now() / 1000) + VALID_DAYS * 24 * 3600;
  const sig = sign(requestId, action, expires);
  return `${origin}/r/${requestId}/${action}?e=${expires}&s=${sig}`;
}

export function verifyRequestLink(requestId: string, action: string, expires: string, sig: string): boolean {
  if (action !== "accept" && action !== "decline") return false;
  const exp = Number(expires);
  if (!Number.isFinite(exp) || exp < Date.now() / 1000) return false;
  const expected = Buffer.from(sign(requestId, action, exp));
  const given = Buffer.from(sig);
  return expected.length === given.length && timingSafeEqual(expected, given);
}
