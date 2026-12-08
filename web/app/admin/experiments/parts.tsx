// Small presentational pieces for the experiments console (server components, no state).
import type { Readout } from "@/lib/server/stats";

export const pct = (x: number | null | undefined) =>
  x === null || x === undefined || Number.isNaN(x) ? "–" : `${(x * 100).toFixed(1)}%`;
export const pp = (x: number | null | undefined) =>
  x === null || x === undefined ? "–" : `${x >= 0 ? "+" : ""}${(x * 100).toFixed(1)} pp`;

const VERDICT: Record<Readout["status"], { title: string; text: string; tone: string; icon: "pulse" | "check" | "cross" | "dash" }> = {
  "not enough data": {
    title: "Not enough data",
    text: "Each arm needs at least 5 visitors with an outcome before the test can say anything.",
    tone: "border-outline-variant bg-surface-container text-on-surface",
    icon: "dash",
  },
  "keep running": {
    title: "Keep collecting",
    text: "The always-valid band still includes zero: no winner yet. Checking again later is safe.",
    tone: "border-[#E9C46A] bg-[#FDF3DC] text-[#6B4700]",
    icon: "pulse",
  },
  "treatment better": {
    title: "Treatment better",
    text: "The band is entirely above zero. This holds however often the page was checked.",
    tone: "border-primary bg-primary-fixed text-[#1F2A18]",
    icon: "check",
  },
  "control better": {
    title: "Control better",
    text: "The band is entirely below zero: the new variant does worse.",
    tone: "border-error bg-[#F9DEDC] text-[#410E0B]",
    icon: "cross",
  },
};

function Icon({ kind }: { kind: "pulse" | "check" | "cross" | "dash" }) {
  const common = { width: 28, height: 28, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2.2, strokeLinecap: "round" as const };
  if (kind === "check") return <svg {...common}><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>;
  if (kind === "cross") return <svg {...common}><path d="M6 6l12 12M18 6L6 18" /></svg>;
  if (kind === "dash") return <svg {...common}><path d="M6 12h12" /></svg>;
  return (
    <svg {...common}>
      <circle cx="12" cy="12" r="3.5" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="8" className="origin-center animate-ping" strokeOpacity={0.5} />
    </svg>
  );
}

export function VerdictBanner({ status, extra }: { status: Readout["status"]; extra?: string }) {
  const v = VERDICT[status];
  return (
    <div className={`flex items-start gap-space-md rounded-xl border p-space-md ${v.tone}`}>
      <Icon kind={v.icon} />
      <div>
        <p className="font-headline-sm text-headline-sm">{v.title}</p>
        <p className="font-body-md text-body-md opacity-90">
          {v.text}
          {extra ? ` ${extra}` : ""}
        </p>
      </div>
    </div>
  );
}

export function StatusChip({ status }: { status: "draft" | "running" | "stopped" }) {
  const tone =
    status === "running"
      ? "bg-primary-fixed text-[#1F2A18]"
      : status === "stopped"
        ? "bg-[#F9DEDC] text-[#410E0B]"
        : "bg-surface-container-highest text-on-surface-variant";
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-label-md text-label-md ${tone}`}>
      {status === "running" && <span className="h-1.5 w-1.5 rounded-full bg-primary" />}
      {status}
    </span>
  );
}

export function Kpi({ label, value, sub, accent }: { label: string; value: string; sub?: string; accent?: "control" | "treatment" }) {
  const bar = accent === "treatment" ? "bg-[#D99A0B]" : accent === "control" ? "bg-[#8A8E85]" : "bg-transparent";
  return (
    <div className="relative overflow-hidden rounded-xl border border-outline-variant bg-surface-container-lowest p-space-md">
      <span className={`absolute inset-y-0 left-0 w-1 ${bar}`} />
      <p className="font-label-md text-label-md uppercase tracking-wider text-on-surface-variant">{label}</p>
      <p className="font-headline-md text-headline-md tabular-nums text-on-surface">{value}</p>
      {sub && <p className="font-body-sm text-body-sm tabular-nums text-on-surface-variant">{sub}</p>}
    </div>
  );
}

/** Compact interval row: band = always-valid interval, mark = estimate, dashed line = zero. */
export function IntervalBar({ lo, hi, mark, domain = [-0.3, 0.3] }: { lo: number | null; hi: number | null; mark: number | null; domain?: [number, number] }) {
  if (lo === null || hi === null || mark === null) return <span className="font-body-sm text-body-sm text-on-surface-variant">–</span>;
  const bx = (v: number) => ((Math.max(domain[0], Math.min(domain[1], v)) - domain[0]) / (domain[1] - domain[0])) * 300;
  const color = lo > 0 ? "#4A5D3E" : hi < 0 ? "#B3261E" : "#B07C00";
  return (
    <svg viewBox="0 0 300 18" preserveAspectRatio="none" className="h-[18px] w-full min-w-[140px]" aria-hidden="true">
      <line x1={bx(0)} x2={bx(0)} y1={0} y2={18} stroke="#8A8E85" strokeDasharray="2 2" />
      <rect x={bx(lo)} y={6} width={Math.max(2, bx(hi) - bx(lo))} height={6} rx={3} fill={color} fillOpacity={0.3} />
      <rect x={bx(mark) - 1.5} y={2} width={3} height={14} rx={1.5} fill={color} />
    </svg>
  );
}
