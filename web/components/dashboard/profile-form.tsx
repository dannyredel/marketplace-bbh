// Maker profile form (create + edit). Plain server form posting to the saveProfile action.
import Link from "next/link";
import { saveProfile } from "@/app/studio/actions";
import { NamePicker } from "@/components/signup/name-picker";
import { isCreatorName, randomCreatorName } from "@/lib/shared/art-names";
import { BERLIN_AREAS, ui } from "@/lib/shared/ui";
import type { CategoryTree } from "@/lib/server/makers";
import type { Tables } from "@/lib/shared/database.types";

type Props = {
  maker: Tables<"makers"> | null;
  priv: Pick<Tables<"maker_private">, "name" | "contact_email" | "phone"> | null;
  defaultEmail: string | null;
  defaultAlias?: string | null; // name picked at /signup, if they came that way
  categories: CategoryTree;
  selectedCategoryIds: string[];
};

export function ProfileForm({ maker, priv, defaultEmail, defaultAlias, categories, selectedCategoryIds }: Props) {
  const isNew = !maker;
  const selected = new Set(selectedCategoryIds);
  return (
    <form action={saveProfile} className="flex flex-col gap-space-lg">
      <section className={`${ui.card} flex flex-col gap-space-md`}>
        <h2 className="font-headline-sm text-headline-sm text-on-surface">About you</h2>
        <div className="grid grid-cols-1 gap-space-md sm:grid-cols-2">
          {/* Not a <Field>/<label>: a label would forward clicks anywhere in it to the Reroll button. */}
          <div className="flex flex-col gap-space-xs">
            <span className={ui.label}>Studio name shown on Mecenas</span>
            <NamePicker kind="creator" initial={maker?.alias ?? (defaultAlias && isCreatorName(defaultAlias) ? defaultAlias : firstStudioName())} />
            <span className={ui.hint}>Generated for you. Keep it, or reroll as often as you like.</span>
          </div>
          <Field label="Where in Berlin">
            <select name="district" defaultValue={maker?.district ?? ""} className={ui.input}>
              <option value="">Choose…</option>
              {BERLIN_AREAS.map((a) => <option key={a}>{a}</option>)}
            </select>
          </Field>
        </div>
        <Field label="Short bio" hint="What you make, how, and what you love doing on commission. 2–4 sentences.">
          <textarea name="bio" rows={4} defaultValue={maker?.bio ?? ""} className={ui.input} />
        </Field>
        <div className="grid grid-cols-1 gap-space-md sm:grid-cols-2">
          <Field label="Website / portfolio" hint="We link back to it">
            <input name="website" defaultValue={maker?.website ?? ""} className={ui.input} placeholder="yourstudio.com" />
          </Field>
          <Field label="Instagram">
            <input name="instagram" defaultValue={maker?.instagram ?? ""} className={ui.input} placeholder="@yourstudio" />
          </Field>
        </div>
      </section>

      <section className={`${ui.card} flex flex-col gap-space-md`}>
        <h2 className="font-headline-sm text-headline-sm text-on-surface">What you make</h2>
        <p className={ui.hint}>Pick everything that fits. Buyers browse by these.</p>
        <div className="flex flex-col gap-space-md">
          {categories.map((top) => (
            <fieldset key={top.id} className="flex flex-col gap-space-xs">
              <legend className={ui.label}>{top.name}</legend>
              <div className="mt-space-xs flex flex-wrap gap-space-sm">
                {top.children.map((c) => (
                  <label key={c.id} className="cursor-pointer">
                    <input type="checkbox" name="categories" value={c.id} defaultChecked={selected.has(c.id)} className="peer sr-only" />
                    <span className="inline-block rounded-full border border-outline-variant bg-surface-container px-space-md py-1.5 font-label-lg text-label-lg text-on-surface-variant transition-colors peer-checked:border-primary peer-checked:bg-tertiary-fixed peer-checked:text-primary peer-focus-visible:ring-2 peer-focus-visible:ring-primary">
                      {c.name}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
          ))}
        </div>
      </section>

      <section className={`${ui.card} flex flex-col gap-space-md`}>
        <h2 className="font-headline-sm text-headline-sm text-on-surface">Commissions</h2>
        <label className="flex items-center gap-space-sm font-body-md text-body-md text-on-surface">
          <input type="checkbox" name="takes_commissions" defaultChecked={maker?.takes_commissions ?? true} className="accent-primary" />
          I take commissions
        </label>
        <div className="grid grid-cols-1 gap-space-md sm:grid-cols-2">
          <Field label="Typical price from (€)">
            <input name="price_min" type="number" min={0} defaultValue={maker?.price_min ?? ""} className={ui.input} placeholder="150" />
          </Field>
          <Field label="Typical price up to (€)">
            <input name="price_max" type="number" min={0} defaultValue={maker?.price_max ?? ""} className={ui.input} placeholder="900" />
          </Field>
          <Field label="How custom can you go?">
            <select name="customisation_level" defaultValue={maker?.customisation_level ?? ""} className={ui.input}>
              <option value="">Choose…</option>
              <option value="as-is">I sell what I make (no custom work)</option>
              <option value="variations">Variations (size, colour, glaze…)</option>
              <option value="fully-bespoke">Fully bespoke, made to the brief</option>
            </select>
          </Field>
          <Field label="Typical turnaround (weeks)">
            <input name="lead_time_weeks" type="number" min={0} defaultValue={maker?.lead_time_days ? Math.round(maker.lead_time_days / 7) : ""} className={ui.input} placeholder="3" />
          </Field>
          <Field label="Commissions you can take per month">
            <input name="monthly_capacity" type="number" min={0} defaultValue={maker?.monthly_capacity ?? ""} className={ui.input} placeholder="2" />
          </Field>
          <label className="flex items-center gap-space-sm self-end pb-space-sm font-body-md text-body-md text-on-surface">
            <input type="checkbox" name="ships" defaultChecked={maker?.ships ?? false} className="accent-primary" />
            I can ship outside Berlin
          </label>
        </div>
      </section>

      <section className={`${ui.card} flex flex-col gap-space-md`}>
        <h2 className="font-headline-sm text-headline-sm text-on-surface">Private details</h2>
        <p className={ui.hint}>Never shown publicly. Your email is only shared with a buyer after you accept their request.</p>
        <div className="grid grid-cols-1 gap-space-md sm:grid-cols-3">
          <Field label="Full name">
            <input name="name" defaultValue={priv?.name ?? ""} className={ui.input} autoComplete="name" />
          </Field>
          <Field label="Email for requests">
            <input name="contact_email" type="email" defaultValue={priv?.contact_email ?? defaultEmail ?? ""} className={ui.input} />
          </Field>
          <Field label="Phone (optional)">
            <input name="phone" type="tel" defaultValue={priv?.phone ?? ""} className={ui.input} autoComplete="tel" />
          </Field>
        </div>
      </section>

      <section className={`${ui.card} flex flex-col gap-space-md`}>
        <h2 className="font-headline-sm text-headline-sm text-on-surface">Help us help you (optional)</h2>
        <div className="grid grid-cols-1 gap-space-md sm:grid-cols-2">
          <Field label="How do clients find you today?">
            <input name="how_clients_find_you" defaultValue={maker?.how_clients_find_you ?? ""} className={ui.input} placeholder="Instagram, markets, word of mouth…" />
          </Field>
          <Field label="Share of your income from commissions (%)">
            <input name="commission_income_share" type="number" min={0} max={100} defaultValue={maker?.commission_income_share ?? ""} className={ui.input} placeholder="30" />
          </Field>
        </div>
      </section>

      {isNew && (
        <section className={`${ui.card} flex flex-col gap-space-sm`}>
          <label className="flex items-start gap-space-sm font-body-md text-body-md text-on-surface">
            <input type="checkbox" name="pledge" required className="mt-1 accent-primary" />
            <span>I make my work by hand. I won&apos;t list AI-generated work.</span>
          </label>
          <label className="flex items-start gap-space-sm font-body-md text-body-md text-on-surface">
            <input type="checkbox" name="consent" required className="mt-1 accent-primary" />
            <span>
              Mecenas may show the photos I upload on my profile. (See the <Link href="/privacy" className="underline">privacy note</Link>.)
            </span>
          </label>
        </section>
      )}

      <div className="flex justify-end">
        <button type="submit" className={ui.primary}>{isNew ? "Create my profile" : "Save profile"}</button>
      </div>
    </form>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-space-xs">
      <span className={ui.label}>{label}</span>
      {children}
      {hint && <span className={ui.hint}>{hint}</span>}
    </label>
  );
}

/** First suggested studio name (kept out of the component body: render purity). */
function firstStudioName() {
  return randomCreatorName();
}
