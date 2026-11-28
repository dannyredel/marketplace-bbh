// Maker dashboard (Stitch: artist_dashboard_mecenas). No profile yet → onboarding form; otherwise status,
// incoming requests, portfolio and profile. Session reads sit inside <Suspense> (Next 16 Cache Components).
import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/server/supabase";
import { getCategories, getCurrentMaker } from "@/lib/server/makers";
import { formatEuro, formatSize, pieceImageUrl } from "@/lib/shared/format";
import { ui } from "@/lib/shared/ui";
import { ProfileForm } from "@/components/dashboard/profile-form";
import { AddPieceForm } from "@/components/dashboard/add-piece-form";
import { deletePiece } from "./actions";
import { answerRequest } from "./request-actions";

export const metadata = { title: "Your studio" };

const MESSAGES: Record<string, string> = {
  "saved=profile": "Profile saved.",
  "saved=deleted": "Piece deleted.",
  "error=alias": "Please add the name shown on Mecenas.",
  "error=pledge": "Please confirm the handmade pledge.",
  "error=consent": "Please allow us to show your photos.",
  "error=save": "Couldn't save. Please try again.",
  "answered=accept": "Accepted! We've emailed you both each other's contact details.",
  "answered=decline": "Declined. We've let the buyer know kindly.",
  "error=answer": "That request was already answered or couldn't be updated.",
};

export default function DashboardPage(props: PageProps<"/dashboard">) {
  return (
    <main className="mx-auto w-full max-w-[1100px] px-margin-mobile py-space-xl md:px-margin">
      <Suspense fallback={<p className={ui.hint}>Loading your studio…</p>}>
        <Dashboard {...props} />
      </Suspense>
    </main>
  );
}

async function Dashboard({ searchParams }: PageProps<"/dashboard">) {
  const q = await searchParams;
  const { user, maker } = await getCurrentMaker();
  if (!user) redirect("/login");

  const flash = Object.entries(q)
    .map(([k, v]) => MESSAGES[`${k}=${v}`])
    .find(Boolean);
  const supabase = await createServerSupabase();
  const categories = await getCategories();

  if (!maker) {
    return (
      <div className="flex flex-col gap-space-lg">
        <header className="flex flex-col gap-space-sm">
          <span className={ui.label}>Welcome to Mecenas</span>
          <h1 className="font-headline-lg text-headline-lg text-on-surface">Set up your studio</h1>
          <p className="max-w-2xl font-body-lg text-body-lg text-on-surface-variant">
            Takes about 5 minutes. Then add 3 to 8 pieces. We review every profile before it goes live, and you decide
            on every request you get.
          </p>
        </header>
        {flash && <Flash text={flash} />}
        <ProfileForm maker={null} priv={null} defaultEmail={user.email} categories={categories} selectedCategoryIds={[]} />
      </div>
    );
  }

  const [{ data: pieces }, { data: priv }, { data: makerCats }, { data: requests }] = await Promise.all([
    supabase.from("pieces").select("id, title, image_path, price, width_cm, height_cm, depth_cm").eq("maker_id", maker.id).order("sort_order"),
    supabase.from("maker_private").select("name, contact_email, phone").eq("maker_id", maker.id).maybeSingle(),
    supabase.from("maker_categories").select("category_id").eq("maker_id", maker.id),
    supabase
      .from("requests")
      .select("id, status, message, created_at, pieces(title), briefs(description, budget_band, deadline)")
      .eq("maker_id", maker.id)
      .order("created_at", { ascending: false })
      .limit(20),
  ]);
  const pending = (requests ?? []).filter((r) => r.status === "pending");
  const pieceCount = pieces?.length ?? 0;

  return (
    <div className="flex flex-col gap-space-xl">
      <header className="flex flex-col gap-space-sm md:flex-row md:items-end md:justify-between">
        <div className="flex flex-col gap-space-xs">
          <span className={ui.label}>Your studio</span>
          <h1 className="font-headline-lg text-headline-lg text-on-surface">{maker.alias}</h1>
        </div>
        {maker.status === "live" && (
          <Link href={`/m/${maker.slug}`} className={ui.secondary}>View public profile</Link>
        )}
      </header>

      {flash && <Flash text={flash} />}
      {q.welcome === "1" && <Flash text="Profile created. Now add a few pieces below." />}
      <StatusBanner status={maker.status} pieceCount={pieceCount} />

      <section className="flex flex-col gap-space-md">
        <h2 className="font-headline-md text-headline-md text-on-surface">
          Requests {pending.length > 0 && <span className="text-primary">({pending.length} new)</span>}
        </h2>
        {(requests ?? []).length === 0 ? (
          <p className={ui.hint}>No requests yet. When a buyer asks you about a piece or a commission, it shows up here and in your email.</p>
        ) : (
          <div className="flex flex-col gap-space-md">
            {requests!.map((r) => (
              <article key={r.id} className={`${ui.card} flex flex-col gap-space-sm`}>
                <div className="flex flex-wrap items-center justify-between gap-space-sm">
                  <span className={ui.label}>
                    {r.pieces?.title ? `About “${r.pieces.title}”` : r.briefs ? "Commission brief" : "Enquiry"} ·{" "}
                    {new Date(r.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
                  </span>
                  <span className="rounded-full bg-surface-container px-space-sm py-0.5 font-label-sm text-label-sm uppercase text-on-surface-variant">{r.status}</span>
                </div>
                {r.briefs?.description && <p className="font-body-md text-body-md text-on-surface">{r.briefs.description}</p>}
                <blockquote className="border-l-2 border-outline-variant pl-space-md font-body-md text-body-md italic text-on-surface">{r.message}</blockquote>
                {r.status === "pending" && (
                  <div className="flex gap-space-sm pt-space-xs">
                    <form action={answerRequest}>
                      <input type="hidden" name="id" value={r.id} />
                      <input type="hidden" name="action" value="accept" />
                      <button className={ui.primary}>Accept, connect us</button>
                    </form>
                    <form action={answerRequest}>
                      <input type="hidden" name="id" value={r.id} />
                      <input type="hidden" name="action" value="decline" />
                      <button className={ui.secondary}>Decline</button>
                    </form>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="flex flex-col gap-space-md">
        <div className="flex items-baseline justify-between">
          <h2 className="font-headline-md text-headline-md text-on-surface">Portfolio</h2>
          <span className={ui.hint}>{pieceCount} of 12</span>
        </div>
        {pieceCount > 0 && (
          <div className="grid grid-cols-2 gap-gutter-mobile md:grid-cols-4 md:gap-gutter">
            {pieces!.map((p) => {
              const src = pieceImageUrl(p.image_path);
              return (
                <div key={p.id} className="flex flex-col gap-space-xs">
                  <Link href={`/p/${p.id}`} className="aspect-[4/5] overflow-hidden rounded-lg bg-surface-container-low">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {src && <img src={src} alt={p.title} className="h-full w-full object-cover" />}
                  </Link>
                  <span className="font-body-md text-body-md text-on-surface">{p.title}</span>
                  <span className={ui.hint}>
                    {[formatEuro(p.price), formatSize(p.width_cm, p.height_cm, p.depth_cm)].filter(Boolean).join(" · ") || "Price on request"}
                  </span>
                  <form action={deletePiece}>
                    <input type="hidden" name="id" value={p.id} />
                    <button className={ui.danger}>Delete</button>
                  </form>
                </div>
              );
            })}
          </div>
        )}
        {pieceCount < 12 && <AddPieceForm makerId={maker.id} categories={categories} />}
      </section>

      <details className="group">
        <summary className="cursor-pointer list-none font-headline-md text-headline-md text-on-surface">
          Profile <span className={`${ui.hint} group-open:hidden`}>(edit)</span>
        </summary>
        <div className="mt-space-md">
          <ProfileForm
            maker={maker}
            priv={priv ?? null}
            defaultEmail={user.email}
            categories={categories}
            selectedCategoryIds={(makerCats ?? []).map((c) => c.category_id)}
          />
        </div>
      </details>

      <form action="/auth/signout" method="post">
        <button type="submit" className={ui.secondary}>Sign out</button>
      </form>
    </div>
  );
}

function Flash({ text }: { text: string }) {
  return <p className="rounded-lg border border-outline-variant bg-tertiary-fixed px-space-md py-space-sm font-body-md text-body-md text-on-surface">{text}</p>;
}

function StatusBanner({ status, pieceCount }: { status: string; pieceCount: number }) {
  const text =
    status === "live"
      ? "Your profile is live. Buyers can find you and send requests."
      : status === "hidden"
        ? "Your profile is hidden. Get in touch if you'd like it back online."
        : pieceCount < 3
          ? `Almost there: add at least 3 pieces (${pieceCount}/3) and we'll review your profile, usually within a few hours.`
          : "Thanks! We're reviewing your profile and will put it live shortly.";
  return (
    <div className="flex items-start gap-space-sm rounded-xl border border-outline-variant bg-surface-container px-space-md py-space-md">
      <span className="material-symbols-outlined text-primary">{status === "live" ? "check_circle" : "schedule"}</span>
      <p className="font-body-md text-body-md text-on-surface">{text}</p>
    </div>
  );
}
