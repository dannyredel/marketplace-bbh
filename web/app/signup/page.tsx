// Sign up (Stitch: sign_up_mecenas), reworked per Dylan's brief: "Join the Studio", Mecenas palette only, honest
// copy (magic link instead of a password, no escrow/vault/encryption claims), phone check by SMS (Vonage, next step).
import { connection } from "next/server";
import { Suspense } from "react";
import Link from "next/link";
import { ui } from "@/lib/shared/ui";
import { PhoneVerify } from "@/components/signup/phone-verify";
import { NamePicker } from "@/components/signup/name-picker";
import { randomName } from "@/lib/shared/art-names";
import { signUp } from "./actions";
import { safeRedirectPath } from "@/lib/shared/safe-path";

export const metadata = { title: "Join the Studio" };

const ERRORS: Record<string, string> = {
  alias: "Please pick a display name.",
  email: "Please enter a valid email address.",
  privacy: "Please accept the privacy note to continue.",
  send: "We couldn't send the email. Please try again in a minute.",
};

const ROLES = [
  {
    id: "buyer",
    icon: "crop_original",
    title: "Collector",
    kicker: "I'm looking for art",
    text: "Commission one-of-a-kind paintings, ceramics, textiles and design directly from independent Berlin artists.",
    points: [["verified", "Every artist reviewed before going live"], ["handshake", "Stay anonymous, everything through Mecenas"]],
  },
  {
    id: "artist",
    icon: "palette",
    title: "Creator",
    kicker: "I'm an artist",
    text: "Open your own digital studio, receive briefs that fit your work, and decide on every request yourself.",
    points: [["forum", "Our assistant answers buyer questions for you"], ["payments", "You set your price, collectors stay anonymous"]],
  },
] as const;

export default function SignupPage({ searchParams }: PageProps<"/signup">) {
  return (
    <main className="mx-auto w-full max-w-[1440px] px-margin-mobile py-space-xl md:px-margin lg:px-margin-desktop lg:py-24">
      <Suspense fallback={null}>
        <Signup searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Signup({ searchParams }: Pick<PageProps<"/signup">, "searchParams">) {
  await connection(); // uses the clock / random names: render per request, not at build (Next 16)
  const params = await searchParams;
  const role = params.role === "artist" ? "artist" : "buyer";
  const error = typeof params.error === "string" ? ERRORS[params.error] : undefined;

  return (
    <form action={signUp} className="grid grid-cols-1 items-start gap-space-xl lg:grid-cols-12 lg:gap-gutter-desktop">
      {/* Left: intro + role */}
      <section className="flex flex-col gap-space-lg lg:col-span-6 lg:pr-space-lg">
        <span className="inline-flex w-fit items-center gap-2 rounded-full bg-surface-container-high px-3 py-1 font-label-md text-label-md uppercase tracking-wider text-on-surface-variant">
          <span className="h-1.5 w-1.5 rounded-full bg-primary" />Mecenas · Berlin
        </span>
        <h1 className="font-display-lg text-display-lg-mobile leading-tight text-on-surface md:text-display-lg">
          Join the <em className="text-primary">Studio</em>
        </h1>
        <p className="max-w-xl font-body-lg text-body-lg text-on-surface-variant">
          Find and commission your next bespoke piece or own your own digital studio with Mecenas
        </p>

        <div className="flex items-baseline justify-between">
          <span className={ui.label}>Choose how you&apos;ll use Mecenas</span>
          <span className="font-body-sm text-body-sm italic text-on-surface-variant">You can be both, switch any time</span>
        </div>
        <div className="grid grid-cols-1 gap-gutter-mobile sm:grid-cols-2">
          {ROLES.map((r) => (
            <label key={r.id} className="group cursor-pointer">
              <input type="radio" name="role" value={r.id} defaultChecked={role === r.id} className="peer sr-only" />
              <div className="relative flex h-full flex-col gap-space-sm rounded-xl border-2 border-outline-variant bg-surface-container-lowest p-space-md shadow-sm transition-colors peer-checked:border-primary peer-focus-visible:ring-2 peer-focus-visible:ring-primary group-hover:border-outline">
                <div className="flex items-center justify-between">
                  <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-tertiary-fixed text-primary">
                    <span className="material-symbols-outlined">{r.icon}</span>
                  </span>
                </div>
                <div>
                  <p className="font-headline-sm text-headline-sm text-on-surface">{r.title}</p>
                  <p className="font-label-md text-label-md uppercase tracking-wider text-secondary">{r.kicker}</p>
                </div>
                <p className="font-body-sm text-body-sm text-on-surface-variant">{r.text}</p>
                <ul className="mt-auto flex flex-col gap-1 border-t border-outline-variant pt-space-sm">
                  {r.points.map(([icon, t]) => (
                    <li key={t} className="flex items-center gap-1.5 font-label-md text-label-md text-on-surface">
                      <span className="material-symbols-outlined text-[16px] text-primary">{icon}</span>{t}
                    </li>
                  ))}
                </ul>
              </div>
            </label>
          ))}
        </div>

        <blockquote className="mt-space-lg border-l-2 border-primary pl-space-md">
          <p className="font-headline-sm text-headline-sm italic text-on-surface">
            “Every commission starts with a conversation between someone with an idea and someone who can make it.”
          </p>
          <footer className="mt-space-xs font-label-md text-label-md uppercase tracking-wider text-on-surface-variant">— Mecenas</footer>
        </blockquote>
      </section>

      {/* Right: details card */}
      <section className="lg:col-span-6 xl:col-span-5 xl:col-start-8">
        {params.sent === "1" ? (
          <div className={`${ui.card} flex flex-col gap-space-sm`}>
            <span className={ui.label}>Step 2 of 2</span>
            <span className="material-symbols-outlined text-[32px] text-primary">mark_email_read</span>
            <h2 className="font-headline-md text-headline-md text-on-surface">Check your inbox</h2>
            <p className="font-body-md text-body-md text-on-surface-variant">
              We sent you a link to finish creating your account. Open it on the device you want to use and you&apos;ll
              land in {role === "artist" ? "your studio" : "your requests"}.
            </p>
            <Link href="/signup" className="font-label-lg text-label-lg text-primary hover:underline">Use a different email</Link>
          </div>
        ) : (
          <div className="flex flex-col gap-space-md rounded-xl border border-outline-variant bg-surface-container-lowest p-space-lg shadow-md md:p-space-xl">
            <div className="flex items-start justify-between border-b border-outline-variant pb-space-md">
              <div>
                <span className="font-label-sm text-label-sm uppercase tracking-widest text-on-surface-variant">Step 1 of 2</span>
                <h2 className="font-headline-md text-headline-md text-on-surface">Your details</h2>
              </div>
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-tertiary-fixed text-primary">
                <span className="material-symbols-outlined">key</span>
              </span>
            </div>

            <div className="flex flex-col gap-space-xs">
              <span className="flex items-center justify-between">
                <span className={ui.label}>Your display name</span>
                <span className="rounded-full bg-secondary-container px-space-sm py-0.5 font-label-sm text-label-sm text-on-secondary-container">Shown on Mecenas</span>
              </span>
              <NamePicker initial={firstName(role === "artist" ? "creator" : "collector")} kind={role === "artist" ? "creator" : "collector"} followRole />
              <span className={ui.hint}>Like it? Keep it. If not, reroll as often as you like. Your real name and contact details stay private.</span>
            </div>

            <label className="flex flex-col gap-space-xs">
              <span className={ui.label}>Email</span>
              <input name="email" type="email" required autoComplete="email" placeholder="you@example.com" className={ui.input} />
              <span className={ui.hint}>We email you a sign-in link. No password to remember, never shown publicly.</span>
            </label>

            <PhoneVerify />

            <div className="flex flex-col gap-space-xs rounded-xl border border-outline-variant bg-tertiary-fixed/60 p-space-md">
              <p className="flex items-center gap-1 font-label-md text-label-md uppercase tracking-wider text-primary">
                <span className="material-symbols-outlined text-[18px]">verified_user</span>The Mecenas privacy promise
              </p>
              <ul className="flex list-disc flex-col gap-1 pl-space-md font-body-sm text-body-sm text-on-surface">
                <li>Your email and phone number are never shown on Mecenas.</li>
                <li>Artists and collectors only ever see each other&apos;s display name. Contact details are never shared.</li>
                <li>Everything about a commission goes through Mecenas. Mecenas never holds your money.</li>
              </ul>
            </div>

            <label className="flex items-start gap-space-sm font-body-sm text-body-sm text-on-surface">
              <input type="checkbox" name="privacy" required className="mt-1 accent-[#4A5D3E]" />
              <span>I agree to the <Link href="/privacy" className="text-primary underline">privacy note</Link>.</span>
            </label>
            <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />

            {error && <p className="font-body-sm text-body-sm text-error">{error}</p>}
            <button type="submit" className={`${ui.primary} w-full gap-1 py-space-md`}>
              Create account <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
            </button>

            <p className="border-t border-outline-variant pt-space-md text-center font-body-sm text-body-sm text-on-surface-variant">
              Already have an account? <Link href="/login" className="font-label-lg text-label-lg text-primary hover:underline">Log in here</Link>
            </p>
            <p className="text-center font-body-sm text-body-sm text-on-surface-variant">
              Just looking?{" "}
              <Link href={continueTo(params.next)} className="font-label-lg text-label-lg text-primary hover:underline">
                Continue without an account
              </Link>
            </p>
          </div>
        )}
      </section>
    </form>
  );
}

/** First suggested name, picked on the server for each visit (kept out of the component body: render purity). */
function firstName(kind: "collector" | "creator") {
  return randomName(kind);
}

/** Where "Continue without an account" goes: the page they first asked for (same-site paths only), else home. */
function continueTo(next: string | string[] | undefined): string {
  const n = Array.isArray(next) ? next[0] : next;
  const safe = safeRedirectPath(n, "/");
  return safe.startsWith("/signup") ? "/" : safe;
}
