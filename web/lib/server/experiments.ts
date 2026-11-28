// Assignment and exposure for experiments in web/lib/shared/experiments.ts.
import { getExperiment } from "@/lib/shared/experiments";
import { logEvent } from "@/lib/server/tracking";

/** djb2 string hash as unsigned hex. Stable across deploys: never change it, or visitors switch arms. */
export function hash(s: string): string {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return (h >>> 0).toString(16);
}

/** Deterministic, sticky variant for a unit. Unknown experiment, draft/stopped, or no unit id → control. */
export function getVariant(key: string, unitId: string | null | undefined): string {
  const exp = getExperiment(key);
  if (!exp) throw new Error(`unknown experiment ${key}`);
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

/** True when the unit is actually in the experiment (running and identifiable), i.e. exposures should be logged. */
export function isEnrolled(key: string, unitId: string | null | undefined): boolean {
  const exp = getExperiment(key);
  return !!exp && exp.status === "running" && !!unitId && unitId !== "anonymous";
}

/** Log that the unit actually saw its variant (not just that it was assigned). Never throws. */
export async function logExposure(key: string, variant: string, unitId: string | null | undefined, ref?: string | null) {
  if (!isEnrolled(key, unitId)) return;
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
