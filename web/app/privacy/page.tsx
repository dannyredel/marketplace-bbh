// Privacy note, required by the challenge rules. Keep it short and true; update if what we collect changes.
export const metadata = { title: "Privacy note" };

export default function PrivacyPage() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-4 px-4 py-16">
      <h1 className="text-3xl font-semibold">Privacy note</h1>
      <p>We are a small team building a marketplace that connects people with Berlin makers. In plain words:</p>
      <ul className="list-disc space-y-2 pl-6">
        <li>
          <strong>What we collect:</strong> your email; for makers, your profile, photos of your work and optional
          phone number; for buyers, what you are looking for (typed or spoken) and your name.
        </li>
        <li>
          <strong>Why:</strong> only to run the marketplace: show makers&apos; work, pass requests between buyers and
          makers, and send the emails that go with that.
        </li>
        <li>
          <strong>Who sees it:</strong> your email and phone are never shown publicly. A maker only sees what you
          asked for. Artists and buyers stay anonymous to each other: contact details are never shared, and everything goes through Mecenas.
        </li>
        <li>
          <strong>AI:</strong> descriptions and voice notes may be processed by AI services to structure your request
          and suggest matching makers.
        </li>
        <li>
          <strong>Measuring:</strong> we note which link brought you here (for example a post or a QR code) and what
          you do on the site, without third-party ad trackers.
        </li>
        <li>
          <strong>Never sold.</strong> We don&apos;t sell or rent your data.
        </li>
        <li>
          <strong>Delete it:</strong> reply to any email from us and we delete your data.
        </li>
      </ul>
      <p className="text-sm text-neutral-600">Data is stored with Supabase in the EU (Frankfurt).</p>
    </main>
  );
}
