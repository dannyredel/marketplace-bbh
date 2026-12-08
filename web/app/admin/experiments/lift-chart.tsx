"use client";
// The difference between arms over time with its always-valid 95% band, which narrows as visitors arrive.
// Ported from mobile-gaming-case/web/src/lib/components/LiftChart.svelte (plain SVG, no chart library).
import { useMemo, useState } from "react";

export type LiftPoint = { units: number; theta: number; lo: number; hi: number; p: number };

const W = 760;
const H = 300;
const M = { l: 52, r: 96, t: 18, b: 40 };
const TREAT = "#B07C00"; // treatment line (3:1 on the light surface)
const BAND = "#D99A0B"; // band fill, low opacity
const INK = "#1B1C1A";
const MUTED = "#5F6359";
const GRID = "#E3E4DF";

const pp = (v: number) => `${v >= 0 ? "+" : ""}${(v * 100).toFixed(1)} pp`;

export function LiftChart({
  points,
  naivePeek,
  verdictAt,
  truth,
  label = "Treatment − control",
}: {
  points: LiftPoint[];
  naivePeek?: number | null; // where a naive test checked after every visitor would have stopped
  verdictAt?: number | null; // first look where the always-valid test was significant
  truth?: number | null; // simulated only: the real effect
  label?: string;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const g = useMemo(() => {
    if (points.length === 0) return null;
    const maxN = points[points.length - 1].units;
    // Fit the band after the first few looks (the first ones are huge), always include 0, clamp to a readable range.
    const fitFrom = points.filter((p) => p.units >= Math.max(20, maxN * 0.08));
    const src = fitFrom.length ? fitFrom : points;
    let lo = Math.min(0, ...src.map((p) => p.lo), truth ?? 0);
    let hi = Math.max(0, ...src.map((p) => p.hi), truth ?? 0);
    lo = Math.max(lo, -0.3);
    hi = Math.min(hi, 0.3);
    const step = [0.01, 0.02, 0.05, 0.1].find((s) => (hi - lo) / s <= 7) ?? 0.1;
    lo = Math.floor(lo / step) * step;
    hi = Math.ceil(hi / step) * step;
    const x = (n: number) => M.l + (n / maxN) * (W - M.l - M.r);
    const y = (v: number) => M.t + ((hi - Math.max(lo, Math.min(hi, v))) / (hi - lo)) * (H - M.t - M.b);
    const band =
      "M" +
      points.map((p) => `${x(p.units).toFixed(1)},${y(p.hi).toFixed(1)}`).join("L") +
      "L" +
      [...points]
        .reverse()
        .map((p) => `${x(p.units).toFixed(1)},${y(p.lo).toFixed(1)}`)
        .join("L") +
      "Z";
    const line = "M" + points.map((p) => `${x(p.units).toFixed(1)},${y(p.theta).toFixed(1)}`).join("L");
    const ticks: number[] = [];
    for (let v = lo; v <= hi + 1e-9; v += step) ticks.push(Math.round(v * 1000) / 1000);
    const xTicks = [0, 0.25, 0.5, 0.75, 1].map((f) => Math.round(f * maxN));
    return { maxN, x, y, band, line, ticks, xTicks };
  }, [points, truth]);

  if (!g) return <p className="font-body-sm text-body-sm text-on-surface-variant">No looks yet: the chart starts once each arm has 5 visitors with an outcome.</p>;
  const last = points[points.length - 1];
  const hp = hover !== null ? points[hover] : null;
  const atN = (n: number) => points.reduce((best, p) => (Math.abs(p.units - n) < Math.abs(best.units - n) ? p : best), points[0]);

  function onMove(e: React.PointerEvent<SVGRectElement>) {
    const r = (e.currentTarget.ownerSVGElement as SVGSVGElement).getBoundingClientRect();
    const sx = ((e.clientX - r.left) / r.width) * W;
    const n = ((sx - M.l) / (W - M.l - M.r)) * g!.maxN;
    let i = 0;
    for (let k = 0; k < points.length; k++) if (Math.abs(points[k].units - n) < Math.abs(points[i].units - n)) i = k;
    setHover(i);
  }

  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={`${label} over time, latest ${pp(last.theta)}`}>
        <defs>
          <clipPath id="plot">
            <rect x={M.l} y={M.t} width={W - M.l - M.r} height={H - M.t - M.b} />
          </clipPath>
        </defs>
        {g.ticks.map((t) => (
          <g key={t}>
            <line x1={M.l} x2={W - M.r} y1={g.y(t)} y2={g.y(t)} stroke={GRID} strokeWidth={1} />
            <text x={M.l - 8} y={g.y(t) + 4} textAnchor="end" fontSize={11} fill={MUTED} className="tabular-nums">
              {t === 0 ? "0" : pp(t).replace(".0 pp", " pp")}
            </text>
          </g>
        ))}
        {g.xTicks.map((n) => (
          <text key={n} x={g.x(n)} y={H - M.b + 18} textAnchor="middle" fontSize={11} fill={MUTED} className="tabular-nums">
            {n.toLocaleString("en-GB")}
          </text>
        ))}
        <text x={(M.l + W - M.r) / 2} y={H - 4} textAnchor="middle" fontSize={11} fill={MUTED}>
          Visitors with an outcome
        </text>
        <line x1={M.l} x2={W - M.r} y1={g.y(0)} y2={g.y(0)} stroke={MUTED} strokeDasharray="4 4" strokeWidth={1} />
        <g clipPath="url(#plot)">
          <path d={g.band} fill={BAND} fillOpacity={0.22} />
          {truth != null && (
            <line x1={M.l} x2={W - M.r} y1={g.y(truth)} y2={g.y(truth)} stroke={INK} strokeOpacity={0.5} strokeDasharray="2 3" strokeWidth={1.2} />
          )}
          <path d={g.line} fill="none" stroke={TREAT} strokeWidth={2.2} strokeLinejoin="round" />
        </g>
        {truth != null && (
          <text
            x={W - M.r + 6}
            y={g.y(truth) + (Math.abs(g.y(truth) - g.y(last.theta)) < 16 ? 20 : 4)}
            fontSize={10.5}
            fill={INK}
            fillOpacity={0.7}
          >
            true effect {pp(truth)}
          </text>
        )}
        {naivePeek != null && naivePeek <= g.maxN && (
          <g>
            <line x1={g.x(naivePeek)} x2={g.x(naivePeek)} y1={M.t} y2={H - M.b} stroke="#B3261E" strokeOpacity={0.55} strokeDasharray="3 3" />
            <circle cx={g.x(naivePeek)} cy={g.y(atN(naivePeek).theta)} r={5} fill="#fff" stroke="#B3261E" strokeWidth={2} />
            <text x={g.x(naivePeek) + 6} y={M.t + 12} fontSize={10.5} fill="#B3261E">
              a naive test would stop here (&ldquo;significant&rdquo;)
            </text>
          </g>
        )}
        {verdictAt != null && (
          <g>
            <line x1={g.x(verdictAt)} x2={g.x(verdictAt)} y1={M.t} y2={H - M.b} stroke="#4A5D3E" strokeOpacity={0.7} strokeDasharray="3 3" />
            <text x={g.x(verdictAt) + 6} y={M.t + 26} fontSize={10.5} fill="#4A5D3E">
              always-valid verdict
            </text>
          </g>
        )}
        <circle cx={g.x(last.units)} cy={g.y(last.theta)} r={4.5} fill={TREAT} stroke="#fff" strokeWidth={2} />
        <text x={g.x(last.units) + 9} y={g.y(last.theta) + 4} fontSize={12} fontWeight={600} fill={INK} className="tabular-nums">
          {pp(last.theta)}
        </text>
        {hp && (
          <g pointerEvents="none">
            <line x1={g.x(hp.units)} x2={g.x(hp.units)} y1={M.t} y2={H - M.b} stroke={INK} strokeOpacity={0.35} />
            <circle cx={g.x(hp.units)} cy={g.y(hp.theta)} r={4} fill={TREAT} stroke="#fff" strokeWidth={1.5} />
          </g>
        )}
        <rect
          x={M.l}
          y={M.t}
          width={W - M.l - M.r}
          height={H - M.t - M.b}
          fill="transparent"
          onPointerMove={onMove}
          onPointerLeave={() => setHover(null)}
        />
      </svg>
      {hp && (
        <div
          className="pointer-events-none absolute top-2 rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-2 font-body-sm text-body-sm text-on-surface shadow-sm"
          style={{ left: `${Math.min(70, (g.x(hp.units) / W) * 100)}%` }}
        >
          <div className="tabular-nums">{hp.units.toLocaleString("en-GB")} visitors</div>
          <div className="tabular-nums">
            Difference <b>{pp(hp.theta)}</b>
          </div>
          <div className="tabular-nums text-on-surface-variant">
            95% band {pp(Math.max(-1, hp.lo))} to {pp(Math.min(1, hp.hi))}
          </div>
          <div className="tabular-nums text-on-surface-variant">always-valid p = {hp.p >= 1 ? "1" : hp.p.toFixed(3)}</div>
        </div>
      )}
      <div className="mt-1 flex flex-wrap gap-x-5 gap-y-1 font-body-sm text-body-sm text-on-surface-variant">
        <span className="inline-flex items-center gap-2">
          <span className="inline-block h-[2px] w-5" style={{ background: TREAT }} /> {label}
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="inline-block h-3 w-5 rounded-sm" style={{ background: BAND, opacity: 0.3 }} /> always-valid 95% band
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="inline-block w-5 border-t border-dashed" style={{ borderColor: MUTED }} /> no difference
        </span>
      </div>
    </div>
  );
}
