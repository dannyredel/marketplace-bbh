// Assignment and exposure for experiments in web/lib/shared/experiments.ts.
// Live overrides (status, weights, start of the current phase) come from the `experiment_settings` table, edited in
// the console at /admin/experiments; the code registry is the default when there is no row or the DB is unreachable.
import { getExperiment, type Experiment } from "@/lib/shared/experiments";
import { createAdminSupabase } from "@/lib/server/supabase";
import { logEvent } from "@/lib/server/tracking";

/** djb2 string hash as unsigned hex. Stable across deploys: never change it, or visitors switch arms. */
export function hash(s: string): string {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return (h >>> 0).toString(16);
}

type Settings = { status: Experiment["status"]; weights: Record<string, number>; started_at: string | null };
const CACHE_MS = 30_000;
let cache: { at: number; rows: Map<string, Settings> } | null = null;

async function settings(): Promise<Map<string, Settings>> {
  if (cache && Date.now() - cache.at < CACHE_MS) return cache.rows;
  const rows = new Map<string, Settings>();
  try {
    const { data, error } = await createAdminSupabase().from("experiment_settings").select("key, status, weights, started_at");
    if (error) throw new Error(error.message);
    for (const r of data ?? []) rows.set(r.key, { status: r.status as Settings["status"], weights: r.weights as Record<string, number>, started_at: r.started_at });
  } catch (e) {
    console.error("experiment_settings unavailable, using code defaults", e);
  }
  cache = { at: Date.now(), rows };
  return rows;
}

export function clearSettingsCache() {
  cache = null;
}

/** The experiment as it runs now: code registry + live overrides. */
export async function liveExperiment(key: string): Promise<Experiment> {
  const exp = getExperiment(key);
  if (!exp) throw new Error(`unknown experiment ${key}`);
  const s = (await settings()).get(key);
  if (!s) return exp;
  return {
    ...exp,
    status: s.status,
    startedAt: s.started_at,
    variants: exp.variants.map((v) => ({ ...v, weight: typeof s.weights[v.key] === "number" ? s.weights[v.key] : v.weight })),
  };
}

/** Pure bucketing: deterministic, sticky variant for a unit. Not running or no unit id → control. */
export function variantFor(exp: Experiment, unitId: string | null | undefined): string {
  const control = exp.variants[0].key;
  if (exp.status !== "running" || !unitId || unitId === "anonymous") return control;
  const bucket = parseInt(hash(`${unitId}:${exp.salt ?? exp.key}`), 16) % 1000;
  let edge = 0;
  for (const v of exp.variants) {
    edge += v.weight * 1000;
    if (bucket < edge) return v.key;
  }
  return exp.variants[exp.variants.length - 1].key;
}

export async function getVariant(key: string, unitId: string | null | undefined): Promise<string> {
  return variantFor(await liveExperiment(key), unitId);
}

/** Log that the unit actually saw its variant (not just that it was assigned). Never throws. */
export async function logExposure(key: string, variant: string, unitId: string | null | undefined, ref?: string | null) {
  const exp = await liveExperiment(key).catch(() => null);
  if (!exp || exp.status !== "running" || !unitId || unitId === "anonymous") return;
  await logEvent({
    name: "exposure",
    anon_id: unitId,
    side: "buyer",
    ref: ref ?? null,
    experiment: key,
    arm: variant,
    entity_type: "experiment",
    properties: { unit: "visitor" },
  });
}
