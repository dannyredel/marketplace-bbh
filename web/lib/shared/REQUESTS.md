# Requests (closed for direct use)

`POST /api/requests` returns **410 `use_brief`**. A collector reaches a creator only with a brief: `/brief` (optionally `/brief?artist=<slug>&piece=<id>`) → `POST /api/briefs` (see `BRIEFS.md`), which creates one request per chosen artist through `createRequest`.

What happens next (anonymous, see the rule in `CLAUDE.md`):
1. The creator gets an email "A collector sent you a brief" with the brief text (contact details removed) and signed **Accept** / **Decline** links (`/r/{id}/accept|decline`, confirm with one click).
2. **Accept** → match (M1). The collector is told the artist said yes; the creator is told the collector was informed. **No names, emails or reply-to the other side.** Price and next steps go through Mecenas.
3. **Decline** → the collector gets a kind email pointing to other artists.

---
Previous contract (kept for history):

# Request API (contract for the frontend)

A buyer asks **one** maker. To ask several makers, send one request per maker.

## `POST /api/requests` (JSON)

| Field | Required | Notes |
|---|---|---|
| `makerId` | yes | uuid of a **live** maker |
| `pieceId` | no | if the request is about a specific piece (must belong to that maker) |
| `briefId` | no | if it comes from a brief |
| `source` | no | `piece` / `profile` / `search` / `suggestion` (default `profile`) |
| `buyerName` | yes | first name is enough |
| `buyerEmail` | yes | |
| `message` | yes | max 2000 chars |
| `privacyAccepted` | yes | must be `true` (privacy checkbox linking to `/privacy`) |
| `website` | no | **honeypot**: render as a hidden input; bots fill it, people don't |

The channel (`ref`) is read from the visitor's cookie automatically; don't send it.

**Responses**
- `201 { ok: true, requestId }`: saved; the maker has been emailed.
- `400 { ok: false, error: "invalid_email" | "privacy" | "invalid_input" }`
- `404 maker_unavailable` · `409 duplicate` (same brief sent to same maker twice) · `429 rate_limited` (5 per hour per buyer) · `500 server`

Suggested success copy: "Sent! {maker} usually replies within a day. We'll email you as soon as they do."

## What happens next (backend, no frontend needed)

1. Maker gets an email with **Accept** / **Decline** links → `/r/{id}/accept|decline` asks them to confirm with one click.
2. **Accept** → match (M1) + intro email to both (reply-to set to each other). **Decline** → buyer gets a kind email.

The `/r/...` confirmation page is plain; restyle freely, but keep the hidden fields and the form.
