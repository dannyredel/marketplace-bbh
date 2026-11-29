// The match flow: buyer brief → maker accepts/declines (signed email links) → match (M1).
// ANONYMOUS ALWAYS: collector and creator never see each other's name, email or phone, and emails never let them
// reply to each other (no reply-to the other side). Only Mecenas talks to each side.
// All writes use the admin client (server only); RLS blocks clients from writing these tables directly.
import { createAdminSupabase } from "@/lib/server/supabase";
import { sendEmail } from "@/lib/server/email";
import { signedRequestLink, type RequestAction } from "@/lib/server/signed-links";
import { logEvent } from "@/lib/server/tracking";
import { redactContacts } from "@/lib/shared/no-contact";

export type RequestSource = "suggestion" | "search" | "profile" | "piece";

export type NewRequestInput = {
  makerId: string;
  pieceId?: string | null;
  briefId?: string | null;
  source: RequestSource;
  buyerName: string;
  buyerEmail: string;
  message: string;
  privacyAccepted: boolean;
  ref: string;
  anonId?: string | null;
};

export type NewRequestResult =
  | { ok: true; requestId: string }
  | { ok: false; error: "invalid_email" | "privacy" | "invalid_input" | "maker_unavailable" | "duplicate" | "rate_limited" | "server" };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_REQUESTS_PER_HOUR = 5;

async function makerEmail(admin: ReturnType<typeof createAdminSupabase>, makerId: string, userId: string | null) {
  const { data: priv } = await admin.from("maker_private").select("contact_email").eq("maker_id", makerId).maybeSingle();
  if (priv?.contact_email) return priv.contact_email;
  if (!userId) return null;
  const { data } = await admin.auth.admin.getUserById(userId);
  return data.user?.email ?? null;
}

export async function createRequest(input: NewRequestInput, origin: string): Promise<NewRequestResult> {
  const email = input.buyerEmail.trim().toLowerCase();
  const name = input.buyerName.trim().slice(0, 100);
  const message = redactContacts(input.message.trim()).slice(0, 2000); // no contact details in briefs
  if (!EMAIL_RE.test(email)) return { ok: false, error: "invalid_email" };
  if (!input.privacyAccepted) return { ok: false, error: "privacy" };
  if (!name || !message) return { ok: false, error: "invalid_input" };

  const admin = createAdminSupabase();

  const { data: maker } = await admin
    .from("makers")
    .select("id, user_id, alias, status")
    .eq("id", input.makerId)
    .maybeSingle();
  if (!maker || maker.status !== "live") return { ok: false, error: "maker_unavailable" };

  let pieceTitle: string | null = null;
  if (input.pieceId) {
    const { data: piece } = await admin.from("pieces").select("title, maker_id").eq("id", input.pieceId).maybeSingle();
    if (!piece || piece.maker_id !== maker.id) return { ok: false, error: "invalid_input" };
    pieceTitle = piece.title;
  }

  // Reuse the buyer's contact row if we've seen this email before (one buyer = one contact).
  const { data: existing } = await admin
    .from("buyer_contacts")
    .select("id")
    .eq("email", email)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  let contactId = existing?.id;
  if (contactId) {
    const since = new Date(Date.now() - 3600_000).toISOString();
    const { count } = await admin
      .from("requests")
      .select("id", { count: "exact", head: true })
      .eq("buyer_contact_id", contactId)
      .gte("created_at", since);
    if ((count ?? 0) >= MAX_REQUESTS_PER_HOUR) return { ok: false, error: "rate_limited" };
  } else {
    const { data: created, error } = await admin
      .from("buyer_contacts")
      .insert({ name, email, privacy_accepted_at: new Date().toISOString(), ref: input.ref })
      .select("id")
      .single();
    if (error || !created) {
      console.error("buyer_contacts insert failed", error?.message);
      return { ok: false, error: "server" };
    }
    contactId = created.id;
  }

  const { data: request, error: reqError } = await admin
    .from("requests")
    .insert({
      maker_id: maker.id,
      piece_id: input.pieceId ?? null,
      brief_id: input.briefId ?? null,
      source: input.source,
      buyer_contact_id: contactId,
      message,
      ref: input.ref,
    })
    .select("id")
    .single();
  if (reqError || !request) {
    if (reqError?.code === "23505") return { ok: false, error: "duplicate" };
    console.error("requests insert failed", reqError?.message);
    return { ok: false, error: "server" };
  }

  const to = await makerEmail(admin, maker.id, maker.user_id);
  if (to) {
    // The collector stays anonymous: no name, no email, no way to reply to them.
    await sendEmail({
      to,
      subject: `New brief on Mecenas${pieceTitle ? ` about "${pieceTitle}"` : ""}`,
      text: [
        `Hi ${maker.alias},`,
        ``,
        `A collector sent you a brief${pieceTitle ? ` about "${pieceTitle}"` : ""}:`,
        ``,
        `"${message}"`,
        ``,
        `Yes, I'd like to make this:`,
        signedRequestLink(origin, request.id, "accept"),
        ``,
        `Not for me (we'll let them know kindly):`,
        signedRequestLink(origin, request.id, "decline"),
        ``,
        `Collectors and creators stay anonymous on Mecenas. Everything about this commission goes through Mecenas.`,
      ].join("\n"),
    });
  } else {
    console.error("No email for maker", maker.id);
  }

  await logEvent({
    name: "request_sent",
    anon_id: input.anonId,
    side: "buyer",
    ref: input.ref,
    entity_type: "request",
    entity_id: request.id,
    properties: { maker_id: maker.id, piece_id: input.pieceId ?? null, brief_id: input.briefId ?? null, source: input.source },
  });

  return { ok: true, requestId: request.id };
}

/** What the maker sees on the accept/decline confirmation page. No buyer contact details. */
export async function getRequestSummary(requestId: string) {
  const admin = createAdminSupabase();
  const { data } = await admin
    .from("requests")
    .select("id, status, message, created_at, makers(alias), pieces(title), briefs(description), buyer_contacts(name)")
    .eq("id", requestId)
    .maybeSingle();
  if (!data) return null;
  return {
    id: data.id,
    status: data.status,
    message: data.message,
    makerAlias: data.makers?.alias ?? "",
    pieceTitle: data.pieces?.title ?? null,
    briefDescription: data.briefs?.description ?? null,
    buyerFirstName: (data.buyer_contacts?.name ?? "").split(/\s+/)[0] || "A buyer",
  };
}

export type RespondResult = { ok: true; matchId?: string } | { ok: false; error: "not_found" | "already_answered" | "server"; status?: string };

export async function respondToRequest(requestId: string, action: RequestAction, origin: string): Promise<RespondResult> {
  const admin = createAdminSupabase();

  // Only a pending request can be answered; the status filter makes double clicks harmless.
  const { data: updated, error } = await admin
    .from("requests")
    .update({ status: action === "accept" ? "accepted" : "declined", responded_at: new Date().toISOString() })
    .eq("id", requestId)
    .eq("status", "pending")
    .select("id, maker_id, brief_id, piece_id, ref, message, buyer_contact_id")
    .maybeSingle();
  if (error) {
    console.error("request update failed", error.message);
    return { ok: false, error: "server" };
  }
  if (!updated) {
    const { data: current } = await admin.from("requests").select("status").eq("id", requestId).maybeSingle();
    return current ? { ok: false, error: "already_answered", status: current.status } : { ok: false, error: "not_found" };
  }

  const [{ data: maker }, { data: buyer }, { data: piece }] = await Promise.all([
    admin.from("makers").select("id, user_id, alias, slug").eq("id", updated.maker_id).single(),
    admin.from("buyer_contacts").select("name, email").eq("id", updated.buyer_contact_id).single(),
    updated.piece_id
      ? admin.from("pieces").select("title").eq("id", updated.piece_id).maybeSingle()
      : Promise.resolve({ data: null }),
  ]);
  if (!maker || !buyer) return { ok: false, error: "server" };
  const buyerName = buyer.name || "there"; // only used in emails TO the buyer, never shown to the creator
  const about = piece?.title ? ` about "${piece.title}"` : "";

  if (action === "decline") {
    await sendEmail({
      to: buyer.email,
      subject: `${maker.alias} can't take on your request`,
      text: [
        `Hi ${buyerName},`,
        ``,
        `${maker.alias} isn't able to take on your request${about} right now. That's usually about timing, not your idea.`,
        ``,
        `Other Berlin artists might be a great fit: ${origin}/brief`,
      ].join("\n"),
    });
    await logEvent({ name: "request_declined", side: "maker", ref: updated.ref, entity_type: "request", entity_id: updated.id });
    return { ok: true };
  }

  const { data: match, error: matchError } = await admin
    .from("matches")
    .insert({ request_id: updated.id, maker_id: updated.maker_id, brief_id: updated.brief_id, ref: updated.ref, level: "M1" })
    .select("id")
    .single();
  if (matchError || !match) {
    console.error("match insert failed", matchError?.message);
    return { ok: false, error: "server" };
  }
  if (updated.brief_id) await admin.from("briefs").update({ status: "matched" }).eq("id", updated.brief_id);

  const makerTo = await makerEmail(admin, maker.id, maker.user_id);
  // No introduction and no contact details either way: Mecenas carries the commission from here.
  await Promise.all([
    sendEmail({
      to: buyer.email,
      subject: `${maker.alias} accepted your brief`,
      text: [
        `Hi ${buyerName},`,
        ``,
        `Good news: ${maker.alias} would like to make your piece${about}.`,
        ``,
        `Their price and next steps come to you through Mecenas. You can follow your briefs under "My requests": ${origin}/account`,
        ``,
        `For everyone's privacy, artists and collectors stay anonymous on Mecenas and contact details are never shared.`,
      ].join("\n"),
    }),
    makerTo
      ? sendEmail({
          to: makerTo,
          subject: `You accepted a brief on Mecenas`,
          text: [
            `Hi ${maker.alias},`,
            ``,
            `Thanks for accepting this brief${about}:`,
            ``,
            `"${updated.message ?? ""}"`,
            ``,
            `The next step is your price, through Mecenas. Your studio: ${origin}/studio`,
            ``,
            `The collector stays anonymous and contact details are never shared, so please keep everything on Mecenas.`,
          ].join("\n"),
        })
      : Promise.resolve(false),
  ]);

  await logEvent({
    name: "request_accepted",
    side: "maker",
    ref: updated.ref,
    entity_type: "match",
    entity_id: match.id,
    properties: { request_id: updated.id, maker_id: updated.maker_id },
  });
  return { ok: true, matchId: match.id };
}
