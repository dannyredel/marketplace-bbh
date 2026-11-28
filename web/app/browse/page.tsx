// Browse (Stitch: browse_paintings): search, category chips, price filter, works/artists tabs. Real data.
import { Suspense } from "react";
import Link from "next/link";
import { getAllCategories, searchMakers, searchPieces } from "@/lib/server/catalog";
import { SearchBar } from "@/components/catalog/search-bar";
import { EmptyState, MakerCardView, PieceCardView } from "@/components/catalog/cards";

export const metadata = { title: "Browse" };

const PRICES = [150, 300, 600, 1200];
const wrap = "mx-auto w-full max-w-[1440px] px-margin-mobile md:px-margin lg:px-margin-desktop";

export default function BrowsePage(props: PageProps<"/browse">) {
  return (
    <main className={`${wrap} flex flex-col gap-space-lg py-space-lg lg:py-space-xl`}>
      <Suspense fallback={<p className="font-body-md text-body-md text-on-surface-variant">Loading…</p>}>
        <Browse {...props} />
      </Suspense>
    </main>
  );
}

async function Browse({ searchParams }: PageProps<"/browse">) {
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const q = one(sp.q) ?? "";
  const category = one(sp.category);
  const maxPrice = Number(one(sp.max)) || undefined;
  const tab = one(sp.tab) === "artists" ? "artists" : "works";

  const all = await getAllCategories();
  const current = all.find((c) => c.slug === category);
  const parent = current?.parent_id ? all.find((c) => c.id === current.parent_id) : current;
  const top = all.filter((c) => !c.parent_id);
  const subs = parent ? all.filter((c) => c.parent_id === parent.id) : [];

  const [pieces, makers] = await Promise.all([
    searchPieces({ q, categorySlug: category, maxPrice }, all),
    searchMakers({ q, categorySlug: category }, all),
  ]);

  const link = (patch: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    const next = { q: q || undefined, category, max: maxPrice ? String(maxPrice) : undefined, tab: tab === "artists" ? "artists" : undefined, ...patch };
    for (const [k, v] of Object.entries(next)) if (v) p.set(k, v);
    const s = p.toString();
    return s ? `/browse?${s}` : "/browse";
  };
  const chip = (active: boolean) =>
    `rounded-full px-3.5 py-1.5 font-label-md text-label-md transition-colors ${active ? "bg-primary-container text-on-primary" : "bg-surface-container text-on-surface-variant hover:bg-secondary-fixed hover:text-on-surface"}`;

  return (
    <>
      <nav aria-label="Breadcrumb" className="flex items-center gap-space-xs font-label-md text-label-md text-on-surface-variant">
        <Link href="/browse" className="hover:text-primary">Browse</Link>
        {parent && (<><span className="text-outline">/</span><Link href={link({ category: parent.slug })} className="hover:text-primary">{parent.name}</Link></>)}
        {current && current.id !== parent?.id && (<><span className="text-outline">/</span><span className="text-on-surface">{current.name}</span></>)}
      </nav>

      <header className="flex flex-col gap-space-sm">
        <h1 className="font-headline-lg text-headline-lg text-on-surface">
          {q ? `“${q}”` : current?.name ?? "Browse work"}
        </h1>
        <p className="max-w-2xl font-body-md text-body-md text-on-surface-variant">
          Original work by independent Berlin artists and makers. Ask about a piece, or commission something like it.
        </p>
      </header>

      <SearchBar defaultValue={q} />

      <div className="flex flex-col gap-space-sm">
        <div className="flex flex-wrap gap-2">
          <Link href={link({ category: undefined })} className={chip(!category)}>All</Link>
          {top.map((c) => (
            <Link key={c.id} href={link({ category: c.slug })} className={chip(parent?.id === c.id)}>{c.name}</Link>
          ))}
        </div>
        {subs.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {subs.map((c) => (
              <Link key={c.id} href={link({ category: current?.id === c.id ? parent!.slug : c.slug })} className={chip(current?.id === c.id)}>{c.name}</Link>
            ))}
          </div>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 font-label-sm text-label-sm uppercase tracking-wider text-secondary">Price:</span>
          <Link href={link({ max: undefined })} className={chip(!maxPrice)}>Any</Link>
          {PRICES.map((p) => (
            <Link key={p} href={link({ max: String(p) })} className={chip(maxPrice === p)}>Under €{p}</Link>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-1.5 self-start rounded-xl bg-surface-container-highest p-1">
        {(["works", "artists"] as const).map((t) => (
          <Link key={t} href={link({ tab: t === "artists" ? "artists" : undefined })}
            className={`rounded-lg px-4 py-1.5 font-label-md text-label-md ${tab === t ? "bg-surface-container-lowest text-on-surface shadow-sm" : "text-on-surface-variant hover:text-on-surface"}`}>
            {t === "works" ? `Works (${pieces.length})` : `Artists (${makers.length})`}
          </Link>
        ))}
      </div>

      {tab === "works" ? (
        pieces.length ? (
          <div className="grid grid-cols-2 gap-gutter-mobile md:gap-gutter lg:grid-cols-4">
            {pieces.map((p) => <PieceCardView key={p.id} piece={p} />)}
          </div>
        ) : (
          <NoResults q={q} />
        )
      ) : makers.length ? (
        <div className="grid grid-cols-1 gap-gutter sm:grid-cols-2 lg:grid-cols-4">
          {makers.map((m) => <MakerCardView key={m.id} maker={m} />)}
        </div>
      ) : (
        <NoResults q={q} />
      )}
    </>
  );
}

function NoResults({ q }: { q: string }) {
  return (
    <EmptyState title="Nothing here yet">
      New artists are joining every day.{" "}
      <Link href={q ? `/brief?idea=${encodeURIComponent(q)}` : "/brief"} className="text-primary underline">Describe what you want</Link>{" "}
      and we&apos;ll find the right maker for you.
    </EmptyState>
  );
}
