// Small signed, expiring tokens for httpOnly cookies (pending SMS check, proof of a verified phone, pending SMS
// sign-in). HMAC-SHA256 with ACCEPT_LINK_SECRET, so the browser can carry them but can't forge or edit them.
import { createHmac, timingSafeEqual } from "node:crypto";

function secret(): string {
  const s = process.env.ACCEPT_LINK_SECRET;
  if (!s) throw new Error("ACCEPT_LINK_SECRET is not set");
  return s;
}

export function signToken(purpose: string, payload: Record<string, unknown>, ttlSeconds: number): string {
  const body = Buffer.from(JSON.stringify({ ...payload, p: purpose, exp: Math.floor(Date.now() / 1000) + ttlSeconds })).toString("base64url");
  const sig = createHmac("sha256", secret()).update(body).digest("base64url");
  return `${body}.${sig}`;
}

export function readToken<T extends Record<string, unknown>>(purpose: string, token: string | undefined): T | null {
  if (!token) return null;
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  const expected = Buffer.from(createHmac("sha256", secret()).update(body).digest("base64url"));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  try {
    const data = JSON.parse(Buffer.from(body, "base64url").toString()) as T & { p?: string; exp?: number };
    if (data.p !== purpose || !data.exp || data.exp < Date.now() / 1000) return null;
    return data;
  } catch {
    return null;
  }
}
