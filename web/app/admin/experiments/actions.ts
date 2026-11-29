"use server";
// Console controls: start / stop an experiment and change its split, each change logged in experiment_changes.
// A new split starts a new phase (new started_at): mixing visitors assigned under different splits would bias the readout.
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createAdminSupabase } from "@/lib/server/supabase";
import { getSessionUser, isAdmin } from "@/lib/server/makers";
import { clearSettingsCache, liveExperiment } from "@/lib/server/experiments";
import { getExperiment } from "@/lib/shared/experiments";

export async function updateExperiment(formData: FormData) {
  const user = await getSessionUser();
  if (!user || !isAdmin(user.email)) redirect("/");

  const key = String(formData.get("key") ?? "");
  const op = String(formData.get("op") ?? "");
  const reason = String(formData.get("reason") ?? "").trim().slice(0, 300) || null;
  const base = getExperiment(key);
  if (!base) return;
  const cur = await liveExperiment(key);
  const curWeights = Object.fromEntries(cur.variants.map((v) => [v.key, v.weight]));

  let status = cur.status;
  let weights = curWeights;
  let startedAt = cur.startedAt;
  const now = new Date().toISOString();
  if (op === "start") {
    status = "running";
    if (cur.status !== "running") startedAt = now;
  } else if (op === "stop") {
    status = "stopped";
  } else if (op.startsWith("split:")) {
    const control = Number(op.slice(6)) / 100; // e.g. split:50, split:95
    if (!(control > 0 && control < 1)) return;
    weights = { [base.variants[0].key]: control, [base.variants[1].key]: Math.round((1 - control) * 1000) / 1000 };
    startedAt = now; // new phase
  } else return;

  const change: Record<string, unknown> = {};
  if (status !== cur.status) change.status = [cur.status, status];
  if (JSON.stringify(weights) !== JSON.stringify(curWeights)) change.weights = [curWeights, weights];
  if (startedAt !== cur.startedAt) change.new_phase = startedAt;
  if (Object.keys(change).length === 0) return;

  const admin = createAdminSupabase();
  const { error } = await admin
    .from("experiment_settings")
    .upsert({ key, status, weights, started_at: startedAt, updated_at: now, updated_by: user.email ?? null });
  if (error) throw new Error(`Saving failed (has the experiment_settings migration been applied?): ${error.message}`);
  await admin.from("experiment_changes").insert({ key, change: change as never, reason, changed_by: user.email ?? null });
  clearSettingsCache();
  revalidatePath("/admin/experiments");
  revalidatePath(`/admin/experiments/${key}`);
}
