// Vonage Verify v2: send a one-time code by SMS (voice call as fallback) and check it. Server only.
// Env: VONAGE_APPLICATION_ID and VONAGE_PRIVATE_KEY (the whole private.key file). Without them every caller
// falls back (sign-up: phone step optional; sign-in: email link), so the site works before Vonage is set up.
// Docs: https://developer.vonage.com/en/verify/overview
import { Auth } from "@vonage/auth";
import { Channels, Verify2 } from "@vonage/verify2";

// Two ways to authenticate: an Application (VONAGE_APPLICATION_ID + VONAGE_PRIVATE_KEY, via the SDK) or the account
// API key + secret (VONAGE_API_KEY + VONAGE_API_SECRET, Basic auth on the REST API). Either is enough.
const hasApp = () => !!(process.env.VONAGE_APPLICATION_ID && process.env.VONAGE_PRIVATE_KEY);
const basicAuth = () =>
  process.env.VONAGE_API_KEY && process.env.VONAGE_API_SECRET
    ? `Basic ${Buffer.from(`${process.env.VONAGE_API_KEY}:${process.env.VONAGE_API_SECRET}`).toString("base64")}`
    : null;
const REST = `https://${process.env.VONAGE_API_HOST ?? "api.nexmo.com"}/v2/verify`;

export function isVonageConfigured(): boolean {
  return hasApp() || basicAuth() !== null;
}

function client(): Verify2 {
  // Vercel may store the key with literal "\n"; turn them back into newlines.
  const privateKey = process.env.VONAGE_PRIVATE_KEY!.replace(/\\n/g, "\n");
  const auth = new Auth({ applicationId: process.env.VONAGE_APPLICATION_ID!, privateKey });
  // VONAGE_API_HOST: only for local testing against a stand-in; leave unset in production.
  return new Verify2(auth, process.env.VONAGE_API_HOST ? { apiHost: process.env.VONAGE_API_HOST } : undefined);
}

/** "+49 151 2345678" / "0049…" → "491512345678" (E.164 digits), or null if it can't be a phone number. */
export function normalisePhone(raw: string): string | null {
  let s = raw.replace(/[\s().-]/g, "");
  if (s.startsWith("00")) s = `+${s.slice(2)}`;
  if (!/^\+[1-9]\d{6,14}$/.test(s)) return null;
  return s.slice(1);
}

/** "491512345678" → "•••• 78" for showing which phone the code went to. */
export function maskPhone(e164: string): string {
  return `•••• ${e164.slice(-2)}`;
}

export type StartResult = { ok: true; requestId: string } | { ok: false; error: "not_configured" | "invalid_phone" | "in_progress" | "upstream" };

export async function startVerification(e164: string): Promise<StartResult> {
  if (!isVonageConfigured()) return { ok: false, error: "not_configured" };
  if (!hasApp()) return startViaRest(e164);
  try {
    const res = await client().newRequest({
      brand: "Mecenas",
      workflow: [
        { channel: Channels.SMS, to: e164 },
        { channel: Channels.VOICE, to: e164 }, // fallback if the SMS doesn't arrive
      ],
      codeLength: 6,
      channelTimeout: 120,
      fraudCheck: true,
    });
    return { ok: true, requestId: res.requestId };
  } catch (e) {
    const msg = String((e as { response?: { status?: number } })?.response?.status ?? e);
    console.error("vonage newRequest failed", msg);
    return { ok: false, error: /422|invalid/i.test(msg) ? "invalid_phone" : "upstream" };
  }
}

/** True if the code is right. Vonage limits wrong attempts per request on its side. */
export async function checkVerification(requestId: string, code: string): Promise<boolean> {
  if (!isVonageConfigured() || !/^\d{4,10}$/.test(code)) return false;
  if (!hasApp()) return checkViaRest(requestId, code);
  try {
    const status = await client().checkCode(requestId, code);
    return status === "completed";
  } catch {
    return false;
  }
}

// ---- REST with API key + secret (same request as the SDK path).
async function startViaRest(e164: string): Promise<StartResult> {
  const res = await fetch(REST, {
    method: "POST",
    headers: { Authorization: basicAuth()!, "Content-Type": "application/json" },
    body: JSON.stringify({
      brand: "Mecenas",
      workflow: [{ channel: "sms", to: e164 }, { channel: "voice", to: e164 }],
      code_length: 6,
      channel_timeout: 120,
    }),
    signal: AbortSignal.timeout(15_000),
  }).catch(() => null);
  if (!res) return { ok: false, error: "upstream" };
  const body = await res.json().catch(() => ({}));
  if (res.ok && body.request_id) return { ok: true, requestId: body.request_id };
  console.error("vonage newRequest failed", res.status, JSON.stringify(body).slice(0, 300));
  if (res.status === 409) return { ok: false, error: "in_progress" }; // a code to this number is still active
  return { ok: false, error: res.status === 422 || res.status === 400 ? "invalid_phone" : "upstream" };
}

async function checkViaRest(requestId: string, code: string): Promise<boolean> {
  if (!/^[0-9a-f-]{36}$/i.test(requestId)) return false;
  const res = await fetch(`${REST}/${requestId}`, {
    method: "POST",
    headers: { Authorization: basicAuth()!, "Content-Type": "application/json" },
    body: JSON.stringify({ code }),
    signal: AbortSignal.timeout(15_000),
  }).catch(() => null);
  return !!res?.ok;
}
