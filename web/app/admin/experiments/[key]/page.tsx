// One experiment: verdict, KPIs, the difference over time with its always-valid band, metrics, guardrails and controls.
// ?view=real (default) | effect | aa  — the last two are clearly labelled simulated replays.
import { Suspense } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getSessionUser, isAdmin } from "@/lib/server/makers";
import { createAdminSupabase } from "@/lib/server/supabase";
import { getExperiment, METRICS, type Experiment } from "@/lib/shared/experiments";
import { liveExperiment } from "@/lib/server/experiments";
import { readExperiment } from "@/lib/server/experiment-metrics";
import { simulate } from "@/lib/server/experiment-sim";
import type { Readout } from "@/lib/server/stats";
import { ui } from "@/lib/shared/ui";
import { LiftChart } from "../lift-chart";
import { IntervalBar, Kpi, StatusChip, VerdictBanner, pct, pp } from "../parts";
import { updateExperiment } from "../actions";

export const metadata = { title: "Experiment" };

type Props = { params: Promise<{ key: string }>; searchParams: Promise<{ view?: string }> };

export default function ExperimentPage(props: Props) {
  return (
    <main className="mx-auto w-full max-w-[1100px] px-margin-mobile py-space-xl md:px-margin">
      <Suspense fallback={<p className={ui.hint}>Loading…</p>}>
        <Detail {...props} />
      </Suspense>
    </main>
  );
}

const VIEWS = [
  { key: "real", label: "Real data" },
  { key: "effect", label: "Simulated: real effect" },
  { key: "aa", label: "Simulated: no effect (A/A)" },
] as const;

async function Detail({ params, searchParams }: Props) {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (!isAdmin(user.email)) notFound();
  const { key } = await params;
  const { view = "real" } = await searchParams;
  if (!getExperiment(key)) notFound();
  const exp = await liveExperiment(key);
  const sim = view === "effect" || view === "aa" ? simulate(exp, view) : null;

  let real: Awaited<ReturnType<typeof readExperiment>> | null = null;
  let error: string | null = null;
  if (!sim && exp.status !== "draft") {
    try {
      real = await readExperiment(exp);
    } catch (e) {
      error = String(e);
    }
  }
  const primary: Readout | null = sim ?? real?.primary ?? null;
  const exposures = sim?.exposures ?? real?.exposures ?? [0, 0];
  const srmP = sim?.srmP ?? real?.srm.pValue ?? 1;
  const verdictAt = primary?.path.find((p) => p.p < exp.alpha)?.units ?? null;
  const [c, t] = exp.variants;

  return (
    <div className="flex flex-col gap-space-lg">
      <div className="flex flex-wrap items-start justify-between gap-space-sm">
        <div className="max-w-[760px]">
          <Link href="/admin/experiments" className={`${ui.hint} hover:underline`}>
            ← Experiments
          </Link>
          <div className="mt-1 flex flex-wrap items-center gap-space-sm">
            <h1 className="font-headline-lg text-headline-lg text-on-surface">{exp.title}</h1>
            <StatusChip status={exp.status} />
          </div>
          <p className="font-body-md text-body-md text-on-surface-variant">{exp.question}</p>
          <p className={ui.hint}>
            {c.label} vs {t.label} · {Math.round(c.weight * 100)}/{Math.round(t.weight * 100)} by visitor hash
            {exp.startedAt ? ` · phase started ${new Date(exp.startedAt).toLocaleString("en-GB", { timeZone: "Europe/Berlin" })}` : ""} ·
            τ = {exp.tau}, α = {exp.alpha}
          </p>
        </div>
      </div>

      <nav className="flex flex-wrap gap-space-xs rounded-xl bg-surface-container p-1" aria-label="Data source">
        {VIEWS.map((v) => (
          <Link
            key={v.key}
            href={`/admin/experiments/${key}${v.key === "real" ? "" : `?view=${v.key}`}`}
            className={`rounded-lg px-space-md py-space-xs font-label-lg text-label-lg ${
              view === v.key || (v.key === "real" && !sim) ? "bg-surface-container-lowest text-on-surface shadow-sm" : "text-on-surface-variant hover:text-on-surface"
            }`}
          >
            {v.label}
          </Link>
        ))}
      </nav>

      {sim && (
        <p className="rounded-lg border border-dashed border-[#B07C00] bg-[#FDF3DC] px-space-md py-space-sm font-body-sm text-body-sm text-[#6B4700]">
          <b>SIMULATED.</b> One simulated run of {sim.exposures[0] + sim.exposures[1]} visitors over {sim.days} days, base rate 20%,
          true effect {pp(sim.truth)}. Not real data; it shows how the readout behaves once traffic arrives.
          {sim.naivePeek && view === "aa" && " There is no real difference here, yet a naive test checked after every visitor declares a winner."}
        </p>
      )}
      {error && <p className="text-error">Readout failed: {error}</p>}
      {!sim && exp.status === "draft" && <p className={ui.hint}>Draft: not running, everyone gets the control and nothing is logged.</p>}

      {primary && (
        <>
          <VerdictBanner
            status={primary.status}
            extra={verdictAt ? `Reached after ${verdictAt.toLocaleString("en-GB")} visitors.` : undefined}
          />

          <div className="grid grid-cols-2 gap-space-sm md:grid-cols-4">
            <Kpi
              label="Visitors"
              value={`${exposures[0] + exposures[1]}`}
              sub={`${exposures[0]} · ${exposures[1]} · split check ${srmP < 0.001 ? "FAILED" : "OK"}`}
            />
            <Kpi label={c.label} value={pct(primary.rate[0])} sub={`${primary.conversions[0]} of ${primary.n[0]}`} accent="control" />
            <Kpi label={t.label} value={pct(primary.rate[1])} sub={`${primary.conversions[1]} of ${primary.n[1]}`} accent="treatment" />
            <Kpi
              label="Difference"
              value={pp(primary.theta)}
              sub={primary.lo !== null ? `band ${pp(Math.max(-1, primary.lo))} to ${pp(Math.min(1, primary.hi!))}` : "–"}
            />
          </div>

          <section className={`${ui.card} flex flex-col gap-space-sm`}>
            <div className="flex flex-wrap items-baseline justify-between gap-space-sm">
              <h2 className="font-headline-sm text-headline-sm text-on-surface">How sure are we, over time</h2>
              <p className={ui.hint}>{METRICS[exp.metric].label}</p>
            </div>
            <p className={ui.hint}>
              The line is the difference between arms after each visitor; the shaded band is where the true difference can be,
              valid at every look. A verdict comes only when the band leaves zero.
            </p>
            <LiftChart
              points={primary.path}
              naivePeek={sim?.naivePeek ?? null}
              verdictAt={verdictAt}
              truth={sim ? sim.truth : null}
            />
          </section>
        </>
      )}

      {real && !sim && <MetricsCard exp={exp} r={real} />}
      {!sim && <Controls exp={exp} />}
    </div>
  );
}

function MetricsCard({ exp, r }: { exp: Experiment; r: Awaited<ReturnType<typeof readExperiment>> }) {
  const rows = [
    { title: "Primary", rd: r.primary, pending: r.primary.pending },
    ...r.secondary.map((s) => ({ title: "Secondary", rd: s, pending: null as [number, number] | null })),
  ];
  return (
    <section className={`${ui.card} flex flex-col gap-space-sm`}>
      <h2 className="font-headline-sm text-headline-sm text-on-surface">Metrics</h2>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-left font-body-sm text-body-sm text-on-surface">
          <thead className="text-on-surface-variant">
            <tr>
              <th className="py-1 pr-3 font-normal">Metric</th>
              <th className="py-1 pr-3 font-normal">{exp.variants[0].label}</th>
              <th className="py-1 pr-3 font-normal">{exp.variants[1].label}</th>
              <th className="py-1 pr-3 font-normal">Difference</th>
              <th className="w-[200px] py-1 pr-3 font-normal">Always-valid band</th>
              <th className="py-1 font-normal">Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ title, rd, pending }) => (
              <tr key={rd.metric} className="border-t border-outline-variant align-middle">
                <td className="py-2 pr-3">
                  <span className="text-on-surface-variant">{title}</span> {METRICS[rd.metric].label}
                  {pending && (pending[0] || pending[1]) ? (
                    <span className="block text-on-surface-variant">pending &lt; 48 h: {pending[0]} · {pending[1]}</span>
                  ) : null}
                </td>
                <td className="py-2 pr-3 tabular-nums">{pct(rd.rate[0])} <span className="text-on-surface-variant">({rd.n[0]})</span></td>
                <td className="py-2 pr-3 tabular-nums">{pct(rd.rate[1])} <span className="text-on-surface-variant">({rd.n[1]})</span></td>
                <td className="py-2 pr-3 tabular-nums">{pp(rd.theta)}</td>
                <td className="py-2 pr-3"><IntervalBar lo={rd.lo} hi={rd.hi} mark={rd.theta} /></td>
                <td className="py-2">{rd.status}</td>
              </tr>
            ))}
            {r.guardrails.map((g) => (
              <tr key={g.metric} className="border-t border-outline-variant">
                <td className="py-2 pr-3"><span className="text-on-surface-variant">Guardrail</span> {METRICS[g.metric].label}</td>
                <td className="py-2 pr-3 tabular-nums">{pct(g.value[0])} <span className="text-on-surface-variant">({g.n[0]})</span></td>
                <td className="py-2 pr-3 tabular-nums">{pct(g.value[1])} <span className="text-on-surface-variant">({g.n[1]})</span></td>
                <td className="py-2 pr-3 tabular-nums" colSpan={3}>
                  <span className="text-on-surface-variant">watched, not tested</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className={ui.hint}>{METRICS[r.primary.metric].note}</p>
    </section>
  );
}

async function Controls({ exp }: { exp: Experiment }) {
  const { data: log, error } = await createAdminSupabase()
    .from("experiment_changes")
    .select("change, reason, changed_by, created_at")
    .eq("key", exp.key)
    .order("created_at", { ascending: false })
    .limit(8);
  const controlShare = Math.round(exp.variants[0].weight * 100);
  return (
    <section className={`${ui.card} flex flex-col gap-space-md`}>
      <div>
        <h2 className="font-headline-sm text-headline-sm text-on-surface">Controls</h2>
        <p className={ui.hint}>
          Stopping serves the control to everyone (kill switch). Changing the split starts a new phase: the readout then counts
          from that moment, so visitors assigned under different splits are never mixed.
        </p>
      </div>
      {error && (
        <p className="font-body-sm text-body-sm text-error">
          Controls are read-only until the <code>experiment_settings</code> migration is applied ({error.message}).
        </p>
      )}
      <form action={updateExperiment} className="flex flex-col gap-space-sm">
        <input type="hidden" name="key" value={exp.key} />
        <label className="flex flex-col gap-1">
          <span className={ui.label}>Reason (logged)</span>
          <input name="reason" maxLength={300} placeholder="e.g. ranker proven, moving to a long-term holdout" className={ui.input} />
        </label>
        <div className="flex flex-wrap gap-space-sm">
          {exp.status !== "running" ? (
            <button name="op" value="start" className={ui.primary}>
              Start
            </button>
          ) : (
            <button name="op" value="stop" className={ui.secondary}>
              Stop (everyone gets control)
            </button>
          )}
          {controlShare !== 50 && (
            <button name="op" value="split:50" className={ui.secondary}>
              Split 50/50 (test)
            </button>
          )}
          {controlShare !== 5 && (
            <button name="op" value="split:5" className={ui.secondary}>
              5% control (long-term holdout)
            </button>
          )}
        </div>
      </form>
      {log && log.length > 0 && (
        <div>
          <p className={ui.label}>Change log</p>
          <ul className="mt-1 flex flex-col gap-1 font-body-sm text-body-sm text-on-surface">
            {log.map((l, i) => (
              <li key={i} className="tabular-nums">
                {new Date(l.created_at).toLocaleString("en-GB", { timeZone: "Europe/Berlin" })} · {l.changed_by ?? "?"} ·{" "}
                <code className="text-on-surface-variant">{JSON.stringify(l.change)}</code>
                {l.reason ? ` · ${l.reason}` : ""}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
