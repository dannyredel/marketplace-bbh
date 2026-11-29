// Artist portfolio page (/m/<slug>): profile, portfolio, the artist's information sheet, "Ask about this artist"
// and a request form. Design follows the Stitch screens (no portfolio screen was exported; built in the same style).
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createServerSupabase } from "@/lib/server/supabase";
import { formatEuro, formatLeadTime, formatSize, pieceImageUrl } from "@/lib/shared/format";
import { SHEET, parseCommissionInfo, suggestedQuestions } from "@/lib/shared/commission-info";
import { ui } from "@/lib/shared/ui";
import { RequestForm } from "@/components/request-form";
import { AskArtist } from "@/components/maker/ask-artist";

const SLUG_RE = /^[a-z0-9-]{1,60}$/;

export default function MakerPage(props: PageProps<"/m/[slug]">) {
  return (
    <main className="w-full">
      <div className="mx-auto w-full max-w-[1440px] px-margin-mobile py-space-lg md:px-margin lg:px-margin-desktop lg:py-space-xl">
        <Suspense fallback={<p className={ui.hint}>Loading…</p>}>
          <MakerProfile {...props} />
        </Suspense>
      </div>
    </main>
  );
}

async function MakerProfile({ params }: PageProps<"/m/[slug]">) {
  const { slug } = await params;
  if (!SLUG_RE.test(slug)) notFound();

  const supabase = await createServerSupabase();
  const { data: maker } = await supabase
    .from("makers")
    .select(
      "id, alias, slug, status, bio, district, ships, website, instagram, price_min, price_max, takes_commissions, customisation_level, lead_time_days, phone_verified_at, commission_info, is_example, maker_categories(categories(name, slug))",
    )
    .eq("slug", slug)
    .maybeSingle();
  if (!maker || maker.status !== "live") notFound();

  const { data: pieces } = await supabase
    .from("pieces")
    .select("id, title, image_path, price, width_cm, height_cm, depth_cm, available, materials, technique")
    .eq("maker_id", maker.id)
    .order("sort_order");

  const info = parseCommissionInfo(maker.commission_info);
  const categories = (maker.maker_categories ?? []).map((c) => c.categories).filter((c): c is { name: string; slug: string } => !!c);
  const cover = pieceImageUrl(pieces?.[0]?.image_path);
  const avatar = pieceImageUrl(pieces?.[1]?.image_path ?? pieces?.[0]?.image_path);
  const priceRange =
    maker.price_min != null || maker.price_max != null
      ? [formatEuro(maker.price_min), formatEuro(maker.price_max)].filter(Boolean).join(" – ")
      : null;
  const facts = [
    { label: "Commissions", value: maker.takes_commissions ? "Open" : "Not right now" },
    { label: "Price range", value: priceRange },
    { label: "Turnaround", value: formatLeadTime(maker.lead_time_days)?.replace(/^a/, "A") ?? null },
    { label: "Customisation", value: ({ "as-is": "As shown", variations: "Variations", "fully-bespoke": "Fully bespoke" } as Record<string, string>)[maker.customisation_level ?? ""] ?? null },
    { label: "Delivery", value: maker.ships ? "Ships, or Berlin pick-up" : "Berlin pick-up or delivery" },
  ].filter((f) => f.value);
  const sheetSections = SHEET.map((s) => ({
    title: s.title,
    items: s.questions.filter((q) => info.answers[q.id]).map((q) => ({ q: q.label, a: info.answers[q.id] })),
  })).filter((s) => s.items.length);

  return (
    <>
      {/* Header: cover + identity */}
      <section className="overflow-hidden rounded-xl border border-outline-variant bg-surface-container-lowest shadow-sm">
        <div className="relative h-40 w-full bg-surface-container md:h-64">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {cover && <img src={cover} alt="" className="h-full w-full object-cover" />}
          {maker.is_example && (
            <span className="absolute left-space-md top-space-md rounded-full bg-surface/90 px-space-sm py-1 font-label-sm text-label-sm uppercase text-on-surface-variant">
              Example profile
            </span>
          )}
        </div>
        <div className="flex flex-col gap-space-md p-space-md md:flex-row md:items-end md:justify-between md:p-space-lg">
          <div className="flex items-end gap-space-md">
            <div className="-mt-16 h-24 w-24 shrink-0 overflow-hidden rounded-full border-4 border-surface-container-lowest bg-surface-container md:-mt-20 md:h-32 md:w-32">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {avatar && <img src={avatar} alt="" className="h-full w-full object-cover" />}
            </div>
            <div className="flex flex-col gap-space-xs">
              <div className="flex flex-wrap items-center gap-space-sm">
                <h1 className="font-headline-lg text-headline-lg text-on-surface">{maker.alias}</h1>
                {maker.phone_verified_at && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-tertiary-fixed px-2 py-0.5 font-label-sm text-label-sm uppercase text-primary">
                    <span className="material-symbols-outlined text-[12px]">verified</span>Verified
                  </span>
                )}
              </div>
              <p className="font-body-sm text-body-sm text-on-surface-variant">
                {[categories.map((c) => c.name).join(", "), maker.district && `${maker.district}, Berlin`].filter(Boolean).join(" · ")}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-space-sm">
            {maker.takes_commissions && <a href="#request" className={ui.primary}>Request a commission</a>}
            <a href="#ask" className={ui.secondary}>Ask a question</a>
          </div>
        </div>
      </section>

      <div className="mt-space-xl grid grid-cols-1 items-start gap-space-xl lg:grid-cols-12 lg:gap-gutter-desktop">
        {/* Left: about + portfolio + information sheet */}
        <div className="flex flex-col gap-space-xl lg:col-span-7">
          {(maker.bio || maker.website || maker.instagram) && (
            <section className="flex flex-col gap-space-sm">
              <h2 className="font-headline-md text-headline-md text-on-surface">About</h2>
              {maker.bio && <p className="font-body-lg text-body-lg leading-relaxed text-on-surface">{maker.bio}</p>}
              <div className="flex flex-wrap gap-space-md">
                {maker.website && (
                  <a href={maker.website} target="_blank" rel="noopener" className="font-label-lg text-label-lg text-primary hover:underline">Website</a>
                )}
                {maker.instagram && (
                  <a href={`https://instagram.com/${maker.instagram}`} target="_blank" rel="noopener" className="font-label-lg text-label-lg text-primary hover:underline">Instagram</a>
                )}
              </div>
            </section>
          )}

          <section className="flex flex-col gap-space-md">
            <h2 className="font-headline-md text-headline-md text-on-surface">Portfolio</h2>
            {(pieces ?? []).length === 0 ? (
              <p className={ui.hint}>No pieces yet.</p>
            ) : (
              <div className="grid grid-cols-2 gap-gutter-mobile md:grid-cols-3 md:gap-gutter">
                {pieces!.map((p) => {
                  const src = pieceImageUrl(p.image_path);
                  return (
                    <Link key={p.id} href={`/p/${p.id}`} className="group flex flex-col gap-space-xs">
                      <div className="aspect-[4/5] overflow-hidden rounded-lg bg-surface-container-low">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        {src && <img src={src} alt={p.title} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]" />}
                      </div>
                      <span className="font-body-md text-body-md text-on-surface">{p.title}</span>
                      <span className="font-body-sm text-body-sm text-on-surface-variant">
                        {[formatEuro(p.price) ?? "Price on request", formatSize(p.width_cm, p.height_cm, p.depth_cm), !p.available && "Sold"]
                          .filter(Boolean)
                          .join(" · ")}
                      </span>
                    </Link>
                  );
                })}
              </div>
            )}
          </section>

          <section className="flex flex-col gap-space-md">
            <h2 className="font-headline-md text-headline-md text-on-surface">Commission information</h2>
            {facts.length > 0 && (
              <div className="flex flex-col rounded-xl border border-outline-variant bg-surface-container p-space-md">
                {facts.map((d, i) => (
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
            {sheetSections.map((s) => (
              <div key={s.title} className="flex flex-col gap-space-sm">
                <h3 className="font-headline-sm text-headline-sm text-on-surface">{s.title}</h3>
                <dl className="flex flex-col gap-space-sm">
                  {s.items.map((it) => (
                    <div key={it.q}>
                      <dt className="font-label-md text-label-md text-on-surface-variant">{it.q}</dt>
                      <dd className="whitespace-pre-line font-body-md text-body-md text-on-surface">{it.a}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            ))}
            {info.faq.length > 0 && (
              <div className="flex flex-col gap-space-sm">
                <h3 className="font-headline-sm text-headline-sm text-on-surface">Buyers asked</h3>
                <dl className="flex flex-col gap-space-sm">
                  {info.faq.map((f, i) => (
                    <div key={i}>
                      <dt className="font-label-md text-label-md text-on-surface-variant">{f.q}</dt>
                      <dd className="whitespace-pre-line font-body-md text-body-md text-on-surface">{f.a}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}
            {sheetSections.length === 0 && info.faq.length === 0 && (
              <p className={ui.hint}>{maker.alias} hasn&apos;t filled in their information sheet yet. Ask a question and it goes straight to them.</p>
            )}
          </section>
        </div>

        {/* Right: ask + request (sticky on desktop) */}
        <aside className="flex flex-col gap-space-lg lg:sticky lg:top-24 lg:col-span-5">
          <div id="ask" className="scroll-mt-24">
            <AskArtist
              makerId={maker.id}
              alias={maker.alias}
              suggestions={suggestedQuestions(info, {
                priceKnown: maker.price_min != null || maker.price_max != null,
                leadTimeKnown: !!maker.lead_time_days,
                district: maker.district,
                takesCommissions: maker.takes_commissions,
              })}
            />
          </div>
          {maker.takes_commissions && (
            <div id="request" className={`${ui.card} scroll-mt-24`}>
              <h2 className="mb-space-sm font-headline-sm text-headline-sm text-on-surface">Request a commission</h2>
              <p className={`${ui.hint} mb-space-md`}>
                Describe what you&apos;d like. {maker.alias} replies with yes or no and a quote; payment is agreed directly
                between you. Have an idea but no picture?{" "}
                <Link href="/brief" className="text-primary underline">Create a brief</Link>.
              </p>
              <RequestForm makerId={maker.id} makerAlias={maker.alias} source="profile" ctaLabel={`Send to ${maker.alias}`} />
            </div>
          )}
        </aside>
      </div>
    </>
  );
}
