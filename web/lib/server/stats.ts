// Always-valid readouts for experiments: mSPRT (Johari, Pekelis & Walsh 2017) + sample ratio mismatch check.
// Port of modelling/experiments/msprt.py (the Python file has the derivation and the A/A peeking simulation;
// this port reproduces its reference values to 1e-6).

const MIN_PER_ARM = 5;

export type MsprtStep = { theta: number; invLambda: number; lo: number; hi: number };

/** One look at a two-arm conversion test. null if either arm has fewer than 5 units. */
export function msprtStep(sa: number, na: number, sb: number, nb: number, tau = 0.1, alpha = 0.05): MsprtStep | null {
  if (na < MIN_PER_ARM || nb < MIN_PER_ARM) return null;
  const pa = sa / na;
  const pb = sb / nb;
  // Floor the variance so 0/n or n/n doesn't give V = 0.
  const pav = Math.min(Math.max(pa, 0.5 / na), 1 - 0.5 / na);
  const pbv = Math.min(Math.max(pb, 0.5 / nb), 1 - 0.5 / nb);
  const V = (pav * (1 - pav)) / na + (pbv * (1 - pbv)) / nb;
  const t2 = tau * tau;
  const theta = pb - pa;
  const logLam = 0.5 * Math.log(V / (V + t2)) + (t2 * theta * theta) / (2 * V * (V + t2));
  const half = Math.sqrt(((V * (V + t2)) / t2) * (Math.log((V + t2) / V) - 2 * Math.log(alpha)));
  return { theta, invLambda: Math.exp(-logLam), lo: theta - half, hi: theta + half };
}

export type Readout = {
  n: [number, number];
  conversions: [number, number];
  rate: [number, number];
  theta: number | null; // treatment - control
  lo: number | null;
  hi: number | null;
  pValue: number; // always valid: running minimum of 1/Lambda over every look
  status: "not enough data" | "keep running" | "treatment better" | "control better";
  path: PathPoint[]; // the readout after each look (downsampled), for the chart over time
};

export type PathPoint = { units: number; at?: string; theta: number; lo: number; hi: number; p: number; rateA: number; rateB: number };

/** Sequential readout over units in time order. arm 0 = control, 1 = treatment; y = 0/1. Looks after every unit. */
export function sequentialReadout(
  units: { arm: 0 | 1; y: number; at?: string }[],
  tau = 0.1,
  alpha = 0.05,
  higherIsBetter = true,
  maxPoints = 160,
): Readout {
  const s: [number, number] = [0, 0];
  const n: [number, number] = [0, 0];
  let p = 1;
  let last: MsprtStep | null = null;
  const all: PathPoint[] = [];
  for (let i = 0; i < units.length; i++) {
    const u = units[i];
    s[u.arm] += u.y;
    n[u.arm] += 1;
    const step = msprtStep(s[0], n[0], s[1], n[1], tau, alpha);
    if (step) {
      p = Math.min(p, step.invLambda);
      last = step;
      all.push({ units: i + 1, at: u.at, theta: step.theta, lo: step.lo, hi: step.hi, p, rateA: s[0] / n[0], rateB: s[1] / n[1] });
    }
 }
  const every = Math.max(1, Math.ceil(all.length / maxPoints));
  const path = all.filter((_, i) => i % every === 0 || i === all.length - 1);
  let status: Readout["status"] = last ? "keep running" : "not enough data";
  if (last && p < alpha) status = (last.theta > 0) === higherIsBetter ? "treatment better" : "control better";
  return {
    n,
    conversions: s,
    rate: [n[0] ? s[0] / n[0] : 0, n[1] ? s[1] / n[1] : 0],
    theta: last?.theta ?? null,
    lo: last?.lo ?? null,
    hi: last?.hi ?? null,
    pValue: p,
    status,
    path,
  };
}

/** Complementary error function (Abramowitz & Stegun 7.1.26, |error| < 1.5e-7). */
function erfc(x: number): number {
  const t = 1 / (1 + 0.3275911 * Math.abs(x));
  const y =
    t * (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429)))) * Math.exp(-x * x);
  return x >= 0 ? y : 2 - y;
}

/** Sample ratio mismatch: chi-square goodness of fit of exposure counts vs the configured weights (2 arms, 1 df).
 *  A p-value below 0.001 means assignment or exposure logging is broken; don't trust the readout. */
export function srmCheck(counts: number[], weights: number[]): { chi2: number; pValue: number; mismatch: boolean } {
  const total = counts.reduce((a, b) => a + b, 0);
  if (total === 0) return { chi2: 0, pValue: 1, mismatch: false };
  const chi2 = counts.reduce((acc, c, i) => {
    const e = total * weights[i];
    return acc + (e > 0 ? ((c - e) * (c - e)) / e : 0);
  }, 0);
  const pValue = counts.length === 2 ? erfc(Math.sqrt(chi2 / 2)) : NaN;
  return { chi2, pValue, mismatch: pValue < 0.001 };
}
