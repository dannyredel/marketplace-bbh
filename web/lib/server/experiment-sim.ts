// Simulated replays for the experiments console (always labelled SIMULATED in the UI).
// They show what the readout looks like once traffic arrives: with a real effect the always-valid band moves off zero;
// with no effect (A/A) it keeps straddling zero, while a naive test checked after every visitor "finds" a winner.
import { sequentialReadout, srmCheck, type Readout } from "@/lib/server/stats";
import type { Experiment } from "@/lib/shared/experiments";

export type SimScenario = "effect" | "aa";
export type SimResult = Readout & { exposures: [number, number]; srmP: number; naivePeek: number | null; truth: number; days: number };

function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Naive two-proportion z-test p < alpha (what a dashboard without sequential correction would show). */
function naiveSignificant(sa: number, na: number, sb: number, nb: number) {
  if (na < 5 || nb < 5) return false;
  const p = (sa + sb) / (na + nb);
  const se = Math.sqrt(p * (1 - p) * (1 / na + 1 / nb));
  return se > 0 && Math.abs(sb / nb - sa / na) / se > 1.96;
}

export function simulate(exp: Experiment, scenario: SimScenario, opts: { visitors?: number; base?: number; lift?: number; seed?: number } = {}): SimResult {
  const visitors = opts.visitors ?? 1600;
  const base = opts.base ?? 0.2;
  const truth = scenario === "effect" ? (opts.lift ?? 0.06) : 0;
  // Seeds picked so each scenario tells its story; any seed is valid, the guarantees hold on average.
  const rnd = mulberry32(opts.seed ?? (scenario === "effect" ? 1 : 6));
  const wA = exp.variants[0].weight;
  const days = 14;
  const start = Date.UTC(2026, 11, 1);
  const units: { arm: 0 | 1; y: number; at: string }[] = [];
  const s = [0, 0];
  const n = [0, 0];
  let naivePeek: number | null = null;
  for (let i = 0; i < visitors; i++) {
    const arm: 0 | 1 = rnd() < wA ? 0 : 1;
    const y = rnd() < (arm === 0 ? base : base + truth) ? 1 : 0;
    s[arm] += y;
    n[arm] += 1;
    if (naivePeek === null && naiveSignificant(s[0], n[0], s[1], n[1])) naivePeek = i + 1;
    units.push({ arm, y, at: new Date(start + (i / visitors) * days * 864e5).toISOString() });
  }
  const r = sequentialReadout(units, exp.tau, exp.alpha, true);
  const exposures: [number, number] = [n[0], n[1]];
  return { ...r, exposures, srmP: srmCheck(exposures, [wA, 1 - wA]).pValue, naivePeek, truth, days };
}
