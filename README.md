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

## Features

**For collectors**
- **Brief studio:** describe an idea by typing or **speaking** it; add up to 6 reference photos; see an **AI sketch** of the idea and refine it; get **matched artists** and send the brief to up to 3.
- **Browse and search:** home, categories, artist directory, artist and piece pages; voice search.
- **"Ask about this artist":** an assistant that answers from the artist's own information sheet (price, sizes, turnaround, materials, delivery), so questions don't need a conversation.
- **My requests:** every brief and its status in one place; drafts survive signing in halfway.

**For creators (Mecenas Studio)**
- **Sign up in minutes:** a generated studio name; **import pieces from your own website** (or upload photos); a 16-question information sheet that the assistant uses.
- **Briefs, not DMs:** each brief arrives by email and in the Studio; accept or decline with one click (signed, expiring links, scanner-proof).
- **Verified badge** after phone verification.

**Trust and accounts**
- One account, two roles, "Switch to Creator / Collector"; sign in by email link or **SMS code**, no passwords.
- **Anonymity by design:** briefs are the only channel; contact details are stripped from every brief, bio, info sheet and assistant answer, and email replies only reach Mecenas.
- Every artist reviewed before going live (admin back office at `/admin`); privacy note and consent at sign-up; FAQ at `/faq`.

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

## Experimentation and matching

Matching is the core of a marketplace, so we treated "which artists does a collector see?" as a decision we can learn from, and built the measurement in from day one. Write-up with figures: [research/2026-11-28-bandit-maker-ranking.md](research/2026-11-28-bandit-maker-ranking.md).

**Two layers decide who is suggested for a brief**
1. **Fit (Gemini):** hard filters (category, commissions open, budget, capacity), then Gemini scores each plausible artist 0–1 against the brief, the artist's categories, bio, information sheet (including what they won't do) and pieces (`web/lib/server/matching.ts`).
2. **Decision (contextual bandit):** a **contextual Thompson sampling** ranker picks the 3 artists to show (`web/lib/server/ranker.ts`):
   - score = fit + verified + how busy the artist is this month + a **learned per-artist responsiveness**, minus a **capacity price** so busy artists don't get flooded;
   - a **relevance floor** and a little uniform exploration;
   - **new artists start with wide uncertainty**, so Thompson sampling gives them exposure: a fair cold start, so supply doesn't churn before its first brief.
   Every slate is logged with each slot's **position, score and propensity**, which makes later offline evaluation possible.

**A thin in-house experimentation platform**
- **Registry** (`web/lib/shared/experiments.ts`): one config row per experiment, with variants and weights, a primary metric, secondary metrics and guardrails. Deterministic hash assignment per visitor (a visitor never switches arm); draft/stop acts as a kill switch.
- **First experiment, `ranker` (running, 50/50):** Gemini's fit order (control) vs. Gemini + Thompson ranker. Primary metric: "got a match" (≥ 1 suggested artist accepts within 48 h); secondary: brief sent rate; guardrail: artist decline rate.
- **Always-valid readouts (mSPRT)** at `/admin/experiments` (`web/lib/server/stats.ts`, `experiment-metrics.ts`): confidence sequences that stay valid however often you look, so peeking at a small live test can't produce a fake win (Johari, Pekelis & Walsh 2017). Same metric definitions as SQL in `analytics/experiments.sql`.

**Offline research before real traffic** (`modelling/`)
- **Synthetic marketplace** (`modelling/dgp/synth.py`): buyers × artists with hidden taste, responsiveness and capacity, written in the **same tables as production**.
- **Policy race** (`modelling/bandits/simulate.py`): random, fit-only, greedy, Beta Thompson, LinUCB and LinTS, compared on matches per brief **and** fairness of exposure across artists, including a cold-start wave of new artists.
- **Off-policy evaluation** (`modelling/experiments/ope.py`): IPS, SNIPS, direct method and doubly robust estimators answer "what if we had shown another ranker?" from the logged propensities alone, with no A/B test.
- **mSPRT check** (`modelling/experiments/msprt.py`): an A/A peeking simulation showing the false-positive rate stays at α; the TypeScript port is checked against it.

The live ranker uses an offline prior for its shared weights (a weekend of traffic can't move them) and learns only each artist's responsiveness online. With real traffic, the logged propensities let us refit and evaluate new rankers off-policy before testing them live.

## Business model

Free for both sides this season. Then: **a commission on each deal once payments run through Mecenas** (Stripe Connect, milestone payments), plus **promoted placements that artists pay for only when they bring a real brief** (pay per completed action, like Almedia's model). Options and ranking: `business/model.md`.

## Team

Daniel (backend, data, experiments) and Dylan (design, frontend, product), with Claude Code. Repo conventions: [CLAUDE.md](CLAUDE.md).
