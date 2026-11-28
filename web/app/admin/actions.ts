"use server";
import { redirect } from "next/navigation";
import { createAdminSupabase } from "@/lib/server/supabase";
import { getSessionUser, isAdmin } from "@/lib/server/makers";
import { logEvent } from "@/lib/server/tracking";

export async function setMakerStatus(formData: FormData) {
  const user = await getSessionUser();
  if (!user || !isAdmin(user.email)) redirect("/");
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "");
  if (!["live", "pending", "hidden"].includes(status)) redirect("/admin");

  const admin = createAdminSupabase();
  const { data: maker } = await admin
    .from("makers")
    .update({ status: status as "live" | "pending" | "hidden", ...(status === "live" ? { approved_at: new Date().toISOString() } : {}) })
    .eq("id", id)
    .select("id, ref")
    .single();
  if (maker && status === "live") {
    await logEvent({ name: "profile_published", side: "admin", user_id: user.id, ref: maker.ref, entity_type: "maker", entity_id: maker.id });
  }
  redirect("/admin");
}
