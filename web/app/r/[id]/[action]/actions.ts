"use server";

import { redirect } from "next/navigation";
import { respondToRequest } from "@/lib/server/requests";
import { verifyRequestLink, type RequestAction } from "@/lib/server/signed-links";
import { getOrigin } from "@/lib/server/origin";

export async function confirmResponse(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const action = String(formData.get("action") ?? "");
  const e = String(formData.get("e") ?? "");
  const s = String(formData.get("s") ?? "");

  if (!verifyRequestLink(id, action, e, s)) redirect(`/r/${id}/${action}?invalid=1`);

  const result = await respondToRequest(id, action as RequestAction, await getOrigin());
  if (result.ok) redirect(`/r/${id}/${action}?done=1`);
  redirect(`/r/${id}/${action}?error=${result.error}`);
}
