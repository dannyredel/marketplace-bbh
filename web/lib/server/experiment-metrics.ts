// Experiment readouts from the events and requests tables (piece 4 + 5 of the platform plan).
// Unit = visitor (anon id). A visitor enters an experiment at their first `exposure` event after startedAt.
// The same metric definitions as SQL (for ClickHouse / the Supabase SQL editor): analytics/experiments.sql.
import { createAdminSupabase } from "@/lib/server/supabase";
import { METRICS, type Experiment, type MetricKey } from "@/lib/shared/experiments";
import { sequentialReadout, srmCheck, type Readout } from "@/lib/server/stats";

const WINDOW_H = 48;
const PAGE = 1000;

type Exposed = { anon: string; arm: 0 | 1; at: string };
type Req = { id: string; brief_id: string | null; status: string; created_at: string; responded_at: string | null };

async function fetchAll<T>(query: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>) {
  const out: T[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await query(from, from + PAGE - 1);
    if (error) throw new Error(error.message);
    out.push(...(data ?? []));
    if (!data || data.length < PAGE) return out;
  }
}

const hoursBetween = (a: string, b: string) => (new Date(b).getTime() - new Date(a).getTime()) / 3.6e6;

export type ExperimentReadout = {
  exp: Experiment;
  exposures: [number, number];
  switched: number; // visitors seen in both arms (should be 0)
  srm: { pValue: number; mismatch: boolean };
  primary: Readout & { metric: MetricKey; pending: [number, number] };
  secondary: (Readout & { metric: MetricKey })[];
  guardrails: { metric: MetricKey; value: [number | null, number | null]; n: [number, number] }[];
};

export async function readExperiment(exp: Experiment): Promise<ExperimentReadout> {
  const admin = createAdminSupabase();
  const since = exp.startedAt ?? new Date().toISOString();
  const armIndex = new Map(exp.variants.map((v, i) => [v.key, i > 0 ? 1 : 0] as const));

  // 1. Exposures: first exposure per visitor decides their arm.
  const ev = await fetchAll<{ anon_id: string | null; arm: string | null; created_at: string }>((a, b) =>
    admin
      .from("events")
      .select("anon_id, arm, created_at")
      .eq("name", "exposure")
      .eq("experiment", exp.key)
      .gte("created_at", since)
      .order("created_at")
      .range(a, b),
  );
  const first = new Map<string, Exposed>();
  const arms = new Map<string, Set<string>>();
  for (const e of ev) {
    if (!e.anon_id || !e.arm || !armIndex.has(e.arm)) continue;
    if (!arms.has(e.anon_id)) arms.set(e.anon_id, new Set());
    arms.get(e.anon_id)!.add(e.arm);
    if (!first.has(e.anon_id)) first.set(e.anon_id, { anon: e.anon_id, arm: armIndex.get(e.arm)!, at: e.created_at });
  }
  const units = [...first.values()];
  const exposures: [number, number] = [units.filter((u) => u.arm === 0).length, units.filter((u) => u.arm === 1).length];
  const switched = [...arms.values()].filter((s) => s.size > 1).length;
  const weights = [exp.variants[0].weight, 1 - exp.variants[0].weight];
  const srm = srmCheck(exposures, weights);

  // 2. Briefs sent by exposed visitors after their first exposure, and those briefs' requests.
  const sent = await fetchAll<{ anon_id: string | null; entity_id: string | null; created_at: string }>((a, b) =>
    admin.from("events").select("anon_id, entity_id, created_at").eq("name", "brief_sent").gte("created_at", since).range(a, b),
  );
  const briefsOf = new Map<string, string[]>();
  for (const s of sent) {
    const u = s.anon_id ? first.get(s.anon_id) : undefined;
    if (!u || !s.entity_id || s.created_at < u.at) continue;
    briefsOf.set(u.anon, [...(briefsOf.get(u.anon) ?? []), s.entity_id]);
  }
  const briefIds = [...new Set([...briefsOf.values()].flat())];
  const reqs: Req[] = [];
  for (let i = 0; i < briefIds.length; i += 200) {
    const { data, error } = await admin
      .from("requests")
      .select("id, brief_id, status, created_at, responded_at")
      .in("brief_id", briefIds.slice(i, i + 200));
    if (error) throw new Error(error.message);
    reqs.push(...(data ?? []));
  }
  const reqsOfBrief = new Map<string, Req[]>();
  for (const r of reqs) if (r.brief_id) reqsOfBrief.set(r.brief_id, [...(reqsOfBrief.get(r.brief_id) ?? []), r]);
  const now = new Date().toISOString();
  const reqsOf = (anon: string) => (briefsOf.get(anon) ?? []).flatMap((b) => reqsOfBrief.get(b) ?? []);

  // 3. Per-visitor outcomes.
  const outcome = (m: MetricKey, u: Exposed): number | null => {
    if (m === "brief_sent_rate") return briefsOf.has(u.anon) ? 1 : 0;
    if (m === "ranker_m1") {
      const rs = reqsOf(u.anon);
      if (rs.some((r) => r.status === "accepted" && r.responded_at && hoursBetween(r.created_at, r.responded_at) <= WINDOW_H)) return 1;
      if (rs.some((r) => r.status === "pending" && hoursBetween(r.created_at, now) < WINDOW_H)) return null; // still open
      return 0;
    }
    return null;
  };
  const readMetric = (m: MetricKey) => {
    const ys = units.map((u) => ({ arm: u.arm, y: outcome(m, u), at: u.at }));
    const pending: [number, number] = [0, 0];
    for (const y of ys) if (y.y === null) pending[y.arm] += 1;
    const r = sequentialReadout(
      ys.filter((y) => y.y !== null) as { arm: 0 | 1; y: number; at: string }[],
      exp.tau,
      exp.alpha,
      METRICS[m].higherIsBetter,
    );
    return { ...r, metric: m, pending };
  };

  // 4. Guardrails (ratio metrics, reported per arm without a test).
  const guardrails = exp.guardrails.map((m) => {
    const num: [number, number] = [0, 0];
    const den: [number, number] = [0, 0];
    if (m === "decline_rate")
      for (const u of units)
        for (const r of reqsOf(u.anon)) {
          const resolved = r.status !== "pending" || hoursBetween(r.created_at, now) >= WINDOW_H;
          if (!resolved) continue;
          den[u.arm] += 1;
          if (r.status !== "accepted") num[u.arm] += 1;
        }
    return { metric: m, value: [den[0] ? num[0] / den[0] : null, den[1] ? num[1] / den[1] : null] as [number | null, number | null], n: den };
  });

  return {
    exp,
    exposures,
    switched,
    srm: { pValue: srm.pValue, mismatch: srm.mismatch },
    primary: readMetric(exp.metric),
    secondary: exp.secondary.map((m) => readMetric(m)),
    guardrails,
  };
}
