# Mecenas

**Commission a one-of-a-kind piece from a Berlin artist, as easily as describing it.**
Built at the Big Berlin Hack (Almedia marketplace challenge), Sat 28 – Sun 29 Nov 2026.

- **Live:** https://marketplace-bbh.vercel.app (emails from `hola@mecenas.ink`)
- **Challenge brief:** [challenge.md](challenge.md)
- **What we learned:** [docs/plan/learnings.md](docs/plan/learnings.md)
- **Security (Aikido):** [security/aikido/README.md](security/aikido/README.md)

## The two sides

| | Collectors (demand) | Creators (supply) |
|---|---|---|
| Who | People who want an original piece: gifts, a new flat, a café wall | Independent Berlin artists and makers who take commissions |
| Experience | Marketplace at `/`: browse, artists, **brief studio** at `/brief` | **Mecenas Studio** at `/studio`: own header, own dashboard |
| Key actions | Describe an idea (text or **voice**), see an **AI sketch**, get **matched artists**, send a brief to up to 3 | Import pieces **from their own website**, fill an info sheet, **accept or decline** each brief |

One account, two roles ("Switch to Creator / Collector"). No passwords: email link, or an **SMS code** once the phone is verified.

**Match levels:** M1 = artist accepts a brief · M2 = next step agreed · M3 = deal agreed. Both sides stay anonymous; contact details are stripped from all text, and the product never holds money.

## Partner technology

| Partner | Where | What it does |
|---|---|---|
| **Gemini (Google DeepMind)** | `web/lib/server/gemini.ts`, `matching.ts`, `assistant.ts` | AI reference sketch of the buyer's idea; scoring artists for a brief; "Ask about this artist" assistant that answers from the artist's info sheet |
| **Gradium** | `web/lib/server/gradium.ts`, `/api/voice/transcribe` | Voice briefs and voice search (speech-to-text) |
| **Vonage Verify** | `web/lib/server/vonage.ts`, `phone-proof.ts`, `/api/verify/*`, `login/sms-actions.ts` | Phone verification at sign-up (Verified badge) and SMS sign-in codes (2FA) |
| **Aikido** | `security/aikido/README.md` | Repo scanning; two rounds of findings fixed |

## Architecture

- **Next.js 16** app in `web/` on **Vercel**; **Supabase** (Postgres, auth, storage) with row-level security on every table (`supabase/migrations/`, plain-words schema in `supabase/SCHEMA.md`); **Resend** for email on our own domain.
- Server-only writes for briefs, requests and matches (`web/lib/server/requests.ts`); signed, expiring accept/decline links; per-visitor rate limits on every costly endpoint.
- **Channel tracking** from the first click (`?ref=` cookie, `web/proxy.ts`) onto every row; event log for the funnel.
- **Ranking and experiments:** LinTS ranker with logged propensities (`web/lib/server/ranker.ts`), experiment registry and mSPRT readout at `/admin/experiments`, bandit and off-policy simulations in `modelling/`.

## Traction (as of Sun 29 Nov, 14:00)

Honest numbers from the database. Our own test accounts and example studios are excluded where marked.

| Metric | Count |
|---|---|
| Accounts | 14 (11 confirmed) |
| Artist studios (not examples) | 5, of which 3 live |
| Briefs sent | 3 |
| Requests to artists | 5 (2 accepted, 3 pending) |
| Matches (M1) | 2, both from our own end-to-end tests |
| AI sketches · voice transcriptions · SMS codes | 20 · 13 · 14 |

**Channels:** almost all traffic is tagged `direct` (our outreach went through personal messages without `?ref=` links), plus a first `ig-dm` test. Visit counts are inflated by our automated testing, so we don't report them.

**Where we are honestly:** the product works end to end up to an accepted brief. We did not yet get a confirmed match between two outside people before the deadline; the first real collector (via a friend) was sending a brief to a live artist at submission time.

## Business model

Free for both sides this season. Then: **a commission on each deal once payments run through Mecenas** (Stripe Connect, milestone payments), plus **promoted placements that artists pay for only when they bring a real brief** (pay per completed action, like Almedia's model). Options and ranking: `business/model.md`.

## Team

Daniel (backend, data, experiments) and Dylan (design, frontend, product), with Claude Code. Repo conventions: [CLAUDE.md](CLAUDE.md).
