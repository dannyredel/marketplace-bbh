// Buyer accounts. Buyers can send requests without an account (name + email); when they sign in with the
// same email, their earlier requests and briefs are attached to the account.
import { createAdminSupabase } from "@/lib/server/supabase";

/** Attach buyer contact rows with this (magic-link verified) email to the user. Safe to call on every visit. */
export async function linkBuyerContacts(userId: string, email: string | null) {
  if (!email) return;
  const admin = createAdminSupabase();
  const { error } = await admin
    .from("buyer_contacts")
    .update({ user_id: userId })
    .eq("email", email.toLowerCase()) // emails are stored lowercase; eq, not ilike (no wildcard matches)
    .is("user_id", null);
  if (error) console.error("linkBuyerContacts failed", error.message);
}
