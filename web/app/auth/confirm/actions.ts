"use server";
// Confirms an email link (token_hash) after the person clicks "Continue". Doing it on a POST, not on opening the
// link, means email scanners that pre-open links (Outlook Safe Links, corporate mail) can't use up the one-time
// token before the person clicks.
import { redirect } from "next/navigation";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createServerSupabase } from "@/lib/server/supabase";
import { landingAfterSignIn } from "@/lib/server/roles";
import { bindVerifiedPhone } from "@/lib/server/phone-proof";
import { safeNext } from "../safe-next";
import { safeRedirectPath } from "@/lib/shared/safe-path";

const TYPES: EmailOtpType[] = ["email", "signup", "magiclink", "invite", "recovery", "email_change"];

export async function confirmEmail(formData: FormData) {
  const tokenHash = String(formData.get("token_hash") ?? "");
  const type = String(formData.get("type") ?? "email") as EmailOtpType;
  const next = safeNext(String(formData.get("next") ?? "") || null);
  if (!tokenHash || !TYPES.includes(type)) redirect("/login?error=link");

  const supabase = await createServerSupabase();
  const { data, error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
  if (error) {
    console.error("verifyOtp failed", error.message);
    redirect("/login?error=link");
  }
  // Email just proven in this browser: if it also verified a phone by SMS just now, link that phone to the account.
  if (data.user) await bindVerifiedPhone(data.user.id);
  redirect(safeRedirectPath(await landingAfterSignIn(next, data.user), "/"));
}
