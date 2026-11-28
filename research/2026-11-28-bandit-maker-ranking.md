# Ranking makers for a brief as a contextual bandit

_2026-11-28 · Daniel (owner) · status: problem definition + toy simulation + industry framing, no product code yet_

**TL;DR.** For each buyer brief we choose 3 makers to show. That is a **contextual combinatorial bandit with capacity constraints and delayed feedback**. The arms are makers, the context is the brief, and the reward is "the maker accepts the request" (an M1 match). On our synthetic DGP, learned contextual policies (greedy, LinUCB, contextual Thompson) beat our fit-score MVP by about 11% in accepts when makers have spare capacity. When capacity is tight, they lose to the fit score unless the ranker prices capacity. The plain Black Friday Thompson sampler (one Beta per maker, no context) is close to random. **Recommendation:** run contextual Thompson sampling (LinTS) with the fit score as the prior mean and a shadow price on used capacity, and log a propensity for every slot. The reason to prefer it over LinUCB is not regret, where LinUCB is slightly ahead in this DGP. The reasons are that Thompson randomises (so we can evaluate rankers off-policy), it handles batched and delayed feedback well, and it gives new makers exposure in a principled way.

---

## 1. Problem definition

### Business question
A buyer submits a brief ("a ceramic lamp for my living room, earthy, €300–800, by mid-December"). We show 3 makers. The buyer sends requests (1 to 3), and each maker accepts or declines within about 24–48 h. **Which 3 makers should we show for this brief so that, over the season, we create as many good matches as possible, without starving new makers or swamping popular ones?**

### Formal setup
For each brief $t = 1, \dots, T$:

| Element | In our marketplace | Schema source |
|---|---|---|
| Context $x_t$ | Brief: category, uses, budget band, deadline, style words, text/image embedding | `briefs` |
| Eligible arms $\mathcal{A}_t$ | Makers who pass hard filters: category, takes commissions, budget overlap, lead time ≤ deadline, ships/district, **not at capacity**, `status = live` | `makers`, `maker_categories` |
| Pair features $\phi(x_t, a)$ | Embedding fit (Gemini cosine), budget fit, lead-time slack, current load / monthly capacity, maker age (cold start), verified | computed |
| Action $S_t$ | Ordered slate of $K = 3$ makers, $S_t \subset \mathcal{A}_t$ | `requests.source = suggestion` |
| Reward $r_{t,a}$ | 1 if maker $a$ accepts within 48 h (M1). Extensions: weight by M2/M3, or use $r =$ click × accept | `requests.status`, `matches.level` |
| Feedback | Semi-bandit (we see a reward for each shown and requested maker), **delayed** about 1 day, censored if the buyer doesn't request | `events` |
| Constraint | $\sum_t \mathbb{1}[\text{a accepts at } t] \le \text{cap}_a$ per month | `makers.monthly_capacity` |

Model of acceptance (what the bandit learns):

$$P(r_{t,a}=1 \mid x_t) = g\big(\beta^\top \phi(x_t,a) + u_a\big)$$

$\beta$ is **shared** across makers (how much fit, budget and load matter), and $u_a$ is a **maker effect** (responsiveness, how much they want commissions). In panel terms this is a random-effects model, and the bandit is online estimation of it plus a rule for which data to collect next.

Objective: maximise $\mathbb{E}\big[\sum_t \sum_{a \in S_t} r_{t,a}\big]$ subject to capacity, or equivalently minimise regret against an oracle that knows $P$. With capacity, the right oracle solves an allocation problem (an LP over briefs × makers), not a per-brief argmax. See §5.

Secondary metrics, which we report next to accepts: **exposure Gini** across makers, **new-maker share** of slots, and **fit of accepted matches** (a proxy for M2/M3 quality).

### Why a bandit and not an A/B test or a supervised ranker?
- An A/B test compares 2 fixed policies. We need to choose among about 60 makers × every brief, and each choice changes what we learn next. That is exactly the explore/exploit trade-off.
- A supervised ranker trained on logged data inherits the **selection bias of whoever ranked before**. Makers never shown have no labels (the classic missing-data / feedback-loop problem). A bandit controls the assignment mechanism, so the propensities are known by design, and that enables unbiased off-policy evaluation later.

---

## 2. What are the arms? (illustration)

**The arms are makers.** Not "maker A vs maker B" once for the whole site, as in Black Friday, but **makers given this particular brief**. The same maker is a great arm for brief 1 and a terrible arm for brief 2.

```mermaid
flowchart LR
    B["Buyer brief x_t<br/>ceramic lamp, earthy,<br/>€300-800, by 15 Dec"] --> F{"Hard filters<br/>category, budget,<br/>lead time, capacity"}
    subgraph POOL["All makers (60)"]
      M1[Ceramicist A<br/>fit .82 · load 2/6]
      M2[Ceramicist B<br/>fit .74 · NEW]
      M3[Ceramicist C<br/>fit .61 · load 5/6]
      M4[Woodworker D]
      M5[Painter E]
      M6[...]
    end
    POOL --> F
    F -->|eligible arms A_t| E["Score each arm<br/>Thompson draw of<br/>P(accept | x_t, maker)<br/>minus capacity price"]
    E --> S["Slate S_t = top 3<br/>log propensities"]
    S --> R["Buyer requests →<br/>maker accepts? r ∈ {0,1}<br/>(arrives ~1 day later)"]
    R -->|update posterior| E
```

The same thing in one picture, Black Friday vs us:

```
 BLACK FRIDAY (multi-armed bandit)            FIND A MAKER (contextual bandit)
 ─────────────────────────────────           ─────────────────────────────────────────────
 every visitor is the same                    every brief is different (context x_t)

   visitor ──►  [ Promo A ]  [ Promo B ]       brief ──► filter ──► eligible makers
                  8% ?         10% ?                                (arms, ~10-20)
                pick 1 arm                     ┌────────┬────────┬────────┬────────┐
                                               │ Maker A│ Maker B│ Maker C│ Maker D│ ...
 reward: buys (0/1), right away                │ p≈.45  │ p≈.30? │ p≈.20  │ full   │
 2 arms, fixed, unlimited supply               │ ±.05   │ ±.25   │ ±.08   │  ✗     │
                                               └────────┴────────┴────────┴────────┘
                                               pick a SLATE of 3 arms (A, B, C)
                                               reward: each maker accepts (0/1), ~1 day later
                                               arms join/leave, each has limited capacity
                                               p depends on the brief: p(x_t, maker)
```

Maker B is the interesting arm. B is new, so the estimate is wide (±.25). Greedy would never show B. Thompson sampling sometimes draws a high value for B and shows them, and that is how a cold-start maker gets their first requests.

---

## 3. The Black Friday case, translated

[Sichao Jiang's write-up](https://sichaoj.github.io/writeups/black-friday-multi-armed-bandits.html) and [notebook](https://github.com/sichaoj/Stats_ML_AI/blob/main/MultiArmedBandit.ipynb): 2 promo messages (A "$10 off $30", B "30% off"), reward = purchase, 20,000 visitors, true CVR A = 8%, B = 10%, with a misleading head start (100 visitors each, A 8 vs B 7 conversions). Single seed. Results: greedy locks onto A (1,582 conversions, 100% traffic to A). ε-greedy (ε = .1) gets 1,715. UCB (c = 3) gets 1,821. Thompson gets 1,935 and Bayesian UCB 1,955, both sending about 98% of traffic to B. Oracle is 2,000. The point: a short, high-stakes campaign can't afford a 50/50 test, so shift traffic as evidence arrives.

| | Black Friday | Find a maker | Consequence for the method |
|---|---|---|---|
| Unit | Visitor | Brief | Far fewer: about 50–200 real briefs this weekend vs 20,000 visitors. **Real traffic is too small to learn from; we run it on the DGP** |
| Arms | 2 promos, fixed | 10–20 eligible makers per brief, out of a pool that grows | Need to **share strength** across arms (shared $\beta$) or we never learn |
| Context | None (author lists it as an extension) | The brief **is** the context; best arm differs per brief | Non-contextual MAB fails here (see sim: 1.55 vs 2.00) |
| Action | 1 arm | Slate of 3 | Combinatorial / semi-bandit; rank by sampled score, take top 3 |
| Reward | Purchase, immediate | Accept, about 1 day later; downstream M2/M3 days later | Delayed, batched updates; Thompson is robust to this |
| Supply | Unlimited | Each maker has monthly capacity | Showing a popular maker has an **opportunity cost**; need a capacity price |
| Arms over time | Fixed | New makers join (cold start) | Exploration also has a **supply-side** value: unexposed makers churn |
| Fairness | Irrelevant | Two-sided: makers need exposure | Track exposure Gini and new-maker share |
| Head start | "Sub-optimal prior" from 100 visitors | Our prior is the Gemini fit score | Use fit as the **prior mean**, so the bandit starts at our MVP and only learns deviations |

---

## 4. The approaches, and Thompson sampling in plain words

| Policy | How it picks | Explores? | Uses context? | Propensities for OPE |
|---|---|---|---|---|
| **Random** | Uniform over eligible makers | Always | No | Yes, trivial (the ideal logging policy, but costly) |
| **Fit score (our MVP)** | Top 3 by embedding similarity | No | Yes, fixed rule, no learning | Deterministic, so no |
| **Greedy** | Learn $\hat P$; show top 3 by estimate | No | Yes | No |
| **ε-greedy** | Greedy, but with prob. ε a random slate | Blind (explores bad makers as much as promising ones) | Yes | Yes |
| **UCB / LinUCB** | Top 3 by estimate **+ bonus for uncertainty** ("optimism in the face of uncertainty") | Directed, deterministic | LinUCB: yes | **No**: deterministic, so IPS has no overlap unless you mix in noise |
| **Thompson (Beta per maker)** | The Black Friday method: one acceptance rate per maker | Directed, randomised | **No** | Yes |
| **Contextual Thompson (LinTS)** | Draw $\tilde\beta, \tilde u$ from the posterior, score every eligible maker with the draw, take top 3 | Directed, randomised | Yes | **Yes** (Monte Carlo) |

### Thompson sampling, simply
Imagine each maker has a **bag of marbles**. Each marble has a possible acceptance rate written on it. A new maker's bag holds marbles from 5% to 70% because we know little. A maker with 40 past requests has a bag where almost every marble says 30–35%. For every brief, **draw one marble from each eligible maker's bag and show the three highest numbers.** When the maker answers, update their bag: an accept adds high marbles, a decline adds low ones.

That's it. Two things fall out:
- **Exploration is automatic and proportional to doubt.** The new maker's wide bag sometimes produces a high draw, so they get shown sometimes, not never (greedy) and not blindly (ε-greedy).
- **Each maker is shown with exactly the probability that they are among the best**, given what we know ("probability matching"). As the bags narrow, it converges to the right makers.

For an economist: it is posterior sampling. You act as if a single draw from your posterior were the truth, and you re-solve every round. Bayesian decision-making with a randomised rule, where the randomisation is the exploration. It needs only a posterior you can sample from (Beta-Bernoulli in Black Friday, Gaussian/Laplace for a linear/logistic model in LinTS).

### UCB, by contrast
UCB takes each bag's **optimistic** marble (say the 95th percentile) instead of a random one. It is deterministic: same data, same slate. That is fine with instant feedback. With 1-day delays, every brief that arrives before the next update sees the identical slate, and UCB **over-commits in batches**. It also leaves no randomisation to do inverse-propensity weighting on later.

---

## 5. Simulation (synthetic DGP)

Code: [`modelling/bandits/sim_maker_ranking.py`](../modelling/bandits/sim_maker_ranking.py) (numpy, about 2 min). **Everything below is simulated. Never put it next to real numbers in the pitch.**

DGP: 60 makers in 4 categories (40 at start, 20 join at brief 1,000), latent 6-d style vectors, unobserved responsiveness $u_a \sim N(0, .9^2)$ on the logit scale. 3,000 briefs with latent taste and budget. Observed fit = cos(taste, style) + noise (our Gemini stand-in). True $P(\text{accept}) = \text{logistic}(-1.2 + 2.5\cos + .8\,\text{budget ok} + u_a)$. The buyer requests all 3 shown. Full makers are filtered out, and loads reset every 300 briefs (a "month"). Learning policies use a Bayesian linear model on [fit, budget ok, maker one-hot], with prior mean = "fit matters". Feedback arrives in batches of 50 briefs (about a day). 20 seeds.

![results](img/bandit_results.png)

**Scenario A: ample capacity (30–40 accepts/month per maker)**

| Policy | Accepts / brief | Fit of accepted matches | Regret, first 300 | Regret, 3,000 | Exposure Gini | New-maker share* |
|---|---|---|---|---|---|---|
| Random | 1.13 | .20 | 253 | 2,953 | .19 | .34 |
| Fit score (MVP) | 1.78 | **.57** | 84 | 1,008 | .20 | .34 |
| Greedy | 1.99 | .39 | **48** | 309 | **.53** | **.26** |
| Thompson, Beta per maker | 1.55 | .16 | 184 | 1,523 | .60 | .36 |
| LinUCB | **2.00** | .43 | 57 | **280** | .41 | .39 |
| LinTS | 1.96 | .40 | 98 | 377 | .46 | .32 |
| LinTS + capacity price | 1.88 | .46 | 119 | 731 | .27 | .35 |

**Scenario B: tight capacity (4–10 accepts/month per maker)**

| Policy | Accepts / brief | Fit of accepted matches | Regret, 3,000 | Gini |
|---|---|---|---|---|
| Random | .96 | .21 | 2,299 | .23 |
| Fit score (MVP) | **1.19** | **.51** | 586 | .28 |
| Greedy | 1.17 | .39 | 169 | .27 |
| Thompson, Beta per maker | 1.01 | .20 | 1,113 | .26 |
| LinUCB | 1.16 | .38 | 183 | .25 |
| LinTS | 1.16 | .38 | 266 | .26 |
| LinTS + capacity price | 1.18 | .44 | 885 | .28 |

_*New makers are 20 of 60 = .33 of supply after they join. SEs on accepts/brief ≈ .01–.02._

### What the simulation says
1. **Context is everything.** The Black Friday method (one Beta per maker) learns who is responsive *on average* and ignores fit. It does barely better than random (1.55 vs 1.13). This is the main lesson of the translation: in a matching market the best arm depends on the brief.
2. **Learning beats the fixed fit score when supply is slack** (+11% accepts, A). The fit score ignores responsiveness $u_a$, which only data can reveal.
3. **Exploration buys little here, and that's an honest result.** Greedy ≈ LinUCB > LinTS by about 1–2%. Brief contexts are diverse and the prior points the right way, so greedy explores "for free" through context variation (Bastani, Bayati & Khosravi 2021). Thompson pays a small price in short-run regret.
4. **But greedy concentrates exposure** (Gini .53, new makers get .26 vs .33 of their fair share). That is the cold-start / supply-churn problem the build plan worried about. LinUCB and LinTS don't starve newcomers.
5. **With tight capacity, per-brief regret is the wrong yardstick.** Learned policies have 3× lower myopic regret than the fit score yet produce *fewer* accepts. They spend responsive makers' scarce slots on briefs those makers fit only moderately, and the fit of accepted matches drops from .51 to .38, which is bad for M2/M3. This is the bandits-with-knapsacks / bid-price problem from revenue management: each slot has a shadow price. A crude linear price on load/capacity recovers most of it (1.18, fit .44). In A, the same price costs accepts (1.88 vs 1.96) but halves the Gini. The price should come from the dual of the allocation LP and depend on how binding capacity actually is, not be a constant.

---

## 6. Recommendation

**Use contextual Thompson sampling with a fit prior and a capacity price, and log propensities.**

$$\text{score}_{t,a} = \underbrace{\tilde\beta^\top\phi(x_t,a) + \tilde u_a}_{\text{one posterior draw}} \;-\; \lambda\,\frac{\text{load}_a}{\text{cap}_a}, \qquad S_t = \text{top-3 score}$$

- **Prior:** $\beta$ centred so the score starts at the Gemini fit ranking. $u_a \sim N(0, \sigma_u^2)$, so new makers start at the population mean with wide uncertainty. Day 1 behaviour ≈ our MVP plus a little noise.
- **Why Thompson rather than LinUCB, given LinUCB edges it in the sim:** (a) it **randomises, so every slot has a known propensity** $\pi(a \in S_t \mid x_t)$. We estimate that by re-drawing the posterior about 200 times and counting, then store it on the request. That lets us evaluate any future ranker off-policy with IPS / doubly-robust estimators, which a deterministic UCB doesn't allow without adding noise. (b) It degrades gracefully with **batched, delayed** accepts. (c) Priors and business rules (relevance floor, "at most 1 promoted in top 3") plug in naturally. (d) The cost is about 1–2% of accepts in this DGP.
- **Capacity:** start with a linear price $\lambda$ on load/capacity, tuned on the DGP. Next step: $\lambda_a$ = dual value from a nightly LP over the forecast briefs.
- **Reward:** M1 accept now. Add M2/M3 as a weighted reward once those events exist, so the ranker stops trading fit for responsiveness.
- **Guardrails:** relevance floor (never show a maker with fit below a threshold, however lucky the draw), and a minimum exposure for makers in their first 2 weeks.

**What to say in the pitch:** "Every ranking decision is a Thompson draw, logged with its propensity. On a simulated market, contextual ranking beats pure similarity by about 11% in matches when makers have room, and pricing capacity keeps that from coming at the expense of fit when they don't. Our real traffic this weekend is too small to learn from, and we say so. The logging means we can evaluate new rankers from day one."

### Build steps (when we get there, not now)
1. `ranker_log` table or columns on `requests`: `policy`, `propensity`, `score`, `slate_position`, `posterior_version`.
2. Server: fit score (already in the MVP) → posterior draw → capacity price → top 3. Posterior = Bayesian linear model refit nightly from `requests` (tiny data, so closed form).
3. Sim → dashboard: the figure above with a "simulated" label.

---

## 7. Is this industry practice? Bandits vs "just a recommender system"

**Short answer: industry runs a recommender system with a bandit layer on top, not one instead of the other.** What §6 proposes is that combination at a small scale: a model that predicts P(accept | brief, maker), plus posterior sampling to decide what to show.

### The standard stack

```
                 ┌──────────────────────── RECOMMENDER SYSTEM ────────────────────────┐
 brief / user ──►│ 1. Retrieval        2. Ranking (supervised)        3. Decision layer │──► slate
                 │ embeddings /        GBDT or neural net predicts     re-rank, explore, │
                 │ two-tower model,    P(click / book / accept)        business rules,   │
                 │ ~100s candidates    from logged interactions        log propensities  │
                 └───────────────────────────────────────────────────────────▲──────────┘
                                                                             │
                                              bandits live HERE (step 3), not instead of 1-2
```

| Layer | What it is | Industry examples | Ours this weekend |
|---|---|---|---|
| Retrieval | Pull a few hundred plausible candidates, usually by embedding similarity | Two-tower models (YouTube, Pinterest), approximate nearest neighbours | Hard filters + Gemini embedding similarity |
| Ranking | Supervised model of the outcome, trained on logged data | Airbnb search ranking (GBDT, then neural nets; learning to rank), most e-commerce search | **Can't train one yet:** about 50 briefs. The fit score is our content-based ranker |
| Decision / exploration | Which items to actually show, with what randomness, under which constraints | Yahoo! news front page (LinUCB), Netflix artwork personalisation (contextual bandit), Spotify home shelves (bandits), cold-start boosts for new sellers or listings in marketplaces | LinTS draw + capacity price + relevance floor, with propensities logged |

### Why the bandit layer exists at all
A purely supervised ranker learns only from what it already showed. Items it never ranked high never get labels, so it keeps confirming its own past choices: popular makers stay popular and new makers stay invisible. This is the feedback loop / selection-bias problem an econometrician would recognise as non-random treatment assignment. The bandit layer fixes it in two ways:
1. **It explores on purpose,** in proportion to uncertainty, so the logged data covers the makers and contexts the ranker is unsure about.
2. **It makes the assignment mechanism known.** Every slot has a propensity, so a new ranker can be evaluated offline with IPS or doubly robust estimators before any A/B test.

### Two-sided marketplaces: reciprocal recommendation
In a two-sided market both sides have to say yes. The literature calls this **reciprocal recommendation** (LinkedIn recruiter and InMail response, job boards, dating apps). You model both "will the buyer request this maker?" and "will the maker accept?", and you respect the supply side's capacity. That is why our reward is the maker's **accept**, not a buyer click, and why capacity enters the score. Airbnb has the same problem with host acceptance in search ranking.

### Which recommender fits our data stage

| Approach | Needs | Fit for us |
|---|---|---|
| Popularity ranking | Some interaction counts | Bad: amplifies early winners, kills cold start |
| Collaborative filtering (matrix factorisation) | Many repeat interactions per buyer and maker | No: briefs are one-off and we'll have tens, not thousands |
| Content-based (embeddings) | Item and query text or images | **Yes, now.** That is the Gemini fit score |
| Supervised ranker (GBDT/NN on logs) | Hundreds to thousands of labelled requests | Later: train it on the logs the bandit collects |
| Contextual bandit on top | A model with uncertainty + logging | **Yes, cheap:** the small LinTS in §6 |

### How to say it in the pitch
"Our matching is a recommender: Gemini embeddings retrieve and rank makers by fit. On top sits an exploration layer, a Thompson sampler that gives new makers fair exposure, respects each maker's capacity and logs a propensity for every suggestion. That is how large platforms do it, sized for day one, and it means every match we make is also training data for the next ranker."

Avoid "we built a bandit" as the headline. It oversells what a weekend's traffic can learn and undersells that the system is a standard, well-designed recommender.

---

## 8. Offline model on schema-shaped data (2026-11-28, evening)

Notebook: [`modelling/notebooks/01_maker_ranking.ipynb`](../modelling/notebooks/01_maker_ranking.ipynb). **Simulated.** The synthetic world now uses our **production tables** (`makers`, `briefs`, `maker_categories`, then `requests`, `matches` and `events.results_shown` with propensities), so the feature SQL and the evaluation run unchanged on a real export. 90 makers (25 join on day 20), 3,000 briefs over 60 days, feedback once a day, 5 seeds.

| | Ample capacity | Tight capacity |
|---|---|---|
| Fit score (MVP), accepts/brief | 0.96 | 0.58 |
| Learned (greedy / LinUCB / LinTS), paired lift vs fit | **+7 to +8%** | ±1–2% (noise) |
| LinTS + capacity price + floor + 5% explore (recommended), lift vs fit | +6% | −1% (noise) |
| Thompson, Beta per maker (Black Friday), lift vs fit | −2% | −4% |

![race](img/ranker_race.png)

- **What it learns:** estimated maker responsiveness correlates 0.95 with the hidden truth after 60 days, including for the makers who joined on day 20. Load enters with a clear negative weight.
- **Off-policy evaluation works on our logs.** From the logged tables alone, the doubly robust estimates rank 4 rankers we never ran in the right order, within about 3–4% of the truth. With logs from the deterministic fit score, 35% of the slots a learned ranker would show have propensity 0, so it can't be evaluated at all. That is the concrete reason to log Thompson propensities plus 5% uniform.

![ope](img/ranker_ope.png)

- **Capacity price:** with ample capacity, λ ≈ 0.1–0.2 is free in accepts and lowers the exposure Gini (0.36 → 0.32). With tight capacity it is flat within noise. Shipped default: λ = 0.15.
- **Changed vs §5:** the learned-vs-fit gap is smaller here (+7% vs +11%) and capacity pricing no longer rescues the tight case. The new DGP has more makers per brief and a load effect inside the acceptance truth. The ordering (contextual > fit > Beta-TS) holds.
- **Server-ready artefact:** `posterior_snapshot.json` (β mean/cov plus each maker's u mean/sd) is what a TypeScript port would load: draw, score, take the top 3, and log the propensity.

## Caveats
- The DGP is invented; the parameters (logit slope 2.5, responsiveness sd .9) drive the results. The ranking of policies is the robust part, not the percentages.
- The learned model is a linear probability model with maker dummies. Fine for a sim; use a logistic / Laplace-approximated posterior if this goes live.
- The buyer's choice among the 3 (position bias, requesting 1 vs 3) is not modelled; the buyer requests all 3.
- The capacity price is a constant heuristic, not the optimal dual.

## References
- S. Jiang, *Why wait for a winner? Optimizing Black Friday sales with Multi-Armed Bandits* (write-up + notebook, linked above).
- Li, Chu, Langford, Schapire (2010), *A contextual-bandit approach to personalized news article recommendation* (LinUCB, Yahoo!).
- Chapelle & Li (2011), *An empirical evaluation of Thompson sampling* (robustness to delay).
- Agrawal & Goyal (2013), *Thompson sampling for contextual bandits with linear payoffs*.
- Russo, Van Roy et al. (2018), *A tutorial on Thompson sampling*.
- Bastani, Bayati & Khosravi (2021), *Mostly exploration-free algorithms for contextual bandits* (why greedy can work).
- Badanidiyuru, Kleinberg & Slivkins (2013/2018), *Bandits with knapsacks* (capacity).
- Scott (2010), *A modern Bayesian look at the multi-armed bandit*; Dudík, Langford & Li (2011), *Doubly robust policy evaluation and learning*.
