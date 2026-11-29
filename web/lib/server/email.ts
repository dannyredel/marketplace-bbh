// Email sending via Resend's HTTP API. Swap this file to change provider (e.g. Gmail SMTP).
export type Email = {
  to: string;
  subject: string;
  text: string;
  html?: string;
};

const DEFAULT_FROM = "Berlin Makers <onboarding@resend.dev>";

/** Sends one email. Returns false (and logs) on failure instead of throwing, so a failed email never breaks a match. */
export async function sendEmail(email: Email): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    console.warn("RESEND_API_KEY not set; email not sent:", email.subject, "→", email.to);
    return false;
  }
  // Testing without a verified domain: Resend's sandbox only delivers to the account owner, so
  // EMAIL_REDIRECT_TO sends everything there and keeps the real recipient in the subject. Unset it for real users.
  const redirect = process.env.EMAIL_REDIRECT_TO;
  const to = redirect || email.to;
  const subject = redirect ? `[to ${email.to}] ${email.subject}` : email.subject;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM || DEFAULT_FROM,
        to: [to],
        subject,
        text: email.text,
        html: email.html ?? textToHtml(email.text),
        // Replies only ever go to Mecenas (EMAIL_REPLY_TO), never to the other side: collectors and creators stay
        // anonymous and never exchange contact details. There is deliberately no per-email reply-to option.
        reply_to: process.env.EMAIL_REPLY_TO ?? undefined,
      }),
    });
    if (!res.ok) {
      console.error("Resend error", res.status, await res.text());
      return false;
    }
    return true;
  } catch (e) {
    console.error("Resend request failed", e);
    return false;
  }
}

export function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

/** Plain text → simple HTML: escapes, keeps line breaks, turns bare URLs into links. */
export function textToHtml(text: string): string {
  const body = escapeHtml(text)
    .replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1">$1</a>')
    .replace(/\n/g, "<br>");
  return `<div style="font-family:system-ui,sans-serif;font-size:15px;line-height:1.5;color:#1a1a1a">${body}</div>`;
}
