// Home, ported from design/stitch/v1/mecenas_curated_art_commission_marketplace with real data and honest copy
// (no escrow, no invented stats; counts are live).
import { Suspense } from "react";
import Link from "next/link";
import { categoryOverview, getAllCategories, searchMakers, searchPieces } from "@/lib/server/catalog";
import { pieceImageUrl } from "@/lib/shared/format";
import { SearchBar } from "@/components/catalog/search-bar";
import { EmptyState, MakerCardView, PieceCardView } from "@/components/catalog/cards";

const wrap = "mx-auto w-full max-w-[1440px] px-margin-mobile md:px-margin lg:px-margin-desktop";

export default function Home() {
  return (
    <main className="flex w-full flex-col">
      {/* Hero */}
      <section className="relative w-full overflow-hidden bg-surface-container-lowest/45">
        <div className="pointer-events-none absolute -top-32 left-1/2 h-[520px] w-[980px] -translate-x-1/2 rounded-full bg-gradient-to-b from-primary-fixed/40 via-surface-container-low/40 to-transparent blur-3xl" />
        <div className={`${wrap} relative z-10 flex flex-col items-center pb-24 pt-space-xl text-center md:pb-32`}>
          <div className="mb-space-md inline-flex items-center gap-2 rounded-full bg-surface-container-high px-3 py-1 font-label-md text-label-md uppercase tracking-wider text-on-surface-variant shadow-sm">
            <span className="h-1.5 w-1.5 rounded-full bg-primary" />
            Handmade in Berlin
          </div>
          <h1 className="max-w-4xl font-display-lg text-display-lg-mobile leading-tight tracking-tight text-on-surface md:text-display-lg">
            Find the artist for the piece you have in mind.
          </h1>
          <p className="mb-space-xl mt-space-md max-w-2xl font-body-lg text-body-lg text-on-surface-variant">
            Commission original paintings, ceramics, textiles, furniture and jewellery directly from independent Berlin
            artists and makers. Type it, or just say it.
          </p>
          <SearchBar showIdeas />
        </div>
      </section>

      <Suspense fallback={<div className="h-96" />}>
        <HomeContent />
      </Suspense>

      {/* Brief CTA */}
      <section className={`${wrap} my-space-xl`}>
        <div className="grid grid-cols-1 items-center gap-space-lg overflow-hidden rounded-xl bg-tertiary-container p-space-lg text-on-tertiary md:grid-cols-2 md:p-space-xl">
          <div className="flex flex-col gap-space-md">
            <span className="flex items-center gap-2 font-label-sm text-label-sm uppercase tracking-widest text-on-tertiary-container">
              <span className="material-symbols-outlined text-[18px]">draw</span>Tailored commissions
            </span>
            <h2 className="font-headline-lg text-headline-lg">Can&apos;t find it? Describe it.</h2>
            <p className="font-body-lg text-body-lg text-on-tertiary-container">
              Write or speak your idea, see an AI sketch of it to get the conversation started, and we suggest the Berlin
              artists who fit. You pick who gets it.
            </p>
            <div>
              <Link href="/brief" className="inline-flex items-center gap-2 rounded-lg bg-surface-container-lowest px-6 py-3.5 font-label-lg text-label-lg text-on-surface transition-colors hover:bg-surface-container">
                Create a brief <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
              </Link>
            </div>
          </div>
          <ul className="flex flex-col gap-space-md font-body-md text-body-md text-on-tertiary-container">
            {[
              ["auto_awesome", "AI sketch of your idea", "A visual reference so the artist sees what you mean. The artist makes the real piece."],
              ["group", "Matched to fitting artists", "Based on what they make, their style and what they will and won't do."],
              ["handshake", "Free to ask", "Artists say yes or no and give a price, through Mecenas. You both stay anonymous."],
            ].map(([icon, title, text]) => (
              <li key={title} className="flex gap-space-sm">
                <span className="material-symbols-outlined text-on-tertiary">{icon}</span>
                <span><strong className="text-on-tertiary">{title}.</strong> {text}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* How it works */}
      <section className="w-full bg-surface-container-low/60 py-space-xl backdrop-blur-[2px]">
        <div className={wrap}>
          <span className="font-label-sm text-label-sm uppercase tracking-widest text-primary">The process</span>
          <h2 className="mt-1 font-headline-lg text-headline-lg text-on-surface">How Mecenas works</h2>
          <div className="mt-space-lg grid grid-cols-1 gap-gutter md:grid-cols-2">
            <HowTo
              title="For buyers"
              steps={[
                ["Search or describe", "Browse work by Berlin makers, or describe your idea in words or by voice."],
                ["Send a brief", "Describe what you'd like, by text or voice. It's free and takes a minute."],
                ["Get a yes and a price", "The artist replies with yes or no and a price, through Mecenas. You both stay anonymous: contact details are never shared."],
              ]}
              cta={{ href: "/browse", label: "Start browsing" }}
            />
            <HowTo
              title="For artists and makers"
              steps={[
                ["List your work in minutes", "Profile and 3 to 8 pieces. Link your own site; we don't replace it."],
                ["Get real requests", "Buyers describe what they want. You see the brief before deciding."],
                ["You decide", "Accept or decline every request. No fees this season; you keep your clients."],
              ]}
              cta={{ href: "/login", label: "Join as an artist" }}
            />
          </div>
        </div>
      </section>
    </main>
  );
}

async function HomeContent() {
  const all = await getAllCategories();
  const [overview, makers, pieces] = await Promise.all([
    categoryOverview(all),
    searchMakers({ limit: 8 }, all),
    searchPieces({ limit: 8 }, all),
  ]);

  return (
    <>
      {/* Explore mediums */}
      <section className="w-full overflow-hidden bg-surface/35 py-space-xl">
        <div className={`${wrap} mb-space-md`}>
          <p className="mb-1 font-label-sm text-label-sm uppercase tracking-widest text-primary">Browse</p>
          <h2 className="font-headline-lg text-headline-lg text-on-surface">Explore by medium</h2>
        </div>
        <div className="no-scrollbar flex gap-4 overflow-x-auto scroll-smooth px-margin-mobile pb-6 pt-2 md:px-margin lg:px-margin-desktop">
          {overview.map((c) => {
            const src = pieceImageUrl(c.cover);
            return (
              <Link key={c.id} href={`/browse?category=${c.slug}`} className="group relative w-64 flex-shrink-0 overflow-hidden rounded-xl bg-surface-container-lowest shadow-sm transition-all duration-300 hover:shadow-xl md:w-72">
                <div className="flex h-44 w-full items-center justify-center overflow-hidden bg-surface-container">
                  {src ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={src} alt={c.name} loading="lazy" className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105" />
                  ) : (
                    <span className="material-symbols-outlined text-[40px] text-outline">palette</span>
                  )}
                </div>
                <div className="p-space-md">
                  <span className="font-label-sm text-label-sm uppercase tracking-wider text-primary">
                    {c.makerCount > 0 ? `${c.makerCount} ${c.makerCount === 1 ? "artist" : "artists"}` : "Artists joining"}
                  </span>
                  <h3 className="mt-1 font-headline-sm text-headline-sm text-on-surface transition-colors group-hover:text-primary">{c.name}</h3>
                  <p className="mt-1 line-clamp-1 font-body-sm text-body-sm text-on-surface-variant">{c.children.slice(0, 3).map((x) => x.name).join(", ")}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Artists */}
      <section className="w-full bg-surface-container-low/60 py-space-xl backdrop-blur-[2px]">
        <div className={`${wrap} mb-space-lg flex items-end justify-between gap-4`}>
          <div>
            <span className="font-label-sm text-label-sm uppercase tracking-widest text-primary">Meet the makers</span>
            <h2 className="mt-1 font-headline-lg text-headline-lg text-on-surface">Artists on Mecenas</h2>
          </div>
          <Link href="/artists" className="font-label-lg text-label-lg text-primary hover:underline">All artists</Link>
        </div>
        <div className={wrap}>
          {makers.length ? (
            <div className="grid grid-cols-1 gap-gutter sm:grid-cols-2 lg:grid-cols-4">
              {makers.map((m) => <MakerCardView key={m.id} maker={m} />)}
            </div>
          ) : (
            <EmptyState title="The first artists are joining now">
              Are you a Berlin artist or maker? <Link href="/login" className="text-primary underline">List your work</Link>.
            </EmptyState>
          )}
        </div>
      </section>

      {/* Latest work */}
      {pieces.length > 0 && (
        <section className="w-full bg-surface/35 py-space-xl">
          <div className={`${wrap} mb-space-lg flex items-end justify-between gap-4`}>
            <div>
              <span className="font-label-sm text-label-sm uppercase tracking-widest text-primary">New on Mecenas</span>
              <h2 className="mt-1 font-headline-lg text-headline-lg text-on-surface">Latest work</h2>
            </div>
            <Link href="/browse" className="font-label-lg text-label-lg text-primary hover:underline">Browse all</Link>
          </div>
          <div className={`${wrap} grid grid-cols-2 gap-gutter-mobile md:gap-gutter lg:grid-cols-4`}>
            {pieces.map((p) => <PieceCardView key={p.id} piece={p} />)}
          </div>
        </section>
      )}
    </>
  );
}

function HowTo({ title, steps, cta }: { title: string; steps: string[][]; cta: { href: string; label: string } }) {
  return (
    <div className="flex flex-col gap-space-md rounded-xl bg-surface-container-lowest p-space-lg shadow-sm">
      <h3 className="font-headline-md text-headline-md text-on-surface">{title}</h3>
      <ol className="flex flex-col gap-space-md">
        {steps.map(([t, d], i) => (
          <li key={t} className="flex gap-space-md">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-tertiary-fixed font-label-lg text-label-lg text-primary">{i + 1}</span>
            <span>
              <span className="block font-label-lg text-label-lg text-on-surface">{t}</span>
              <span className="font-body-md text-body-md text-on-surface-variant">{d}</span>
            </span>
          </li>
        ))}
      </ol>
      <Link href={cta.href} className="mt-auto inline-flex w-fit items-center gap-2 font-label-lg text-label-lg text-primary hover:underline">
        {cta.label} <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
      </Link>
    </div>
  );
}
