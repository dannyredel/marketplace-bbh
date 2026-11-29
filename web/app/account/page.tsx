// Buyer side: "My requests". Shows the signed-in person's briefs and their answers (anonymous, through Mecenas).
// Requests sent earlier without an account (same email) are attached on first visit.
import { connection } from "next/server";
import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/server/supabase";
import { getCurrentMaker } from "@/lib/server/makers";
import { linkBuyerContacts } from "@/lib/server/buyers";
import { pieceImageUrl } from "@/lib/shared/format";
import { ui } from "@/lib/shared/ui";

export const metadata = { title: "My requests" };

const STATUS: Record<string, { label: string; text: string }> = {
  pending: { label: "Waiting", text: "The artist has your request and will accept or decline." },
  accepted: { label: "Accepted", text: "The artist said yes. Their price and next steps come to you through Mecenas." },
  declined: { label: "Declined", text: "This artist couldn't take it on. Try another artist or send a brief." },
  expired: { label: "Expired", text: "No answer in time. Try another artist." },
};

export default function AccountPage() {
  return (
    <main className="mx-auto w-full max-w-[1100px] px-margin-mobile py-space-xl md:px-margin">
      <Suspense fallback={<p className={ui.hint}>Loading…</p>}>
        <Account />
      </Suspense>
    </main>
  );
}

async function Account() {
  await connection(); // uses the clock / random names: render per request, not at build (Next 16)
  const { user, maker } = await getCurrentMaker();
  if (!user) redirect("/login?as=buyer");
  await linkBuyerContacts(user.id, user.email);

  const supabase = await createServerSupabase();
  // Only what this person sent as a buyer (an artist can also read requests addressed to them).
  const { data: myContacts } = await supabase.from("buyer_contacts").select("id").eq("user_id", user.id);
  const contactIds = (myContacts ?? []).map((c) => c.id);
  const [{ data: sent }, { data: briefs }] = contactIds.length
    ? await Promise.all([
        supabase
          .from("requests")
          .select("id, status, message, created_at, makers(alias, slug), pieces(title, image_path)")
          .in("buyer_contact_id", contactIds)
          .order("created_at", { ascending: false })
          .limit(50),
        supabase
          .from("briefs")
          .select("id, description, status, created_at, budget_band")
          .in("buyer_contact_id", contactIds)
          .order("created_at", { ascending: false })
          .limit(20),
      ])
    : [{ data: [] }, { data: [] }];

  return (
    <div className="flex flex-col gap-space-xl">
      <header className="flex flex-col gap-space-sm md:flex-row md:items-end md:justify-between">
        <div className="flex flex-col gap-space-xs">
          <span className={ui.label}>Your account</span>
          <h1 className="font-headline-lg text-headline-lg text-on-surface">My requests</h1>
          <p className={ui.hint}>Signed in as {user.email}</p>
        </div>
        <div className="flex flex-wrap gap-space-sm">
          <Link href="/brief" className={ui.primary}>Create a brief</Link>
          <Link href="/browse" className={ui.secondary}>Browse work</Link>
          {maker ? (
            <Link href="/dashboard" className={ui.secondary}>My studio</Link>
          ) : null}
        </div>
      </header>

      <section className="flex flex-col gap-space-md">
        <h2 className="font-headline-md text-headline-md text-on-surface">Requests to artists</h2>
        {(sent ?? []).length === 0 ? (
          <p className={ui.hint}>
            No requests yet. Find a piece you like and ask the artist about it, or{" "}
            <Link href="/brief" className="text-primary underline">describe what you want</Link>.
          </p>
        ) : (
          sent!.map((r) => {
            const s = STATUS[r.status] ?? STATUS.pending;
            const img = pieceImageUrl(r.pieces?.image_path);
            return (
              <article key={r.id} className={`${ui.card} flex gap-space-md`}>
                {img && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={img} alt="" className="h-24 w-20 shrink-0 rounded object-cover" />
                )}
                <div className="flex min-w-0 flex-1 flex-col gap-space-xs">
                  <div className="flex flex-wrap items-center justify-between gap-space-sm">
                    <span className="font-headline-sm text-headline-sm text-on-surface">
                      {r.makers ? <Link href={`/m/${r.makers.slug}`} className="hover:text-primary">{r.makers.alias}</Link> : "Artist"}
                      {r.pieces?.title && <span className={ui.hint}> · about “{r.pieces.title}”</span>}
                    </span>
                    <span className={`rounded-full px-space-sm py-0.5 font-label-sm text-label-sm uppercase ${r.status === "accepted" ? "bg-tertiary-fixed text-primary" : "bg-surface-container text-on-surface-variant"}`}>
                      {s.label}
                    </span>
                  </div>
                  <p className="line-clamp-2 font-body-md text-body-md italic text-on-surface">“{r.message}”</p>
                  <p className={ui.hint}>
                    {s.text} · {new Date(r.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
                  </p>
                </div>
              </article>
            );
          })
        )}
      </section>

      {(briefs ?? []).length > 0 && (
        <section className="flex flex-col gap-space-md">
          <h2 className="font-headline-md text-headline-md text-on-surface">Your briefs</h2>
          {briefs!.map((b) => (
            <article key={b.id} className={`${ui.card} flex flex-col gap-space-xs`}>
              <span className={ui.label}>
                {b.status} · {new Date(b.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
                {b.budget_band ? ` · €${b.budget_band}` : ""}
              </span>
              <p className="font-body-md text-body-md text-on-surface">{b.description}</p>
            </article>
          ))}
        </section>
      )}

      {!maker && (
        <p className={ui.hint}>
          Also an artist or maker? <Link href="/dashboard" className="text-primary underline">Set up your studio</Link> with the same account.
        </p>
      )}

      <form action="/auth/signout" method="post">
        <button type="submit" className={ui.secondary}>Sign out</button>
      </form>
    </div>
  );
}
