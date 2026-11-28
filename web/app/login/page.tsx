// Functional login screen. Dylan restyles; keep the form fields and the privacy checkbox.
import { Suspense } from "react";
import Link from "next/link";
import { sendMagicLink } from "./actions";

const ERRORS: Record<string, string> = {
  email: "Please enter a valid email address.",
  privacy: "Please accept the privacy note to continue.",
  send: "We couldn't send the link. Please try again in a minute.",
  link: "That login link didn't work or has expired. Please request a new one.",
};

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 px-4 py-16">
      <h1 className="font-headline-lg text-headline-lg text-on-surface">Sign in or join as an artist</h1>
      <Suspense fallback={null}>
        <LoginBody searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function LoginBody({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const params = await searchParams;
  const sent = params.sent === "1";
  const error = typeof params.error === "string" ? ERRORS[params.error] : undefined;

  if (sent) {
    return (
      <p className="rounded border p-4">
        Check your inbox: we sent you a sign-in link. Open it on the device you want to use, and you will land in your studio.
      </p>
    );
  }

  return (
    <form action={sendMagicLink} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1">
        <span>Email</span>
        <input name="email" type="email" required autoComplete="email" className="rounded border px-3 py-2" />
      </label>

      <label className="flex items-start gap-2 text-sm">
        <input name="privacy" type="checkbox" required className="mt-1" />
        <span>
          I agree to the <Link href="/privacy" className="underline">privacy note</Link>: we store my email and
          profile to run the marketplace, never sell it, and delete it whenever I ask.
        </span>
      </label>

      {error && <p className="text-sm text-red-700">{error}</p>}

      <button type="submit" className="rounded bg-black px-4 py-2 text-white">
        Email me a login link
      </button>
    </form>
  );
}
