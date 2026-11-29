// "For artists": why join + sign in as an artist. Signed-in artists go straight to the studio.
import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/server/makers";
import { ui } from "@/lib/shared/ui";
import { sendMagicLink } from "@/app/login/actions";

export const metadata = { title: "For artists" };

const ERRORS: Record<string, string> = {
  email: "Please enter a valid email address.",
  privacy: "Please accept the privacy note to continue.",
  send: "We couldn't send the link. Please try again in a minute.",
  link: "That sign-in link didn't work or has expired. Please request a new one.",
};

export default function JoinPage(props: PageProps<"/studio/join">) {
  return (
    <main className="mx-auto grid w-full max-w-[1100px] grid-cols-1 gap-space-xl px-margin-mobile py-space-xl md:grid-cols-2 md:px-margin">
      <section className="flex flex-col gap-space-md">
        <span className={ui.label}>For Berlin artists and makers</span>
        <h1 className="font-headline-lg text-headline-lg text-on-surface">Get commissions from people who want what you make.</h1>
        <p className="font-body-lg text-body-lg text-on-surface-variant">
          Buyers describe what they want, in words or by voice, and we send them to artists who fit. You see the brief
          first and decide.
        </p>
        <ul className="flex flex-col gap-space-sm font-body-md text-body-md text-on-surface">
          {[
            ["bolt", "Set up in minutes: import your pieces from your own website, or upload a few photos."],
            ["link", "Your site stays your home. We link back to it."],
            ["how_to_reg", "You say yes or no to every brief and set your price. Collectors stay anonymous and contact details are never shared."],
            ["euro", "No fees this season. You set your price; everything goes through Mecenas."],
            ["back_hand", "Handmade only: no AI-generated work."],
          ].map(([icon, text]) => (
            <li key={text} className="flex gap-space-sm">
              <span className="material-symbols-outlined text-primary">{icon}</span>
              <span>{text}</span>
            </li>
          ))}
        </ul>
        <Link href="/faq" className="font-label-lg text-label-lg text-primary hover:underline">Questions? Read the FAQ</Link>
      </section>
      <section>
        <Suspense fallback={null}>
          <JoinForm {...props} />
        </Suspense>
      </section>
    </main>
  );
}

async function JoinForm({ searchParams }: PageProps<"/studio/join">) {
  const q = await searchParams;
  if (await getSessionUser()) redirect("/mode?to=studio");
  const error = typeof q.error === "string" ? ERRORS[q.error] : undefined;

  if (q.sent === "1") {
    return (
      <div className={`${ui.card} flex flex-col gap-space-sm`}>
        <span className="material-symbols-outlined text-[32px] text-primary">mark_email_read</span>
        <p className="font-headline-sm text-headline-sm text-on-surface">Check your inbox</p>
        <p className="font-body-md text-body-md text-on-surface-variant">
          We sent you a sign-in link from hola@mecenas.ink. Open it on the device you want to use, and you&apos;ll land
          in your studio.
        </p>
      </div>
    );
  }

  return (
    <form action={sendMagicLink} className={`${ui.card} flex flex-col gap-space-md`}>
      <input type="hidden" name="role" value="artist" />
      <input type="hidden" name="from" value="studio" />
      <h2 className="font-headline-sm text-headline-sm text-on-surface">Sign in or join as an artist</h2>
      <label className="flex flex-col gap-space-xs">
        <span className={ui.label}>Email</span>
        <input name="email" type="email" required autoComplete="email" className={ui.input} />
      </label>
      <label className="flex items-start gap-space-sm font-body-sm text-body-sm text-on-surface-variant">
        <input name="privacy" type="checkbox" required className="mt-1 accent-primary" />
        <span>
          I agree to the <Link href="/privacy" className="underline">privacy note</Link>: Mecenas stores my email and
          profile to run the marketplace, never sells it, and deletes it whenever I ask.
        </span>
      </label>
      {error && <p className="font-body-sm text-body-sm text-error">{error}</p>}
      <button type="submit" className={ui.primary}>Email me a sign-in link</button>
      <p className={ui.hint}>No password. Already buying on Mecenas? Use the same email: it&apos;s one account.</p>
    </form>
  );
}
