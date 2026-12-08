# Build plan: "Find a maker" marketplace

Date: 2026-11-28 (Sat, written ~15:00 Berlin) · Source: claude.ai planning thread · For: both of us + Claude Code to execute
Deadline: **Sun 14:00**. Everything here is sized for two people and ~23 hours including sleep.

## 0. Three decisions to make first (15 minutes, together)

1. **What counts as a match.** Commissions are slow, so define a ladder and report all three levels honestly:
   - **M1 Intro:** buyer sends a request, maker accepts, both get each other's contact (double opt-in). *This is our headline "match"*, since both people agreed on something through the product.
   - **M2 Agreed next step:** a call, studio visit or quote is agreed (we ask both by email "did you agree on a next step?").
   - **M3 Deal:** commission or purchase agreed. Money goes directly between them; we never hold it.
2. **Two ways to match, not one.** (a) *Commission:* buyer describes a need, gets matched to makers. (b) *Buy/enquire about an existing piece* from a maker's portfolio. (b) converts much faster and gives us matches by Sunday; (a) is the bigger story.
3. **The hook for this weekend:** it is late November, so **"Commission a Christmas gift from a Berlin maker"**. Gives demand a deadline and a reason to act now. Supply = Berlin painters, ceramicists, furniture/wood makers, illustrators, jewellers.

## 0b. Departments (how we manage the 18 blocks)

Six departments, each with one owner who is accountable for its "done" definition and one headline KPI. Block numbers refer to section 1.

| Department | Blocks | Owner | Headline KPI | Done by Sunday means |
|---|---|---|---|---|
| **1. Growth & Community** (getting people) | 1 Go-to-market & supply concierge, maker/buyer email copy (8) | Partner | Makers live, briefs submitted, by channel | 15+ makers, 30+ briefs, 4+ channels with numbers |
| **2. Product & Experience** (what users touch) | 2 Maker onboarding, 3 Buyer brief + voice, 4 Browse & UI, 12 Wall preview | Daniel builds, Partner owns design direction | Onboarding completion %, brief completion % | Both sides can sign up and act on a phone in < 5 min |
| **3. Marketplace Engine** (making matches happen) | 5 Matching & recsys (+ DGP), 6 Request → accept → intro, 8 Notifications & follow-ups | Daniel | Liquidity: % of briefs with an accepted maker within 24 h | Every brief gets 3 suggestions; every accept sends an intro |
| **4. Data & Experimentation** (knowing what works) | 9 Tracking links & events, 10 Health dashboard, 11 Experiments & bandit sim | Daniel (Partner defines metrics) | Matches by channel, experiment readouts | Dashboard live; channel table and 1 to 2 experiment results ready for the pitch |
| **5. Platform & Trust** (keeping it safe and running) | 7 Auth, privacy & trust, 13 Admin & moderation, 14 Security (Aikido), 15 Deploy & ops | Daniel | Uptime, zero data leaks, verified-maker % | Live link, privacy note, RLS, Vonage verify, Aikido scan clean |
| **6. Business & Story** (why it's a startup) | 16 Business model & pricing, 17 Learnings log, 18 Pitch, demo & submission | Partner (Daniel supplies data slides) | Learnings with a product change attached | Deck, demo video, submission sent by 13:45 |

**Agreed priority and split (Sat 15:15):**

| Priority | Department | Owner | Note |
|---|---|---|---|
| 1 | 2. Product & Experience | Dylan | Builds against Daniel's schema and auth from ~16:30 |
| 2 | 5. Platform & Trust, **thin slice only**: repo, Supabase schema + magic-link auth, RLS, privacy note, Vercel deploy | Daniel | First hour. Aikido, Vonage and admin wait until Sunday |
| 3 | 3. Marketplace Engine | Daniel | Request → accept → intro email first, matching second. Without this there are no matches |
| 4 | 4. Data & Experimentation | Daniel | Exception: `?ref=` tracking goes in with the first deploy (20 min), since per-channel numbers can't be added after the fact |
| Today, in parallel | 1. Growth & Community | Dylan | Not a tomorrow problem: the maker signup form and first 1:1 messages go out today. Protected outreach blocks: 16:30–17:30 and 21:00–23:30 (Daniel joins the second) |
| Sunday | 6. Business & Story | Dylan | Daniel supplies the data slides |

Growth is split between both of us, with **Dylan overseeing it** (targets, CRM sheet, channel links).

**Partner credits, who signs up for what (LOCKED):**

| Partner | Owner | Used for |
|---|---|---|
| Gradium | Dylan | Voice brief (dept 2) |
| Tavily | Dylan | Maker lead lists for outreach (dept 1); "import from your website" is a stretch |
| Google / Gemini (Stitch, Nano Banana) | Dylan | Design and imagery (dept 2) |
| Gemini API key | Daniel | Brief structuring, embeddings for matching, wall preview (dept 3) |
| ClickHouse | Daniel | Events and dashboard (dept 4) |
| Vonage | Daniel | Phone verification (dept 5), as Supabase's SMS provider |
| Aikido | Daniel | Repo security scan (dept 5, Sunday) |

**Build order, big picture (LOCKED):**
1. **Foundation (Daniel, ~1 h):** repo, Supabase schema, login, privacy note, tracking links, first deploy.
2. **Two sides live (Dylan):** maker onboarding and profile, browse, buyer brief. Makers can be listed tonight.
3. **The match (Daniel):** request → maker accepts → intro email to both. **First real match possible from here.**
4. **Smart layer (both):** matching suggestions (Daniel), voice brief (Dylan).
5. **Measure (Daniel, Sunday morning):** dashboard, follow-up emails, experiments, bandit simulation.
6. **Harden and polish (Sunday late morning):** phone verification, Aikido, design pass, wall preview if time allows.
7. **Story (Dylan, from 12:00):** numbers freeze at 13:00, then deck, demo video, submit.

**Next hours, Saturday (LOCKED 15:25):**

| Time | Daniel | Dylan |
|---|---|---|
| 15:30–16:30 | Foundation: Next.js repo, Supabase (schema: makers, pieces, briefs, requests, matches, events with `ref`), magic-link login, privacy note, `?ref=` cookie, Vercel deploy. Sign up for Gemini API, Resend, ClickHouse | Maker signup form (Tally) with privacy note + one link per channel; CRM sheet; sign up for Gradium, Tavily, Stitch; Tavily list of ~50 Berlin makers |
| **16:30 handoff** | Share repo, Supabase keys and schema with Dylan | |
| 16:30–17:30 | The match: request → signed accept/decline links → intro email to both | **Outreach block 1:** 15 to 20 personal messages to makers (network first, then 1:1 Instagram) |
| 17:30–19:00 | Finish and test the match flow end to end with a fake pair | Stitch: art direction + 4 screens + DESIGN.md (cap 1.5 h) |
| **18:00 sync** | | |
| 19:00–21:00 | Matching v1 (filters + Gemini embeddings), admin page (approve makers, see briefs) | Build maker onboarding, profiles, browse and brief form in the repo; import makers from the form |
| 21:00–23:30 | **Outreach block 2 with Dylan:** demand (friends, WhatsApp, groups per their rules, cafés/offices) | **Outreach block 2:** demand + follow up with makers |

**Rhythm:** a 10-minute sync at 18:00, 22:00, 09:00 and 12:00. Each owner gives their department's KPI, what's blocked, and what they need from the other. Departments 1 and 6 are the partner's; 2 to 5 are Daniel's, with department 2's design and copy shared.

## 1. Building blocks at a glance

| # | Block | Why it matters for judging | Owner | Partner tech |
|---|---|---|---|---|
| 1 | Go-to-market & supply concierge | Real use is weighted most. Starts **today**, not after the build | Partner (lead), Daniel evenings | Tavily (lead list) |
| 2 | Maker onboarding & portfolio | Supply has to be live in < 5 min | Daniel (build), Partner (concierge) | Tavily extract + Gemini |
| 3 | Buyer brief (text + voice) | The demand-side "aha" | Daniel | Gradium + Gemini |
| 4 | Browse & discovery UI | First impression, design quality | Daniel (build), Partner (Stitch direction) | Stitch / Nano Banana (demo only) |
| 5 | Matching & recommendations (+ DGP + bandit) | Our technical edge | Daniel | Gemini embeddings |
| 6 | Match flow: request → accept → intro | Product must work end to end for both sides | Daniel | Resend, Vonage |
| 7 | Auth, privacy & trust | Rule requirement (privacy note) + "mature" | Daniel | Vonage (2FA/verify), Aikido |
| 8 | Notifications & follow-ups | Turns requests into M2/M3 and gives us learnings | Daniel (build), Partner (copy) | Resend |
| 9 | Tracking links & events | Required in the submission (matches per channel) | Daniel | ClickHouse |
| 10 | Marketplace health dashboard | Shows maturity; feeds the pitch | Daniel (data), Partner (metric defs) | ClickHouse |
| 11 | Experimentation (useful version) | Our differentiator, if honest | Daniel | ClickHouse |
| 12 | "See it on your wall" preview | Wow factor for buyers | Daniel (stretch) | Gemini image editing |
| 13 | Admin & moderation | Concierge MVP needs a back office | Daniel | Gemini (image check, stretch) |
| 14 | Security | Cheap side-challenge win | Daniel (1 h Sunday) | Aikido |
| 15 | Deploy & ops | Live link required | Daniel | Vercel |
| 16 | Business model & pricing | "Could you launch Monday?" | Partner | – |
| 17 | Learnings log | Explicitly judged | Both, continuously | – |
| 18 | Pitch, demo video & submission | The thing judges actually see | Partner (lead), Daniel (data slides) | – |

## 2. Blocks in detail (MVP first, then stretch)

### 1. Go-to-market & supply concierge (start at 15:30 today)
Supply first, then demand. A static **Tally/Google form "Get listed as a Berlin maker"** goes live within 30 minutes so outreach does not wait for the app; we import those makers into the app tonight.

- **Supply (target 15 to 20 makers by Sun 10:00):**
  - Personal network first: friends who paint, throw pots, build furniture, and *their* friends.
  - **Hand-written, one-to-one** Instagram DMs to Berlin makers (≈30, personalised, not mass, no automation). Ask small: "Can I list 5 of your pieces? Takes 5 minutes, free, you approve every request."
  - Art-school groups (UdK, Weißensee kunsthochschule), ceramic studios with open workshops, maker co-working spaces.
  - **In person:** Christmas markets and Mauerpark flea market (Sunday morning) are full of makers *and* buyers. Bring a QR code with its own tracking link.
  - **Tavily:** build the outreach list (search "Berlin ceramic studio", "Berlin furniture maker", open-studio listings), then extract contact pages. Used only to *find* people for one-to-one outreach, never to list anyone without consent.
- **Demand (target 30+ briefs, start Sat evening once ≥8 makers are live):**
  - Own network + WhatsApp groups: "Need a Christmas gift? Tell us in 30 seconds, a Berlin maker replies."
  - Expat Facebook groups, r/berlin, local Discords, LinkedIn personal posts (read each community's rules first).
  - **B2B demand wedge (partner's rev-ops strength):** cafés, offices, Airbnb hosts and restaurants that want local art on the walls. One café saying yes = a real, repeatable match.
  - Makers bring their own demand: give each maker a personal link to share ("Commission me on X") which also counts as a channel.
- **Rules:** no mass DMs, no paid ads, no discounts or rewards for signing up.
- **Each channel gets its own link** (block 9). Keep a simple CRM sheet: name, side, channel, status, next step.

### 2. Maker onboarding & portfolio
- **MVP:** magic-link sign-up; profile = name, discipline, short bio, 3 to 8 photos, price range, takes commissions Y/N, lead time, Berlin district / ships. Privacy note + consent to show images. Admin approval before going public.
- **MVP (concierge):** we can create a profile on a maker's behalf from the form and send them a "claim and approve" link.
- **Stretch:** "Paste your website or shop link": **Tavily extract** pulls text and images, **Gemini** drafts the profile and tags (medium, style, price), maker edits and approves. Great onboarding demo and a Tavily side-challenge entry.
- **Stretch:** maker describes their practice by voice (Gradium) → Gemini writes the bio.

### 3. Buyer brief (text + voice)
- **MVP:** short structured form: what (painting / ceramics / furniture / other), for whom or which room, budget band, deadline, size, style words, optional reference photo. Email to get replies. Privacy note.
- **MVP+ (strong Gradium entry):** **"Just tell us what you're looking for"** button. Gradium transcribes, **Gemini** turns it into the same structured brief fields, the buyer confirms and edits. Voice is genuinely better here: people describe taste better out loud than in form fields.
- **Stretch:** follow-up voice question when a field is missing ("What's your budget roughly?").

### 4. Browse & discovery UI
- **MVP:** home (masonry of real work + "Describe what you want" CTA), maker profile page, piece detail, brief flow, maker dashboard (incoming requests). Mobile first, since most makers open links from Instagram.
- Design pipeline as in `design/TOOLING.md`: Stitch for 4 screens + DESIGN.md, Claude Code frontend-design skill to rebuild. **Time cap: 2 h of design total.**
- **Honesty rule:** Nano Banana images only for hero/atmosphere, never as fake maker work. Demo listings are labelled "example". Replace with real work as makers join.
- **Stretch:** filters (medium, price, district), "similar makers".

### 5. Matching & recommendations (+ synthetic DGP + bandit)
- **MVP (concierge-in-the-loop):** for each brief, compute a ranked list of makers: hard filters (medium, takes commissions, budget overlap, deadline ≥ lead time, location/shipping) → score by **Gemini embedding similarity** between brief text and maker profile + image captions. An admin glance confirms the top 3 before they are sent. Honest and much better than a bad automatic match this weekend.
- **Buyer sees 3 suggestions** and picks who to request (1 to 3 makers).
- **Synthetic DGP (lives here, not its own block):** simulate ~500 buyers × 60 makers with latent taste vectors, budget, responsiveness and capacity. True match probability = f(taste fit, budget fit, maker response rate). Use it to (a) test the ranker before real data, (b) power the bandit simulation in block 11, (c) fill the dashboard with a "simulated" toggle so the charts are not empty during development. **Never mix simulated and real numbers in the pitch.**
- **Stretch: bandit re-ranking.** Thompson sampling over the top-k candidates, reward = maker accepts within 24 h. The useful framing is **cold start and fairness**: new makers get guaranteed exploration, so supply does not churn because they never get shown.

### 6. Match flow: request → accept → intro
- **MVP:** buyer sends request to a maker (from a brief or a specific piece) → maker gets an email with **Accept / Decline** buttons (signed one-click links, no login needed) → on accept, a **double opt-in intro email** goes to both with each other's contact details and a suggested next step ("15-min call or studio visit"). That is an M1 match.
- **No in-app chat this weekend.** Email intro is enough and is easier to verify.
- **Follow-up (block 8):** 24 h later both get "Did you agree on a next step?" (one click) → M2/M3.
- **Stretch:** simple in-app request thread; calendar link for a studio visit.

### 7. Auth, privacy & trust
- **MVP:** Supabase magic-link auth; Row Level Security so buyers never see other buyers' briefs; privacy note on every signup (what we collect, why, that we never sell it, how to delete it, that AI processes briefs and voice). Consent checkbox for showing maker images. "Delete my data" by email link.
- **MVP:** "Report" link on profiles and requests.
- **Vonage (side challenge "Lock it down with 2FA"):** phone verification for makers before they go public, and OTP before a buyer's first request (stops spam to makers, which makers care about most). Badge: "Verified phone". Cheap to add, good trust story.
- **Trust after the match:** one-line review + 1 to 5 rating from both sides after M2. Show on profiles once there are any.

### 8. Notifications & follow-ups
- **MVP (Resend):** new request → maker; accepted → intro to both; declined → buyer gets the next suggested maker automatically (keeps liquidity up); 24 h follow-up; maker reminder if a request is unanswered after 12 h.
- **Stretch:** WhatsApp/SMS notification to makers via Vonage (makers live on their phones).

### 9. Tracking links & events
- **MVP:** every channel gets a link `?ref=<channel>` (ig-dm, fb-expats, reddit, udk, mauerpark-qr, linkedin, maker-<id>, friends…). Store `ref` on first visit (cookie) and attach it to every signup, brief, request and match.
- Event log: `visit, signup, profile_published, brief_started, brief_submitted, voice_used, suggestions_shown, request_sent, request_accepted, request_declined, next_step_agreed, deal_agreed`, each with user, side, ref, timestamp, experiment arm.
- **ClickHouse** as the event store (side challenge "Best build on ClickHouse"). Supabase stays the source of truth for users and listings. Fallback if setup takes > 45 min: an events table in Postgres.

### 10. Marketplace health dashboard
- **MVP metrics:** makers live, briefs, requests, M1/M2/M3 matches; **by channel** (this table goes straight into the submission); funnel per side; **liquidity** = % of briefs with ≥1 accepted maker within 24 h; maker response rate and median response time; time to first match; supply/demand ratio by medium.
- Real vs simulated toggle (DGP), clearly labelled.
- Built on ClickHouse queries, a simple internal page (password protected). Partner defines the metrics from a rev-ops angle.
- **Stretch:** public "live counter" on the landing page ("12 makers, 31 requests, 7 intros this weekend"), which also builds trust.

### 11. Experimentation, the useful version
Honest take on the original ideas:

| Idea | Verdict | Useful version |
|---|---|---|
| Artists pay for ads, served by a contextual bandit | **Overkill this weekend.** No maker will pay by Sunday, and a paid-promotion slot with 10 makers erodes trust in the rankings | Put **"Promoted placement"** in the business model slide only. Mention that, at scale, promoted slots are allocated by a bandit with a relevance floor |
| Bandit for ranking makers per brief | **Good, if framed as cold-start/fairness** | Run it **on the DGP simulation**: random vs greedy vs Thompson sampling vs LinUCB, measuring match rate *and* exposure fairness (Gini of impressions across makers). Real traffic is too small to learn from, so say that clearly. Ship Thompson sampling live with a uniform prior; it costs little |
| A/B tests on real users | **Yes, but one or two, with honest n** | **Voice vs text brief** (completion rate, brief quality) and **landing headline by channel** ("Christmas gift" vs "Commission local art"). Randomise per visitor, log the arm, report descriptives + intervals, no p-hacking. With n≈30 to 60 per arm this is "directional", and saying so is the mature answer |

Pitch angle: *"We built the experimentation layer a marketplace needs on day one: every ranking decision is logged with its propensity, so from day one we can evaluate new rankers off-policy."* Logging propensities is a cheap, impressive detail for an Almedia jury.

#### Proposal (Sun 00:10, Daniel): a thin in-house experimentation platform

**Status: built (Sun ~01:30).** Registry `web/lib/shared/experiments.ts`, assignment + exposure `web/lib/server/experiments.ts`, mSPRT + SRM `web/lib/server/stats.ts` (Python reference `modelling/experiments/msprt.py`), metrics `web/lib/server/experiment-metrics.ts` + `analytics/experiments.sql`, readout `/admin/experiments`. Instead of hard-coding each test, build a small experimentation platform (the shape of Spotify Confidence, Eppo or GrowthBook), so experiment A and B are its first two entries and any later test is a config row. Full reasoning and the peeking simulation are in [`research/2026-11-28-industry-experimentation-ideas.md`](../../research/2026-11-28-industry-experimentation-ideas.md).

| Piece | What it does | How | Effort |
|---|---|---|---|
| 1. Registry | One row per experiment: key, unit (`visitor` or `brief`), variants + weights, primary metric, guardrails, status (draft / running / stopped), start time, mSPRT τ | Supabase table `experiments` (typed config file if short on time) | 30 min |
| 2. Assignment | `getVariant(key, unitId)` = hash(salt + key + unitId) → variant. Deterministic and sticky; status "stopped" returns control (kill switch) | One server-side TS function | 30 min |
| 3. Exposure logging | `exposure` event (experiment, variant, unit, time) when the user actually sees the variant, not at assignment | Events table (ClickHouse) | 30 min |
| 4. Metrics | Metric = numerator event / denominator event per unit within a window | One parameterised SQL template | 1 h |
| 5. Readout page | Per experiment: n and rate per variant, difference, **mSPRT always-valid interval** and status (keep running / B better / A better), guardrails, sample ratio mismatch check | TS function + one dashboard page | 1.5 h |

Not this weekend: layers/namespaces, CUPED, a UI for creating experiments.

**First two experiments:**

| | A. Ranker | B. Voice vs text brief |
|---|---|---|
| Unit | Visitor (anon id; already how `gemini_only` is assigned) | Visitor (anon id) |
| Control | `gemini_only`: top 3 by Gemini fit score after hard filters, deterministic, no learning | Text-only brief form |
| Treatment | `lints`: fit-score prior + learned P(accept), posterior-sampled slate, capacity price, exposure floor; slot propensities logged | Voice-first brief (Gradium) with text fallback |
| Primary DV | ≥1 suggested maker accepts a request within 48 h (1/0 per brief; pending at readout reported separately) | `brief_submitted` / `brief_started` |
| Guardrails | Decline rate; makers over capacity | Drop-off at the voice step |
| Split | **50/50** (decided Sun: a test of "is it better" uses an equal split for power; after that, a 5% long-term holdout, as Spotify/Optimizely do). Slate of 3 | 50/50 |

Why mSPRT: in a simulated A/A test peeked every 5 visitors, a naive 5% test gives 21% false positives at 60 per arm and 38% at 500; mSPRT stays under 2%. At our n it will say "inconclusive", which is the honest readout. Keep simulated and real numbers on separate, labelled charts.

OPE (IPS / doubly robust) of other rankers stays separate: it uses the LinTS slot propensities in the decision log, not the platform.

Libraries checked for the always-valid readout (Sun ~02:00): no maintained JS library exists (npm only has 0.0.x / 0.1.x packages), so the live readout keeps the ~30-line mSPRT in `web/lib/server/stats.ts`, validated against the Python reference. In Python, `spotify-confidence` 4.1.0 (Spotify, Feb 2026) offers group sequential tests, and `savvi` 0.3.1 (anytime-valid, Oct 2024) offers multinomial/Bernoulli-process tests. Use them for offline readouts and cross-checks rather than extending our own code.

**Experiments console (built Sun morning).** List at `/admin/experiments`, detail at `/admin/experiments/<key>`: verdict banner, KPI tiles, the difference over time with its always-valid band (plain SVG, ported from the mobile-gaming-case LiftChart), metrics with interval bars, guardrails, controls + change log, and clearly labelled **simulated replays** ("real effect", "no effect / A/A", with the naive-peeking stop marked). Original proposal: The console version, next to the health dashboard (`/admin/health`, block 10), not inside it:

| Piece | What the admin sees / does | Needs |
|---|---|---|
| List | All experiments: status chip, split, days running, exposed visitors per arm, primary status ("keep running" / "treatment better"), split-check flag | Today's readout code |
| Detail | Per-arm table + **chart over time**: the difference with its always-valid interval narrowing as data comes in (the "peeking is safe" picture), guardrails, split check | Readout computed per day |
| Controls | Start / stop (kill switch), change weights (e.g. 50/50 → 95/5 long-term holdout), with a reason, logged | Registry moves from code to a Supabase `experiments` table (code config stays as default); changing weights starts a new phase (new `startedAt`) |
| Not now | Creating experiments in the UI (a new variant needs code anyway), layers, CUPED | |

Pitch line: *"We built a small in-house experimentation platform: experiments are config, assignment is a deterministic hash, every exposure is logged, and readouts use always-valid inference with a sample-ratio check, so we can peek safely. Two experiments run on it today; the next one is a config row."*

### 12. "See it on your wall", the honest version
Realistic 3D room previews are **overkill and risk misleading buyers**. The useful version:
- **MVP-stretch:** buyer uploads a photo of their wall, marks a known reference (an A4 sheet taped to the wall, or a door width), and we place an **existing piece** at its **true scale** with a deterministic 2D overlay (perspective handles). Scale is honest because it comes from real measurements.
- **Optional Gemini pass** to match lighting and shadow, with a visible label: "AI preview. Colours and lighting are approximate; size is to scale."
- **Only for existing pieces whose makers opted in.** Do **not** generate "a painting in this artist's style" for commissions. That is the one thing that would upset artists and the jury.
- Works for paintings and prints; for ceramics and furniture show dimensions next to a familiar object instead.

### 11b. Learning from buyer behaviour + quick intake (proposed Sun morning, after the console)
Today the ranker learns only from the artist side (accept / decline). Next:
- **Buyer-side signal:** which of the 3 suggestions the buyer actually picks (`brief_sent.properties.from_slate` + the request rows), profile views from a suggestion, searches. Model each pair as P(buyer picks) × P(artist accepts), as reciprocal recommenders do (LinkedIn, dating, job boards).
- **Quick intake:** 2-3 taps before or inside the brief (what kind of piece, budget band, who it's for), each one optional and skippable. These feed Gemini's fit score and the hard filters (budget, deadline), and they make the budget / lead-time features from the offline model usable live.
- **Weights in Supabase:** refit the shared weights offline (Python) and store the snapshot in a table the ranker reads, instead of constants in code.

### 12b. Demo mode (proposed Sun ~02:00, to do after the experimentation work)
Example artists and real artists never share a page. A **per-viewer switch** decides which world you see:
- **Real (default):** only real artists (`makers.is_example = false`) everywhere: browse, search, profiles, suggestions.
- **Demo:** only example artists (`is_example = true`), with an "Example" badge and a banner "You're viewing demo data". Turned on by a link (`?demo=1`) or a button (footer / admin), stored in a cookie; a button turns it off again.
- Requests to example artists **never send email**: the server records them and simulates a reply, so the full flow (brief → suggestions → request → accept) can be shown in the pitch video without bothering anyone.
- Example artists are seeded synthetic profiles (no real names, photos we have the rights to), excluded from all numbers (as `is_example` already is).
- Owners: Daniel = seed data, one server helper that scopes every maker query by mode, suggestion and request handling. Dylan = toggle, badge, banner, and using the helper on his pages. Brief for Dylan: `_inbox/2026-11-29-demo-mode-for-dylan.md`.

### 13. Admin & moderation
- **MVP:** password-protected admin page: approve makers, see briefs, confirm top-3 suggestions, see requests waiting > 12 h and nudge, mark M2/M3 manually from replies.
- **Stretch:** Gemini check on uploaded images (is it actual work, not stock/NSFW) and on briefs (spam).

### 14. Security (Aikido)
- **Sunday, 1 h:** connect the repo to Aikido, fix what it finds (secrets, dependency CVEs), screenshot the before/after for the pitch. Together with RLS, Vonage verification and signed accept links this makes a credible "Most secure build" entry.

### 15. Deploy & ops
- **Stack:** Next.js on **Vercel**, **Supabase** (auth, Postgres, storage for images), **Resend** (email), **ClickHouse Cloud** (events), Gemini API, Gradium, Vonage, Tavily. Secrets only in Vercel env vars, never in the repo.
- First deploy by **Sat 19:00** even if ugly, then deploy continuously.

### 16. Business model & pricing (partner)
- **Now:** free for both sides; money goes directly between people.
- **Model:** 10 to 12% success fee on commissions once we handle payments, *or* maker **Pro subscription** (€9 to 15/month: featured placement, request analytics, more portfolio slots). Promoted placements later.
- **B2B line:** cafés, offices, hotels, Airbnb hosts commissioning local art, with a subscription or rotation model ("art on rotation").
- **Unit-economics slide:** average commission value, take rate, maker LTV, CAC by channel (from our tracking table).
- **Competition:** Etsy custom orders, Artfinder, Instagram DMs (confirm details before putting them in the pitch). Our angle: local, commission-first, a structured brief instead of DMs, and voice.

### 17. Learnings log (both, continuously)
- Every conversation with a maker or buyer gets one line in `docs/plan/learnings.md`: who, what they said, **what we changed because of it**. Aim for 3 concrete product changes driven by users by Sunday. This is explicitly judged.

### 18. Pitch, demo video & submission (partner leads)
- Submission needs: live link, matches + people per channel, short pitch (market, how we got both sides, money, what's next).
- Deck (~7 slides): problem, both sides, demo, traction by channel, what we learned, model & experimentation, what's next.
- 90-second screen recording of the full flow, both sides, as a backup if the live demo fails.
- **Numbers freeze at 13:00 Sunday.**

## 3. What is overkill (do not build this weekend)
- Paid ad marketplace for artists, realistic 3D room rendering, in-app chat, payments/escrow, mobile app, full recommender training on real data, AI-generated art "in the style of" a maker, multi-city.

## 4. Owner split

**Daniel: product & engine (all code via Claude Code).** Blocks 2 to 15: data model, flows, matching, DGP + bandit sim, A/B logging, tracking, ClickHouse dashboard, partner-tech integrations, deploy, security. Experimentation/modelling is your strength, and one person owning the codebase avoids merge chaos.

**Partner: market & business.** Blocks 1, 16, 17, 18 + design direction for block 4 (Stitch screens and DESIGN.md need no coding) + metric definitions for block 10 + all email/onboarding copy. Rev ops = pipeline, CRM and conversion; sports/FMCG = B2B and in-person channels.

**Both:** demand outreach in the evening and Sunday morning, learnings log, final pitch rehearsal.

## 5. Timeline (Berlin time)

| When | Daniel | Partner |
|---|---|---|
| **Sat 15:00–15:30** | Together: agree on match definition, this plan, stack, art direction | Together |
| **15:30–17:00** | Repo + Supabase + Vercel skeleton, data model, auth, tracking cookie | Maker interest form live; first 15 personal-network + Tavily-sourced 1:1 maker messages; Stitch screens + DESIGN.md |
| **17:00–20:00** | Maker onboarding, profiles, browse, brief form, request → accept → intro emails. **First deploy by 19:00** | Keep outreach going, onboard first makers by concierge, CRM sheet, channel links |
| **20:00–23:00** | Matching v1 (filters + Gemini embeddings), admin page, voice brief (Gradium → Gemini) | **Demand push** once ≥8 makers are live: friends, WhatsApp, FB/Reddit (per rules), café/office B2B list |
| **23:00–01:00** | DGP + bandit simulation (can run while sleeping) | Business model + pitch skeleton |
| **Sun 08:00–10:30** | ClickHouse events + health dashboard, Vonage verify, follow-up emails, fix bugs from real use | **Mauerpark / market in person with QR codes**, follow up every open request (nudge makers) |
| **10:30–12:00** | Stretch: "see it on your wall", Tavily import, Aikido scan, polish pass | Collect M2/M3 confirmations and quotes from users; learnings log |
| **12:00–13:00** | Experiment results slide, data for the pitch, demo recording | Deck, rehearse |
| **13:00** | **Numbers freeze** | |
| **13:00–13:45** | Final checks on the live link | Submit by 13:45 (15-min buffer) |

## 6. Targets for Sunday 13:00
15+ makers live, 30+ briefs, 10+ M1 intros, 3+ M2 next steps, 1+ M3 deal, at least 4 channels with numbers, at least 3 "we changed X because a user said Y".

## 7. Partner tech, one line each
- **Gradium:** voice brief for buyers (MVP+), voice bio for makers (stretch).
- **Gemini:** brief structuring, embeddings for matching, profile drafting from Tavily extract, honest wall preview lighting, moderation.
- **Tavily:** maker lead list for 1:1 outreach; "import from your website" onboarding.
- **ClickHouse:** event store + health dashboard + experiment logs.
- **Vonage:** phone verification for makers and first-time requesters.
- **Aikido:** repo scan and fixes, Sunday morning.
