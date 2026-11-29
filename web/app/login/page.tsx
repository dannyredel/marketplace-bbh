// Sign in as an artist or as a buyer. One email = one account; the same person can be both.
import { Suspense } from "react";
import Link from "next/link";
import { ui } from "@/lib/shared/ui";
import { sendMagicLink } from "./actions";
import { finishSignIn, startSignIn } from "./sms-actions";
import { isVonageConfigured } from "@/lib/server/vonage";

export const metadata = { title: "Sign in" };

const ERRORS: Record<string, string> = {
  email: "Please enter a valid email address.",
  privacy: "Please accept the privacy note to continue.",
  send: "We couldn't send the link. Please try again in a minute.",
  link: "That sign-in link didn't work or has expired. Please request a new one.",
  code: "That code didn't match. Please check the text message and try again.",
  code_expired: "That code has expired. Please sign in again.",
  link_browser: "That link has to be opened in the same browser where you asked for it. Request a new one below and open it there.",
};

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <main className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center gap-space-lg px-margin-mobile py-space-xl">
      <h1 className="font-headline-lg text-headline-lg text-on-surface">Sign in to Mecenas</h1>
      <Suspense fallback={null}>
        <LoginBody searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function LoginBody({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const params = await searchParams;
  const buyer = params.as === "buyer";
  const error = typeof params.error === "string" ? ERRORS[params.error] : undefined;

  if (params.sent === "1") {
    return (
      <div className={`${ui.card} flex flex-col gap-space-sm`}>
        <span className="material-symbols-outlined text-[32px] text-primary">mark_email_read</span>
        <p className="font-headline-sm text-headline-sm text-on-surface">Check your inbox</p>
        <p className="font-body-md text-body-md text-on-surface-variant">
          We sent you a sign-in link. Open it on the device you want to use, and you&apos;ll land in{" "}
          {buyer ? "your requests" : "your studio"}.
        </p>
      </div>
    );
  }

  // Step 2 of a text-code sign-in (Vonage): the code went to the phone verified at sign-up.
  if (params.step === "code") {
    const to = typeof params.to === "string" ? params.to : "your phone";
    return (
      <form action={finishSignIn} className={`${ui.card} flex flex-col gap-space-md`}>
        <input type="hidden" name="to" value={to} />
        <span className="material-symbols-outlined text-[32px] text-primary">sms</span>
        <p className="font-headline-sm text-headline-sm text-on-surface">Enter the code we texted you</p>
        <p className="font-body-md text-body-md text-on-surface-variant">
          We sent a 6-digit code to {to}. It&apos;s valid for a few minutes. If no text arrives, we&apos;ll call you
          with the code instead.
        </p>
        <input name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]*" maxLength={10} required
          placeholder="6-digit code" aria-label="Code" className={`${ui.input} text-center tracking-[0.4em]`} autoFocus />
        {error && <p className="font-body-sm text-body-sm text-error">{error}</p>}
        <button type="submit" className={ui.primary}>Sign in</button>
        <Link href={buyer ? "/login?as=buyer" : "/login"} className="text-center font-label-lg text-label-lg text-primary hover:underline">
          Start again or use an email link
        </Link>
      </form>
    );
  }

  const sms = isVonageConfigured();
  const option =
    "flex cursor-pointer flex-col gap-1 rounded-xl border border-outline-variant bg-surface-container-lowest p-space-md transition-colors peer-checked:border-primary peer-checked:bg-tertiary-fixed peer-focus-visible:ring-2 peer-focus-visible:ring-primary";

  return (
    <form action={sms ? startSignIn : sendMagicLink} className="flex flex-col gap-space-md">
      <fieldset className="grid grid-cols-1 gap-space-sm sm:grid-cols-2">
        <legend className={`${ui.label} mb-space-sm`}>I&apos;m here as</legend>
        <label>
          <input type="radio" name="role" value="artist" defaultChecked={!buyer} className="peer sr-only" />
          <span className={option}>
            <span className="material-symbols-outlined text-primary">palette</span>
            <span className="font-label-lg text-label-lg text-on-surface">An artist or maker</span>
            <span className="font-body-sm text-body-sm text-on-surface-variant">Show your work and get commission requests</span>
          </span>
        </label>
        <label>
          <input type="radio" name="role" value="buyer" defaultChecked={buyer} className="peer sr-only" />
          <span className={option}>
            <span className="material-symbols-outlined text-primary">shopping_bag</span>
            <span className="font-label-lg text-label-lg text-on-surface">Looking to buy</span>
            <span className="font-body-sm text-body-sm text-on-surface-variant">See your requests, briefs and introductions</span>
          </span>
        </label>
      </fieldset>
      <p className={ui.hint}>Same email for both? That&apos;s fine: it&apos;s one account, and you can switch any time.</p>

      <label className="flex flex-col gap-space-xs">
        <span className={ui.label}>Email</span>
        <input name="email" type="email" required autoComplete="email" className={ui.input} />
      </label>

      <label className="flex items-start gap-space-sm font-body-sm text-body-sm text-on-surface-variant">
        <input name="privacy" type="checkbox" required className="mt-1 accent-primary" />
        <span>
          I agree to the <Link href="/privacy" className="underline">privacy note</Link>: we store my email and
          profile to run the marketplace, never sell it, and delete it whenever I ask.
        </span>
      </label>

      {error && <p className="font-body-sm text-body-sm text-error">{error}</p>}

      {sms ? (
        <>
          <button type="submit" className={ui.primary}>Sign in</button>
          <button type="submit" formAction={sendMagicLink} formNoValidate={false} className={ui.secondary}>Email me a link instead</button>
          <p className={ui.hint}>
            We text a code to the phone you verified when you joined, so there&apos;s no email to open. New here, or no
            verified phone? We email you a sign-in link instead.
          </p>
        </>
      ) : (
        <>
          <button type="submit" className={ui.primary}>Email me a sign-in link</button>
          <p className={ui.hint}>No password needed. Buyers can also send requests without an account.</p>
        </>
      )}
    </form>
  );
}
