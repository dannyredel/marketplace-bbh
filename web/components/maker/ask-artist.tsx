"use client";
// "Ask about this artist": a small chat that answers from the artist's information sheet.
// Posts to /api/makers/:id/ask (contract: web/lib/shared/ASSISTANT.md).
import { useRef, useState } from "react";
import { ui } from "@/lib/shared/ui";
import { VoiceButton } from "@/components/voice/voice-button";

type Turn = { role: "buyer" | "assistant"; text: string; unanswered?: boolean };

const ERRORS: Record<string, string> = {
  rate_limited: "You've asked a lot of questions today. Send a brief and the artist will answer through Mecenas.",
  not_configured: "The assistant isn't switched on yet. Send a brief and the artist will answer through Mecenas.",
  maker_unavailable: "This artist isn't taking questions right now.",
  default: "The assistant couldn't answer just now. Please try again.",
};

// `suggestions` come from suggestedQuestions() in lib/shared/commission-info.ts: only questions the sheet answers.
export function AskArtist({ makerId, alias, suggestions = [] }: { makerId: string; alias: string; suggestions?: string[] }) {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [question, setQuestion] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const end = useRef<HTMLDivElement>(null);

  async function ask(text: string) {
    const q = text.trim();
    if (q.length < 3 || busy) return;
    setBusy(true);
    setError(null);
    setQuestion("");
    const history = turns.map(({ role, text }) => ({ role, text }));
    setTurns((t) => [...t, { role: "buyer", text: q }]);
    try {
      const res = await fetch(`/api/makers/${makerId}/ask`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: q, history }),
      });
      const data = await res.json();
      if (data.ok) setTurns((t) => [...t, { role: "assistant", text: data.answer, unanswered: data.answered === false }]);
      else setError(ERRORS[data.error] ?? ERRORS.default);
    } catch {
      setError(ERRORS.default);
    } finally {
      setBusy(false);
      setTimeout(() => end.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 50);
    }
  }

  return (
    <div className={`${ui.card} flex flex-col gap-space-md`}>
      <div className="flex items-start gap-space-sm">
        <span className="material-symbols-outlined text-primary">forum</span>
        <div>
          <h2 className="font-headline-sm text-headline-sm text-on-surface">Ask about {alias}</h2>
          <p className={ui.hint}>
            Our assistant answers from {alias}&apos;s own information sheet. Anything else, just include it in your brief.
          </p>
        </div>
      </div>

      {turns.length === 0 ? (
        <div className="flex flex-wrap gap-space-xs">
          {suggestions.map((s) => (
            <button key={s} type="button" onClick={() => ask(s)} disabled={busy}
              className="rounded-full border border-outline-variant bg-surface-container px-space-md py-1 text-left font-body-sm text-body-sm text-on-surface transition-colors hover:bg-surface-container-highest">
              {s}
            </button>
          ))}
        </div>
      ) : (
        <div className="flex max-h-96 flex-col gap-space-sm overflow-y-auto pr-1" aria-live="polite">
          {turns.map((t, i) => (
            <div key={i} className={`flex ${t.role === "buyer" ? "justify-end" : "justify-start"}`}>
              <div
                className={`max-w-[85%] rounded-xl px-space-md py-space-sm font-body-md text-body-md ${
                  t.role === "buyer" ? "bg-primary text-on-primary" : "bg-surface-container text-on-surface"
                }`}
              >
                {t.text}
                {t.unanswered && (
                  <a href="#request" className="mt-1 flex items-center gap-1 font-label-md text-label-md text-primary hover:underline">
                    <span className="material-symbols-outlined text-[14px]">edit_note</span>Add it to your brief
                  </a>
                )}
              </div>
            </div>
          ))}
          {busy && <div className="font-body-sm text-body-sm text-on-surface-variant">Checking {alias}&apos;s information…</div>}
          <div ref={end} />
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          ask(question);
        }}
        className="flex items-center gap-space-xs"
      >
        <input
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          maxLength={500}
          placeholder={`Ask a question about ${alias}'s commissions…`}
          aria-label={`Ask a question about ${alias}`}
          className={ui.input}
        />
        <VoiceButton where="ask" onText={(t) => setQuestion((q) => (q.trim() ? `${q.trim()} ${t}` : t).slice(0, 500))} />
        <button type="submit" disabled={busy || question.trim().length < 3} className={ui.primary}>Ask</button>
      </form>
      {error && <p className="font-body-sm text-body-sm text-error">{error}</p>}
    </div>
  );
}
