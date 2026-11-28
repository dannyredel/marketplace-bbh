// Experiment readouts (admin only). Registry: web/lib/shared/experiments.ts. Maths: web/lib/server/stats.ts.
import { Suspense } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getSessionUser, isAdmin } from "@/lib/server/makers";
import { EXPERIMENTS, METRICS, type Experiment } from "@/lib/shared/experiments";
import { readExperiment, type ExperimentReadout } from "@/lib/server/experiment-metrics";
import type { Readout } from "@/lib/server/stats";
import { ui } from "@/lib/shared/ui";

export const metadata = { title: "Experiments" };

export default function ExperimentsPage() {
  return (
    <main className="mx-auto w-full max-w-[1100px] px-margin-mobile py-space-xl md:px-margin">
      <Suspense fallback={<p className={ui.hint}>Loading…</p>}>
        <Experiments />
      </Suspense>
    </main>
  );
}

const pct = (x: number | null | undefined) => (x === null || x === undefined || Number.isNaN(x) ? "–" : `${(x * 100).toFixed(1)}%`);
const pp = (x: number | null) => (x === null ? "–" : `${x >= 0 ? "+" : ""}${(x * 100).toFixed(1)} pp`);
const clip = (x: number | null) => (x === null ? null : Math.max(-1, Math.min(1, x)));

async function Experiments() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (!isAdmin(user.email)) notFound();

  const results = await Promise.all(
    EXPERIMENTS.map(async (exp) => {
      if (exp.status === "draft") return { exp, readout: null, error: null };
      try {
        return { exp, readout: await readExperiment(exp), error: null };
      } catch (e) {
        return { exp, readout: null, error: String(e) };
      }
    }),
  );

  return (
    <div className="flex flex-col gap-space-lg">
      <div className="flex flex-wrap items-baseline justify-between gap-space-sm">
        <h1 className="font-headline-lg text-headline-lg text-on-surface">Experiments</h1>
        <Link href="/admin" className={ui.secondary}>
          Back to admin
        </Link>
      </div>
      <p className={ui.hint}>
        Real data. Each visitor is assigned by a fixed hash of their anon id and counted from their first exposure. Readouts use
        always-valid inference (mSPRT), so you can check this page as often as you like without creating fake wins. At small
        numbers the honest answer is &ldquo;keep running&rdquo;.
      </p>
      {results.map(({ exp, readout, error }) => (
        <ExperimentCard key={exp.key} exp={exp} r={readout} error={error} />
      ))}
    </div>
  );
}

function ExperimentCard({ exp, r, error }: { exp: Experiment; r: ExperimentReadout | null; error: string | null }) {
  const [control, treatment] = exp.variants;
  return (
    <article className={`${ui.card} flex flex-col gap-space-md`}>
      <div>
        <h2 className="font-headline-sm text-headline-sm text-on-surface">{exp.title}</h2>
        <p className="font-body-md text-body-md text-on-surface-variant">{exp.question}</p>
        <p className={ui.hint}>
          {exp.status} · split {Math.round(control.weight * 100)}/{Math.round(treatment.weight * 100)} · unit: {exp.unit}
          {exp.startedAt ? ` · since ${new Date(exp.startedAt).toLocaleString("en-GB", { timeZone: "Europe/Berlin" })}` : ""} · τ ={" "}
          {exp.tau}, α = {exp.alpha}
        </p>
      </div>
      {error && <p className="text-error">Readout failed: {error}</p>}
      {!r && !error && <p className={ui.hint}>Draft: not running, everyone gets the control. No exposures are logged.</p>}
      {r && (
        <>
          <p className={ui.hint}>
            Exposed visitors: {control.label} {r.exposures[0]} · {treatment.label} {r.exposures[1]}
            {" · "}
            {r.srm.mismatch ? (
              <span className="text-error">Sample ratio mismatch (p = {r.srm.pValue.toExponential(1)}): don&apos;t trust this readout</span>
            ) : (
              <>split check OK (p = {r.srm.pValue.toFixed(2)})</>
            )}
            {r.switched > 0 && <span className="text-error"> · {r.switched} visitors seen in both arms</span>}
          </p>
          <MetricTable exp={exp} title="Primary" rd={r.primary} pending={r.primary.pending} />
          {r.secondary.map((s) => (
            <MetricTable key={s.metric} exp={exp} title="Secondary" rd={s} />
          ))}
          {r.guardrails.map((g) => (
            <p key={g.metric} className="font-body-md text-body-md text-on-surface">
              <span className={ui.label}>Guardrail</span> {METRICS[g.metric].label}: {control.label} {pct(g.value[0])} (n {g.n[0]}) ·{" "}
              {treatment.label} {pct(g.value[1])} (n {g.n[1]})
            </p>
          ))}
        </>
      )}
    </article>
  );
}

function MetricTable({
  exp,
  title,
  rd,
  pending,
}: {
  exp: Experiment;
  title: string;
  rd: Readout & { metric: keyof typeof METRICS };
  pending?: [number, number];
}) {
  const m = METRICS[rd.metric];
  const tone =
    rd.status === "treatment better" ? "text-primary" : rd.status === "control better" ? "text-error" : "text-on-surface-variant";
  return (
    <div className="flex flex-col gap-space-xs">
      <p className="font-body-md text-body-md text-on-surface">
        <span className={ui.label}>{title}</span> {m.label}
      </p>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[520px] text-left font-body-sm text-body-sm text-on-surface">
          <thead className="text-on-surface-variant">
            <tr>
              <th className="py-1 pr-4 font-normal">Arm</th>
              <th className="py-1 pr-4 font-normal">Visitors</th>
              <th className="py-1 pr-4 font-normal">Converted</th>
              <th className="py-1 pr-4 font-normal">Rate</th>
              {pending && <th className="py-1 pr-4 font-normal">Pending (&lt; 48 h)</th>}
            </tr>
          </thead>
          <tbody>
            {exp.variants.map((v, i) => (
              <tr key={v.key} className="border-t border-outline-variant">
                <td className="py-1 pr-4">{v.label}</td>
                <td className="py-1 pr-4 tabular-nums">{rd.n[i]}</td>
                <td className="py-1 pr-4 tabular-nums">{rd.conversions[i]}</td>
                <td className="py-1 pr-4 tabular-nums">{pct(rd.rate[i])}</td>
                {pending && <td className="py-1 pr-4 tabular-nums">{pending[i]}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="font-body-sm text-body-sm text-on-surface">
        Difference {pp(rd.theta)} · always-valid 95% interval [{pp(clip(rd.lo))}, {pp(clip(rd.hi))}] · p ={" "}
        {rd.pValue >= 1 ? "1" : rd.pValue.toFixed(3)} · <span className={`font-label-lg ${tone}`}>{rd.status}</span>
      </p>
      <p className={ui.hint}>{m.note}</p>
    </div>
  );
}
