import { NextResponse, type NextRequest } from "next/server";
import { createServerSupabase } from "@/lib/server/supabase";

export async function POST(request: NextRequest) {
  const supabase = await createServerSupabase();
  await supabase.auth.signOut();
  return NextResponse.redirect(new URL("/signup", request.url), { status: 303 });
}
