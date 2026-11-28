// Artist directory (Stitch: artists_mecenas_artist_directory) on real data: search with voice, category chips, cards.
import { Suspense } from "react";
import Link from "next/link";
import { getCategories } from "@/lib/server/makers";
import { listMakers, resolveCategory } from "@/lib/server/catalog";
import { SearchBar } from "@/components/catalog/search-bar";
import { CategoryChips, EmptyState, MakerCard } from "@/components/catalog/cards";
import { ui } from "@/lib/shared/ui";

export const metadata = { title: "Artists" };

export default function ArtistsPage(props: PageProps<"/artists">) {
  return (
    <main className="mx-auto flex w-full max-w-[1440px] flex-col gap-space-lg px-margin-mobile py-space-lg md:px-margin lg:px-margin-desktop lg:py-space-xl">
      <Suspense fallback={<p className={ui.hint}>Loading…</p>}>
        <Artists {...props} />
      </Suspense>
    </main>
  );
}

async function Artists({ searchParams }: PageProps<"/artists">) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.slice(0, 200) : "";
  const categorySlug = typeof sp.category === "string" ? sp.category : undefined;
  const tree = await getCategories();
  const category = resolveCategory(tree, categorySlug);
  const makers = await listMakers({ q, categoryIds: category?.ids });

  return (
    <>
      <header className="flex flex-col gap-space-sm md:flex-row md:items-end md:justify-between">
        <div className="flex flex-col gap-space-xs">
          <span className={ui.label}>The artists</span>
          <h1 className="font-headline-lg-mobile text-headline-lg-mobile text-on-surface md:font-headline-lg md:text-headline-lg">
            {category ? `${category.name} artists` : "Meet the artists"}
          </h1>
          <p className="max-w-2xl font-body-md text-body-md text-on-surface-variant">
            Independent painters, ceramicists, textile artists and designers in Berlin. Every one is reviewed before they
            go live, and each sets their own prices.
          </p>
        </div>
        <span className={ui.hint}>{makers.length} {makers.length === 1 ? "artist" : "artists"}</span>
      </header>

      <div className={`${ui.card} flex flex-col gap-space-md`}>
        <SearchBar action="/artists" defaultValue={q} keep={{ category: categorySlug }} placeholder="Search artists by name or style… e.g. pet portraits" />
        <CategoryChips base="/artists" categories={tree} active={category?.top.slug ?? null} q={q || undefined} />
      </div>

      {makers.length ? (
        <div className="grid grid-cols-1 gap-gutter-mobile sm:grid-cols-2 md:gap-gutter lg:grid-cols-3 xl:grid-cols-4">
          {makers.map((m) => <MakerCard key={m.id} maker={m} />)}
        </div>
      ) : (
        <EmptyState icon="brush" title={q || category ? "No artists match that yet" : "Our first artists are joining now"}>
          <p>
            {q || category
              ? "Try another category, or describe your idea and we'll find the right artist as they join."
              : "Artists from across Berlin are setting up their studios this weekend. Check back soon, or tell us what you'd like made."}
          </p>
          <div className="flex flex-wrap justify-center gap-space-sm">
            <Link href="/brief" className={ui.primary}>Create a brief</Link>
            <Link href="/login" className={ui.secondary}>I&apos;m an artist</Link>
          </div>
        </EmptyState>
      )}

      <section className="mt-space-lg flex flex-col gap-space-md rounded-xl border border-outline-variant bg-surface-container p-space-lg md:flex-row md:items-center md:justify-between">
        <div className="flex flex-col gap-space-xs">
          <h2 className="font-headline-md text-headline-md text-on-surface">Are you an artist?</h2>
          <p className="max-w-2xl font-body-md text-body-md text-on-surface-variant">
            Get commissions that fit your work. Our assistant answers buyers&apos; questions from your information sheet,
            so you only say yes or no and send a quote. Payment goes straight to you.
          </p>
        </div>
        <Link href="/login" className={`${ui.primary} shrink-0`}>Join Mecenas</Link>
      </section>
    </>
  );
}
