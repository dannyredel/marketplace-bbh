"use server";
// Confirms an email link (token_hash) after the person clicks "Continue". Doing it on a POST, not on opening the
// link, means email scanners that pre-open links (Outlook Safe Links, corporate mail) can't use up the one-time
// token before the person clicks.
import { redirect } from "next/navigation";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createServerSupabase } from "@/lib/server/supabase";
import { landingAfterSignIn } from "@/lib/server/roles";
import { safeNext } from "../safe-next";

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
  redirect(await landingAfterSignIn(next, data.user?.user_metadata));
}
