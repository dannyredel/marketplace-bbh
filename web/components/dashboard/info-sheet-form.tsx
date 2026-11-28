// Artist information sheet (dashboard). Plain server form → saveCommissionInfo.
// Everything here is public on the profile and is what the "Ask about this artist" assistant answers from.
import { saveCommissionInfo } from "@/app/dashboard/info-actions";
import { SHEET, MAX_ANSWER, completeness, type CommissionInfo } from "@/lib/shared/commission-info";
import { ui } from "@/lib/shared/ui";

export function InfoSheetForm({ info }: { info: CommissionInfo }) {
  const pct = completeness(info);
  return (
    <form action={saveCommissionInfo} className="flex flex-col gap-space-lg">
      <div className={`${ui.card} flex flex-col gap-space-sm`}>
        <div className="flex items-center justify-between gap-space-md">
          <span className={ui.label}>Sheet {pct}% complete</span>
          <span className={ui.hint}>Fill it in at your own pace. Saved answers are public on your profile.</span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-surface-container-high" aria-hidden>
          <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${pct}%` }} />
        </div>
        <p className={ui.hint}>
          Buyers ask our assistant about you before they commission. It answers only from this sheet, so the more you
          fill in, the fewer messages you get. Questions it can&apos;t answer come to you below, and your answers are
          added here automatically.
        </p>
      </div>

      {SHEET.map((section) => (
        <section key={section.title} className={`${ui.card} flex flex-col gap-space-md`}>
          <h3 className="font-headline-sm text-headline-sm text-on-surface">{section.title}</h3>
          {section.questions.map((q) => (
            <label key={q.id} className="flex flex-col gap-space-xs">
              <span className={ui.label}>{q.label}</span>
              {q.long ? (
                <textarea name={q.id} rows={3} maxLength={MAX_ANSWER} defaultValue={info.answers[q.id] ?? ""} placeholder={q.hint} className={ui.input} />
              ) : (
                <input name={q.id} maxLength={MAX_ANSWER} defaultValue={info.answers[q.id] ?? ""} placeholder={q.hint} className={ui.input} />
              )}
            </label>
          ))}
        </section>
      ))}

      {info.faq.length > 0 && (
        <section className={`${ui.card} flex flex-col gap-space-md`}>
          <h3 className="font-headline-sm text-headline-sm text-on-surface">Answers to buyer questions</h3>
          <p className={ui.hint}>Added from questions you answered. Edit them, or clear an answer to remove it.</p>
          {info.faq.map((f, i) => (
            <label key={i} className="flex flex-col gap-space-xs">
              <span className={ui.label}>{f.q}</span>
              <textarea name={`faq_${i}`} rows={2} maxLength={MAX_ANSWER} defaultValue={f.a} className={ui.input} />
            </label>
          ))}
        </section>
      )}

      <div>
        <button type="submit" className={ui.primary}>Save information sheet</button>
      </div>
    </form>
  );
}
