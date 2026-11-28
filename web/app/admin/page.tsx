// Admin back office: approve makers. Only emails in ADMIN_EMAILS can see it.
import { Suspense } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createAdminSupabase } from "@/lib/server/supabase";
import { getSessionUser, isAdmin } from "@/lib/server/makers";
import { pieceImageUrl } from "@/lib/shared/format";
import { ui } from "@/lib/shared/ui";
import { setMakerStatus } from "./actions";

export const metadata = { title: "Admin" };

export default function AdminPage() {
  return (
    <main className="mx-auto w-full max-w-[1100px] px-margin-mobile py-space-xl md:px-margin">
      <Suspense fallback={<p className={ui.hint}>Loading…</p>}>
        <Admin />
      </Suspense>
    </main>
  );
}

async function Admin() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (!isAdmin(user.email)) notFound();

  const admin = createAdminSupabase();
  const [{ data: makers }, { count: requestCount }, { count: matchCount }] = await Promise.all([
    admin
      .from("makers")
      .select("id, alias, slug, status, district, ref, is_example, created_at, maker_private(contact_email), pieces(id, image_path)")
      .order("created_at", { ascending: false }),
    admin.from("requests").select("id", { count: "exact", head: true }),
    admin.from("matches").select("id", { count: "exact", head: true }),
  ]);
  const order = { pending: 0, live: 1, hidden: 2 } as Record<string, number>;
  const sorted = (makers ?? []).sort((a, b) => order[a.status] - order[b.status]);
  const real = sorted.filter((m) => !m.is_example);

  return (
    <div className="flex flex-col gap-space-lg">
      <div className="flex flex-wrap items-baseline justify-between gap-space-sm">
        <h1 className="font-headline-lg text-headline-lg text-on-surface">Admin</h1>
        <Link href="/admin/experiments" className={ui.secondary}>
          Experiments
        </Link>
      </div>
      <p className="font-body-md text-body-md text-on-surface-variant">
        Real makers: {real.length} ({real.filter((m) => m.status === "live").length} live,{" "}
        {real.filter((m) => m.status === "pending").length} pending) · Requests: {requestCount ?? 0} · Matches: {matchCount ?? 0}
      </p>
      {sorted.map((m) => (
        <article key={m.id} className={`${ui.card} flex flex-col gap-space-sm`}>
          <div className="flex flex-wrap items-center justify-between gap-space-sm">
            <div>
              <span className="font-headline-sm text-headline-sm text-on-surface">{m.alias}</span>{" "}
              <span className={ui.hint}>
                {m.status} · {m.pieces.length} pieces · {m.district ?? "no area"} · ref {m.ref ?? "?"}
                {m.is_example ? " · EXAMPLE" : ""} · {m.maker_private?.contact_email ?? ""}
              </span>
            </div>
            <div className="flex gap-space-sm">
              {m.status === "live" && <Link href={`/m/${m.slug}`} className={ui.secondary}>View</Link>}
              {(["live", "pending", "hidden"] as const)
                .filter((s) => s !== m.status)
                .map((s) => (
                  <form key={s} action={setMakerStatus}>
                    <input type="hidden" name="id" value={m.id} />
                    <input type="hidden" name="status" value={s} />
                    <button className={s === "live" ? ui.primary : ui.secondary}>
                      {s === "live" ? "Approve" : s === "hidden" ? "Hide" : "Back to pending"}
                    </button>
                  </form>
                ))}
            </div>
          </div>
          {m.pieces.length > 0 && (
            <div className="flex gap-space-sm overflow-x-auto">
              {m.pieces.slice(0, 8).map((p) => {
                const src = pieceImageUrl(p.image_path);
                return (
                  // eslint-disable-next-line @next/next/no-img-element
                  src && <img key={p.id} src={src} alt="" className="h-24 w-20 shrink-0 rounded object-cover" />
                );
              })}
            </div>
          )}
        </article>
      ))}
    </div>
  );
}
