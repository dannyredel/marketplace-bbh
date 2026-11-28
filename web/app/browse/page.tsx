// Browse pieces (Stitch: browse_paintings) on real data: search with voice, category chips, sub-categories, grid.
import { Suspense } from "react";
import Link from "next/link";
import { getCategories } from "@/lib/server/makers";
import { listPieces, resolveCategory } from "@/lib/server/catalog";
import { SearchBar } from "@/components/catalog/search-bar";
import { CategoryChips, EmptyState, PieceCard } from "@/components/catalog/cards";
import { ui } from "@/lib/shared/ui";

export const metadata = { title: "Browse" };

export default function BrowsePage(props: PageProps<"/browse">) {
  return (
    <main className="mx-auto flex w-full max-w-[1440px] flex-col gap-space-lg px-margin-mobile py-space-lg md:px-margin lg:px-margin-desktop lg:py-space-xl">
      <Suspense fallback={<p className={ui.hint}>Loading…</p>}>
        <Browse {...props} />
      </Suspense>
    </main>
  );
}

async function Browse({ searchParams }: PageProps<"/browse">) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.slice(0, 200) : "";
  const categorySlug = typeof sp.category === "string" ? sp.category : undefined;
  const tree = await getCategories();
  const category = resolveCategory(tree, categorySlug);
  const pieces = await listPieces({ q, categoryIds: category?.ids });

  const title = category?.name ?? (q ? `Results for “${q}”` : "Browse");
  return (
    <>
      <nav aria-label="Breadcrumb" className="flex items-center gap-space-xs font-label-md text-label-md text-on-surface-variant">
        <Link href="/browse" className="transition-colors hover:text-primary">Browse</Link>
        {category && category.top.slug !== category.slug && (
          <>
            <span className="text-outline">/</span>
            <Link href={`/browse?category=${category.top.slug}`} className="transition-colors hover:text-primary">{category.top.name}</Link>
          </>
        )}
        {category && (<><span className="text-outline">/</span><span className="text-on-surface">{category.name}</span></>)}
      </nav>

      <header className="flex flex-col gap-space-sm md:flex-row md:items-end md:justify-between">
        <div className="flex flex-col gap-space-xs">
          <h1 className="font-headline-lg-mobile text-headline-lg-mobile text-on-surface md:font-headline-lg md:text-headline-lg">{title}</h1>
          <p className="max-w-2xl font-body-md text-body-md text-on-surface-variant">
            Original work by independent Berlin artists. Every piece can be a starting point for your own commission.
          </p>
        </div>
        <span className={ui.hint}>{pieces.length} {pieces.length === 1 ? "piece" : "pieces"}</span>
      </header>

      <div className={`${ui.card} flex flex-col gap-space-md`}>
        <SearchBar defaultValue={q} keep={{ category: categorySlug }} placeholder="Search by subject, material, technique… e.g. misty forest in oil" />
        <CategoryChips base="/browse" categories={tree} active={category?.top.slug ?? null} q={q || undefined} />
        {category && category.top.children.length > 0 && (
          <div className="flex flex-wrap gap-space-xs">
            {category.top.children.map((c) => (
              <Link key={c.slug} href={`/browse?category=${c.slug}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
                className={`rounded-full px-space-sm py-0.5 font-label-md text-label-md transition-colors ${
                  category.slug === c.slug ? "bg-tertiary-fixed text-primary" : "text-on-surface-variant hover:text-primary"
                }`}>
                {c.name}
              </Link>
            ))}
          </div>
        )}
      </div>

      {pieces.length ? (
        <div className="grid grid-cols-2 gap-gutter-mobile md:grid-cols-3 md:gap-gutter xl:grid-cols-4">
          {pieces.map((p) => <PieceCard key={p.id} piece={p} />)}
        </div>
      ) : (
        <EmptyState icon="search" title={q || category ? "Nothing here yet" : "The first pieces are on their way"}>
          <p>
            {q || category
              ? "No pieces match that yet. Our artists are adding their work this weekend, or describe your idea and we'll find the right artist for it."
              : "Artists are setting up their studios right now. In the meantime, describe what you'd like and we'll match you with the right artist."}
          </p>
          <div className="flex flex-wrap justify-center gap-space-sm">
            <Link href="/brief" className={ui.primary}>Create a brief</Link>
            <Link href={category ? `/artists?category=${category.top.slug}` : "/artists"} className={ui.secondary}>See artists</Link>
          </div>
        </EmptyState>
      )}

      <section className="mt-space-lg flex flex-col gap-space-md rounded-xl border border-outline-variant bg-surface-container p-space-lg md:flex-row md:items-center md:justify-between">
        <div className="flex flex-col gap-space-xs">
          <h2 className="font-headline-md text-headline-md text-on-surface">Looking for something specific?</h2>
          <p className="font-body-md text-body-md text-on-surface-variant">Describe it by text or voice and we&apos;ll suggest the artists who fit.</p>
        </div>
        <Link href="/brief" className={`${ui.primary} shrink-0`}>Start a brief</Link>
      </section>
    </>
  );
}
