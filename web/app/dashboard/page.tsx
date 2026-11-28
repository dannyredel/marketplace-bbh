// Maker dashboard placeholder: proves login works. Maker onboarding/profile UI comes next (Dylan).
// Session reads must sit inside <Suspense> (Next 16 Cache Components).
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/server/supabase";

export default function DashboardPage() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-4 py-16">
      <h1 className="text-3xl font-semibold">Your maker dashboard</h1>
      <Suspense fallback={<p>Loading…</p>}>
        <DashboardContent />
      </Suspense>
    </main>
  );
}

async function DashboardContent() {
  const supabase = await createServerSupabase();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect("/login");

  const { data: maker } = await supabase
    .from("makers")
    .select("alias, status")
    .eq("user_id", data.claims.sub)
    .maybeSingle();

  return (
    <>
      <p>Signed in as {String(data.claims.email ?? "")}</p>
      <p>
        {maker
          ? `Profile: ${maker.alias} (${maker.status})`
          : "You don't have a maker profile yet. Profile setup is coming next."}
      </p>
      <form action="/auth/signout" method="post">
        <button type="submit" className="rounded border px-4 py-2">Sign out</button>
      </form>
    </>
  );
}
