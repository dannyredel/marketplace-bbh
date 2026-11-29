"use server";
// Sign in with a text code (Vonage) instead of an email link, for accounts that verified their phone at sign-up.
// First time: sign up + confirm the email once. After that: email → 6-digit SMS → signed in, no email.
// Falls back to the email link when Vonage isn't configured or the account has no verified phone.
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createAdminSupabase, createServerSupabase } from "@/lib/server/supabase";
import { getTracking, logEvent } from "@/lib/server/tracking";
import { countToday } from "@/lib/server/brief-images";
import { ROLE_COOKIE, landingAfterSignIn, type Role } from "@/lib/server/roles";
import { readToken, signToken } from "@/lib/server/signed-token";
import { checkVerification, isVonageConfigured, maskPhone, startVerification } from "@/lib/server/vonage";
import { sendMagicLink } from "./actions";

const PENDING = "bbh_sms_login";
const DAILY_LIMIT = 8; // sign-in codes per visitor per 24 h
type Pending = { uid: string; email: string; rid: string; role: Role };

/** Find a confirmed account by email without creating one or sending anything (admin list; fine at our size). */
async function findUser(email: string) {
  const admin = createAdminSupabase();
  for (let page = 1; page <= 10; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) return null;
    const hit = data.users.find((u) => u.email?.toLowerCase() === email);
    if (hit) return hit;
    if (data.users.length < 1000) return null;
  }
  return null;
}

export async function startSignIn(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const role: Role = formData.get("role") === "buyer" ? "buyer" : "artist";
  const back = role === "buyer" ? "&as=buyer" : "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) redirect(`/login?error=email${back}`);
  if (formData.get("privacy") !== "on") redirect(`/login?error=privacy${back}`);

  if (!isVonageConfigured()) return sendMagicLink(formData);
  const user = await findUser(email);
  // app_metadata: written only by the server after email + phone were both proven (bindVerifiedPhone).
  const phone = typeof user?.app_metadata?.verified_phone === "string" ? user.app_metadata.verified_phone : null;
  // New or unverified accounts (and anyone without a verified phone) get the email link as before.
  if (!user || !user.email_confirmed_at || !phone) return sendMagicLink(formData);

  const { ref, anonId } = await getTracking();
  if ((await countToday("signin_code_sent", anonId ?? "anonymous")) >= DAILY_LIMIT) return sendMagicLink(formData);

  const res = await startVerification(phone);
  await logEvent({ name: "signin_code_sent", anon_id: anonId, ref, user_id: user.id, properties: { ok: res.ok } });
  if (!res.ok) return sendMagicLink(formData);

  const store = await cookies();
  store.set(ROLE_COOKIE, role, { path: "/", maxAge: 60 * 60 * 24 * 30, sameSite: "lax" });
  store.set(PENDING, signToken("sms_login", { uid: user.id, email, rid: res.requestId, role }, 10 * 60), {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 10 * 60,
  });
  redirect(`/login?step=code&to=${encodeURIComponent(maskPhone(phone))}${back}`);
}

export async function finishSignIn(formData: FormData) {
  const store = await cookies();
  const pending = readToken<Pending>("sms_login", store.get(PENDING)?.value);
  if (!pending) redirect("/login?error=code_expired");
  const code = String(formData.get("code") ?? "").replace(/\D/g, "");
  const to = String(formData.get("to") ?? "");

  if (!(await checkVerification(pending.rid, code))) {
    redirect(`/login?step=code&error=code&to=${encodeURIComponent(to)}`);
  }

  // Code is right: create the session server-side. A one-time magic-link token is generated (nothing is emailed)
  // and redeemed straight away, which sets the normal Supabase session cookies.
  const admin = createAdminSupabase();
  const { data: link, error: linkErr } = await admin.auth.admin.generateLink({ type: "magiclink", email: pending.email });
  const tokenHash = link?.properties?.hashed_token;
  if (linkErr || !tokenHash) {
    console.error("generateLink failed", linkErr?.message);
    redirect("/login?error=send");
  }
  const supabase = await createServerSupabase();
  const { data, error } = await supabase.auth.verifyOtp({ type: "magiclink", token_hash: tokenHash });
  if (error || data.user?.id !== pending.uid) {
    console.error("sms sign-in verifyOtp failed", error?.message);
    redirect("/login?error=send");
  }
  store.delete(PENDING);
  const { ref, anonId } = await getTracking();
  await logEvent({ name: "signin", anon_id: anonId, ref, user_id: pending.uid, properties: { method: "sms" } });
  redirect(await landingAfterSignIn("/dashboard", data.user));
}
