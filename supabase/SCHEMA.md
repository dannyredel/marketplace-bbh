# Schema: Find a maker

The contract between backend (Daniel) and frontend (Dylan). Plain words; the SQL lives in `migrations/`. Change process at the bottom.

## Conventions

- Every table has `id` (uuid) and `created_at`.
- Money is whole euros (integer).
- **private** = never shown publicly, never sent to the browser except to the owner.
- `ref` = channel tag from the `?ref=` cookie (first visit wins), copied onto the row when it is created. This is how we count people and matches per channel.
- `is_example` = seeded demo data. Shown with an "example" label, excluded from all numbers.
- Buyers have **no account**: their name and email sit on the brief or request. Makers log in with a magic link.

## makers

One row per maker. Can exist before the maker logs in (concierge import from the Tally form).

| Field | Meaning |
|---|---|
| `user_id` | Supabase login. Empty until the maker claims the profile |
| `status` | `draft` → `claimed` → `live` (admin approval), or `hidden` |
| `name`, `slug` | Display name; slug for the URL `/m/<slug>` |
| `discipline` | `painting` / `ceramics` / `wood-furniture` / `illustration` / `jewellery` / `other` |
| `bio` | Short text |
| `district`, `ships` | Berlin district; can ship (yes/no) |
| `price_min`, `price_max` | Typical price range, € |
| `takes_commissions` | yes/no |
| `lead_time_days` | How long a commission usually takes |
| `instagram`, `website` | Public links |
| `contact_email`, `phone` | **private** |
| `phone_verified_at` | Set by Vonage verify; shows the "Verified phone" badge |
| `image_consent_at` | Maker agreed we may show their images |
| `approved_at` | Admin approved, went live |
| `is_example`, `ref` | See conventions |

## pieces

Existing work in a maker's portfolio (3 to 8 per maker).

| Field | Meaning |
|---|---|
| `maker_id` | Owner |
| `title`, `medium` | e.g. "Blue bowl", "stoneware" |
| `image_path` | Path in Supabase Storage |
| `width_cm`, `height_cm`, `depth_cm` | Optional; used for the wall preview |
| `price` | €; empty = "price on request" |
| `available` | Can be bought now (vs. portfolio only) |
| `sort_order`, `is_example` | |

## briefs

A buyer describing what they want (commission path). Text or voice.

| Field | Meaning |
|---|---|
| `buyer_name`, `buyer_email` | **private** |
| `medium` | Same values as `makers.discipline` |
| `for_whom` | Who it's for / which room |
| `budget_band` | `<100` / `100-300` / `300-800` / `800+` |
| `deadline` | Date needed by (Christmas hook) |
| `size_notes`, `style_words`, `description` | Free text |
| `reference_image_path` | Optional photo, Storage |
| `input_mode`, `transcript` | `text` / `voice`; transcript if voice (Gradium) |
| `status` | `open` → `matched` → `closed` |
| `privacy_accepted_at`, `ref` | |

## requests

A buyer asking **one** maker. A brief usually produces 1 to 3 requests.

| Field | Meaning |
|---|---|
| `maker_id` | Who is asked |
| `brief_id`, `piece_id` | Optional: the brief or the piece it came from |
| `source` | `suggestion` (from a brief) / `profile` / `piece` |
| `buyer_name`, `buyer_email` | **private** (copied from the brief, or entered on a piece enquiry) |
| `message` | Buyer's note to the maker |
| `status` | `pending` → `accepted` / `declined` / `expired` |
| `responded_at` | When the maker clicked accept/decline |
| `reminded_at` | 12 h nudge sent |
| `ref` | |

Accept/decline links in the email are signed from the request id (`ACCEPT_LINK_SECRET`), so no token is stored and the maker needs no login.

## matches

Created the moment a maker accepts a request. One per accepted request.

| Level | Name | When it happens |
|---|---|---|
| **M1** | Intro | Maker accepted; intro email with both contacts sent. **Our headline match.** |
| **M2** | Next step | Both agreed a call, studio visit or quote (one-click follow-up email, or admin) |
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
| `buyer_rating`, `maker_rating`, `review` | Optional 1–5 + one line, after M2 |
| `ref` | Copied from the request |

## events

Append-only log for funnels, channels and experiments. In Postgres now, mirrored to ClickHouse on Sunday.

| Field | Meaning |
|---|---|
| `name` | `visit`, `signup`, `profile_published`, `brief_started`, `brief_submitted`, `voice_used`, `suggestions_shown`, `request_sent`, `request_accepted`, `request_declined`, `next_step_agreed`, `deal_agreed` |
| `occurred_at` | Timestamp |
| `anon_id`, `user_id`, `side` | Cookie id; login if any; `maker` / `buyer` / `admin` |
| `ref` | Channel |
| `experiment`, `arm` | e.g. `brief_mode` / `voice` |
| `entity_type`, `entity_id` | What it's about, e.g. `brief` + id |
| `properties` | JSON. For `suggestions_shown`: maker ids, scores and **propensities** (for off-policy evaluation) |

## Who can see what

- **Anyone:** live makers and their pieces, without private fields.
- **A maker (logged in):** read and edit their own profile and pieces; read requests and matches addressed to them.
- **Nobody else** reads briefs, requests, matches or events. All writes go through our API routes (`web/app/api/`) with the server key.

## ref values

`ig-dm`, `fb-expats`, `reddit`, `udk`, `weissensee`, `mauerpark-qr`, `linkedin`, `whatsapp`, `friends`, `maker-<slug>` (a maker sharing their own link), `direct` (no ref). The definitive list and links live in `growth/channels.md`.

## Changing the schema

Tell the other person first → update this file → migration → types in `web/lib/shared/`.
