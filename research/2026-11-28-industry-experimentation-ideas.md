# Industry experimentation ideas: what to use in the maker marketplace

Date: Sat 2026-11-28, ~23:55 Berlin · For: Daniel (dept 3 Marketplace Engine, dept 4 Data & Experimentation) · Source: `C:\dev\freecash-bbh\docs\research` (README, 37 notes, bandit pass, Netflix and PyData talk pages), read only.

> **Status (2026-11-29, Daniel):** #3 OPE done on the DGP (`modelling/experiments/ope.py`, notebook §5). #4 capacity price + relevance floor done (`web/lib/server/ranker.ts`); a minimum exposure floor for new makers is not built (Thompson already gives them their supply share in the sim). #5 done: the live ranker ignores pending requests and counts only accepted / declined / expired. #1: propensity logging is live (`events.results_shown`); 15% hash holdout on anon id (arm `fit_holdout`, plain fit order) is live too. Not logged yet: the full candidate pool per decision (only shown slots). #2 mSPRT and #6 LLM-judge calibration are open in `docs/tasks/TASKS.md`.

**Bottom line.** Live traffic by Sunday 14:00 will be tens of briefs, so nothing learns from real data this weekend. The best use of the research is an **experimentation layer that is honest at small n and correct at scale**: (1) always-valid A/B readouts so peeking can't fool us, (2) off-policy evaluation of rankers on the synthetic DGP using the propensities we already plan to log, (3) the logging and holdout discipline that makes both possible. The pricing, budget-pacing, uplift and delay-model work from Freecash does not transfer, because the marketplace has no prices, budgets or promos we set.

## Ranked recommendation

| # | Build | Why (source) | Live or synthetic | Effort |
|---|---|---|---|---|
| 1 | **Decision logging + hash holdout** | Every ranking decision row stores: `decision_id`, brief context snapshot, candidate pool, slate shown, slot, propensity per slot, `policy_version`. 10 to 20% of briefs get the plain fit-score ranking by hash on brief id, outside the bandit. Netflix (snapshot facts, one feature encoder for online and offline), GrowthBook (policy version), Spotify "separate stacks" (holdout assignment never adaptive), Hadad et al. 2021 (bandit data needs propensities). | Live, from the first deploy | 45 min |
| 2 | **Always-valid A/B readouts (mSPRT)** on the 1 to 2 live tests (voice vs text brief, headline by channel) | Fixes the peeking problem you asked about. Spotify 2023 compares GST vs always-valid; for a dashboard we look at constantly with unknown n, always-valid is the right choice. Optimizely/Eppo ship the same idea (Johari et al. 2017 mSPRT). | Live readout + synthetic proof | 1.5 to 2 h |
| 3 | **Off-policy evaluation of rankers on the DGP** (IPS, SNIPS, doubly robust, per slot) | "Evaluate a new ranker from logs before A/B-testing it" is the industry pattern (Conti, Spotify in-app messaging, Open Bandit Pipeline `obp`). Uses the propensities from #1 and the LinTS from the bandit write-up. Show the OPE estimate of LinUCB/greedy vs their true simulated value. | Synthetic | 2 to 3 h, after LinTS exists |
| 4 | **Keep: capacity price + exposure floor** in LinTS | Already in your bandit recommendation; the research backs it. Bid price = 0 until a maker's capacity binds (Talluri & van Ryzin 1998), so it's free when slack. Minimum exposure per maker (GrowthBook floor) is the cold-start/fairness story, and new makers who are never shown churn (Hsieh et al. 2019 reneging). | Both | already planned |
| 5 | **Pending accepts as censored, not as declines** | Maker accept arrives up to ~24 h later. Count a request as "pending" until it's answered or times out, and don't feed a 0 to the bandit early (Chapelle 2014; TS is robust to delayed batched feedback, Chapelle & Li 2011). A simple timeout rule is enough at our scale. | Live | 30 min |
| 6 | Optional: **LLM judge for match quality, calibrated** | Spotify 2026 "funnel, not a fork": Gemini rates brief-to-maker fit as an offline eval, then we check whether its scores agree with real accepts. Nice pitch line, but only if 1 to 3 are done. | Both | 2 h |

**Skip this weekend:** dynamic pricing and Lambert-W pricing rule (we don't set prices), budget pacing and bandits with knapsacks (no budgets; the capacity price in #4 is the only piece that carries over), uplift/DML (no treatment to target), encouragement/IV designs (needs volume), mixture-cure delay models (overkill vs a timeout), neural or top-k extreme bandits (60 makers, not millions), replay evaluation (keeps ~1/K of records, too few at our n; use IPS/DR instead).

## #2 in more detail: what to build and what it will show

**Quick simulation I ran (A/A tests, conversion 30%, peeking every 5 visitors per arm, 5,000 runs):**

| Visitors per arm | False positives, naive z-test with peeking | False positives, mSPRT | Power for +15 pp lift, naive | Power, mSPRT |
|---|---|---|---|---|
| 60 | **21%** | 0.1% | 56% (but with 21% false alarms) | 4% |
| 500 | **38%** | 1.7% | 100% | 98% |

So a nominal 5% test that we peek at becomes a 21 to 38% false-alarm machine. mSPRT stays under 5% however often we look, and at scale it loses little power. **At our n it will almost certainly say "inconclusive", and that is the honest answer.** The pitch is "our dashboard can't lie to us when we peek", not a significant result.

Build steps:
1. Function `msprt(successes_a, n_a, successes_b, n_b, tau)` returning an always-valid p-value and a confidence sequence for the difference. Normal-mixture mSPRT, about 30 lines of numpy (hand-rolled is fine; justify in a comment. Check `confseq` on PyPI first).
2. Pick τ from a plausible effect size (e.g. 10 pp), fixed in advance and written down.
3. Dashboard tile per experiment: arm counts, rates, always-valid interval, status "keep running / B better / A better". Same numbers from ClickHouse.
4. One pitch chart: the false-positive table above (labelled **simulated**), next to the live readout (labelled **real, n = …**).

## Pitch line

"Every suggestion we show is logged with its propensity and a holdout, so we can evaluate a new ranker off-policy before risking it on users, and our A/B readouts use always-valid inference, so peeking at the dashboard can't create fake wins. At this weekend's traffic both say 'not enough data yet', which is the correct answer. The same layer works unchanged at 10,000 briefs."

Keep simulated and real numbers on separate, labelled charts.

## References (all in `freecash-bbh/docs/research/notes/`)
Spotify 2023 sequential testing; Spotify 2026 separate stacks; Spotify 2023 in-app messaging (holdout + OPE); Spotify 2026 LLM evals funnel; GrowthBook contextual bandits; Netflix MAB framework talk (own page); Hadad et al. 2021; Conti (OPE); Saito et al. 2021 (`obp`); Talluri & van Ryzin 1998; Hsieh et al. 2019; Chapelle 2014; Chapelle & Li 2011. External: Johari, Pekelis, Walsh 2017, "Peeking at A/B tests" (KDD), the mSPRT behind Optimizely's stats engine (verify before citing).
