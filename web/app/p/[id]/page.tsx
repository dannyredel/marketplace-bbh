// Piece detail, ported from design/stitch/v1/silent_dawn_over_sognefjord_mecenas. Real data; "Send a brief" (the only way to reach an artist; anonymous).
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createServerSupabase } from "@/lib/server/supabase";
import { formatEuro, formatLeadTime, formatSize, pieceImageUrl } from "@/lib/shared/format";
import { redactContacts } from "@/lib/shared/no-contact";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function PiecePage(props: PageProps<"/p/[id]">) {
  return (
    <main className="w-full">
      <div className="mx-auto w-full max-w-[1440px] px-margin-mobile py-space-lg md:px-margin lg:px-margin-desktop lg:py-space-xl">
        <Suspense fallback={<p className="font-body-md text-body-md text-on-surface-variant">Loading…</p>}>
          <PieceDetail {...props} />
        </Suspense>
      </div>
    </main>
  );
}

async function PieceDetail({ params }: PageProps<"/p/[id]">) {
  const { id } = await params;
  if (!UUID_RE.test(id)) notFound();

  const supabase = await createServerSupabase();
  const { data: piece } = await supabase
    .from("pieces")
    .select(
      "id, title, description, image_path, materials, technique, customisation, width_cm, height_cm, depth_cm, price, available, is_example, makers(id, alias, slug, district, lead_time_days, takes_commissions, phone_verified_at), piece_categories(categories(name, slug))",
    )
    .eq("id", id)
    .maybeSingle();
  if (!piece || !piece.makers) notFound();
  const maker = piece.makers;

  const { data: more } = await supabase
    .from("pieces")
    .select("id, title, image_path, price")
    .eq("maker_id", maker.id)
    .neq("id", piece.id)
    .order("sort_order")
    .limit(4);

  const category = piece.piece_categories?.[0]?.categories;
  const img = pieceImageUrl(piece.image_path);
  const size = formatSize(piece.width_cm, piece.height_cm, piece.depth_cm);
  const medium = [piece.materials?.join(", "), piece.technique].filter(Boolean).join(" · ");
  const details = [
    { label: "Category", value: category?.name },
    { label: "Medium", value: medium || null },
    { label: "Size", value: size },
    { label: "Commissions", value: maker.takes_commissions ? formatLeadTime(maker.lead_time_days) ?? "Open" : "Not right now" },
  ].filter((d) => d.value);

  return (
    <>
      <nav aria-label="Breadcrumb" className="mb-space-lg flex items-center gap-space-xs font-label-md text-label-md text-on-surface-variant">
        <Link href="/browse" className="transition-colors hover:text-primary">Browse</Link>
        {category && (
          <>
            <span className="text-outline">/</span>
            <Link href={`/browse?category=${category.slug}`} className="transition-colors hover:text-primary">{category.name}</Link>
          </>
        )}
        <span className="text-outline">/</span>
        <span className="truncate text-on-surface">{piece.title}</span>
      </nav>

      <section className="grid grid-cols-1 items-start gap-gutter-mobile md:gap-gutter lg:grid-cols-12 lg:gap-gutter-desktop">
        <div className="lg:col-span-7">
          <div className="overflow-hidden rounded-xl bg-surface-container-lowest p-space-md shadow-sm md:p-space-lg">
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg bg-surface-container-low">
              {img ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={img} alt={`${piece.title} by ${maker.alias}`} className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full items-center justify-center font-body-sm text-body-sm text-on-surface-variant">No photo yet</div>
              )}
              {piece.is_example && (
                <span className="absolute left-space-md top-space-md rounded-full bg-surface/90 px-space-sm py-1 font-label-sm text-label-sm uppercase text-on-surface-variant">
                  Example listing
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-space-lg lg:col-span-5">
          <div className="flex flex-col gap-space-sm">
            <div className="flex flex-wrap items-center gap-space-sm">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-tertiary-fixed px-space-sm py-1 font-label-md text-label-md uppercase tracking-wide text-primary">
                <span className="h-2 w-2 rounded-full bg-primary" />
                {piece.available ? "Available" : "Portfolio piece"}
              </span>
              {maker.takes_commissions && (
                <span className="font-body-sm text-body-sm text-on-surface-variant">Commission something similar</span>
              )}
            </div>
            <h1 className="mt-space-xs font-headline-lg text-headline-lg text-on-surface">{piece.title}</h1>
            <div className="flex flex-wrap items-center gap-x-space-sm gap-y-space-xs pt-space-xs">
              <Link href={`/m/${maker.slug}`} className="font-headline-sm text-headline-sm text-on-surface transition-opacity hover:opacity-80">
                {maker.alias}
              </Link>
              {maker.phone_verified_at && (
                <span className="inline-flex items-center gap-1 rounded-full bg-tertiary-fixed px-2 py-0.5 font-label-sm text-label-sm uppercase text-primary">
                  <span className="material-symbols-outlined text-[12px]">verified</span>Verified
                </span>
              )}
              {maker.district && (
                <>
                  <span className="text-outline-variant">•</span>
                  <span className="font-body-sm text-body-sm text-on-surface-variant">{maker.district}, Berlin</span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-baseline gap-space-sm">
            <span className="font-headline-md text-headline-md text-on-surface">{formatEuro(piece.price) ?? "Price on request"}</span>
          </div>

          {details.length > 0 && (
            <div className="flex flex-col rounded-xl border border-outline-variant bg-surface-container p-space-md">
              {details.map((d, i) => (
                <div key={d.label}>
                  {i > 0 && <div className="h-px w-full bg-outline-variant" />}
                  <div className="flex items-center justify-between gap-space-md py-space-sm">
                    <span className="font-label-md text-label-md uppercase tracking-wider text-on-surface-variant">{d.label}</span>
                    <span className="text-right font-body-md text-body-md font-medium text-on-surface">{d.value}</span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {piece.description && (
            <p className="font-body-md text-body-md leading-relaxed text-on-surface">{redactContacts(piece.description)}</p>
          )}
          {/* No link to the artist's own site: anonymous marketplace, everything goes through Mecenas. */}

          <div id="request" className="flex flex-col gap-space-sm rounded-xl border border-outline-variant bg-surface-container-lowest p-space-md">
            <h2 className="font-headline-sm text-headline-sm text-on-surface">
              {piece.available ? "Want this piece, or one like it?" : "Commission something like this"}
            </h2>
            <p className="font-body-sm text-body-sm text-on-surface-variant">
              Send {maker.alias} a brief. They reply with yes or no and a price. You both stay anonymous: everything goes
              through Mecenas, and contact details are never shared.
            </p>
            <Link href={`/brief?artist=${maker.slug}&piece=${piece.id}`} className="inline-flex items-center justify-center gap-1 rounded-lg bg-primary-container px-space-lg py-space-sm font-label-lg text-label-lg text-on-primary shadow-sm transition-colors hover:bg-primary">
              Send a brief to {maker.alias} <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
            </Link>
          </div>
        </div>
      </section>

      {more && more.length > 0 && (
        <section className="mt-space-xl border-t border-outline-variant pt-space-xl">
          <div className="mb-space-lg flex items-baseline justify-between">
            <h2 className="font-headline-md text-headline-md text-on-surface">More from {maker.alias}</h2>
            <Link href={`/m/${maker.slug}`} className="font-label-lg text-label-lg text-primary hover:underline">View all works</Link>
          </div>
          <div className="grid grid-cols-2 gap-gutter-mobile md:grid-cols-4 md:gap-gutter">
            {more.map((p) => {
              const src = pieceImageUrl(p.image_path);
              return (
                <Link key={p.id} href={`/p/${p.id}`} className="group flex flex-col gap-space-sm">
                  <div className="aspect-[4/5] overflow-hidden rounded-lg bg-surface-container-low">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {src && <img src={src} alt={p.title} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]" />}
                  </div>
                  <span className="font-body-md text-body-md text-on-surface">{p.title}</span>
                  {p.price != null && <span className="font-body-sm text-body-sm text-on-surface-variant">{formatEuro(p.price)}</span>}
                </Link>
              );
            })}
          </div>
        </section>
      )}
    </>
  );
}
