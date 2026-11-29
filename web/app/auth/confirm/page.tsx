// Email link landing for the token_hash template. Works in any browser (mail apps, another device), and only
// signs in when the person clicks "Continue" (see actions.ts: scanners can't use up the link).
// Supabase → Authentication → Email Templates → "Confirm signup" AND "Magic Link", link:
//   {{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email&next=/dashboard
import { Suspense } from "react";
import Link from "next/link";
import { ui } from "@/lib/shared/ui";
import { confirmEmail } from "./actions";

export const metadata = { title: "Confirm your email" };

export default function ConfirmPage({ searchParams }: PageProps<"/auth/confirm">) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-space-lg px-margin-mobile py-space-xl">
      <Suspense fallback={null}>
        <Confirm searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Confirm({ searchParams }: Pick<PageProps<"/auth/confirm">, "searchParams">) {
  const q = await searchParams;
  const tokenHash = typeof q.token_hash === "string" ? q.token_hash : "";
  const type = typeof q.type === "string" ? q.type : "email";
  const next = typeof q.next === "string" ? q.next : "/dashboard";

  if (!tokenHash) {
    return (
      <div className={`${ui.card} flex flex-col gap-space-sm`}>
        <h1 className="font-headline-md text-headline-md text-on-surface">This link is incomplete</h1>
        <p className="font-body-md text-body-md text-on-surface-variant">Please request a new sign-in link.</p>
        <Link href="/login" className={ui.primary}>Get a new link</Link>
      </div>
    );
  }

  return (
    <form action={confirmEmail} className={`${ui.card} flex flex-col gap-space-md text-center`}>
      <input type="hidden" name="token_hash" value={tokenHash} />
      <input type="hidden" name="type" value={type} />
      <input type="hidden" name="next" value={next} />
      <span className="material-symbols-outlined mx-auto text-[36px] text-primary">mark_email_read</span>
      <h1 className="font-headline-md text-headline-md text-on-surface">Welcome to Mecenas</h1>
      <p className="font-body-md text-body-md text-on-surface-variant">One click to confirm your email and sign in.</p>
      <button type="submit" className={`${ui.primary} w-full py-space-md`}>Continue to Mecenas</button>
    </form>
  );
}
