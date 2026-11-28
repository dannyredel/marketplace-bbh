"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/server/supabase";
import { getTracking, logEvent } from "@/lib/server/tracking";

export async function sendMagicLink(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const consent = formData.get("privacy") === "on";

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) redirect("/login?error=email");
  if (!consent) redirect("/login?error=privacy");

  const h = await headers();
  const origin = h.get("origin") ?? `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}`;
  const { ref, anonId } = await getTracking();

  const supabase = await createServerSupabase();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      emailRedirectTo: `${origin}/auth/callback?next=/dashboard`,
      // Stored on the auth user; copied onto the maker profile when it is created.
      data: { privacy_accepted_at: new Date().toISOString(), ref },
    },
  });

  if (error) {
    console.error("signInWithOtp failed", error.message);
    redirect("/login?error=send");
  }

  await logEvent({ name: "signup_started", anon_id: anonId, ref, side: "maker" });
  redirect("/login?sent=1");
}
