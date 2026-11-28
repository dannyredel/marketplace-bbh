"use client";
// Buyer → one maker. Posts to /api/requests (contract: web/lib/shared/REQUESTS.md).
import { useState } from "react";
import Link from "next/link";

type Props = {
  makerId: string;
  makerAlias: string;
  pieceId?: string;
  source: "piece" | "profile" | "search" | "suggestion";
  defaultMessage?: string;
  ctaLabel?: string;
};

const ERRORS: Record<string, string> = {
  invalid_email: "Please check your email address.",
  privacy: "Please accept the privacy note.",
  invalid_input: "Please add your name and a short message.",
  maker_unavailable: "This artist isn't taking requests right now.",
  duplicate: "You've already sent this request.",
  rate_limited: "You've sent a lot of requests in the last hour. Please try again later.",
  server: "Something went wrong on our side. Please try again in a minute.",
};

export function RequestForm({ makerId, makerAlias, pieceId, source, defaultMessage = "", ctaLabel = "Send request" }: Props) {
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setState("sending");
    const f = new FormData(e.currentTarget);
    try {
      const res = await fetch("/api/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          makerId,
          pieceId,
          source,
          buyerName: f.get("name"),
          buyerEmail: f.get("email"),
          message: f.get("message"),
          privacyAccepted: f.get("privacy") === "on",
          website: f.get("website"),
        }),
      });
      const data = await res.json();
      if (data.ok) setState("sent");
      else {
        setError(ERRORS[data.error] ?? ERRORS.server);
        setState("idle");
      }
    } catch {
      setError(ERRORS.server);
      setState("idle");
    }
  }

  if (state === "sent") {
    return (
      <div className="rounded-xl border border-outline-variant bg-tertiary-fixed p-space-lg">
        <p className="font-headline-sm text-headline-sm text-on-surface">Request sent</p>
        <p className="mt-space-sm font-body-md text-body-md text-on-surface-variant">
          {makerAlias} gets your message now. If they&apos;d like to take it on, we&apos;ll email you both each
          other&apos;s contact details.
        </p>
      </div>
    );
  }

  const input =
    "w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-space-md py-3 font-body-md text-body-md text-on-surface outline-none focus:border-primary";
  const label = "font-label-md text-label-md uppercase tracking-wider text-on-surface-variant";

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-space-md rounded-xl border border-outline-variant bg-surface-container p-space-md md:p-space-lg">
      <label className="flex flex-col gap-space-xs">
        <span className={label}>What would you like?</span>
        <textarea name="message" required rows={4} defaultValue={defaultMessage} maxLength={2000} className={input}
          placeholder="Size, colours, who it's for, when you need it, rough budget…" />
      </label>
      <div className="grid grid-cols-1 gap-space-md sm:grid-cols-2">
        <label className="flex flex-col gap-space-xs">
          <span className={label}>Your name</span>
          <input name="name" required autoComplete="given-name" className={input} />
        </label>
        <label className="flex flex-col gap-space-xs">
          <span className={label}>Email</span>
          <input name="email" type="email" required autoComplete="email" className={input} />
        </label>
      </div>
      {/* Honeypot: hidden from people, bots fill it in */}
      <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
      <label className="flex items-start gap-space-sm font-body-sm text-body-sm text-on-surface-variant">
        <input name="privacy" type="checkbox" required className="mt-1 accent-primary" />
        <span>
          I agree to the <Link href="/privacy" className="underline hover:text-primary">privacy note</Link>. My email is
          only shared with {makerAlias} if they accept.
        </span>
      </label>
      {error && <p className="font-body-sm text-body-sm text-error">{error}</p>}
      <button type="submit" disabled={state === "sending"}
        className="inline-flex items-center justify-center rounded-lg bg-primary-container px-space-lg py-3.5 font-label-lg text-label-lg text-on-primary shadow-sm transition-colors hover:bg-primary disabled:opacity-60">
        {state === "sending" ? "Sending…" : ctaLabel}
      </button>
      <p className="font-body-sm text-body-sm text-on-surface-variant">
        Free to ask. Payment, if any, is agreed directly between you and the artist.
      </p>
    </form>
  );
}
