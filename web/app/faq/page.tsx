// FAQ for buyers and artists. Keep answers short and true to how the product works today.
import Link from "next/link";

export const metadata = { title: "FAQ" };

const BUYERS: [string, React.ReactNode][] = [
  ["What is Mecenas?", "A marketplace for commissioning original work from independent Berlin artists and makers: paintings, ceramics, textiles, furniture, jewellery and more. Everything is made by hand."],
  ["How do I commission a piece?", <>Find a piece you like and send the artist a request, or <Link href="/brief" className="text-primary underline">describe your idea</Link> (typed or spoken) and we suggest artists who fit. The artist accepts or declines; if they accept, we introduce you by email.</>],
  ["What does it cost?", "Asking is free. The artist sets the price and you agree it directly with them. Mecenas doesn't charge buyers anything this season."],
  ["How do I pay?", "Directly to the artist, in the way you agree together. Mecenas never holds your money."],
  ["What is the AI sketch in a brief?", "A quick visual of your idea, so the artist sees what you mean. It's a starting point for the conversation, not the artwork: the artist makes the real piece by hand."],
  ["Do I need an account?", <>No. You can send a request with just your name and email. With an account (<Link href="/login" className="text-primary underline">sign in</Link>, no password) you can see all your requests and their status in one place.</>],
  ["Who sees my contact details?", "Only the artist, and only after they accept your request. We never sell your data."],
];

const ARTISTS: [string, React.ReactNode][] = [
  ["Who can join?", "Independent Berlin artists and makers who make their work by hand and take commissions or sell originals. We review every profile before it goes live. No AI-generated work."],
  ["How long does it take to set up?", <>About 5 minutes. <Link href="/studio/join" className="text-primary underline">Sign in as an artist</Link>, fill in your profile, then import pieces from your own website or upload a few photos.</>],
  ["Does it cost anything?", "No fees this season. You keep your clients and agree prices directly with them."],
  ["Do I have to accept every request?", "No. You see each request first and accept or decline it. Your email is only shared with a buyer after you accept."],
  ["I already have a website and Instagram. Why Mecenas?", "We bring you people who are actively looking to commission something, with a clear brief. Your profile links back to your own site."],
  ["Can I also buy on Mecenas?", "Yes. It's one account: use “Switch to Collector” in your studio to see the marketplace as a buyer."],
  ["How do I delete my data?", "Reply to any email from us and we delete your profile and data."],
];

export default function FaqPage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-space-xl px-margin-mobile py-space-xl md:px-margin">
      <header className="flex flex-col gap-space-sm">
        <h1 className="font-headline-lg text-headline-lg text-on-surface">Frequently asked questions</h1>
        <p className="font-body-lg text-body-lg text-on-surface-variant">Can&apos;t find your answer? Just reply to any email from us.</p>
      </header>
      <Section title="For buyers" items={BUYERS} />
      <Section title="For artists and makers" items={ARTISTS} />
    </main>
  );
}

function Section({ title, items }: { title: string; items: [string, React.ReactNode][] }) {
  return (
    <section className="flex flex-col gap-space-sm">
      <h2 className="font-headline-md text-headline-md text-on-surface">{title}</h2>
      {items.map(([q, a]) => (
        <details key={q} className="group rounded-xl border border-outline-variant bg-surface-container-lowest p-space-md">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-space-sm font-label-lg text-label-lg text-on-surface">
            {q}
            <span className="material-symbols-outlined text-on-surface-variant transition-transform group-open:rotate-180">expand_more</span>
          </summary>
          <div className="mt-space-sm font-body-md text-body-md text-on-surface-variant">{a}</div>
        </details>
      ))}
    </section>
  );
}
