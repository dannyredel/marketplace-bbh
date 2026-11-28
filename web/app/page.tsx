// Home (Stitch: mecenas_curated_art_commission_marketplace) on real data: search with voice, categories,
// featured artists, recently added pieces, "Create a brief" banner, how it works for both sides.
import { Suspense } from "react";
import Link from "next/link";
import { categoriesWithCounts, listMakers, listPieces } from "@/lib/server/catalog";
import { SearchBar } from "@/components/catalog/search-bar";
import { MakerCard, PieceCard, EmptyState } from "@/components/catalog/cards";
import { ui } from "@/lib/shared/ui";

const SUGGESTIONS = ["Portrait from a photo", "Custom embroidery", "Wedding gift", "Abstract for my living room", "Hand-thrown vase"];
const ICONS: Record<string, string> = {
  "wall-art": "palette", portraits: "portrait", "ceramics-glass": "local_florist", textiles: "texture",
  "furniture-wood": "chair", jewellery: "diamond", design: "draw",
};

export default function Home() {
  return (
    <main className="w-full">
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-outline-variant bg-surface">
        <div className="mx-auto flex w-full max-w-[1100px] flex-col items-center gap-space-lg px-margin-mobile py-space-xl text-center md:px-margin md:py-24">
          <span className="rounded-full border border-outline-variant bg-surface-container-lowest px-space-md py-1 font-label-md text-label-md uppercase tracking-widest text-on-surface-variant">
            Commissions from Berlin artists
          </span>
          <h1 className="max-w-3xl font-display-lg-mobile text-display-lg-mobile text-on-surface md:font-display-lg md:text-display-lg">
            Find the artist for the piece you have in mind.
          </h1>
          <p className="max-w-2xl font-body-lg text-body-lg text-on-surface-variant">
            Commission original paintings, portraits, ceramics, textiles and design, made by hand by independent artists
            you can meet.
          </p>
          <div className="w-full max-w-2xl">
            <SearchBar size="lg" />
          </div>
          <div className="flex flex-wrap items-center justify-center gap-space-xs">
            <span className="font-label-md text-label-md uppercase tracking-wider text-on-surface-variant">Try</span>
            {SUGGESTIONS.map((s) => (
              <Link key={s} href={`/browse?q=${encodeURIComponent(s)}`}
                className="rounded-full border border-outline-variant bg-surface-container px-space-md py-1 font-body-sm text-body-sm text-on-surface transition-colors hover:bg-surface-container-highest">
                {s}
              </Link>
            ))}
          </div>
        </div>
      </section>

      <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-24 px-margin-mobile py-space-xl md:px-margin lg:px-margin-desktop md:py-24">
        <Suspense fallback={<p className={ui.hint}>Loading…</p>}>
          <Catalogue />
        </Suspense>

        {/* Create a brief */}
        <section className="relative overflow-hidden rounded-xl border border-outline-variant bg-surface-container p-space-lg md:p-space-xl">
          <div className="flex flex-col gap-space-lg md:flex-row md:items-center md:justify-between">
            <div className="flex max-w-2xl flex-col gap-space-sm">
              <span className="inline-flex w-fit items-center gap-1 rounded-full bg-surface-container-lowest px-space-sm py-0.5 font-label-sm text-label-sm uppercase tracking-wider text-primary">
                <span className="material-symbols-outlined text-[14px]" aria-hidden>auto_awesome</span>Tailored commissions
              </span>
              <h2 className="font-headline-lg-mobile text-headline-lg-mobile text-on-surface md:font-headline-lg md:text-headline-lg">
                Can&apos;t find it? Create a brief.
              </h2>
              <p className="font-body-md text-body-md text-on-surface-variant">
                Describe your idea in your own words, or just say it out loud. We sketch a quick visual of it, suggest the
                artists who fit, and send it to the ones you choose.
              </p>
              <ul className="flex flex-wrap gap-x-space-lg gap-y-space-xs pt-space-xs font-label-md text-label-md text-on-surface">
                <li className="inline-flex items-center gap-1"><span className="material-symbols-outlined text-[18px] text-primary">mic</span>Speak or type</li>
                <li className="inline-flex items-center gap-1"><span className="material-symbols-outlined text-[18px] text-primary">image</span>AI reference sketch</li>
                <li className="inline-flex items-center gap-1"><span className="material-symbols-outlined text-[18px] text-primary">group</span>Matched artists</li>
              </ul>
            </div>
            <Link href="/brief" className={`${ui.primary} shrink-0 gap-1`}>
              Create a brief <span className="material-symbols-outlined text-[18px]" aria-hidden>arrow_forward</span>
            </Link>
          </div>
        </section>

        {/* How it works */}
        <section className="flex flex-col gap-space-lg">
          <div className="flex flex-col items-center gap-space-sm text-center">
            <span className={ui.label}>How it works</span>
            <h2 className="font-headline-lg-mobile text-headline-lg-mobile text-on-surface md:font-headline-lg md:text-headline-lg">How Mecenas works</h2>
            <p className="max-w-xl font-body-md text-body-md text-on-surface-variant">
              No middleman on your money: you and the artist agree the price and pay each other directly.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-gutter md:grid-cols-2">
            <HowItWorks
              title="For buyers"
              tag="Commission a piece"
              steps={[
                ["Search or brief", "Browse artists and their work, or describe your idea by text or voice and see a quick sketch of it."],
                ["Ask anything", "Our assistant answers from each artist's own information: prices, sizes, timing, delivery."],
                ["Agree your commission", "The artist says yes or no and sends a quote. Accept it and you're connected."],
              ]}
              cta={{ href: "/browse", label: "Start exploring" }}
            />
            <HowItWorks
              title="For artists"
              tag="Join Mecenas"
              steps={[
                ["Build your portfolio", "Add your best pieces and fill in your information sheet at your own pace."],
                ["Receive matching briefs", "We only send you briefs that fit your work; the assistant handles the questions."],
                ["Say yes and quote", "Accept or decline in one click, send your quote, and get paid directly by your client."],
              ]}
              cta={{ href: "/login", label: "Join as an artist" }}
            />
          </div>
        </section>
      </div>
    </main>
  );
}

async function Catalogue() {
  const [{ counts }, makers, pieces] = await Promise.all([categoriesWithCounts(), listMakers({ limit: 4 }), listPieces({ limit: 6 })]);
  return (
    <>
      {/* Categories */}
      <section className="flex flex-col gap-space-lg">
        <SectionHead eyebrow="Explore" title="What would you like made?" href="/browse" link="Browse everything" />
        <div className="-mx-margin-mobile flex snap-x gap-gutter-mobile overflow-x-auto px-margin-mobile pb-2 md:mx-0 md:grid md:grid-cols-4 md:gap-gutter md:overflow-visible md:px-0 lg:grid-cols-7">
          {counts.map((c) => (
            <Link key={c.slug} href={`/browse?category=${c.slug}`}
              className="group flex w-44 shrink-0 snap-start flex-col gap-space-sm rounded-xl border border-outline-variant bg-surface-container-lowest p-space-md shadow-sm transition-shadow hover:shadow-md md:w-auto">
              <span className="flex h-12 w-12 items-center justify-center rounded-lg bg-tertiary-fixed text-primary">
                <span className="material-symbols-outlined" aria-hidden>{ICONS[c.slug] ?? "category"}</span>
              </span>
              <span className="font-headline-sm text-headline-sm text-on-surface transition-colors group-hover:text-primary">{c.name}</span>
              <span className="line-clamp-2 font-body-sm text-body-sm text-on-surface-variant">{c.children.slice(0, 3).join(", ")}</span>
              <span className="mt-auto font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant">
                {c.artists ? `${c.artists} artist${c.artists === 1 ? "" : "s"}` : "Artists joining"}
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured artists */}
      <section className="flex flex-col gap-space-lg">
        <SectionHead eyebrow="Artists" title="Featured artists" href="/artists" link="All artists" />
        {makers.length ? (
          <div className="grid grid-cols-1 gap-gutter-mobile sm:grid-cols-2 md:gap-gutter lg:grid-cols-4">
            {makers.map((m) => <MakerCard key={m.id} maker={m} />)}
          </div>
        ) : (
          <EmptyState icon="brush" title="Our first artists are joining now">
            <p>Painters, ceramicists, textile artists and designers from across Berlin are setting up their studios this weekend.</p>
            <div className="flex flex-wrap justify-center gap-space-sm">
              <Link href="/brief" className={ui.primary}>Create a brief</Link>
              <Link href="/login" className={ui.secondary}>I&apos;m an artist</Link>
            </div>
          </EmptyState>
        )}
      </section>

      {/* Recent pieces */}
      {pieces.length > 0 && (
        <section className="flex flex-col gap-space-lg">
          <SectionHead eyebrow="New" title="Recently added" href="/browse" link="Browse all pieces" />
          <div className="grid grid-cols-2 gap-gutter-mobile md:grid-cols-3 md:gap-gutter">
            {pieces.map((p) => <PieceCard key={p.id} piece={p} />)}
          </div>
        </section>
      )}
    </>
  );
}

function SectionHead({ eyebrow, title, href, link }: { eyebrow: string; title: string; href: string; link: string }) {
  return (
    <div className="flex items-end justify-between gap-space-md">
      <div className="flex flex-col gap-space-xs">
        <span className={ui.label}>{eyebrow}</span>
        <h2 className="font-headline-lg-mobile text-headline-lg-mobile text-on-surface md:font-headline-lg md:text-headline-lg">{title}</h2>
      </div>
      <Link href={href} className="inline-flex shrink-0 items-center gap-1 font-label-lg text-label-lg text-primary hover:underline">
        {link} <span className="material-symbols-outlined text-[16px]" aria-hidden>arrow_forward</span>
      </Link>
    </div>
  );
}

function HowItWorks({ title, tag, steps, cta }: { title: string; tag: string; steps: [string, string][]; cta: { href: string; label: string } }) {
  return (
    <div className="flex flex-col gap-space-md rounded-xl border border-outline-variant bg-surface-container-lowest p-space-lg shadow-sm">
      <div className="flex items-center justify-between gap-space-sm">
        <h3 className="font-headline-md text-headline-md text-on-surface">{title}</h3>
        <span className="rounded-full bg-secondary-container px-space-sm py-0.5 font-label-sm text-label-sm uppercase text-on-secondary-container">{tag}</span>
      </div>
      <ol className="flex flex-col gap-space-md">
        {steps.map(([h, t], i) => (
          <li key={h} className="flex gap-space-md">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-outline-variant font-label-md text-label-md text-on-surface-variant">{i + 1}</span>
            <div className="flex flex-col gap-1">
              <span className="font-headline-sm text-headline-sm text-on-surface">{h}</span>
              <span className="font-body-sm text-body-sm text-on-surface-variant">{t}</span>
            </div>
          </li>
        ))}
      </ol>
      <Link href={cta.href} className="mt-auto inline-flex items-center gap-1 font-label-lg text-label-lg text-primary hover:underline">
        {cta.label} <span className="material-symbols-outlined text-[16px]" aria-hidden>arrow_forward</span>
      </Link>
    </div>
  );
}
