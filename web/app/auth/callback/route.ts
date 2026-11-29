// Magic link landing (default Supabase email template): exchanges the ?code= for a session.
import { NextResponse, type NextRequest } from "next/server";
import { createServerSupabase } from "@/lib/server/supabase";
import { safeNext } from "../safe-next";
import { landingFor } from "@/lib/server/roles";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const next = await landingFor(safeNext(searchParams.get("next")));

  if (code) {
    const supabase = await createServerSupabase();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(`${origin}${next}`);
    console.error("exchangeCodeForSession failed", error.message);
  }
  return NextResponse.redirect(`${origin}/login?error=link`);
}
