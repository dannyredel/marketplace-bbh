// Decision layer for brief suggestions: contextual Thompson sampling with a capacity price, a relevance floor,
// a little uniform exploration, and a logged propensity per slot.
// Port of LinearPolicy(mode="ts") in modelling/bandits/policies.py; why: research/2026-11-28-bandit-maker-ranking.md.
//
// Gemini (matching.ts) is the retrieval + fit layer: it scores each plausible artist 0-1 for the brief.
// This file decides which of them to show:
//   score = intercept + b_fit*fit + b_load*load_ratio + b_verified*verified + u_maker  -  cap_price*load_ratio
// The shared weights are fixed at the offline prior (a weekend of traffic cannot move them; refit offline later).
// The maker effect u (how responsive this artist is) is learned live from their answered requests, shrunk to 0.
// New artists start at u = 0 with wide uncertainty, so Thompson sampling gives them exposure.
import { createAdminSupabase } from "@/lib/server/supabase";

export const POLICY = "lints_v1";
export const HOLDOUT_POLICY = "fit_holdout";
// Share of visitors who get the plain fit-score order instead (the MVP), assigned by a hash of their anon id:
// fixed per visitor, never adaptive, so the two arms can be compared directly and the bandit can't drift unseen.
export const HOLDOUT_SHARE = 0.15;

const BETA = { intercept: 0.15, fit: 0.45, load: -0.2, verified: 0.04 }; // linear P(accept)
const NOISE_VAR = 0.2; // Bernoulli variance, roughly
const S_U = 0.15; // prior sd of the maker effect
const P_BASE = 0.4; // expected accept rate a maker effect is measured against
const CAP_PRICE = 0.15; // shadow price on used capacity
const FLOOR = 0.35; // fit below this is only shown if nothing better is left
const EPS = 0.05; // share of slates drawn uniformly (keeps every propensity > 0 for off-policy evaluation)
const DRAWS = 200; // Monte Carlo draws for the propensities
const NO_ANSWER_HOURS = 48; // a request still pending after this counts as "didn't answer" (0)

export type RankInput = { id: string; fit: number; verified: boolean; capacity: number | null };
export type MakerState = { uMean: number; uSd: number; loadRatio: number };
export type RankedSlot = { maker_id: string; position: number; score: number; fit: number; propensity: number; is_promoted: false };
export type RankResult = {
  policy: string;
  holdout_share: number;
  posterior_version: string;
  n_eligible: number;
  k: number;
  results: RankedSlot[];
};

/** Per maker: outcomes of their requests (accepted = 1; declined, expired, or pending > 48 h = 0;
 *  pending < 48 h is not counted yet) and accepts this calendar month. */
async function makerStates(inputs: RankInput[]): Promise<Map<string, MakerState & { n: number; acc: number }>> {
  const ids = inputs.map((c) => c.id);
  const since = new Date(Date.now() - 90 * 24 * 3600 * 1000).toISOString();
  const monthStart = new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), 1)).toISOString();
  const { data, error } = await createAdminSupabase()
    .from("requests")
    .select("maker_id, status, responded_at, created_at")
    .in("maker_id", ids)
    .in("status", ["accepted", "declined", "expired", "pending"])
    .gte("created_at", since);
  if (error) console.error("ranker: requests query failed", error.message);

  const agg = new Map<string, { n: number; acc: number; resid: number; month: number }>();
  for (const id of ids) agg.set(id, { n: 0, acc: 0, resid: 0, month: 0 });
  const noAnswerBefore = new Date(Date.now() - NO_ANSWER_HOURS * 3600 * 1000).toISOString();
  for (const r of data ?? []) {
    const a = agg.get(r.maker_id);
    if (!a) continue;
    if (r.status === "pending" && r.created_at > noAnswerBefore) continue; // may still answer
    const y = r.status === "accepted" ? 1 : 0;
    a.n += 1;
    a.acc += y;
    a.resid += y - P_BASE;
    if (y && (r.responded_at ?? r.created_at) >= monthStart) a.month += 1;
  }
  const out = new Map<string, MakerState & { n: number; acc: number }>();
  for (const c of inputs) {
    const a = agg.get(c.id)!;
    // Conjugate normal: u | data ~ N(sum(resid) / (n + noise/s_u^2), 1 / (n/noise + 1/s_u^2))
    const prec = a.n / NOISE_VAR + 1 / (S_U * S_U);
    out.set(c.id, {
      n: a.n,
      acc: a.acc,
      uMean: a.resid / NOISE_VAR / prec,
      uSd: Math.sqrt(1 / prec),
      loadRatio: c.capacity && c.capacity > 0 ? a.month / c.capacity : 0,
    });
  }
  return out;
}

function gaussian(rng: () => number): number {
  const u = 1 - rng();
  const v = rng();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

function topK(scores: number[], k: number): number[] {
  return scores
    .map((s, i) => [s, i] as const)
    .sort((a, b) => b[0] - a[0])
    .slice(0, k)
    .map(([, i]) => i);
}

/** Pure Thompson step (no I/O): slate, per-candidate propensity and model score. Exported for checks. */
export function thompsonSlate(
  cands: { fit: number; verified: boolean; state: MakerState }[],
  k: number,
  rng: () => number = Math.random,
): { slate: number[]; propensity: number[]; score: number[] } {
  const n = cands.length;
  if (n === 0) return { slate: [], propensity: [], score: [] };
  const base = cands.map(
    (c) => BETA.intercept + BETA.fit * c.fit + BETA.load * c.state.loadRatio + BETA.verified * (c.verified ? 1 : 0) + c.state.uMean,
  );
  const penalty = cands.map((c) => CAP_PRICE * c.state.loadRatio + (c.fit < FLOOR ? 10 : 0));
  const counts = new Array(n).fill(0);
  let first: number[] = [];
  let firstRaw: number[] = [];
  for (let d = 0; d < DRAWS; d++) {
    const raw = base.map((b, i) => b + cands[i].state.uSd * gaussian(rng));
    const top = topK(
      raw.map((r, i) => r - penalty[i]),
      k,
    );
    for (const i of top) counts[i] += 1;
    if (d === 0) {
      first = top;
      firstRaw = raw;
    }
  }
  const kk = Math.min(k, n);
  const propensity = counts.map((c) => (1 - EPS) * (c / DRAWS) + EPS * (kk / n));
  let slate = first;
  if (rng() < EPS) {
    const idx = [...Array(n).keys()];
    for (let i = n - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [idx[i], idx[j]] = [idx[j], idx[i]];
    }
    slate = idx.slice(0, kk);
  }
  return { slate, propensity, score: firstRaw };
}

/** The latest suggestion slate shown to this visitor (last 24 h), to link a sent brief back to the ranking
 *  decision. Suggestions are logged before the brief exists, so the link is made when the brief is sent. */
export async function latestShown(visitor: string): Promise<{ id: string; policy: string; makerIds: string[] } | null> {
  const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
  const { data, error } = await createAdminSupabase()
    .from("events")
    .select("id, arm, properties")
    .eq("name", "results_shown")
    .eq("anon_id", visitor)
    .gte("created_at", since)
    .order("created_at", { ascending: false })
    .limit(1);
  if (error || !data?.[0]) return null;
  const props = data[0].properties as { results?: { maker_id?: string }[] } | null;
  return {
    id: data[0].id,
    policy: data[0].arm ?? "",
    makerIds: (props?.results ?? []).map((r) => r.maker_id ?? "").filter(Boolean),
  };
}

function hash(s: string): string {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return (h >>> 0).toString(16);
}

/** Which ranking arm a visitor is in: stable hash of their anon id. */
export function assignArm(unit: string | null): string {
  if (!unit) return POLICY;
  const h = parseInt(hash(`${unit}:ranker-holdout`), 16) % 1000;
  return h < HOLDOUT_SHARE * 1000 ? HOLDOUT_POLICY : POLICY;
}

/** Plain fit order (the MVP), deterministic: propensity 1 for the shown slots. */
function fitSlate(fits: number[], k: number) {
  const slate = topK(fits, k);
  return { slate, propensity: fits.map((_, i) => (slate.includes(i) ? 1 : 0)), score: fits };
}

/** Rank Gemini-scored candidates into a slate of k. Makers at monthly capacity are left out (unless all are).
 *  `unit` (the visitor's anon id) decides the arm: Thompson sampling, or the fit-order holdout. */
export async function rankSlate(inputs: RankInput[], k = 5, unit: string | null = null): Promise<RankResult> {
  const states = await makerStates(inputs);
  let eligible = inputs.filter((c) => states.get(c.id)!.loadRatio < 1);
  if (eligible.length === 0) eligible = inputs;
  const policy = assignArm(unit);
  const { slate, propensity, score } =
    policy === HOLDOUT_POLICY
      ? fitSlate(
          eligible.map((c) => c.fit),
          k,
        )
      : thompsonSlate(
          eligible.map((c) => ({ fit: c.fit, verified: c.verified, state: states.get(c.id)! })),
          k,
        );
  const version = hash(
    eligible
      .map((c) => `${c.id}:${states.get(c.id)!.n}:${states.get(c.id)!.acc}`)
      .sort()
      .join("|"),
  );
  return {
    policy,
    holdout_share: HOLDOUT_SHARE,
    posterior_version: version,
    n_eligible: eligible.length,
    k,
    results: slate.map((i, pos) => ({
      maker_id: eligible[i].id,
      position: pos + 1,
      score: Math.round(score[i] * 1e4) / 1e4,
      fit: Math.round(eligible[i].fit * 1e3) / 1e3,
      propensity: Math.round(propensity[i] * 1e4) / 1e4,
      is_promoted: false,
    })),
  };
}
