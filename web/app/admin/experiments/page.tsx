// Experiments console: list of all experiments (admin only).
// Registry: web/lib/shared/experiments.ts · live overrides: experiment_settings · maths: web/lib/server/stats.ts.
import { Suspense } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getSessionUser, isAdmin } from "@/lib/server/makers";
import { EXPERIMENTS, METRICS } from "@/lib/shared/experiments";
import { liveExperiment } from "@/lib/server/experiments";
import { readExperiment } from "@/lib/server/experiment-metrics";
import { ui } from "@/lib/shared/ui";
import { IntervalBar, StatusChip, pct, pp } from "./parts";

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

const daysSince = (iso: string | null) => (iso ? Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 864e5)) : null);

async function Experiments() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (!isAdmin(user.email)) notFound();

  const rows = await Promise.all(
    EXPERIMENTS.map(async (base) => {
      const exp = await liveExperiment(base.key);
      if (exp.status === "draft") return { exp, r: null, error: null };
      try {
        return { exp, r: await readExperiment(exp), error: null };
      } catch (e) {
        return { exp, r: null, error: String(e) };
      }
    }),
  );

  return (
    <div className="flex flex-col gap-space-lg">
      <div className="flex flex-wrap items-baseline justify-between gap-space-sm">
        <div>
          <p className={ui.label}>Admin · Experimentation platform</p>
          <h1 className="font-headline-lg text-headline-lg text-on-surface">Experiments</h1>
        </div>
        <Link href="/admin" className={ui.secondary}>
          Back to admin
        </Link>
      </div>
      <p className="max-w-[760px] font-body-md text-body-md text-on-surface-variant">
        Every experiment is a config entry. Visitors are assigned by a fixed hash of their anon id, counted from their first
        exposure, and read out with always-valid inference: you can check as often as you like without creating fake wins.
      </p>

      <div className="grid gap-space-md md:grid-cols-2">
        {rows.map(({ exp, r, error }) => {
          const [c, t] = exp.variants;
          return (
            <Link
              key={exp.key}
              href={`/admin/experiments/${exp.key}`}
              className={`${ui.card} flex flex-col gap-space-sm transition-shadow hover:shadow-md`}
            >
              <div className="flex items-start justify-between gap-space-sm">
                <h2 className="font-headline-sm text-headline-sm text-on-surface">{exp.title}</h2>
                <StatusChip status={exp.status} />
              </div>
              <p className={ui.hint}>
                {Math.round(c.weight * 100)}/{Math.round(t.weight * 100)} split
                {exp.startedAt ? ` · day ${(daysSince(exp.startedAt) ?? 0) + 1}` : ""} · primary: {METRICS[exp.metric].label}
              </p>
              {error && <p className="font-body-sm text-body-sm text-error">Readout failed: {error}</p>}
              {!r && !error && <p className={ui.hint}>Draft: everyone gets the control, nothing is logged yet.</p>}
              {r && (
                <>
                  <div className="grid grid-cols-3 gap-space-sm font-body-sm text-body-sm tabular-nums text-on-surface">
                    <div>
                      <p className="text-on-surface-variant">Visitors</p>
                      <p>
                        {r.exposures[0]} · {r.exposures[1]}
                      </p>
                    </div>
                    <div>
                      <p className="text-on-surface-variant">Rate</p>
                      <p>
                        {pct(r.primary.rate[0])} · {pct(r.primary.rate[1])}
                      </p>
                    </div>
                    <div>
                      <p className="text-on-surface-variant">Difference</p>
                      <p>{pp(r.primary.theta)}</p>
                    </div>
                  </div>
                  <IntervalBar lo={r.primary.lo} hi={r.primary.hi} mark={r.primary.theta} />
                  <p className="font-label-md text-label-md text-on-surface">
                    {r.primary.status}
                    {r.srm.mismatch && <span className="text-error"> · split check failed</span>}
                  </p>
                </>
              )}
            </Link>
          );
        })}
      </div>

      <div className={`${ui.card} flex flex-wrap items-center justify-between gap-space-md`}>
        <div>
          <p className={ui.label}>Simulated replay</p>
          <p className="font-body-md text-body-md text-on-surface">
            No traffic yet? See how a readout unfolds with a real effect, and with no effect at all.
          </p>
        </div>
        <div className="flex gap-space-sm">
          <Link href="/admin/experiments/ranker?view=effect" className={ui.secondary}>
            Real effect
          </Link>
          <Link href="/admin/experiments/ranker?view=aa" className={ui.secondary}>
            No effect (A/A)
          </Link>
        </div>
      </div>
    </div>
  );
}
