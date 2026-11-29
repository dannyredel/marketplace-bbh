// Landing page for the Accept/Decline links in the maker's email. Opening the link changes nothing:
// email scanners pre-open links, so the maker confirms with one more click (a POST). Dylan can restyle.
import { Suspense } from "react";
import { getRequestSummary } from "@/lib/server/requests";
import { verifyRequestLink } from "@/lib/server/signed-links";
import { confirmResponse } from "./actions";

export const metadata = { title: "Your request" };

export default function RespondPage(props: PageProps<"/r/[id]/[action]">) {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center gap-6 px-4 py-16">
      <Suspense fallback={<p>Loading…</p>}>
        <RespondBody {...props} />
      </Suspense>
    </main>
  );
}

async function RespondBody({ params, searchParams }: PageProps<"/r/[id]/[action]">) {
  const { id, action } = await params;
  const q = await searchParams;
  const accept = action === "accept";

  if (q.done === "1") {
    return accept ? (
      <>
        <h1 className="text-3xl font-semibold">You&apos;re connected 🎉</h1>
        <p>We&apos;ve told the collector. Your price and next steps go through Mecenas; contact details are never shared.</p>
      </>
    ) : (
      <>
        <h1 className="text-3xl font-semibold">Declined</h1>
        <p>Thanks for letting us know. We&apos;ve told the buyer kindly.</p>
      </>
    );
  }

  const summary = await getRequestSummary(id);
  if (!summary) return <p>We couldn&apos;t find this request.</p>;

  if (q.error === "already_answered" || summary.status !== "pending") {
    return <p>This request has already been answered ({summary.status}).</p>;
  }
  if (q.error) return <p>Something went wrong. Please try the link again in a minute.</p>;

  const e = typeof q.e === "string" ? q.e : "";
  const s = typeof q.s === "string" ? q.s : "";
  if (q.invalid === "1" || !verifyRequestLink(id, action, e, s)) {
    return <p>This link is invalid or has expired.</p>;
  }

  return (
    <>
      <h1 className="text-3xl font-semibold">
        {accept ? "Accept" : "Decline"} {summary.buyerFirstName}&apos;s request?
      </h1>
      {summary.pieceTitle && <p>About: {summary.pieceTitle}</p>}
      {summary.briefDescription && <p>What they&apos;re looking for: {summary.briefDescription}</p>}
      <blockquote className="border-l-4 pl-4 italic">{summary.message}</blockquote>
      <p className="text-sm">
        {accept
          ? "If you accept, we'll tell the collector. You both stay anonymous: everything goes through Mecenas."
          : "If you decline, we'll let them know kindly. Contact details are never shared."}
      </p>
      <form action={confirmResponse}>
        <input type="hidden" name="id" value={id} />
        <input type="hidden" name="action" value={action} />
        <input type="hidden" name="e" value={e} />
        <input type="hidden" name="s" value={s} />
        <button type="submit" className={accept ? "rounded bg-black px-4 py-2 text-white" : "rounded border px-4 py-2"}>
          {accept ? "Yes, connect us" : "Decline"}
        </button>
      </form>
    </>
  );
}
