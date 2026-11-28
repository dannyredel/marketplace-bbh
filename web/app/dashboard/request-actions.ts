"use server";
// Accept/decline from the dashboard (logged-in maker), same flow as the signed email links.
import { redirect } from "next/navigation";
import { getCurrentMaker } from "@/lib/server/makers";
import { createServerSupabase } from "@/lib/server/supabase";
import { respondToRequest } from "@/lib/server/requests";
import { getOrigin } from "@/lib/server/origin";

export async function answerRequest(formData: FormData) {
  const { maker } = await getCurrentMaker();
  if (!maker) redirect("/login");
  const id = String(formData.get("id") ?? "");
  const action = formData.get("action") === "accept" ? "accept" : "decline";

  // RLS: the maker can only see their own requests, so this also checks ownership.
  const supabase = await createServerSupabase();
  const { data: own } = await supabase.from("requests").select("id").eq("id", id).eq("maker_id", maker.id).maybeSingle();
  if (!own) redirect("/dashboard?error=answer");

  const result = await respondToRequest(id, action, await getOrigin());
  redirect(result.ok ? `/dashboard?answered=${action}` : "/dashboard?error=answer");
}
