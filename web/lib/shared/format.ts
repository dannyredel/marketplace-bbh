// Small display helpers shared by pages and components.

/** Public URL for a piece image: a path in the `pieces` storage bucket, or a full URL (imported from a maker's site). */
export function pieceImageUrl(imagePath: string | null | undefined): string | null {
  if (!imagePath) return null;
  if (/^https?:\/\//.test(imagePath)) return imagePath;
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/pieces/${imagePath}`;
}

export function formatEuro(amount: number | null | undefined): string | null {
  if (amount == null) return null;
  return new Intl.NumberFormat("en-DE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(amount);
}

export function formatSize(w?: number | null, h?: number | null, d?: number | null): string | null {
  const dims = [w, h, d].filter((x): x is number => x != null && x > 0);
  return dims.length ? `${dims.join(" × ")} cm` : null;
}

export function formatLeadTime(days: number | null | undefined): string | null {
  if (!days) return null;
  if (days < 14) return `${days} days`;
  const weeks = Math.round(days / 7);
  return `about ${weeks} weeks`;
}
