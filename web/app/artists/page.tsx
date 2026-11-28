// Artist directory (Stitch: artists_mecenas_artist_directory). Real data, honest copy.
import { Suspense } from "react";
import Link from "next/link";
import { getAllCategories, searchMakers } from "@/lib/server/catalog";
import { EmptyState, MakerCardView } from "@/components/catalog/cards";

export const metadata = { title: "Artists" };

const wrap = "mx-auto w-full max-w-[1440px] px-margin-mobile md:px-margin lg:px-margin-desktop";

export default function ArtistsPage(props: PageProps<"/artists">) {
  return (
    <main className={`${wrap} flex flex-col gap-space-lg py-space-lg lg:py-space-xl`}>
      <header className="flex flex-col gap-space-sm">
        <nav className="font-label-md text-label-md text-on-surface-variant">Mecenas / Artists</nav>
        <h1 className="font-headline-lg text-headline-lg text-on-surface">Berlin artists and makers</h1>
        <p className="max-w-2xl font-body-lg text-body-lg text-on-surface-variant">
          Independent painters, ceramicists, textile artists, furniture makers and jewellers who take commissions. Every
          profile is reviewed by us before it goes live.
        </p>
      </header>
      <Suspense fallback={<p className="font-body-md text-body-md text-on-surface-variant">Loading…</p>}>
        <Directory {...props} />
      </Suspense>
    </main>
  );
}

async function Directory({ searchParams }: PageProps<"/artists">) {
  const sp = await searchParams;
  const category = Array.isArray(sp.category) ? sp.category[0] : sp.category;
  const q = (Array.isArray(sp.q) ? sp.q[0] : sp.q) ?? "";
  const all = await getAllCategories();
  const top = all.filter((c) => !c.parent_id);
  const makers = await searchMakers({ categorySlug: category, q }, all);
  const chip = (active: boolean) =>
    `rounded-full px-3.5 py-1.5 font-label-md text-label-md transition-colors ${active ? "bg-primary-container text-on-primary" : "bg-surface-container text-on-surface-variant hover:bg-secondary-fixed hover:text-on-surface"}`;

  return (
    <>
      <form action="/artists" className="flex w-full max-w-xl items-center gap-2 rounded-xl bg-surface-container-lowest p-2 shadow-sm">
        <span className="material-symbols-outlined pl-2 text-outline">search</span>
        <input name="q" defaultValue={q} placeholder="Search by name, area or what they make…" className="w-full bg-transparent py-2 font-body-md text-body-md outline-none" />
        {category && <input type="hidden" name="category" value={category} />}
        <button className="rounded-lg bg-primary-container px-4 py-2 font-label-lg text-label-lg text-on-primary hover:bg-primary">Search</button>
      </form>
      <div className="flex flex-wrap gap-2">
        <Link href="/artists" className={chip(!category)}>All disciplines</Link>
        {top.map((c) => (
          <Link key={c.id} href={`/artists?category=${c.slug}`} className={chip(category === c.slug)}>{c.name}</Link>
        ))}
      </div>
      {makers.length ? (
        <div className="grid grid-cols-1 gap-gutter sm:grid-cols-2 lg:grid-cols-4">
          {makers.map((m) => <MakerCardView key={m.id} maker={m} />)}
        </div>
      ) : (
        <EmptyState title="No artists here yet">
          Are you a Berlin artist or maker? <Link href="/login" className="text-primary underline">List your work</Link>, or{" "}
          <Link href="/brief" className="text-primary underline">describe what you want</Link> and we&apos;ll find someone.
        </EmptyState>
      )}
    </>
  );
}
