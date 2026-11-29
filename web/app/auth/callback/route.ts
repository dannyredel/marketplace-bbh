// Magic link landing for the default Supabase email template ({{ .ConfirmationURL }}): exchanges ?code= for a
// session. Only works in the browser that requested the link; prefer the token_hash template → /auth/confirm.
import { NextResponse, type NextRequest } from "next/server";
import { createServerSupabase } from "@/lib/server/supabase";
import { safeNext } from "../safe-next";
import { landingAfterSignIn } from "@/lib/server/roles";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const next = safeNext(searchParams.get("next"));

  if (code) {
    const supabase = await createServerSupabase();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(`${origin}${await landingAfterSignIn(next, data.user?.user_metadata)}`);
    console.error("exchangeCodeForSession failed", error.message);
    // Most common cause: the link was opened in a different browser than the one that asked for it
    // (this ?code= flow needs a cookie from that browser). The token_hash flow (/auth/confirm) avoids it.
    if (/verifier/i.test(error.message)) return NextResponse.redirect(`${origin}/login?error=link_browser`);
  }
  return NextResponse.redirect(`${origin}/login?error=link`);
}
