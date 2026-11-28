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
- [ ] Synthetic DGP shaped like the Supabase tables (`modelling/dgp/synth.py`) — Daniel — doing
- [ ] Pair features + hard filters in DuckDB SQL (`modelling/matching/features.py`) — Daniel — doing
- [ ] Policies: fit, greedy, LinUCB, LinTS + capacity price + propensities (`modelling/bandits/`) — Daniel — doing
- [ ] Off-policy evaluation: IPS / SNIPS / DR (`modelling/experiments/ope.py`) — Daniel — doing
- [ ] Notebook `modelling/notebooks/01_maker_ranking.ipynb` + figures for the pitch (marked simulated) — Daniel — doing
- [ ] Later: `ranker_log` columns on `requests` (policy, propensity, score, position, posterior_version) — Daniel — todo
- [ ] Later: port LinTS scoring to `web/lib/server/matching.ts` (fit score from embeddings as prior) — Daniel — todo

## Open decisions (Daniel + Dylan, next sync)
- [ ] Buyer accounts: email only vs login for both sides (see supabase/SCHEMA.md)
- [ ] Contact after match: email intro vs anonymous in-app messaging
- [ ] Business model: evaluate business/model.md ranking
