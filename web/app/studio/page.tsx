// Maker dashboard (Stitch: artist_dashboard_mecenas). No profile yet → onboarding form; otherwise the Stitch layout:
// header, tabs (?tab=overview|portfolio|briefs|questions|info|profile), stat cards, incoming briefs, portfolio, get featured. Session reads sit inside <Suspense> (Next 16 Cache Components).
import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createAdminSupabase, createServerSupabase } from "@/lib/server/supabase";
import { getCategories, getCurrentMaker } from "@/lib/server/makers";
import { formatEuro, formatSize, pieceImageUrl } from "@/lib/shared/format";
import { ui } from "@/lib/shared/ui";
import { ProfileForm } from "@/components/dashboard/profile-form";
import { AddPieceForm } from "@/components/dashboard/add-piece-form";
import { ImportFromSite } from "@/components/dashboard/import-from-site";
import { InfoSheetForm } from "@/components/dashboard/info-sheet-form";
import { parseCommissionInfo, completeness } from "@/lib/shared/commission-info";
import { deletePiece } from "./actions";
import { answerRequest } from "./request-actions";
import { answerQuestion } from "./info-actions";

export const metadata = { title: "Your studio" };

const MESSAGES: Record<string, string> = {
  "saved=profile": "Profile saved.",
  "saved=deleted": "Piece deleted.",
  "error=alias": "Please pick a studio name with the generator.",
  "error=alias_taken": "Another artist already has that name. Reroll for a new one.",
  "error=pledge": "Please confirm the handmade pledge.",
  "error=consent": "Please allow us to show your photos.",
  "error=save": "Couldn't save. Please try again.",
  "answered=accept": "Accepted! We've emailed you both each other's contact details.",
  "answered=decline": "Declined. We've let the buyer know kindly.",
  "error=answer": "That request was already answered or couldn't be updated.",
  "saved=info": "Information sheet saved. It's on your profile now.",
  "saved=answered": "Answered. It's been added to your information sheet, so the assistant knows next time.",
  "saved=dismissed": "Question dismissed.",
  "error=answer_empty": "Please write an answer, or dismiss the question.",
};

export default function DashboardPage(props: PageProps<"/studio">) {
  return (
    <main className="mx-auto w-full max-w-[1200px] px-margin-mobile py-space-xl md:px-margin">
      <Suspense fallback={<p className={ui.hint}>Loading your studio…</p>}>
        <Dashboard {...props} />
      </Suspense>
    </main>
  );
}

async function Dashboard({ searchParams }: PageProps<"/studio">) {
  const q = await searchParams;
  const { user, maker } = await getCurrentMaker();
  if (!user) redirect("/studio/join");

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
          <p className={ui.hint}>
            Here to buy instead? <Link href="/account" className="text-primary underline">Go to My requests</Link>.
          </p>
        </header>
        {flash && <Flash text={flash} />}
        <ProfileForm maker={null} priv={null} defaultEmail={user.email} defaultAlias={user.meta.display_name} categories={categories} selectedCategoryIds={[]} />
      </div>
    );
  }

  const [{ data: pieces }, { data: priv }, { data: makerCats }, { data: requests }, { data: questions }] = await Promise.all([
    supabase.from("pieces").select("id, title, image_path, price, width_cm, height_cm, depth_cm, available, technique").eq("maker_id", maker.id).order("sort_order"),
    supabase.from("maker_private").select("name, contact_email, phone").eq("maker_id", maker.id).maybeSingle(),
    supabase.from("maker_categories").select("category_id").eq("maker_id", maker.id),
    supabase
      .from("requests")
      .select("id, status, message, created_at, pieces(title, image_path), briefs(description, budget_band, deadline, generated_image_path, reference_image_paths)")
      .eq("maker_id", maker.id)
      .order("created_at", { ascending: false })
      .limit(20),
    supabase
      .from("maker_questions")
      .select("id, question, created_at")
      .eq("maker_id", maker.id)
      .eq("status", "open")
      .order("created_at", { ascending: false })
      .limit(20),
  ]);
  // Brief images live in the private "briefs" bucket: sign them for 1 hour (only for this artist's requests).
  const briefPaths = (requests ?? []).flatMap((r) =>
    r.briefs ? [r.briefs.generated_image_path, ...(r.briefs.reference_image_paths ?? [])].filter((p): p is string => !!p) : [],
  );
  const signed = new Map<string, string>();
  if (briefPaths.length) {
    const { data } = await createAdminSupabase().storage.from("briefs").createSignedUrls(briefPaths, 3600);
    for (const d of data ?? []) if (d.path && d.signedUrl) signed.set(d.path, d.signedUrl);
  }
  const info = parseCommissionInfo(maker.commission_info);
  const sheetPct = completeness(info);
  const all = requests ?? [];
  const pending = all.filter((r) => r.status === "pending");
  const accepted = all.filter((r) => r.status === "accepted");
  const newThisWeek = all.filter((r) => isWithinDays(r.created_at, 7)).length;
  const pieceCount = pieces?.length ?? 0;
  const openQuestions = questions ?? [];
  const catNames = new Map(categories.flatMap((t) => [t, ...t.children]).map((c) => [c.id, c.name]));
  const myCats = (makerCats ?? []).map((c) => catNames.get(c.category_id)).filter(Boolean) as string[];

  // Tab from ?tab=, or from what was just saved, so the artist lands where they were.
  const fromAction: Record<string, Tab> = {
    "saved=info": "info", "saved=answered": "questions", "saved=dismissed": "questions", "error=answer_empty": "questions",
    "answered=accept": "briefs", "answered=decline": "briefs", "error=answer": "briefs", "saved=deleted": "portfolio",
    "saved=profile": "profile", "error=alias": "profile", "error=alias_taken": "profile", "error=save": "profile",
  };
  const tab: Tab =
    (TABS.find((t) => t.id === q.tab)?.id as Tab | undefined) ??
    Object.entries(q).map(([k, v]) => fromAction[`${k}=${v}`]).find(Boolean) ??
    (q.welcome === "1" ? "portfolio" : "overview");
  const counts: Partial<Record<Tab, number>> = { briefs: pending.length, questions: openQuestions.length };

  const briefCard = (r: (typeof all)[number]) => {
    const imgs = r.briefs ? [r.briefs.generated_image_path, ...(r.briefs.reference_image_paths ?? [])].filter((p): p is string => !!p && signed.has(p)) : [];
    const thumb = imgs[0] ? signed.get(imgs[0]) : pieceImageUrl(r.pieces?.image_path);
    const text = r.briefs?.description ?? r.message ?? "";
    const title = r.pieces?.title ? `About “${r.pieces.title}”` : r.briefs ? "New commission brief" : "New enquiry";
    const budget = r.briefs?.budget_band ? `€${r.briefs.budget_band}` : null;
    const deadline = r.briefs?.deadline ? new Date(r.briefs.deadline).toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : null;
    return (
      <article key={r.id} className={`${ui.card} flex flex-col gap-space-md md:flex-row md:items-start`}>
        <div className="relative h-28 w-full shrink-0 overflow-hidden rounded-lg border border-outline-variant bg-surface-container md:h-28 md:w-36">
          {thumb ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={thumb} alt="" className="absolute inset-0 h-full w-full object-cover" />
          ) : (
            <span className="material-symbols-outlined absolute inset-0 m-auto h-fit w-fit text-on-surface-variant">draw</span>
          )}
          {imgs[0] && imgs[0] === r.briefs?.generated_image_path && (
            <span className="absolute inset-x-0 bottom-0 bg-surface/90 text-center font-label-sm text-label-sm text-on-surface-variant">AI sketch</span>
          )}
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-space-xs">
          <div className="flex flex-wrap items-center gap-space-sm">
            <span className="rounded-full bg-surface-container px-space-sm py-0.5 font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant">
              {r.briefs ? "Brief" : r.pieces ? "Piece enquiry" : "Enquiry"}
            </span>
            <span className={ui.hint}>Received {timeAgo(r.created_at)}</span>
            {r.status !== "pending" && (
              <span className={`rounded-full px-space-sm py-0.5 font-label-sm text-label-sm uppercase ${r.status === "accepted" ? "bg-tertiary-fixed text-primary" : "bg-surface-container text-on-surface-variant"}`}>{r.status}</span>
            )}
          </div>
          <h3 className="font-headline-sm text-headline-sm text-on-surface">{title}</h3>
          <p className="line-clamp-3 whitespace-pre-line font-body-md text-body-md text-on-surface-variant">{text}</p>
          {(budget || deadline || imgs.length > 1) && (
            <div className="flex flex-wrap gap-space-md pt-space-xs font-label-md text-label-md text-on-surface">
              {budget && <span className="inline-flex items-center gap-1"><span className="material-symbols-outlined text-[18px]">payments</span>{budget}</span>}
              {deadline && <span className="inline-flex items-center gap-1"><span className="material-symbols-outlined text-[18px]">schedule</span>By {deadline}</span>}
              {imgs.length > 0 && (
                <span className="inline-flex items-center gap-1">
                  <span className="material-symbols-outlined text-[18px]">image</span>
                  {imgs.map((p, i) => (
                    <a key={p} href={signed.get(p)} target="_blank" rel="noopener" className="text-primary hover:underline">
                      {p === r.briefs?.generated_image_path ? "AI sketch" : `Photo ${i + (r.briefs?.generated_image_path ? 0 : 1)}`}
                    </a>
                  )).reduce<React.ReactNode[]>((acc, el, i) => (i ? [...acc, " · ", el] : [el]), [])}
                </span>
              )}
            </div>
          )}
        </div>
        {r.status === "pending" && (
          <div className="flex shrink-0 gap-space-sm md:flex-col lg:flex-row">
            <form action={answerRequest}>
              <input type="hidden" name="id" value={r.id} />
              <input type="hidden" name="action" value="accept" />
              <button className={ui.primary}>Accept</button>
            </form>
            <form action={answerRequest}>
              <input type="hidden" name="id" value={r.id} />
              <input type="hidden" name="action" value="decline" />
              <button className={ui.secondary}>Decline</button>
            </form>
          </div>
        )}
      </article>
    );
  };

  const pieceGrid = (list: NonNullable<typeof pieces>, editable: boolean) => (
    <div className="grid grid-cols-1 gap-gutter-mobile sm:grid-cols-2 md:gap-gutter lg:grid-cols-3">
      {list.map((p) => {
        const src = pieceImageUrl(p.image_path);
        return (
          <article key={p.id} className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-outline-variant bg-surface-container-lowest shadow-sm">
            <Link href={`/p/${p.id}`} className="relative block aspect-[4/3] overflow-hidden bg-surface-container-low">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {src && <img src={src} alt={p.title} className="absolute inset-0 h-full w-full object-cover" />}
              <span className="absolute right-space-sm top-space-sm flex h-8 w-8 items-center justify-center rounded-full bg-surface-container-lowest/90 text-on-surface shadow-sm">
                <span className="material-symbols-outlined text-[18px]">open_in_new</span>
              </span>
            </Link>
            <div className="flex flex-1 flex-col gap-1 p-space-md">
              <h3 className="font-headline-sm text-headline-sm text-on-surface">{p.title}</h3>
              <span className={ui.hint}>{[p.technique, formatSize(p.width_cm, p.height_cm, p.depth_cm)].filter(Boolean).join(" · ")}</span>
              <div className="mt-auto flex items-center justify-between gap-space-sm pt-space-sm">
                <span className="font-label-lg text-label-lg text-on-surface">{formatEuro(p.price) ?? "On request"}</span>
                <span className={`rounded-full px-space-sm py-0.5 font-label-sm text-label-sm uppercase ${p.available ? "bg-tertiary-fixed text-primary" : "border border-outline-variant text-on-surface-variant"}`}>
                  {p.available ? "Available" : "Sold"}
                </span>
              </div>
              {editable && (
                <form action={deletePiece} className="pt-space-xs">
                  <input type="hidden" name="id" value={p.id} />
                  <button className={ui.danger}>Delete</button>
                </form>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );

  return (
    <div className="flex flex-col gap-space-lg">
      {/* Header (Stitch: "Studio Maren — Artist Dashboard") */}
      <header className="flex flex-col gap-space-md md:flex-row md:items-end md:justify-between">
        <div className="flex flex-col gap-space-sm">
          <div className="flex flex-wrap items-center gap-space-sm font-label-md text-label-md uppercase tracking-wider text-on-surface-variant">
            {maker.phone_verified_at ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-tertiary-fixed px-space-sm py-0.5 text-primary">
                <span className="material-symbols-outlined text-[14px]">verified</span>Verified studio
              </span>
            ) : (
              <span className="rounded-full bg-surface-container px-space-sm py-0.5">{maker.status === "live" ? "Live" : maker.status === "hidden" ? "Hidden" : "In review"}</span>
            )}
            <span>{[maker.district, myCats.slice(0, 2).join(" & ")].filter(Boolean).join(" • ")}</span>
          </div>
          <h1 className="font-headline-lg-mobile text-headline-lg-mobile text-on-surface md:font-headline-lg md:text-headline-lg">
            {maker.alias} <span className="text-on-surface-variant">— Artist Dashboard</span>
          </h1>
          <p className="max-w-2xl font-body-lg text-body-lg text-on-surface-variant">
            Curate your portfolio, review incoming briefs and keep your information sheet up to date. Our assistant answers
            buyers from it, so you only say yes or no.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-space-sm">
          {maker.status === "live" && <Link href={`/m/${maker.slug}`} className={ui.secondary}>View public profile</Link>}
          {pieceCount < 12 && (
            <Link href="/studio?tab=portfolio#add-piece" className={`${ui.primary} gap-1`}>
              <span className="material-symbols-outlined text-[18px]">add</span>Add piece
            </Link>
          )}
        </div>
      </header>

      {/* Tabs */}
      <nav aria-label="Dashboard sections" className="flex gap-1 overflow-x-auto rounded-xl border border-outline-variant bg-surface-container p-1">
        {TABS.map((t) => (
          <Link
            key={t.id}
            href={t.id === "overview" ? "/studio" : `/studio?tab=${t.id}`}
            aria-current={tab === t.id ? "page" : undefined}
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-space-md py-space-xs font-label-lg text-label-lg transition-colors ${
              tab === t.id ? "bg-surface-container-lowest text-on-surface shadow-sm" : "text-on-surface-variant hover:text-on-surface"
            }`}
          >
            {t.label}
            {!!counts[t.id] && (
              <span className="rounded-full bg-primary px-1.5 font-label-sm text-label-sm text-on-primary">{counts[t.id]}</span>
            )}
          </Link>
        ))}
      </nav>

      {flash && <Flash text={flash} />}
      {q.welcome === "1" && <Flash text="Profile created. Now add a few pieces below." />}
      {maker.status !== "live" && <StatusBanner status={maker.status} pieceCount={pieceCount} />}

      {tab === "overview" && (
        <>
          <section className="grid grid-cols-1 gap-gutter-mobile md:grid-cols-3 md:gap-gutter">
            <StatCard label="New requests" value={pending.length} icon="mail" foot={["Waiting for you", `+${newThisWeek} this week`]} href="/studio?tab=briefs" />
            <StatCard label="Accepted commissions" value={accepted.length} icon="palette" foot={["Connected by email", `${all.length} requests in total`]} href="/studio?tab=briefs" />
            <StatCard label="Information sheet" value={`${sheetPct}%`} icon="description" progress={sheetPct}
              foot={[openQuestions.length ? `${openQuestions.length} buyer question${openQuestions.length === 1 ? "" : "s"} to answer` : "No open questions", sheetPct < 100 ? "Fill in more →" : "Complete"]}
              href={openQuestions.length ? "/studio?tab=questions" : "/studio?tab=info"} />
          </section>

          <section className="flex flex-col gap-space-md">
            <div className="flex flex-wrap items-end justify-between gap-space-sm">
              <h2 className="flex items-center gap-space-sm font-headline-md text-headline-md text-on-surface">
                Incoming briefs
                {pending.length > 0 && <span className="rounded-full bg-tertiary-fixed px-space-sm py-0.5 font-label-md text-label-md text-primary">{pending.length} pending</span>}
              </h2>
              <span className={ui.hint}>Buyers stay anonymous until you accept · Matched by Mecenas</span>
            </div>
            {pending.length ? (
              <div className="flex flex-col gap-space-md">
                {pending.slice(0, 3).map(briefCard)}
                {pending.length > 3 && <Link href="/studio?tab=briefs" className="font-label-lg text-label-lg text-primary hover:underline">See all {pending.length} →</Link>}
              </div>
            ) : (
              <p className={`${ui.card} ${ui.hint}`}>No new briefs. When a buyer sends you a brief or asks about a piece, it shows up here and in your email.</p>
            )}
          </section>

          <section className="flex flex-col gap-space-md">
            <div className="flex flex-wrap items-end justify-between gap-space-sm">
              <div>
                <h2 className="font-headline-md text-headline-md text-on-surface">Portfolio</h2>
                <p className={ui.hint}>Published works buyers see on Mecenas.</p>
              </div>
              <Link href="/studio?tab=portfolio" className={ui.secondary}>Manage portfolio</Link>
            </div>
            {pieceCount ? pieceGrid(pieces!.slice(0, 3), false) : (
              <p className={`${ui.card} ${ui.hint}`}>No pieces yet. <Link href="/studio?tab=portfolio#add-piece" className="text-primary underline">Add your first piece</Link>.</p>
            )}
          </section>

          <section className="flex flex-col gap-space-md rounded-xl border border-outline-variant bg-surface-container p-space-lg md:flex-row md:items-center md:justify-between md:p-space-xl">
            <div className="flex max-w-2xl flex-col gap-space-xs">
              <h2 className="flex items-center gap-space-sm font-headline-md text-headline-md text-on-surface">
                <span className="material-symbols-outlined text-primary">auto_awesome</span>Get featured
              </h2>
              <p className="font-body-md text-body-md text-on-surface-variant">
                Artists who answer briefs quickly and complete commissions are featured automatically on the home page and
                in suggestions. Paid spotlight placements are coming soon.
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-space-sm" title="Coming soon">
              <span className="font-label-lg text-label-lg text-on-surface-variant">Paid spotlight</span>
              <span className="relative inline-flex h-7 w-12 items-center rounded-full bg-surface-container-highest opacity-70" aria-disabled>
                <span className="ml-1 h-5 w-5 rounded-full bg-surface-container-lowest shadow-sm" />
              </span>
              <span className="rounded-full bg-secondary-container px-space-sm py-0.5 font-label-sm text-label-sm uppercase text-on-secondary-container">Soon</span>
            </div>
          </section>
        </>
      )}

      {tab === "briefs" && (
        <section className="flex flex-col gap-space-md">
          <h2 className="font-headline-md text-headline-md text-on-surface">Briefs and requests</h2>
          {all.length ? <div className="flex flex-col gap-space-md">{all.map(briefCard)}</div> : (
            <p className={`${ui.card} ${ui.hint}`}>No requests yet. When a buyer asks you about a piece or a commission, it shows up here and in your email.</p>
          )}
        </section>
      )}

      {tab === "portfolio" && (
        <section className="flex flex-col gap-space-md">
          <div className="flex items-baseline justify-between">
            <h2 className="font-headline-md text-headline-md text-on-surface">Portfolio</h2>
            <span className={ui.hint}>{pieceCount} of 12</span>
          </div>
          {pieceCount > 0 && pieceGrid(pieces!, true)}
          {pieceCount < 12 && (
            <div id="add-piece" className="flex scroll-mt-24 flex-col gap-space-md">
              <ImportFromSite defaultUrl={maker.website ?? ""} room={12 - pieceCount} />
              <AddPieceForm makerId={maker.id} categories={categories} />
            </div>
          )}
        </section>
      )}

      {tab === "questions" && (
        <section id="questions" className="flex flex-col gap-space-md">
          <h2 className="font-headline-md text-headline-md text-on-surface">Questions from buyers</h2>
          <p className={ui.hint}>
            Our assistant couldn&apos;t answer these from your information sheet. Answer once and it&apos;s added to your
            sheet, so the assistant can answer it for everyone after.
          </p>
          {openQuestions.length === 0 && <p className={`${ui.card} ${ui.hint}`}>No open questions. The assistant is answering everything from your sheet.</p>}
          {openQuestions.map((qn) => (
            <form key={qn.id} action={answerQuestion} className={`${ui.card} flex flex-col gap-space-sm`}>
              <input type="hidden" name="id" value={qn.id} />
              <span className={ui.label}>Asked {timeAgo(qn.created_at)}</span>
              <p className="font-body-lg text-body-lg text-on-surface">“{qn.question}”</p>
              <textarea name="answer" rows={2} maxLength={1200} placeholder="Your answer" className={ui.input} />
              <div className="flex gap-space-sm">
                <button name="action" value="answer" className={ui.primary}>Answer</button>
                <button name="action" value="dismiss" className={ui.secondary}>Dismiss</button>
              </div>
            </form>
          ))}
        </section>
      )}

      {tab === "info" && (
        <section id="info-sheet" className="flex flex-col gap-space-md">
          <h2 className="font-headline-md text-headline-md text-on-surface">Information sheet</h2>
          <InfoSheetForm info={info} />
        </section>
      )}

      {tab === "profile" && (
        <section className="flex flex-col gap-space-md">
          <h2 className="font-headline-md text-headline-md text-on-surface">Profile</h2>
          <ProfileForm
            maker={maker}
            priv={priv ?? null}
            defaultEmail={user.email}
            categories={categories}
            selectedCategoryIds={(makerCats ?? []).map((c) => c.category_id)}
          />
          <form action="/auth/signout" method="post">
            <button type="submit" className={ui.secondary}>Sign out</button>
          </form>
        </section>
      )}
    </div>
  );
}

type Tab = "overview" | "portfolio" | "briefs" | "questions" | "info" | "profile";
const TABS: { id: Tab; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "portfolio", label: "Portfolio" },
  { id: "briefs", label: "Briefs" },
  { id: "questions", label: "Questions" },
  { id: "info", label: "Info sheet" },
  { id: "profile", label: "Profile" },
];

function isWithinDays(iso: string, days: number): boolean {
  return Date.now() - new Date(iso).getTime() < days * 864e5;
}

function timeAgo(iso: string): string {
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 60) return `${Math.max(1, mins)} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  const days = Math.round(hours / 24);
  return days < 14 ? `${days} day${days === 1 ? "" : "s"} ago` : new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

function StatCard({ label, value, icon, foot, href, progress }: { label: string; value: number | string; icon: string; foot: [string, string]; href: string; progress?: number }) {
  return (
    <Link href={href} className="group flex flex-col gap-space-sm rounded-xl border border-outline-variant bg-surface-container-lowest p-space-md shadow-sm transition-shadow hover:shadow-md md:p-space-lg">
      <div className="flex items-start justify-between">
        <span className="font-label-md text-label-md uppercase tracking-wider text-on-surface-variant">{label}</span>
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-tertiary-fixed text-primary">
          <span className="material-symbols-outlined text-[20px]">{icon}</span>
        </span>
      </div>
      <span className="font-display-lg text-display-lg-mobile leading-none text-on-surface">{value}</span>
      {progress != null && (
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-container-high">
          <div className="h-full rounded-full bg-primary" style={{ width: `${progress}%` }} />
        </div>
      )}
      <div className="mt-auto flex items-center justify-between gap-space-sm rounded-lg bg-surface-container px-space-sm py-space-xs font-label-md text-label-md">
        <span className="text-on-surface-variant">{foot[0]}</span>
        <span className="text-on-surface group-hover:text-primary">{foot[1]}</span>
      </div>
    </Link>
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
