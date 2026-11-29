"use server";
// Sign up: role (collector or creator), display name, email (+ phone, verified by SMS once Vonage is wired in).
// Same account model as /login: one email = one login via a magic link; the role decides where the link lands.
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/server/supabase";
import { getTracking, logEvent } from "@/lib/server/tracking";
import { ROLE_COOKIE, type Role } from "@/lib/server/roles";
import { isArtName, isCreatorName } from "@/lib/shared/art-names";
import { readPhoneProof } from "@/lib/server/phone-proof";
import { getOrigin } from "@/lib/server/origin";

export async function signUp(formData: FormData) {
  const role: Role = formData.get("role") === "artist" ? "artist" : "buyer";
  const alias = String(formData.get("alias") ?? "").trim().slice(0, 80);
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const back = `&role=${role}`;

  // Names are generated, not typed: only accept a name from the generator's word lists.
  if (!alias || !(role === "artist" ? isCreatorName(alias) : isArtName(alias))) redirect(`/signup?error=alias${back}`);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) redirect(`/signup?error=email${back}`);
  if (formData.get("privacy") !== "on") redirect(`/signup?error=privacy${back}`);
  if (formData.get("website")) redirect("/signup?sent=1"); // honeypot

  // Phone verified by SMS (Vonage) in this browser? The proof is a signed httpOnly cookie set by /api/verify/check,
  // never a form field. It's stored on the new account and enables "sign in with a text code" next time.
  const verifiedPhone = await readPhoneProof();

  const origin = await getOrigin(); // SITE_URL in production: links in emails never come from request headers
  const { ref, anonId } = await getTracking();
  (await cookies()).set(ROLE_COOKIE, role, { path: "/", maxAge: 60 * 60 * 24 * 30, sameSite: "lax" });

  const next = role === "buyer" ? "/account" : "/studio";
  const supabase = await createServerSupabase();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      emailRedirectTo: `${origin}/auth/callback?next=${next}`,
      data: {
        privacy_accepted_at: new Date().toISOString(), ref, first_role: role, display_name: alias,
      },
    },
  });
  if (error) {
    console.error("signup signInWithOtp failed", error.message);
    redirect(`/signup?error=send${back}`);
  }

  // The proof cookie stays until the email link is confirmed in this browser; only then is the phone linked
  // (bindVerifiedPhone), so nobody can attach their phone to an email address they do not control.
  await logEvent({ name: "signup_started", anon_id: anonId, ref, side: role === "buyer" ? "buyer" : "maker", properties: { via: "signup", phone_verified: !!verifiedPhone } });
  redirect(`/signup?sent=1${back}`);
}
