# Tasks

Status at submission (Sun 29 Nov, 14:00). Full history of the weekend plan: [../plan/build-plan.md](../plan/build-plan.md).

## Done

- [x] Repo, Supabase (13 tables, RLS, storage), Vercel deploy, own email domain (mecenas.ink via Resend)
- [x] Channel tracking (`?ref=` cookie on every row) and event log
- [x] Collector side: home, browse, artist directory, artist and piece pages
- [x] Brief studio: text and **voice** (Gradium), uploads, **AI sketch** (Gemini), **artist suggestions** (Gemini), send to up to 3 artists
- [x] "Ask about this artist" assistant (answers only from the artist's info sheet)
- [x] Mecenas Studio (artist side): sign-up with generated studio name, **import from own website**, pieces, info sheet, accept/decline briefs
- [x] Match flow: brief → signed accept/decline email → match (M1) → notifications to both sides
- [x] Accounts: one account, two roles; email-link sign-in that works in any browser; **SMS verification and SMS sign-in** (Vonage); Verified badge
- [x] Anonymity: briefs are the only channel; contact details stripped from all text
- [x] Admin: approve/hide artists, counts, experiments console
- [x] Experiments console v2 (after submission): list + detail with the always-valid band over time, KPI tiles, simulated replays (real effect vs A/A), start/stop + split presets with change log
- [x] Ranking and experiments: LinTS ranker with logged propensities, experiment registry, mSPRT readout; bandit and OPE simulations (`modelling/`)
- [x] Security: two rounds of Aikido fixes (`security/aikido/README.md`)
- [x] FAQ, privacy note, sign-up first visit, sign out

## Open / next

- [ ] **Quote on accept** (artist sends a price; collector accepts → M3), so a match becomes a deal without sharing contact details
- [ ] Follow-up emails for M2/M3 and a 12 h reminder to artists
- [ ] Verify phone from inside the Studio (existing artists can get the Verified badge)
- [ ] Edit a piece (price, category) after website import
- [ ] Calendar: artist availability and bookable studio visits
- [ ] ClickHouse event mirror and dashboard (`analytics/`)
- [ ] Remaining Aikido findings (see `security/aikido/README.md`)
- [ ] Apply migration `20261129020000_experiment_settings.sql` (`npx supabase db push`); until then console controls are read-only
- [ ] Buyer-side learning (which suggestions are picked, profile views) + 2-3 tap intake + ranker weights in Supabase (build-plan §11b)
- [ ] Demo mode: separate example-artist world behind a per-viewer switch (build-plan §12b)
- [ ] Payments through Mecenas (Stripe Connect), not allowed this weekend
