# Briefs: suggest artists and send (contract for the frontend)

Used by step 2 of `/brief` (`web/components/brief/send-brief.tsx`). A buyer who arrives with a brief (not a specific artist) gets artist suggestions and sends the brief to up to 3.

## `POST /api/briefs/suggest` (JSON)
Body: `description` (required, ≥10 chars), `medium`, `mood`, `colours`, `imageNotes`.
- `200 { ok: true, makers: [{ id, alias, slug, district, priceRange, image, reason, verified }] }` (up to 3, best first; buyers can send to up to 3)
- Ranking, in two layers. **Fit:** Gemini reads every live artist who takes commissions (categories, bio, information sheet incl. "won't do", pieces), scores up to 10 plausible ones 0–100 and gives a one-line reason; without Gemini, word overlap. **Decision:** a Thompson-sampling ranker picks the 3 to show from those, using fit, how responsive each artist has been, how full they are this month (artists at `monthly_capacity` are left out) and a little exploration, so **the order can differ between two identical calls; that is by design.** This runs as experiment `ranker` (`web/lib/shared/experiments.ts`): half of visitors (stable hash of their anon id) get the plain Gemini order instead (arm `gemini_only`), the other half the learning layer (`lints_v1`). Each suggest call logs an `exposure` event. Code: `web/lib/server/matching.ts`, `web/lib/server/ranker.ts`.
- `400 invalid_input` · `429 rate_limited` (30 per visitor per day). Logs `brief_suggest` with the ids shown, and `results_shown` (experiment `ranker`) with each slot's position, score, fit and propensity.

## `POST /api/briefs` (JSON)

**Signed-in collectors only** (`401 sign_in` otherwise). Identity comes from the session: no name or email in the body. The collector's email is only used by Mecenas to notify them and is never shown to the artist; only the brief reaches the artist (see the anonymity rule in `CLAUDE.md`). Guests on `/brief` get "Create a free account" / "Sign in"; the draft is kept in `localStorage` (`mecenas_brief_draft`) and the `bbh_return` cookie brings them back to the brief after signing in.
| Field | Required | Notes |
|---|---|---|
| `description` | yes | ≥10 chars |
| `makerIds` | yes | 1 to 3 artist ids |
| `medium`, `mood`, `colours`, `imageNotes` | no | |
| `generatedPath` | no | chosen render (`renders/<anon_id>/…`) → `briefs.generated_image_path` |
| `uploadPaths` | no | buyer uploads (`uploads/<anon_id>/…`, max 6) → `briefs.reference_image_paths` (+ first in `reference_image_path`) |
| `budget` | no | `<100` / `100-300` / `300-800` / `800+` |
| `deadline` | no | `YYYY-MM-DD` |
| `inputMode` | no | `form` / `voice` |
| `website` | no | honeypot |

- Creates/reuses the `buyer_contacts` row, inserts the `briefs` row, then one request per artist through `createRequest` (source `suggestion`), so each artist gets the usual accept/decline email.
- `201 { ok: true, briefId, sent: [ids], failed: [{ makerId, error }] }` · `400 invalid_input | no_makers` · `401 sign_in` · `409` if no request could be sent
- Logs `brief_sent`, linked to the suggestion it came from: `results_shown_id`, `ranker_arm`, `from_slate` (how many of the chosen artists were in that slate). Artists see the brief text and images (signed for 1 h) on their dashboard.
