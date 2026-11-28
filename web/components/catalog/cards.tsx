// Piece and artist cards (Stitch: home "Recommended for you" and the artist directory), on real data.
import Link from "next/link";
import { formatEuro, formatSize, pieceImageUrl } from "@/lib/shared/format";

export type PieceCardData = {
  id: string;
  title: string;
  image_path: string | null;
  price: number | null;
  width_cm: number | null;
  height_cm: number | null;
  depth_cm: number | null;
  available: boolean;
  technique: string | null;
  makers: { alias: string; slug: string } | null;
};

export function PieceCard({ piece }: { piece: PieceCardData }) {
  const src = pieceImageUrl(piece.image_path);
  const meta = [piece.technique, formatSize(piece.width_cm, piece.height_cm, piece.depth_cm)].filter(Boolean).join(" · ");
  return (
    <Link href={`/p/${piece.id}`} className="group flex min-w-0 flex-col overflow-hidden rounded-xl border border-outline-variant bg-surface-container-lowest shadow-sm transition-shadow hover:shadow-md">
      <div className="relative aspect-[4/5] overflow-hidden bg-surface-container-low">
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt={piece.title} className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" loading="lazy" />
        ) : (
          <div className="flex h-full items-center justify-center text-on-surface-variant">
            <span className="material-symbols-outlined">image</span>
          </div>
        )}
        {!piece.available && (
          <span className="absolute left-space-sm top-space-sm rounded-full bg-surface/90 px-space-sm py-0.5 font-label-sm text-label-sm uppercase text-on-surface-variant">
            Commission similar
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1 p-space-md">
        <div className="flex items-start justify-between gap-space-sm">
          <h3 className="font-headline-sm text-headline-sm text-on-surface transition-colors group-hover:text-primary">{piece.title}</h3>
          <span className="shrink-0 font-label-lg text-label-lg text-on-surface">{formatEuro(piece.price) ?? "On request"}</span>
        </div>
        {piece.makers && <span className="font-body-sm text-body-sm text-on-surface-variant">by {piece.makers.alias}</span>}
        {meta && <span className="font-body-sm text-body-sm text-on-surface-variant">{meta}</span>}
      </div>
    </Link>
  );
}

export type MakerCardData = {
  id: string;
  alias: string;
  slug: string;
  district: string | null;
  bio: string | null;
  price_min: number | null;
  price_max: number | null;
  lead_time_days: number | null;
  phone_verified_at: string | null;
  categories: string[];
  images: (string | null)[];
};

export function MakerCard({ maker }: { maker: MakerCardData }) {
  const imgs = maker.images.map(pieceImageUrl).filter((s): s is string => !!s).slice(0, 3);
  const price =
    maker.price_min != null || maker.price_max != null
      ? `From ${formatEuro(maker.price_min ?? maker.price_max)}`
      : null;
  return (
    <article className="group flex min-w-0 flex-col overflow-hidden rounded-xl border border-outline-variant bg-surface-container-lowest shadow-sm transition-shadow hover:shadow-md">
      <Link href={`/m/${maker.slug}`} className="relative block aspect-[3/2] w-full overflow-hidden bg-surface-container">
        <div className="absolute inset-0 grid grid-cols-3 grid-rows-2 gap-0.5">
        {imgs.length === 0 ? (
          <div className="col-span-3 row-span-2 flex items-center justify-center text-on-surface-variant">
            <span className="material-symbols-outlined">palette</span>
          </div>
        ) : (
          imgs.map((src, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={src}
              src={src}
              alt=""
              loading="lazy"
              className={`h-full min-h-0 w-full min-w-0 object-cover ${i === 0 ? (imgs.length === 1 ? "col-span-3 row-span-2" : "col-span-2 row-span-2") : imgs.length === 2 ? "row-span-2" : ""}`}
            />
          ))
        )}
        </div>
      </Link>
      <div className="flex flex-1 flex-col gap-space-xs p-space-md">
        <div className="flex items-center gap-space-xs">
          <Link href={`/m/${maker.slug}`} className="font-headline-sm text-headline-sm text-on-surface transition-colors hover:text-primary">
            {maker.alias}
          </Link>
          {maker.phone_verified_at && (
            <span className="material-symbols-outlined text-[18px] text-primary" title="Verified artist">verified</span>
          )}
        </div>
        <span className="font-body-sm text-body-sm text-on-surface-variant">
          {[maker.categories.slice(0, 3).join(", "), maker.district].filter(Boolean).join(" · ")}
        </span>
        {maker.bio && <p className="line-clamp-2 font-body-sm text-body-sm text-on-surface">{maker.bio}</p>}
        <div className="mt-auto flex items-center justify-between gap-space-sm pt-space-sm">
          <span className="font-label-md text-label-md text-on-surface-variant">{price ?? "Price on request"}</span>
          <Link href={`/m/${maker.slug}`} className="inline-flex items-center gap-1 font-label-lg text-label-lg text-primary hover:underline">
            View portfolio <span className="material-symbols-outlined text-[16px]" aria-hidden>arrow_forward</span>
          </Link>
        </div>
      </div>
    </article>
  );
}

export function EmptyState({ icon, title, children }: { icon: string; title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-space-sm rounded-xl border border-dashed border-outline-variant bg-surface-container-low px-space-lg py-space-xl text-center">
      <span className="material-symbols-outlined text-[32px] text-primary" aria-hidden>{icon}</span>
      <h3 className="font-headline-sm text-headline-sm text-on-surface">{title}</h3>
      <div className="flex max-w-lg flex-col items-center gap-space-md font-body-md text-body-md text-on-surface-variant">{children}</div>
    </div>
  );
}

/** Top-level category chips (+ "All"), as links that keep the search text. */
export function CategoryChips({
  base,
  categories,
  active,
  q,
}: {
  base: string;
  categories: { slug: string; name: string }[];
  active: string | null;
  q?: string;
}) {
  const href = (slug: string | null) => {
    const p = new URLSearchParams();
    if (slug) p.set("category", slug);
    if (q) p.set("q", q);
    const s = p.toString();
    return s ? `${base}?${s}` : base;
  };
  const chip = (on: boolean) =>
    `whitespace-nowrap rounded-full border px-space-md py-1.5 font-label-lg text-label-lg transition-colors ${
      on
        ? "border-primary bg-primary text-on-primary"
        : "border-outline-variant bg-surface-container text-on-surface hover:bg-surface-container-highest"
    }`;
  return (
    <nav aria-label="Categories" className="-mx-margin-mobile flex gap-space-xs overflow-x-auto px-margin-mobile pb-1 md:mx-0 md:flex-wrap md:px-0">
      <Link href={href(null)} className={chip(!active)}>All</Link>
      {categories.map((c) => (
        <Link key={c.slug} href={href(c.slug)} className={chip(active === c.slug)}>{c.name}</Link>
      ))}
    </nav>
  );
}
