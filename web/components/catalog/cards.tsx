// Piece and artist cards, ported from the Stitch home/browse/directory screens.
import { redactContacts } from "@/lib/shared/no-contact";
import Link from "next/link";
import { formatEuro, formatLeadTime, formatSize, pieceImageUrl } from "@/lib/shared/format";
import type { MakerCard, PieceCard } from "@/lib/server/catalog";

export function PieceCardView({ piece }: { piece: PieceCard }) {
  const src = pieceImageUrl(piece.image_path);
  const size = formatSize(piece.width_cm, piece.height_cm, piece.depth_cm);
  return (
    <Link href={`/p/${piece.id}`} className="group flex flex-col gap-space-sm">
      <div className="relative aspect-[4/5] overflow-hidden rounded-xl bg-surface-container shadow-sm transition-shadow duration-300 group-hover:shadow-xl">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {src && <img src={src} alt={piece.title} loading="lazy" className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105" />}
        {piece.is_example && (
          <span className="absolute left-3 top-3 rounded-full bg-surface-container-lowest/90 px-2.5 py-1 font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant backdrop-blur">
            Example
          </span>
        )}
        {piece.maker?.takes_commissions && (
          <span className="absolute bottom-3 right-3 rounded-full bg-surface-container-lowest/95 px-2.5 py-1 font-label-sm text-label-sm uppercase tracking-wider text-primary shadow-sm backdrop-blur">
            Open for commissions
          </span>
        )}
      </div>
      <div className="flex items-start justify-between gap-space-sm">
        <div className="min-w-0">
          <h3 className="truncate font-headline-sm text-headline-sm text-on-surface transition-colors group-hover:text-primary">{piece.title}</h3>
          <p className="truncate font-body-sm text-body-sm text-on-surface-variant">
            {piece.maker?.alias}
            {piece.maker?.district ? ` · ${piece.maker.district}` : ""}
          </p>
        </div>
        <div className="shrink-0 text-right">
          <p className="font-label-lg text-label-lg text-on-surface">{formatEuro(piece.price) ?? "On request"}</p>
          {size && <p className="font-body-sm text-body-sm text-on-surface-variant">{size}</p>}
        </div>
      </div>
    </Link>
  );
}

export function MakerCardView({ maker }: { maker: MakerCard }) {
  const [main, ...rest] = maker.images.map(pieceImageUrl).filter((s): s is string => !!s);
  const lead = formatLeadTime(maker.lead_time_days);
  return (
    <Link href={`/m/${maker.slug}`} className="group flex flex-col overflow-hidden rounded-xl bg-surface-container-lowest shadow-sm transition-all duration-300 hover:shadow-xl">
      <div className="relative h-64 overflow-hidden bg-surface-container">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {main && <img src={main} alt={`Work by ${maker.alias}`} loading="lazy" className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105" />}
        {maker.is_example && (
          <span className="absolute left-3 top-3 rounded-full bg-surface-container-lowest/90 px-2.5 py-1 font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant backdrop-blur">
            Example
          </span>
        )}
        {maker.phone_verified_at && (
          <span className="absolute bottom-3 right-3 flex items-center gap-1 rounded-full bg-surface-container-lowest/95 px-2.5 py-1 shadow-sm backdrop-blur">
            <span className="material-symbols-outlined text-[15px] text-primary">verified</span>
            <span className="font-label-sm text-label-sm text-on-surface">Verified</span>
          </span>
        )}
      </div>
      {rest.length > 0 && (
        <div className="grid grid-cols-3 gap-1 px-1 pt-1">
          {rest.slice(0, 3).map((src) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={src} src={src} alt="" loading="lazy" className="aspect-square w-full rounded object-cover" />
          ))}
        </div>
      )}
      <div className="flex flex-1 flex-col justify-between gap-space-sm p-space-md">
        <div>
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-headline-sm text-headline-sm text-on-surface transition-colors group-hover:text-primary">{maker.alias}</h3>
            {maker.district && <span className="font-body-sm text-body-sm text-on-surface-variant">{maker.district}</span>}
          </div>
          {maker.categories.length > 0 && (
            <div className="mt-space-xs flex flex-wrap gap-1">
              {maker.categories.slice(0, 3).map((c) => (
                <span key={c} className="rounded bg-secondary-container px-2 py-0.5 font-label-sm text-label-sm text-on-secondary-container">{c}</span>
              ))}
            </div>
          )}
          {maker.bio && <p className="mt-space-sm line-clamp-2 font-body-sm text-body-sm text-on-surface-variant">{redactContacts(maker.bio)}</p>}
        </div>
        <div className="flex items-center justify-between border-t border-outline-variant pt-space-sm font-label-md text-label-md text-on-surface-variant">
          <span>{maker.price_min ? `From ${formatEuro(maker.price_min)}` : "Prices on request"}</span>
          {maker.takes_commissions && lead && (
            <span className="flex items-center gap-1">
              <span className="material-symbols-outlined text-[16px]">schedule</span>
              {lead}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}

export function EmptyState({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-space-sm rounded-xl border border-dashed border-outline-variant bg-surface-container-low px-space-md py-space-xl text-center">
      <span className="material-symbols-outlined text-[32px] text-outline">palette</span>
      <p className="font-headline-sm text-headline-sm text-on-surface">{title}</p>
      {children && <div className="max-w-md font-body-md text-body-md text-on-surface-variant">{children}</div>}
    </div>
  );
}
