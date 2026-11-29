# Aikido: security findings and fixes

Side challenge: **Most Secure Build** (Aikido). Repo `marketplace-bbh` connected to Aikido; it rescans on every push.

Screenshots for the pitch go in this folder: `before.png` (first scan, Sun 29 Nov) and `after.png` (after the fixes).

## First scan (Sun 29 Nov 2026): 6 grouped issues

| # | Finding | Severity | Where | Status | What we did |
|---|---|---|---|---|---|
| 1 | Open redirect (social engineering) | Critical | `web/app/auth/confirm/actions.ts` | **Fixed** | `safeRedirectPath()` (`web/lib/shared/safe-path.ts`): same-site paths only; rejects `//`, `/\` (browsers read it as `//`), absolute URLs, `javascript:` and control characters. Used for sign-in landing (`safeNext`), the auth callback and `/signup?next=`. |
| 2 | Path traversal | High | `brief-images.ts`, `studio/actions.ts`, `studio/import-actions.ts`, `add-piece-form.tsx` | **Fixed** | Visitor id from the cookie is only trusted if it is a UUID; brief image paths must be exactly `<folder>/<uuid>/<uuid>.<jpg\|png\|webp>`; piece images must be `<maker uuid>/<name>.<ext>`; file extensions are letters/digits only. Tested: a tampered cookie `../../pieces` is refused. |
| 3 | matplotlib (dependency) | High | `modelling/requirements.txt` | Open | Offline simulation code, not deployed. Pin to Aikido's "fixed in" version. |
| 4 | numpy (dependency) | Medium | `modelling/requirements.txt` | Open | Same. |
| 5 | File inclusion via reading a file | Medium | `modelling/bandits/policies.py` | **Fixed** | `save_snapshot` only writes `.json` files inside `modelling/`. Offline script, not reachable from the web. |
| 6 | XSS via `document.write` | Medium | `design/stitch/**/code.html` | To ignore | Stitch design reference HTML, never served by the site. Mark as ignored in Aikido with that reason. |

## Security built into the product (for the pitch)

- **Row Level Security** on every table; buyers' and makers' private details in separate tables; makers can't approve or verify themselves (column grants). 22 access checks tested.
- **Signed, expiring accept/decline links**; a confirmation click so email scanners can't act for the maker.
- **Email sign-in links work in any browser and are scanner-proof** (`/auth/confirm` verifies on click, not on open).
- **Phone verification by SMS (Vonage Verify)**; the phone is linked only after both email and phone are proven in the same browser, stored server-side (no faked "Verified" badge, no binding a phone to someone else's email).
- **Anonymity**: contact details are stripped from briefs, bios, info sheets and the assistant (`redactContacts`).
- **Website import is SSRF-safe**: only public http(s) addresses, size-capped downloads, image types only.
- **Rate limits** on every costly or abusable endpoint (SMS, AI images, uploads, requests); honeypot fields against bots.
- **Secrets** only in env vars (Vercel / `.env.local`), never in git.

## Second scan (Aikido AI scan, Sun 29 Nov): 19 issues, second round of fixes

| Finding | Status | What we did |
|---|---|---|
| Host Header Injection (`origin.ts`, login/sign-up actions) | **Fixed** | Links in emails use `SITE_URL` (set in Vercel), never the request's Host/Origin headers. |
| Unrestricted File Upload / Uncontrolled Resource Consumption | **Fixed** | Storage buckets accept only image types, max 10 MB (migration `20261129130000_storage_limits.sql`, verified: text file → 415, 11 MB → 413); the upload form checks type and size too. |
| matplotlib / numpy | **Fixed** | `modelling/requirements.txt`: numpy ≥ 2.3, matplotlib ≥ 3.10 (offline code, not deployed). |
| Account Enumeration (`sms-actions.ts`) | **Reduced** | No phone digits in the sign-in URL any more. |
| Path traversal, open redirect (`signup/page.tsx`) | **Fixed in round 1** | Validated by `safe-path.ts`; marked resolved in Aikido. |
| CSRF (`auth/confirm/actions.ts`) | False positive | Next.js Server Actions only accept same-origin POSTs (built-in Origin check). |
| XSS in `code.html` | Ignored | Stitch design reference, never served. |
