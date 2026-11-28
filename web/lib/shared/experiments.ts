// Experiment registry: one entry per experiment. Adding a test = adding a config row here.
// Plan: docs/plan/build-plan.md ("a thin in-house experimentation platform"). Shared so both halves can read it.
//
// Rules:
// - The first variant is the control. Weights sum to 1.
// - Assignment is a deterministic hash of (unit id, salt), so a visitor never switches arm. Changing weights moves the
//   cut-offs on the same hash: raising the control from 15% to 50% keeps everyone who was already in control.
// - status: "draft" and "stopped" serve the control to everyone and log no exposures (kill switch).
// - Readouts use always-valid inference (mSPRT), so looking at the page as often as you like doesn't create fake wins.

export type MetricKey = "ranker_m1" | "brief_sent_rate" | "decline_rate";

export type Experiment = {
  key: string;
  title: string;
  question: string;
  unit: "visitor"; // the anon id cookie (bbh_anon)
  salt?: string; // defaults to the key
  variants: { key: string; weight: number; label: string }[];
  status: "draft" | "running" | "stopped";
  startedAt: string | null; // readouts count exposures from here
  metric: MetricKey; // primary outcome
  secondary: MetricKey[];
  guardrails: MetricKey[];
  tau: number; // mSPRT mixing sd: the effect size we care about, fixed in advance
  alpha: number;
};

export const METRICS: Record<MetricKey, { label: string; kind: "per_unit" | "ratio"; higherIsBetter: boolean; note: string }> = {
  ranker_m1: {
    label: "Got a match (≥1 suggested artist accepts within 48 h)",
    kind: "per_unit",
    higherIsBetter: true,
    note: "Per exposed visitor: 1 if any request from a brief they sent was accepted within 48 h. Requests still pending under 48 h are excluded and counted as pending.",
  },
  brief_sent_rate: {
    label: "Sent a brief",
    kind: "per_unit",
    higherIsBetter: true,
    note: "Per exposed visitor: 1 if they sent a brief after first exposure.",
  },
  decline_rate: {
    label: "Decline rate (guardrail)",
    kind: "ratio",
    higherIsBetter: false,
    note: "Declined or expired (or pending > 48 h) / answered requests from exposed visitors' briefs.",
  },
};

export const EXPERIMENTS: Experiment[] = [
  {
    key: "ranker",
    title: "A. Ranker: Gemini alone vs Gemini + learning layer",
    question: "Does the learning layer (Thompson sampling on Gemini's fit score) get more artist accepts than Gemini's order alone?",
    unit: "visitor",
    salt: "ranker-holdout", // same salt as the earlier 15% holdout, so those visitors stay in control
    variants: [
      { key: "gemini_only", weight: 0.5, label: "Gemini order (control)" },
      { key: "lints_v1", weight: 0.5, label: "Gemini + Thompson ranker" },
    ],
    status: "running",
    startedAt: "2026-11-28T23:30:00Z",
    metric: "ranker_m1",
    secondary: ["brief_sent_rate"],
    guardrails: ["decline_rate"],
    tau: 0.1,
    alpha: 0.05,
  },
  {
    key: "brief_mode",
    title: "B. Voice vs text brief",
    question: "Does a voice-first brief make more buyers finish and send a brief?",
    unit: "visitor",
    variants: [
      { key: "text", weight: 0.5, label: "Text form (control)" },
      { key: "voice", weight: 0.5, label: "Voice first, text fallback" },
    ],
    status: "draft", // switch to running once the brief form reads getVariant("brief_mode") and logs exposure
    startedAt: null,
    metric: "brief_sent_rate",
    secondary: [],
    guardrails: [],
    tau: 0.1,
    alpha: 0.05,
  },
];

export function getExperiment(key: string): Experiment | undefined {
  return EXPERIMENTS.find((e) => e.key === key);
}
