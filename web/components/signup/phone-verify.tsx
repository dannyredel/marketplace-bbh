"use client";
// Phone check by SMS code (Stitch "Anti-Fraud Protocol" block). Talks to /api/verify/start and /api/verify/check,
// which call Vonage Verify server-side (next step). Until those routes exist the block says so and stays optional.
import { useEffect, useState } from "react";
import { ui } from "@/lib/shared/ui";

const COUNTRIES = [
  { code: "+49", label: "DE +49" },
  { code: "+31", label: "NL +31" },
  { code: "+43", label: "AT +43" },
  { code: "+32", label: "BE +32" },
  { code: "+45", label: "DK +45" },
  { code: "+34", label: "ES +34" },
  { code: "+39", label: "IT +39" },
  { code: "+48", label: "PL +48" },
  { code: "+46", label: "SE +46" },
  { code: "+44", label: "UK +44" },
  { code: "+33", label: "FR +33" },
  { code: "+41", label: "CH +41" },
  { code: "+1", label: "US +1" },
  { code: "+27", label: "ZA +27" },
];

type State = "idle" | "sending" | "sent" | "checking" | "verified" | "unavailable";

export function PhoneVerify() {
  const [country, setCountry] = useState("+49");
  const [number, setNumber] = useState("");
  const [code, setCode] = useState("");
  const [state, setState] = useState<State>("idle");
  const [requestId, setRequestId] = useState("");
  const [wait, setWait] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  const typed = number.trim();
  const phone = /^(\+|00)/.test(typed)
    ? `+${typed.replace(/^00/, "").replace(/[^\d]/g, "")}`
    : `${country}${typed.replace(/[^\d]/g, "").replace(/^0+/, "")}`;

  async function send() {
    setError(null);
    setState("sending");
    try {
      const res = await fetch("/api/verify/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone }),
      });
      if (res.status === 404 || res.status === 503) return setState("unavailable");
      const data = await res.json();
      if (!data.ok) {
        setError(
          data.error === "invalid_phone"
            ? "Please check the number."
            : data.error === "in_progress"
              ? "A code is already on its way to this number. Please wait 2 minutes, or use the code you got."
              : data.error === "rate_limited"
                ? "Too many codes today. Please try again tomorrow or continue without."
                : "We couldn't send the code. Please try again.",
        );
        return setState("idle");
      }
      setRequestId(data.requestId);
      setWait(60);
      setState("sent");
    } catch {
      setState("unavailable");
    }
  }

  async function check() {
    setError(null);
    setState("checking");
    try {
      const res = await fetch("/api/verify/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requestId, code }),
      });
      const data = await res.json();
      if (data.ok) return setState("verified");
      setError("That code didn't match. Please try again.");
      setState("sent");
    } catch {
      setError("We couldn't check the code. Please try again.");
      setState("sent");
    }
  }

  return (
    <div className="flex flex-col gap-space-sm rounded-xl border border-outline-variant bg-surface-container p-space-md">
      <div className="flex items-start gap-space-sm">
        <span className="material-symbols-outlined text-primary">phonelink_lock</span>
        <div>
          <p className="font-headline-sm text-headline-sm text-on-surface">Verify your phone</p>
          <p className={ui.hint}>
            A one-time code by SMS keeps both sides real people. Your number is never shown to anyone.
          </p>
        </div>
      </div>

      {state === "verified" ? (
        <p className="flex items-center gap-1 font-label-lg text-label-lg text-primary">
          <span className="material-symbols-outlined text-[18px]">verified</span>Phone verified
          <input type="hidden" name="phone" value={phone} />
          <input type="hidden" name="verify_request_id" value={requestId} />
        </p>
      ) : (
        <>
          <div className="flex gap-space-xs">
            <select value={country} onChange={(e) => setCountry(e.target.value)} aria-label="Country code" className={`${ui.input.replace("w-full", "")} w-28 shrink-0`}>
              {COUNTRIES.map((c) => <option key={c.code} value={c.code}>{c.label}</option>)}
            </select>
            <input value={number} onChange={(e) => setNumber(e.target.value)} inputMode="tel" autoComplete="tel-national"
              placeholder="151 2345 6789" aria-label="Phone number" className={`${ui.input} min-w-0 flex-1`} />
          </div>

          {state === "sent" || state === "checking" ? (
            <div className="flex flex-col gap-space-xs">
              <div className="flex items-center justify-between">
                <span className={ui.label}>SMS code</span>
                <button type="button" onClick={send} disabled={wait > 0} className="font-label-md text-label-md text-primary disabled:text-on-surface-variant">
                  {wait > 0 ? `Resend in ${wait}s` : "Resend code"}
                </button>
              </div>
              <div className="flex gap-space-xs">
                <input value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))} inputMode="numeric"
                  autoComplete="one-time-code" placeholder="6-digit code" aria-label="SMS code"
                  className={`${ui.input} tracking-[0.4em]`} />
                <button type="button" onClick={check} disabled={code.length < 4 || state === "checking"} className={ui.secondary}>
                  {state === "checking" ? "Checking…" : "Verify"}
                </button>
              </div>
            </div>
          ) : (
            <button type="button" onClick={send} disabled={number.replace(/\D/g, "").length < 6 || state === "sending"} className={`${ui.secondary} w-full`}>
              {state === "sending" ? "Sending…" : "Send code"}
            </button>
          )}
          {state === "unavailable" && (
            <p className={ui.hint}>Phone verification is being switched on. You can create your account now and verify later.</p>
          )}
          {error && <p className="font-body-sm text-body-sm text-error">{error}</p>}
        </>
      )}
    </div>
  );
}
