# Schema: Find a maker

The contract between backend (Daniel) and frontend (Dylan). Plain words; the SQL lives in `migrations/`. Change process at the bottom.

## Conventions

- Every table has `id` (uuid) and `created_at`.
- Money is whole euros (integer).
- **private** = never shown publicly, never sent to the browser except to the owner.
- `ref` = channel tag from the `?ref=` cookie (first visit wins), copied onto the row when it is created. This is how we count people and matches per channel.
- `is_example` = seeded demo data. Shown with an "example" label, excluded from all numbers.
- `embedding` = Gemini text embedding (768 dimensions) of the row's text, for matching on meaning (pgvector).
- **Private details live in their own tables** (`maker_private`, `buyer_contacts`), because access rules work per row, not per column. That way makers can read a brief without seeing the buyer's email.
- Makers sign up themselves with a magic link. Buyers **can** browse, search and send a brief with just name + email; an optional buyer login is supported (`buyer_contacts.user_id`) in case we keep accounts for both sides (see open decisions).

## Open decisions (Daniel + Dylan)

1. **Buyer accounts:** email only (build plan) or login for both sides (`design/context.md`)? The schema supports both.
2. **Contact after a match:** email intro sharing contacts (build plan, faster this weekend) or anonymous aliases + in-app messages (`design/context.md`, also protects against people going off-platform)? The `messages` table below is only built if we choose in-app.

## categories

A short tree, two levels at most, by **what the thing is**. Starter list: `docs/plan/categories-draft.md`.

| Field | Meaning |
|---|---|
| `slug`, `name` | e.g. `textile-wall-hanging`, "Textile wall hanging" |
| `parent_id` | Empty for top level (e.g. "Wall art") |
| `sort_order` | |

Linked many-to-many: **maker_categories** (`maker_id`, `category_id`) and **piece_categories** (`piece_id`, `category_id`).

Cross-cutting filters (material, use, style, customisation) are **attributes on pieces**, not categories. Example: a weaving is in *Textiles* with `uses` = wall, living room.

## makers

| Field | Meaning |
|---|---|
| `user_id` | Supabase login (required) |
| `status` | `pending` → `live` (admin approval), or `hidden` |
| `alias`, `slug` | Public display name (can be their real name); URL `/m/<slug>` |
| `bio` | Short text (can be drafted from their website) |
| `website`, `instagram` | **Main portfolio link**; we link back, we don't replace it |
| `district`, `ships` | Berlin district; can ship (yes/no) |
| `price_min`, `price_max` | Typical price range, € |
| `takes_commissions` | yes/no |
| `customisation_level` | `as-is` / `variations` / `fully-bespoke` |
| `lead_time_days`, `monthly_capacity` | Typical turnaround; commissions they can take per month |
| `how_clients_find_you`, `commission_income_share` | Onboarding questions (ICP research) |
| `handmade_pledge_at` | Agreed "made by hand, no AI-generated work" |
| `phone_verified_at` | Vonage verify; "Verified" badge |
| `image_consent_at`, `approved_at` | |
| `commission_info` | **Information sheet** (jsonb): answers keyed by question id from `web/lib/shared/commission-info.ts`, plus `faq: [{q, a}]` from answered buyer questions. Public; the artist edits it. Contract: `web/lib/shared/ASSISTANT.md` |
| `embedding`, `is_example`, `ref` | |

Makers can't set `status`, `approved_at`, `phone_verified_at`, `embedding` or `is_example` themselves; only admin/API can.

**maker_questions** (artist and server only): `maker_id`, `question`, `answer`, `status` (`open` → `answered` / `dismissed`), `anon_id`, `ref`, `answered_at`. Questions the "Ask about this artist" assistant couldn't answer from the sheet; inserted by the server, answered by the artist (answers join `commission_info.faq`).

**maker_private** (owner and server only): `maker_id`, `name` (real name), `contact_email`, `phone`.

## pieces

Existing work (3 to 8 per maker), often imported from the maker's own site.

| Field | Meaning |
|---|---|
| `maker_id` | Owner |
| `title`, `description` | |
| `image_path` | Supabase Storage |
| `source_url` | Link to the piece on the maker's own site |
| `materials`, `technique` | e.g. [stoneware], wheel-thrown |
| `uses` | List: `wall`, `living-room`, `bedroom`, `kitchen`, `office`, `gift`, `wearable`, … |
| `style_words` | List: e.g. minimal, earthy |
| `customisation` | `as-is` / `variations` / `fully-bespoke` |
| `width_cm`, `height_cm`, `depth_cm` | Optional |
| `price` | €; empty = "price on request" |
| `available`, `sort_order` | |
| `embedding`, `is_example` | |

## buyer_contacts

**Private.** One row per buyer: `user_id` (optional login), `name`, `email`, `privacy_accepted_at`, `ref`. Only the server and the logged-in buyer can read it. Briefs and requests point here.

## briefs

What a buyer wants, saved as one record, however they told us: typed form, chat or voice. A plain search is **not** a brief (it's a `search` event) until the buyer asks to be matched.

| Field | Meaning |
|---|---|
| `buyer_contact_id` | Who (details in `buyer_contacts`) |
| `category_ids`, `uses` | What and where (filled by the form or by Gemini from chat/voice) |
| `for_whom` | Who it's for / which room |
| `budget_band` | `<100` / `100-300` / `300-800` / `800+` |
| `deadline` | Date needed by |
| `size_notes`, `style_words`, `description` | |
| `reference_image_path` | Buyer's own photo (first one) |
| `reference_image_paths` | All the buyer's own images (up to 6) |
| `generated_image_path` | AI reference visual of the *buyer's idea* (never "in the style of" a maker) |
| `input_mode`, `transcript` | `form` / `chat` / `voice`; raw text if chat/voice |
| `status` | `open` → `matched` → `closed` |
| `embedding`, `ref` | |

## requests

A buyer asking **one** maker. A brief usually produces 1 to 3 requests.

| Field | Meaning |
|---|---|
| `maker_id` | Who is asked |
| `brief_id`, `piece_id` | Optional: the brief or piece it came from |
| `source` | `suggestion` / `search` / `profile` / `piece` |
| `promotion_id` | If the buyer found this maker through a promoted slot (for billing and fairness checks) |
| `buyer_contact_id` | Who (details in `buyer_contacts`) |
| `message` | Buyer's note |
| `status` | `pending` → `accepted` / `declined` / `expired` |
| `responded_at`, `reminded_at`, `ref` | |

Accept/decline links in the email are signed from the request id (`ACCEPT_LINK_SECRET`), so the maker needs no login to answer.

## matches

Created the moment a maker accepts. One per accepted request.

| Level | Name | When it happens |
|---|---|---|
| **M1** | Intro | Maker accepted; both connected (intro email, or conversation opened). **Headline match.** |
| **M2** | Next step | Both agreed a call, studio visit or quote |
| **M3** | Deal | Commission or purchase agreed. Money goes directly between them; we never hold it |

| Field | Meaning |
|---|---|
| `request_id` | Unique |
| `maker_id`, `brief_id` | Copied for easy counting |
| `level` | `M1` / `M2` / `M3` (highest reached) |
| `m1_at`, `m2_at`, `m3_at` | When each level was reached |
| `next_step` | `call` / `visit` / `quote` / `other` |
| `deal_value_eur` | Optional, self-reported |
| `confirmed_by` | `buyer` / `maker` / `both` / `admin` |
| `follow_up_sent_at` | 24 h "did you agree a next step?" email |
| `ref` | Copied from the request |

## messages (only if we choose in-app messaging)

| Field | Meaning |
|---|---|
| `request_id` | Conversation = one request |
| `sender_side` | `buyer` / `maker` |
| `body` | Text; we strip emails/phones while anonymous |
| `read_at` | |

## promotions (designed now, built later)

A maker paying to appear higher for a target. Rules: shown only above a relevance floor, labelled "Promoted", at most 1 of the top 3, charged per request received (not per view).

| Field | Meaning |
|---|---|
| `maker_id`, `piece_id` | Who/what is promoted (piece optional) |
| `target_type`, `target_value` | `category` / `keyword` / `district` + value |
| `price_per_request_eur`, `budget_eur` | Bid and cap |
| `starts_at`, `ends_at`, `status` | `draft` / `active` / `paused` / `ended` |

## events

Append-only log for funnels, channels, ranking and experiments. In Postgres now, mirrored to ClickHouse on Sunday.

| Field | Meaning |
|---|---|
| `name` | `visit`, `signup`, `profile_published`, `search`, `brief_started`, `brief_submitted`, `voice_used`, `results_shown`, `request_sent`, `request_accepted`, `request_declined`, `message_sent`, `next_step_agreed`, `deal_agreed`, `exposure` (a visitor saw an experiment variant: `experiment`, `arm`; written by `logExposure`, registry in `web/lib/shared/experiments.ts`) |
| `occurred_at` | Timestamp |
| `anon_id`, `user_id`, `side` | Cookie id; login if any; `maker` / `buyer` / `admin` |
| `ref` | Channel |
| `experiment`, `arm` | e.g. `brief_mode` / `voice` |
| `entity_type`, `entity_id` | What it's about |
| `properties` | JSON. `search`: the query. `results_shown`: `{policy, holdout_share, posterior_version, n_eligible, k, results: [{maker_id, position, score, fit, propensity, is_promoted}]}`. **propensity** = probability the ranker puts that maker in the slate, for off-policy evaluation and checking that ads don't hurt matches. Written by `/api/briefs/suggest` (`experiment = ranker`, `arm` = `lints_v1` or `gemini_only`, split 50/50 by experiment `ranker`) |

## experiment_settings, experiment_changes (server only)

Live overrides for experiments registered in `web/lib/shared/experiments.ts`, edited in the console at `/admin/experiments`.
- **experiment_settings**: `key` (= experiment key), `status` (`draft` / `running` / `stopped`), `weights` (`{variant: share}`), `started_at` (start of the current phase; changing the split starts a new one), `updated_at`, `updated_by`. No row = the code registry applies.
- **experiment_changes**: audit log, one row per console change: `key`, `change` (`{status: [old, new], weights: [old, new], new_phase}`), `reason`, `changed_by`, `created_at`.

Migration: `migrations/20261129020000_experiment_settings.sql`.

## Who can see what

- **Anyone:** live makers (public fields), their pieces, categories.
- **A maker:** read and edit their own profile, private details, categories and pieces (images go in the `pieces` storage bucket under a folder named after their maker id); read requests, briefs, matches and messages addressed to them, but **not** the buyer's contact details.
- **A logged-in buyer:** their own contact row, briefs, requests, matches and messages.
- **Nobody else** reads briefs, requests, matches, messages, promotions or events. Creating briefs, requests, matches and messages, and logging events, all goes through our API routes (`web/app/api/`) with the server key.
- **Storage:** `pieces` bucket is public; `briefs` bucket (buyer photos, generated visuals) is private.

Migration: `migrations/20261128170000_init.sql` (tested: 22 access checks pass).

## ref values

`ig-dm`, `fb-expats`, `reddit`, `udk`, `weissensee`, `mauerpark-qr`, `linkedin`, `whatsapp`, `friends`, `maker-<slug>` (a maker sharing their own link), `direct` (no ref). The definitive list and links live in `growth/channels.md`.

## Changing the schema

Tell the other person first → update this file → migration → types in `web/lib/shared/`.
