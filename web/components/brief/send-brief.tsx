"use client";
// Step 2 of the brief page: Mecenas suggests artists who fit, the buyer picks up to 3 and sends the brief.
// Posts to /api/briefs/suggest and /api/briefs (contract: web/lib/shared/BRIEFS.md).
import { useState } from "react";
import Link from "next/link";
import { ui } from "@/lib/shared/ui";

export type BriefDraft = {
  description: string;
  medium: string;
  mood: string;
  colours: string;
  imageNotes: string;
  generatedPath: string | null;
  uploadPaths: string[];
  inputMode: "form" | "voice";
};

export type Suggestion = {
  id: string; alias: string; slug: string; district: string | null; priceRange: string | null;
  image: string | null; reason: string; verified: boolean;
};

const MAX_PICK = 3;
const BUDGETS = [
  { value: "", label: "Not sure yet" },
  { value: "<100", label: "Under €100" },
  { value: "100-300", label: "€100 – 300" },
  { value: "300-800", label: "€300 – 800" },
  { value: "800+", label: "€800 +" },
];
const ERRORS: Record<string, string> = {
  invalid_input: "Please describe your idea in a sentence or two.",
  no_makers: "Please pick at least one artist.",
  rate_limited: "You've sent a lot of requests in the last hour. Please try again later.",
  duplicate: "You've already sent this brief to these artists.",
  maker_unavailable: "Those artists aren't taking requests right now. Please pick others.",
  server: "Something went wrong on our side. Please try again in a minute.",
};

export type BriefAccount = { displayName: string | null } | null;
export const DRAFT_KEY = "mecenas_brief_draft"; // localStorage: survives the sign-in round trip (new tab from email)

export function SendBrief({
  draft,
  preselected = null,
  account = null,
  onBeforeSignIn,
}: {
  draft: BriefDraft;
  preselected?: Suggestion | null;
  account?: BriefAccount;
  onBeforeSignIn?: (picked: string[]) => void;
}) {
  // From an artist's page: that artist is already chosen; "Suggest more artists" can add others.
  const [suggestions, setSuggestions] = useState<Suggestion[] | null>(preselected ? [preselected] : null);
  const [picked, setPicked] = useState<string[]>(preselected ? [preselected.id] : []);
  const [state, setState] = useState<"idle" | "finding" | "sending" | "sent">("idle");
  const [sentTo, setSentTo] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const ready = draft.description.trim().length >= 10;

  async function find() {
    setError(null);
    setState("finding");
    try {
      const res = await fetch("/api/briefs/suggest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });
      const data = await res.json();
      if (data.ok) {
        const found: Suggestion[] = data.makers.filter((m: Suggestion) => m.id !== preselected?.id);
        const list = preselected ? [preselected, ...found] : found;
        setSuggestions(list);
        setPicked(preselected ? [preselected.id] : list.slice(0, MAX_PICK).map((m) => m.id));
      } else setError(ERRORS[data.error] ?? ERRORS.server);
    } catch {
      setError(ERRORS.server);
    } finally {
      setState("idle");
    }
  }

  function toggle(id: string) {
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length < MAX_PICK ? [...p, id] : p));
  }

  async function send(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setState("sending");
    const f = new FormData(e.currentTarget);
    try {
      const res = await fetch("/api/briefs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...draft,
          makerIds: picked,
          budget: f.get("budget"),
          deadline: f.get("deadline"),
          website: f.get("website"),
        }),
      });
      const data = await res.json();
      if (data.ok) {
        setSentTo((suggestions ?? []).filter((s) => data.sent.includes(s.id)).map((s) => s.alias));
        setState("sent");
        try { sessionStorage.removeItem("mecenas_brief_image"); localStorage.removeItem(DRAFT_KEY); } catch {}
        return;
      }
      if (data.error === "sign_in") {
        goSignIn("/login?as=buyer");
        return;
      }
      setError(ERRORS[data.error] ?? ERRORS.server);
    } catch {
      setError(ERRORS.server);
    }
    setState("idle");
  }

  /** Keep the brief, remember to come back here after signing in, then go to sign-in / sign-up. */
  function goSignIn(to: string) {
    onBeforeSignIn?.(picked);
    const back = window.location.pathname + window.location.search;
    document.cookie = `bbh_return=${encodeURIComponent(back)}; path=/; max-age=3600; samesite=lax`;
    window.location.href = to;
  }

  if (state === "sent") {
    return (
      <section className={`${ui.card} flex flex-col gap-space-sm`}>
        <span className="material-symbols-outlined text-primary">mark_email_read</span>
        <h2 className="font-headline-md text-headline-md text-on-surface">Your brief is on its way</h2>
        <p className="font-body-md text-body-md text-on-surface">
          Sent to {sentTo.join(", ")}. Each artist replies with yes or no and a quote, usually within a day. We&apos;ll
          email you as soon as they do.
        </p>
      </section>
    );
  }

  return (
    <section id="send" className={`${ui.card} flex scroll-mt-24 flex-col gap-space-md`}>
      <div className="flex flex-col gap-space-xs">
        <p className="font-label-md text-label-md uppercase tracking-widest text-secondary">Step 2</p>
        <h2 className="font-headline-md text-headline-md text-on-surface">Find the right artists</h2>
        <p className={ui.hint}>
          We suggest artists whose work, style and information fit your brief. Pick up to {MAX_PICK}; each one replies
          with yes or no and a quote. A preview image is optional.
        </p>
      </div>

      {preselected && suggestions?.length === 1 && (
        <div className="flex flex-wrap items-center gap-space-sm">
          <span className={ui.hint}>Sending to {preselected.alias}. You can add up to {MAX_PICK - 1} more artists.</span>
          <button type="button" onClick={find} disabled={!ready || state === "finding"} className={ui.secondary}>
            {state === "finding" ? "Finding artists…" : "Suggest more artists"}
          </button>
        </div>
      )}

      {!suggestions && (
        <div>
          <button type="button" onClick={find} disabled={!ready || state === "finding"} className={ui.primary}>
            {state === "finding" ? "Finding artists…" : "Suggest artists for my brief"}
          </button>
          {!ready && <p className={`${ui.hint} mt-space-xs`}>Describe your idea above first.</p>}
        </div>
      )}

      {suggestions && suggestions.length === 0 && (
        <p className={ui.hint}>
          No artists are open for commissions yet. <Link href="/" className="text-primary underline">Browse the site</Link> or try again soon.
        </p>
      )}

      {suggestions && suggestions.length > 0 && (
        <>
          <div className="grid grid-cols-1 gap-space-sm sm:grid-cols-2 lg:grid-cols-3">
            {suggestions.map((s) => {
              const on = picked.includes(s.id);
              return (
                <label
                  key={s.id}
                  className={`flex cursor-pointer flex-col overflow-hidden rounded-xl border-2 bg-surface-container-lowest transition-colors ${
                    on ? "border-primary" : "border-outline-variant hover:border-outline"
                  }`}
                >
                  <div className="relative aspect-[4/3] bg-surface-container">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {s.image && <img src={s.image} alt="" className="h-full w-full object-cover" />}
                    <input type="checkbox" checked={on} onChange={() => toggle(s.id)} className="absolute right-space-sm top-space-sm h-5 w-5 accent-[#4A5D3E]" aria-label={`Send to ${s.alias}`} />
                  </div>
                  <div className="flex flex-col gap-1 p-space-md">
                    <div className="flex items-center gap-space-xs">
                      <span className="font-headline-sm text-headline-sm text-on-surface">{s.alias}</span>
                      {s.verified && <span className="material-symbols-outlined text-[16px] text-primary" title="Verified">verified</span>}
                    </div>
                    <span className={ui.hint}>{[s.district, s.priceRange].filter(Boolean).join(" · ")}</span>
                    <span className="font-body-sm text-body-sm text-on-surface">{s.reason}</span>
                    <Link href={`/m/${s.slug}`} target="_blank" className="font-label-md text-label-md text-primary hover:underline">
                      View profile
                    </Link>
                  </div>
                </label>
              );
            })}
          </div>

          <form onSubmit={send} className="flex flex-col gap-space-md border-t border-outline-variant pt-space-md">
            <div className="grid grid-cols-1 gap-space-md sm:grid-cols-2">
              <label className="flex flex-col gap-space-xs">
                <span className={ui.label}>Budget</span>
                <select name="budget" className={ui.input} defaultValue="">
                  {BUDGETS.map((b) => <option key={b.value} value={b.value}>{b.label}</option>)}
                </select>
              </label>
              <label className="flex flex-col gap-space-xs">
                <span className={ui.label}>Needed by (optional)</span>
                <input name="deadline" type="date" className={ui.input} />
              </label>
            </div>
            <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
            {account ? (
              <div className="flex flex-wrap items-center gap-space-md">
                <button type="submit" disabled={picked.length === 0 || state === "sending"} className={ui.primary}>
                  {state === "sending" ? "Sending…" : `Send brief to ${picked.length} artist${picked.length === 1 ? "" : "s"}`}
                </button>
                <span className={ui.hint}>
                  {account.displayName ? (
                    <>Sending as <strong className="text-on-surface">{account.displayName}</strong>.</>
                  ) : (
                    "Sending from your account."
                  )}{" "}
                  The artist only sees your brief, never your name or email.
                </span>
              </div>
            ) : (
              <div className="flex flex-col gap-space-sm rounded-xl border border-outline-variant bg-surface-container p-space-md">
                <p className="font-body-md text-body-md text-on-surface">
                  To send your brief, join Mecenas or sign in. It takes a minute, your brief is kept, and you&apos;ll come
                  straight back here. Artists never see your name or email.
                </p>
                <div className="flex flex-wrap gap-space-sm">
                  <button type="button" onClick={() => goSignIn("/signup?role=buyer")} disabled={picked.length === 0} className={ui.primary}>
                    Create a free account
                  </button>
                  <button type="button" onClick={() => goSignIn("/login?as=buyer")} disabled={picked.length === 0} className={ui.secondary}>
                    Sign in
                  </button>
                </div>
              </div>
            )}
          </form>
        </>
      )}
      {error && <p className="font-body-sm text-body-sm text-error">{error}</p>}
    </section>
  );
}
