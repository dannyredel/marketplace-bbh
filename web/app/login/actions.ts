"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/server/supabase";
import { getTracking, logEvent } from "@/lib/server/tracking";
import { ROLE_COOKIE, type Role } from "@/lib/server/roles";
import { getOrigin } from "@/lib/server/origin";

export async function sendMagicLink(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const consent = formData.get("privacy") === "on";
  const role: Role = formData.get("role") === "buyer" ? "buyer" : "artist";
  const back = role === "buyer" ? "&as=buyer" : "";
  // Artists who start from /studio/join get their confirmation/errors there.
  const page = formData.get("from") === "studio" ? "/studio/join" : "/login";

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) redirect(`${page}?error=email${back}`);
  if (!consent) redirect(`${page}?error=privacy${back}`);

  const origin = await getOrigin(); // SITE_URL in production: links in emails never come from request headers
  const { ref, anonId } = await getTracking();

  // Remember which side they signed in for, so the link lands them in the right place.
  // One email = one login; the same person can be an artist and a buyer.
  (await cookies()).set(ROLE_COOKIE, role, { path: "/", maxAge: 60 * 60 * 24 * 30, sameSite: "lax" });

  const next = role === "buyer" ? "/account" : "/studio";
  const supabase = await createServerSupabase();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      emailRedirectTo: `${origin}/auth/callback?next=${next}`,
      // Stored on the auth user when it's first created.
      data: { privacy_accepted_at: new Date().toISOString(), ref, first_role: role },
    },
  });

  if (error) {
    console.error("signInWithOtp failed", error.message);
    redirect(`${page}?error=send${back}`);
  }

  await logEvent({ name: "signup_started", anon_id: anonId, ref, side: role === "buyer" ? "buyer" : "maker" });
  redirect(`${page}?sent=1${back}`);
}
