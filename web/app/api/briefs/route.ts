// POST /api/briefs — save a buyer's brief (text, images) and send it to the artists they picked (one request each).
// Contract: web/lib/shared/BRIEFS.md
import { NextResponse, type NextRequest } from "next/server";
import { createAdminSupabase } from "@/lib/server/supabase";
import { getTracking, logEvent } from "@/lib/server/tracking";
import { getOrigin } from "@/lib/server/origin";
import { createRequest } from "@/lib/server/requests";
import { latestShown } from "@/lib/server/ranker";
import { MAX_UPLOADS_PER_BRIEF, ownsPath } from "@/lib/server/brief-images";
import { redactContacts } from "@/lib/shared/no-contact";
import { getSessionUser } from "@/lib/server/makers";
import { linkBuyerContacts } from "@/lib/server/buyers";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const BUDGETS = ["<100", "100-300", "300-800", "800+"] as const;
const MAX_MAKERS = 3;

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const fail = (error: string, status = 400) => NextResponse.json({ ok: false, error }, { status });

export async function POST(request: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return fail("invalid_input");
  }
  if (body.website) return NextResponse.json({ ok: true, briefId: null, sent: [] }); // honeypot

  const description = redactContacts(str(body.description, 1500)); // anonymous: no contact details in briefs
  if (description.length < 10) return fail("invalid_input");

  // Briefs are sent from the collector's account: no name or email typed into the form (and nothing from the body
  // is trusted for identity). Their email is only used for Mecenas to notify them, never shown to the artist.
  const user = await getSessionUser();
  if (!user?.email) return fail("sign_in", 401);
  const email = user.email.toLowerCase();
  const name = (user.meta.display_name ?? "").slice(0, 100) || "Collector";

  const makerIds = Array.isArray(body.makerIds)
    ? [...new Set(body.makerIds.map(String).filter((id) => UUID_RE.test(id)))].slice(0, MAX_MAKERS)
    : [];
  if (makerIds.length === 0) return fail("no_makers");

  const { ref, anonId } = await getTracking();
  const visitor = anonId ?? "anonymous";
  const generated = str(body.generatedPath, 200);
  if (generated && !ownsPath(generated, "renders", visitor)) return fail("invalid_input");
  const uploads = Array.isArray(body.uploadPaths) ? body.uploadPaths.map((p) => str(p, 200)).filter(Boolean) : [];
  if (uploads.length > MAX_UPLOADS_PER_BRIEF || uploads.some((p) => !ownsPath(p, "uploads", visitor))) return fail("invalid_input");

  const budget = BUDGETS.find((b) => b === body.budget) ?? null;
  const deadline = /^\d{4}-\d{2}-\d{2}$/.test(str(body.deadline, 10)) ? str(body.deadline, 10) : null;
  const medium = redactContacts(str(body.medium, 80));
  const mood = redactContacts(str(body.mood, 80));
  const colours = redactContacts(str(body.colours, 120));
  const imageNotes = redactContacts(str(body.imageNotes, 500));
  const inputMode = body.inputMode === "voice" ? "voice" : "form";

  const admin = createAdminSupabase();
  // One buyer = one contact row, tied to their account (privacy was accepted when they joined).
  const { data: existing } = await admin
    .from("buyer_contacts")
    .select("id, user_id")
    .or(`user_id.eq.${user.id},email.eq."${email.replace(/"/g, "")}"`)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  let contactId = existing?.id;
  if (contactId && !existing?.user_id) await admin.from("buyer_contacts").update({ user_id: user.id }).eq("id", contactId);
  if (!contactId) {
    const { data: created, error } = await admin
      .from("buyer_contacts")
      .insert({ user_id: user.id, name, email, privacy_accepted_at: user.meta.privacy_accepted_at ?? new Date().toISOString(), ref })
      .select("id")
      .single();
    if (error || !created) {
      console.error("buyer_contacts insert failed", error?.message);
      return fail("server", 500);
    }
    contactId = created.id;
  }

  const { data: brief, error: briefErr } = await admin
    .from("briefs")
    .insert({
      buyer_contact_id: contactId,
      description,
      style_words: [medium, mood].filter(Boolean).map((s) => s.toLowerCase()),
      size_notes: null,
      budget_band: budget,
      deadline,
      generated_image_path: generated || null,
      reference_image_path: uploads[0] ?? null,
      reference_image_paths: uploads,
      input_mode: inputMode,
      transcript: inputMode === "voice" ? description : null,
      ref,
    })
    .select("id")
    .single();
  if (briefErr || !brief) {
    console.error("briefs insert failed", briefErr?.message);
    return fail("server", 500);
  }

  const message = [
    description,
    medium && `Medium: ${medium}`,
    mood && `Mood: ${mood}`,
    colours && `Colours: ${colours}`,
    imageNotes && `About my images: ${imageNotes}`,
    budget && `Budget: €${budget}`,
    deadline && `Needed by: ${deadline}`,
    (generated || uploads.length) &&
      `Images: ${[generated && "an AI reference sketch", uploads.length && `${uploads.length} photo(s)`].filter(Boolean).join(" and ")} (see your Mecenas dashboard).`,
  ]
    .filter(Boolean)
    .join("\n");

  const origin = await getOrigin();
  const sent: string[] = [];
  const failed: { makerId: string; error: string }[] = [];
  for (const makerId of makerIds) {
    const r = await createRequest(
      { makerId, briefId: brief.id, source: "suggestion", buyerName: name, buyerEmail: email, message, privacyAccepted: true, ref, anonId },
      origin,
    );
    if (r.ok) sent.push(makerId);
    else failed.push({ makerId, error: r.error });
  }

  // Link this brief to the suggestion slate it came from (ranker evaluation: which arm, which shown makers were chosen).
  const shown = await latestShown(visitor).catch(() => null);
  await logEvent({
    name: "brief_sent",
    anon_id: anonId,
    side: "buyer",
    ref,
    entity_type: "brief",
    entity_id: brief.id,
    properties: {
      makers: makerIds.length,
      sent: sent.length,
      with_render: !!generated,
      uploads: uploads.length,
      input_mode: inputMode,
      results_shown_id: shown?.id ?? null,
      ranker_arm: shown?.policy ?? null,
      from_slate: shown ? makerIds.filter((id) => shown.makerIds.includes(id)).length : null,
    },
  });
  // Signed in with the same email? Attach it to their account so it shows under "My requests".
  const sessionUser = await getSessionUser();
  if (sessionUser?.email) await linkBuyerContacts(sessionUser.id, sessionUser.email);
  if (sent.length === 0) return NextResponse.json({ ok: false, error: failed[0]?.error ?? "server", briefId: brief.id }, { status: 409 });
  return NextResponse.json({ ok: true, briefId: brief.id, sent, failed }, { status: 201 });
}
