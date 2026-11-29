// FAQ for buyers and artists. Keep answers short and true to how the product works today.
import Link from "next/link";

export const metadata = { title: "FAQ" };

const BUYERS: [string, React.ReactNode][] = [
  ["What is Mecenas?", "A marketplace for commissioning original work from independent Berlin artists and makers: paintings, ceramics, textiles, furniture, jewellery and more. Everything is made by hand."],
  ["How do I commission a piece?", <><Link href="/brief" className="text-primary underline">Send a brief</Link>: describe your idea (typed or spoken), and send it to an artist you like or to artists we suggest. The artist replies with yes or no and a price. You both stay anonymous and everything goes through Mecenas.</>],
  ["What does it cost?", "Sending a brief is free. The artist sets the price and answers through Mecenas. Mecenas doesn't charge buyers anything this season."],
  ["How do I pay?", "The artist's price comes to you through Mecenas, and you never need their contact details. Paying through Mecenas is coming soon; nothing is charged on the site this season."],
  ["What is the AI sketch in a brief?", "A quick visual of your idea, so the artist sees what you mean. It's a starting point for the conversation, not the artwork: the artist makes the real piece by hand."],
  ["Do I need an account?", <>No. You can send a brief with just your first name and email (never shown to the artist). With an account (<Link href="/login" className="text-primary underline">sign in</Link>, no password) you can see all your requests and their status in one place.</>],
  ["Who sees my contact details?", "Nobody. Artists and collectors stay anonymous to each other and only see display names; everything goes through Mecenas. We never sell your data."],
];

const ARTISTS: [string, React.ReactNode][] = [
  ["Who can join?", "Independent Berlin artists and makers who make their work by hand and take commissions or sell originals. We review every profile before it goes live. No AI-generated work."],
  ["How long does it take to set up?", <>About 5 minutes. <Link href="/studio/join" className="text-primary underline">Sign in as an artist</Link>, fill in your profile, then import pieces from your own website or upload a few photos.</>],
  ["Does it cost anything?", "No fees this season. You set your prices; collectors stay anonymous and everything goes through Mecenas."],
  ["Do I have to accept every request?", "No. You see each brief first and say yes or no. Your contact details are never shared with collectors."],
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
