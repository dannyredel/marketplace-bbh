// Sign in as an artist or as a buyer. One email = one account; the same person can be both.
import { Suspense } from "react";
import Link from "next/link";
import { ui } from "@/lib/shared/ui";
import { sendMagicLink } from "./actions";

export const metadata = { title: "Sign in" };

const ERRORS: Record<string, string> = {
  email: "Please enter a valid email address.",
  privacy: "Please accept the privacy note to continue.",
  send: "We couldn't send the link. Please try again in a minute.",
  link: "That sign-in link didn't work or has expired. Please request a new one.",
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

  const option =
    "flex cursor-pointer flex-col gap-1 rounded-xl border border-outline-variant bg-surface-container-lowest p-space-md transition-colors peer-checked:border-primary peer-checked:bg-tertiary-fixed peer-focus-visible:ring-2 peer-focus-visible:ring-primary";

  return (
    <form action={sendMagicLink} className="flex flex-col gap-space-md">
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

      <button type="submit" className={ui.primary}>Email me a sign-in link</button>
      <p className={ui.hint}>No password needed. Buyers can also send requests without an account.</p>
    </form>
  );
}
