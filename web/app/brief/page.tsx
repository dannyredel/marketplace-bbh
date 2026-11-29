// Create a brief: describe an idea and see an AI reference visual (Gemini), before sending it to artists.
// The brief is the ONLY way a collector reaches a creator (anonymous, through Mecenas). From an artist's or piece
// page: /brief?artist=<slug>[&piece=<id>] starts with that artist chosen.
import { Suspense } from "react";
import { BriefStudio } from "@/components/brief/brief-studio";
import { createServerSupabase } from "@/lib/server/supabase";
import { getSessionUser } from "@/lib/server/makers";
import { formatEuro, pieceImageUrl } from "@/lib/shared/format";
import type { Suggestion } from "@/components/brief/send-brief";

export const metadata = { title: "Create a brief" };

const SLUG_RE = /^[a-z0-9-]{1,60}$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function BriefPage(props: PageProps<"/brief">) {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-space-lg px-margin-mobile py-space-xl md:px-margin-desktop">
      <Suspense fallback={<BriefHeader />}>
        <Brief {...props} />
      </Suspense>
    </main>
  );
}

function BriefHeader({ alias }: { alias?: string }) {
  return (
    <header className="flex max-w-2xl flex-col gap-space-sm">
      <p className="font-label-md text-label-md uppercase tracking-widest text-secondary">Tailored commissions</p>
      <h1 className="font-headline-lg text-headline-lg text-on-surface">
        {alias ? `Send a brief to ${alias}` : "Can't find it? Describe it."}
      </h1>
      <p className="font-body-md text-body-md text-on-surface-variant">
        Tell us your idea and we&apos;ll sketch a quick visual of it, so the artist sees exactly what you mean. You both
        stay anonymous: everything goes through Mecenas and contact details are never shared.
      </p>
    </header>
  );
}

async function Brief({ searchParams }: PageProps<"/brief">) {
  const q = await searchParams;
  const slug = typeof q.artist === "string" && SLUG_RE.test(q.artist) ? q.artist : null;
  const pieceId = typeof q.piece === "string" && UUID_RE.test(q.piece) ? q.piece : null;

  let target: Suggestion | null = null;
  let initialDescription = "";
  if (slug) {
    const supabase = await createServerSupabase();
    const { data: m } = await supabase
      .from("makers")
      .select("id, alias, slug, district, price_min, price_max, phone_verified_at, status, takes_commissions, pieces(id, title, image_path, sort_order)")
      .eq("slug", slug)
      .maybeSingle();
    if (m && m.status === "live" && m.takes_commissions) {
      const pieces = [...(m.pieces ?? [])].sort((a, b) => a.sort_order - b.sort_order);
      const piece = pieceId ? pieces.find((p) => p.id === pieceId) : undefined;
      target = {
        id: m.id,
        alias: m.alias,
        slug: m.slug,
        district: m.district,
        priceRange: m.price_min != null || m.price_max != null ? [formatEuro(m.price_min), formatEuro(m.price_max)].filter(Boolean).join(" – ") : null,
        image: pieceImageUrl((piece ?? pieces[0])?.image_path),
        reason: piece ? `You liked “${piece.title}”.` : "The artist you chose.",
        verified: !!m.phone_verified_at,
      };
      if (piece) initialDescription = `Something like “${piece.title}”, `;
    }
  }

  // Signed in: the brief is sent from the account (no name/email fields). Only the display name is shown, to them.
  const user = await getSessionUser();
  const account = user ? { displayName: user.meta.display_name || null } : null;

  return (
    <>
      <BriefHeader alias={target?.alias} />
      <BriefStudio target={target} initialDescription={initialDescription} account={account} />
    </>
  );
}
