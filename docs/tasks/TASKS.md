# Tasks

Source: [../plan/build-plan.md](../plan/build-plan.md) (Sat 15:25 plan). Status: `todo` / `doing` / `done` / `blocked`.

## Sat 15:30–16:30
- [x] Repo folder layout + ownership — Daniel — done
- [x] `supabase/SCHEMA.md` (makers, pieces, briefs, requests, matches, events; M1–M3; `ref`) — Daniel — done
- [x] SQL migration + RLS from SCHEMA.md — Daniel — done (tested locally)
- [x] Supabase cloud project (sxvhnqoptynyhivwkbvs, Frankfurt), migration pushed, types in web/lib/shared/database.types.ts — Daniel — done
- [x] Next.js app in `web/`, Supabase project, magic-link login, privacy note — Daniel — done
- [x] `?ref=` cookie stored on first visit (getTracking() to attach to rows) — Daniel — done
- [x] First Vercel deploy: https://marketplace-bbh.vercel.app — Daniel — done
- [ ] Sign up: Gemini API, Resend, ClickHouse — Daniel — todo
- [ ] Maker signup form (Tally) with privacy note + one link per channel — Dylan — todo
- [ ] CRM sheet (name, side, channel, status, next step) — Dylan — todo
- [ ] Sign up: Gradium, Tavily, Stitch — Dylan — todo
- [ ] Tavily list of ~50 Berlin makers — Dylan — todo
- [ ] Invite Dylan to GitHub repo — Daniel — todo

## 16:30 handoff
- [ ] Share repo, Supabase keys and schema with Dylan — Daniel — todo

## 16:30–19:00
- [ ] Match flow: request → signed accept/decline links → intro email to both — Daniel — todo
- [ ] Test match flow end to end with a fake pair — Daniel — todo
- [ ] Outreach block 1: 15–20 personal messages to makers — Dylan — todo
- [ ] Stitch: art direction + 4 screens + DESIGN.md (cap 1.5 h) — Dylan — todo

## 19:00–21:00
- [ ] Matching v1 (filters + Gemini embeddings) — Daniel — todo
- [ ] Admin page (approve makers, see briefs) — Daniel — todo
- [ ] Maker onboarding, profiles, browse, brief form in `web/`; import makers from form — Dylan — todo

## 21:00–23:30
- [ ] Outreach block 2: demand (friends, WhatsApp, groups per rules, cafés/offices) — both — todo

## Sunday (see build plan §5)
- [ ] ClickHouse events + dashboard, follow-up emails, Vonage verify — Daniel
- [ ] Mauerpark / markets with QR codes; nudge open requests — Dylan
- [ ] Aikido scan, polish, stretch items — Daniel
- [ ] Numbers freeze 13:00; deck, demo video; submit by 13:45 — Dylan (Daniel: data slides)

## Modelling: maker ranking (offline, parallel track)
Source: [../../research/2026-11-28-bandit-maker-ranking.md](../../research/2026-11-28-bandit-maker-ranking.md)
- [x] Synthetic DGP shaped like the Supabase tables (`modelling/dgp/synth.py`) — Daniel — done
- [x] Pair features + hard filters in DuckDB SQL (`modelling/matching/features.py`) — Daniel — done
- [x] Policies: fit, greedy, LinUCB, LinTS + capacity price + propensities (`modelling/bandits/`) — Daniel — done
- [x] Off-policy evaluation: IPS / SNIPS / DR (`modelling/experiments/ope.py`) — Daniel — done
- [x] Notebook `modelling/notebooks/01_maker_ranking.ipynb` + figures for the pitch (marked simulated) — Daniel — done
- [x] ~~`ranker_log` columns on `requests`~~: not needed, `events.results_shown` carries policy, propensity, score, position and posterior_version — Daniel — done
- [x] LinTS decision layer live behind `/api/briefs/suggest` (`web/lib/server/ranker.ts`; Gemini fit score as prior, maker effect learned from answered requests) — Daniel — done
- [x] Link `results_shown` to the brief it led to (`brief_sent.properties.results_shown_id`) — Daniel — done
- [x] Ranker counts requests pending > 48 h as "no answer" (nothing sets `expired` yet) — Daniel — done
- [ ] Run `ope.py` on real logs Sunday morning — Daniel — todo
- [x] Ranker experiment: 50/50 by visitor hash (`gemini_only` vs `lints_v1`), slate of 3 — Daniel — done
- [ ] Tell Dylan: suggestion order now varies between calls by design; response shape unchanged — Daniel — todo

## Experimentation platform (plan: build-plan.md "a thin in-house experimentation platform")
- [x] 1. Registry: typed config `web/lib/shared/experiments.ts` (key, unit, variants + weights, metrics, guardrails, status, start, mSPRT τ) — Daniel — done
- [x] 2. Assignment: `getVariant(key, unitId)` = hash(salt + key + unitId), sticky, "stopped" returns control; move the ranker holdout onto it (same salt, so the same visitors keep their arm) — Daniel — done
- [x] 3. Exposure logging: `exposure` event when the variant is actually seen — Daniel — done
- [x] 4. Metrics: one parameterised SQL template (numerator / denominator event per unit in a window) — Daniel — done
- [x] 5. Readout page `/admin/experiments`: n and rate per arm, difference, mSPRT always-valid interval + status, guardrails, sample-ratio check — Daniel — done
- [ ] Experiment B (voice vs text) is registered as `draft`; to start: the brief form calls `getVariant("brief_mode", anonId)` + `logExposure`, then set status `running` and `startedAt` — Daniel + Dylan — todo
- [ ] After the ranker test: move to a 5% long-term holdout (change weights in the registry) — Daniel — todo
- [x] Pitch chart `research/img/msprt_peeking.png` (simulated A/A peeking; show next to the real readout, labelled separately) — Daniel — done

## Next (after the experimentation work)
- [ ] Experiments console: list, detail with chart over time, start/stop + weights (registry to a Supabase table). Plan: build-plan §11 — Daniel — todo
- [ ] Demo mode: per-viewer switch, example artists only in demo, no emails to examples. Plan: build-plan §12b — Daniel (server, seed) + Dylan (toggle, badge, banner) — todo
- [ ] Exclude `is_example` makers from live suggestions (needed before any seeding) — Daniel — todo

## Open decisions (Daniel + Dylan, next sync)
- [ ] Buyer accounts: email only vs login for both sides (see supabase/SCHEMA.md)
- [ ] Contact after match: email intro vs anonymous in-app messaging
- [ ] Business model: evaluate business/model.md ranking

## Backlog (ideas, not this weekend unless time)
- [ ] **Calendar** in Mecenas Studio: artist availability / commission slots, and bookable studio visits or calls after an intro (feeds M2 "next step agreed").
- [ ] Edit piece (price, category) in Studio, esp. after website import.
- [ ] Marketplace account menu (Dylan): My requests, Switch to artist studio (`/mode?to=studio`, only if they have a studio), Sign out (`POST /auth/signout`); FAQ link (`/faq`) in header or footer.
