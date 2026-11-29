// Magic link landing for the token_hash email template. Unlike /auth/callback, this works even when
// the link is opened in a different browser than the one that requested it (common from Instagram/mail apps).
// Supabase → Authentication → Email Templates → Magic Link:
//   {{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email&next=/dashboard
import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createServerSupabase } from "@/lib/server/supabase";
import { safeNext } from "../safe-next";
import { landingFor } from "@/lib/server/roles";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const next = await landingFor(safeNext(searchParams.get("next")));

  if (tokenHash && type) {
    const supabase = await createServerSupabase();
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    if (!error) return NextResponse.redirect(`${origin}${next}`);
    console.error("verifyOtp failed", error.message);
  }
  return NextResponse.redirect(`${origin}/login?error=link`);
}
