"""Builds 01_maker_ranking.ipynb from the cells below (keeps the notebook diff-able as code).
Run from the repo root:  python modelling/notebooks/build_01.py && jupyter nbconvert --execute --to notebook --inplace modelling/notebooks/01_maker_ranking.ipynb
"""
import nbformat as nbf
from pathlib import Path

cells = []
md = lambda s: cells.append(nbf.v4.new_markdown_cell(s.strip()))
code = lambda s: cells.append(nbf.v4.new_code_cell(s.strip()))

md(r"""
# Ranking makers for a brief: offline model

> **SIMULATED DATA.** Everything in this notebook comes from a synthetic marketplace (`modelling/dgp/synth.py`). Never put these numbers next to real ones.

**Question.** A buyer submits a brief. We show 3 makers; the buyer requests them; each maker accepts or declines (an accept is an **M1 match**). Which 3 makers should we show, so that over the season we create as many good matches as possible, without starving new makers or swamping popular ones?

**Framing** (full write-up: [`research/2026-11-28-bandit-maker-ranking.md`](../../research/2026-11-28-bandit-maker-ranking.md)): a recommender with a bandit layer on top.

| Layer | Here |
|---|---|
| Retrieval | Hard filters in SQL (category, budget, lead time, capacity) + embedding fit |
| Ranking | Bayesian linear model of P(accept), shared weights + a per-maker effect |
| Decision | Thompson draw − capacity price, relevance floor, 5% uniform; **propensity logged per slot** |

What this notebook shows:
1. The synthetic warehouse uses the **production table and column names**, so the feature SQL and the evaluation run unchanged on a real export.
2. A policy race: fit score (our MVP) vs learned rankers.
3. Inside the model: what it learns about makers, and how new makers get exposure.
4. **Off-policy evaluation:** from the logs alone we can estimate how *another* ranker would have done, with no A/B test. This only works because the logging policy randomises.
5. The capacity price trade-off, and the posterior snapshot a server would load.
""")

code(r"""
import sys, json, copy, warnings
from pathlib import Path
ROOT = Path.cwd()
while not (ROOT / "modelling").exists():
    ROOT = ROOT.parent
sys.path.insert(0, str(ROOT))
warnings.filterwarnings("ignore")
# Some Anaconda installs ship numexpr/bottleneck built for NumPy 1.x; pandas only uses them optionally.
# Mark them unavailable so pandas skips them instead of printing a long warning.
for _m in ("numexpr", "bottleneck"):
    try:
        __import__(_m)
    except Exception:
        sys.modules[_m] = None

import numpy as np, pandas as pd, matplotlib.pyplot as plt
from modelling.dgp.synth import make_world, Config, true_p_accept, TRUE_COEF
from modelling.matching.features import connect, candidate_pairs, CANDIDATES_SQL
from modelling.bandits.policies import make_policy, POLICY_LABELS, FitPolicy, RandomPolicy, LinearPolicy, save_snapshot
from modelling.bandits.simulate import build, run, race, summarise, SCENARIOS
from modelling.experiments.ope import logged_slots, logged_candidates, target_probs, fit_reward_model, evaluate

IMG = ROOT / "research" / "img"; IMG.mkdir(exist_ok=True)
DATA = ROOT / "modelling" / "data"; (DATA / "synthetic").mkdir(parents=True, exist_ok=True)
pd.set_option("display.width", 160); pd.set_option("display.max_columns", 20)

# Chart style: recessive axes, one highlight colour per job. Blue = recommended policy, orange = MVP, grey = the rest.
BLUE, ORANGE, AQUA, YELLOW, GREY, INK, INK2 = "#257de0", "#f47230", "#00b894", "#f2a600", "#b5b5b5", "#191919", "#666666"
plt.rcParams.update({"figure.dpi": 120, "axes.spines.top": False, "axes.spines.right": False, "axes.edgecolor": "#cccccc",
                     "axes.labelcolor": INK2, "xtick.color": INK2, "ytick.color": INK2, "axes.titlesize": 11,
                     "axes.titleweight": "bold", "axes.titlelocation": "left", "font.size": 9, "lines.linewidth": 2,
                     "axes.grid": True, "grid.color": "#eeeeee", "grid.linewidth": 0.8})
POLICY_COLOR = dict(fit=ORANGE, lints_prod=BLUE)
def pcolor(p): return POLICY_COLOR.get(p, GREY)
def simulated(fig): fig.text(0.995, 0.005, "SIMULATED DATA", ha="right", va="bottom", fontsize=7, color=INK2)
""")

md(r"""
## 1. The synthetic warehouse

`make_world` creates `categories`, `makers`, `maker_categories` and `briefs` with the columns in [`supabase/SCHEMA.md`](../../supabase/SCHEMA.md). The simulator later writes `requests`, `matches` and `events`, as the product does. Hidden truth (true taste and style, maker responsiveness) lives apart in `world.truth` and is used only to draw accepts and to grade estimates.

Acceptance truth (logit scale): `-1.2 + 2.5·cos(taste, style) + 0.8·budget_ok + 0.4·slack − 1.0·load_ratio + u_maker`, with `u ~ N(0, 0.9²)`. The **observed** fit is the cosine of *noisy* embeddings, our stand-in for Gemini similarity. 90 makers; 65 are live from day 0 and 25 join on day 20 (cold start). 3,000 briefs over 60 days (Nov–Dec), 50 a day.
""")

code(r"""
world = make_world(Config(), seed=0)
for name, df in world.tables.items():
    print(f"{name:17s} {df.shape[0]:5d} rows  ·  {', '.join(df.columns)}")
world.tables["makers"].drop(columns=["embedding", "user_id"]).head(4)
""")

code(r"""
# Check: every generated column exists in the production schema contract (SCHEMA.md).
schema = (ROOT / "supabase" / "SCHEMA.md").read_text(encoding="utf-8")
missing = {t: [c for c in df.columns if f"`{c}`" not in schema and c not in ("id", "created_at")]
           for t, df in world.tables.items()}
print("columns not named in SCHEMA.md:", {t: c for t, c in missing.items() if c} or "none")
world.tables["briefs"][["created_at", "category_ids", "budget_band", "deadline", "style_words", "description", "input_mode"]].head(3)
""")

md(r"""
## 2. Features: one SQL query over the tables

Hard filters (live, takes commissions, maker existed, can afford, can deliver by the deadline, category match), then pair features φ(brief, maker). The only dynamic feature, `load_ratio` (accepts this month / `monthly_capacity`), comes from `requests`; the simulator tracks it in memory, and §5 rebuilds it from the logged table with SQL.
""")

code(r"""
print(CANDIDATES_SQL)
con = connect(world.tables)
cand = candidate_pairs(con)
sizes = cand.groupby("brief_id").size()
print(f"{len(cand):,} eligible (brief, maker) pairs · {sizes.size:,} of {len(world.tables['briefs']):,} briefs have ≥1 maker · "
      f"median {sizes.median():.0f} eligible makers per brief")
cand[["fit", "budget_ok", "slack_t", "verified", "is_new"]].describe().round(2)
""")

md(r"""
## 3. Policy race

Seven policies, each on the same 5 synthetic worlds, in two capacity scenarios: **ample** (30–45 accepts per maker per month) and **tight** (5–12). Feedback reaches the model once a day.

- **Random**, **Fit score (MVP)**: no learning.
- **Thompson, Beta per maker**: the Black Friday method, with no context.
- **Greedy**, **LinUCB**, **LinTS**: the shared Bayesian linear model, used greedily, optimistically, or by posterior sampling.
- **LinTS + capacity price + floor + 5% explore**: the recommended production setting.
""")

code(r"""
df_race, daily = race(seeds=range(5), verbose=False)
summary = summarise(df_race)
summary.rename(index=POLICY_LABELS, level=1)
""")

code(r"""
order = ["random", "fit", "beta_ts", "greedy", "linucb", "lints", "lints_prod"]
fig, axes = plt.subplots(1, 3, figsize=(14, 4.2))
for ax, sc in zip(axes[:2], ["ample", "tight"]):
    d = df_race[df_race.scenario == sc].groupby("policy").accepts_per_brief.agg(["mean", "std", "count"]).reindex(order)
    y = np.arange(len(order))[::-1]
    ax.barh(y, d["mean"], color=[pcolor(p) for p in order], height=0.62)
    ax.errorbar(d["mean"], y, xerr=d["std"] / np.sqrt(d["count"]), fmt="none", ecolor=INK2, lw=1, capsize=2)
    for yi, v in zip(y, d["mean"]):
        ax.text(v + 0.015, yi, f"{v:.2f}", va="center", fontsize=8, color=INK)
    ax.set_yticks(y, [POLICY_LABELS[p] for p in order]); ax.grid(axis="y", visible=False)
    ax.set_xlim(0, d["mean"].max() * 1.18); ax.set_xlabel("Accepted requests (M1 matches) per brief")
    ax.set_title(f"{sc.capitalize()} capacity: accepts per brief")
axes[1].set_yticklabels([])
# exploration vs match fit (ample)
d = df_race[df_race.scenario == "ample"].groupby("policy")[["accepts_per_brief", "match_fit"]].mean()
ax = axes[2]
for p, r in d.iterrows():
    ax.scatter(r.match_fit, r.accepts_per_brief, s=60, color=pcolor(p), edgecolor="white", linewidth=2, zorder=3)
    ax.annotate(POLICY_LABELS[p].split(" (")[0].replace("Contextual Thompson", "LinTS"), (r.match_fit, r.accepts_per_brief),
                xytext=(6, -11 if p == "greedy" else -3), textcoords="offset points", fontsize=7.5, color=INK)
ax.set_xlabel("True taste fit of accepted matches (quality proxy for M2/M3)"); ax.set_ylabel("Accepts per brief")
ax.set_title("Ample: volume vs quality of matches")
fig.tight_layout(); simulated(fig); fig.savefig(IMG / "ranker_race.png", bbox_inches="tight")
""")

code(r"""
# Paired comparison: same world and seed, policy minus the fit score (removes world-to-world noise).
piv = df_race.pivot_table(index=["scenario", "seed"], columns="policy", values="accepts_per_brief")
lift = piv.sub(piv["fit"], axis=0).div(piv["fit"], axis=0).drop(columns="fit")
out = lift.groupby("scenario").agg(["mean", "sem"]).T.unstack().round(3)
out.index = out.index.map(POLICY_LABELS); out
""")

md(r"""
**Reading the race (simulated):**
- With slack capacity, **learned rankers beat the fit score by about 6–8% in accepts** (paired table above, SE about 1 point): the fit score ignores how responsive each maker is, and only data reveals that. The Black Friday method (one Beta per maker, no context) does *worse* than the plain fit score: in a matching market the best arm depends on the brief.
- **Greedy ≈ LinUCB ≈ LinTS** on accepts. Briefs are diverse, so greedy explores "for free" through context (Bastani, Bayati & Khosravi 2021). Thompson is not chosen for raw accepts; it is chosen because it **randomises** (§5).
- **Learned rankers trade some fit for responsiveness:** accepted matches fit the buyer's taste less well than under the fit score. The capacity price + floor version recovers part of that.
- **Tight capacity:** all sensible policies land within noise of each other (about ±1–2%). When most makers are full, the eligible set is small and the ranking has little to choose from.
""")

md(r"""
## 4. Inside the model

The model learns `P(accept) ≈ β·[1, fit, budget_ok, slack, load_ratio, verified] + u_maker`. We run the recommended policy once with logging on, and track the posterior every day.
""")

code(r"""
world, cand = build(0, "ample")
M = len(world.tables["makers"])
log_policy = make_policy("lints_prod", M)
res = run(log_policy, world, cand, seed=0, log=True, track=True)
tables = {**world.tables, **res["tables"]}
print({k: len(v) for k, v in res["tables"].items()}, "| accepts per brief:", round(res["metrics"]["accepts_per_brief"], 3))
print("\nOne logged events.results_shown row (this is what the product should write):")
print(json.dumps(json.loads(tables["events"].properties.iloc[1200]), indent=1)[:700])
""")

code(r"""
path = res["model_path"]
fig, axes = plt.subplots(1, 2, figsize=(13, 4.2))
ax = axes[0]
series = [("fit", BLUE), ("budget_ok", AQUA), ("load_ratio", ORANGE), ("slack_t", YELLOW), ("verified", GREY)]
ends = sorted((path[f"beta_{n}"].iloc[-1], n) for n, _ in series)
label_y, last = {}, -np.inf
for v, n in ends:                      # keep end labels apart
    last = max(v, last + 0.11); label_y[n] = last
for name, col in series:
    m, s = path[f"beta_{name}"], path[f"sd_{name}"]
    ax.plot(path.day, m, color=col); ax.fill_between(path.day, m - 2 * s, m + 2 * s, color=col, alpha=0.15, lw=0)
    ax.text(path.day.iloc[-1] + 0.8, label_y[name], name, va="center", fontsize=8, color=INK)
ax.axhline(0, color="#999999", lw=0.8)
ax.set_xlabel("Day"); ax.set_ylabel("Effect on P(accept), linear scale"); ax.set_xlim(0, path.day.max() + 9)
ax.set_title("What the shared weights learn (posterior mean ± 2 sd)")

eff = log_policy.model.maker_effects()
eff["true_u"] = world.truth["maker_u"]
eff["n"] = res["shown"]
eff["new"] = pd.to_datetime(world.tables["makers"].created_at).ge(world.cfg.start + pd.Timedelta(days=world.cfg.join_day)).to_numpy()
eff = eff[eff.n > 0]
ax = axes[1]
for new, col, lab in [(False, GREY, "joined before day 20"), (True, BLUE, "joined day 20 (cold start)")]:
    e = eff[eff.new == new]
    ax.errorbar(e.true_u, e.u_mean, yerr=2 * e.u_sd, fmt="o", ms=5, color=col, ecolor=col, elinewidth=0.8, alpha=0.9, label=lab,
                markeredgecolor="white")
r = np.corrcoef(eff.true_u, eff.u_mean)[0, 1]
ax.set_xlabel("True responsiveness u (hidden, logit scale)"); ax.set_ylabel("Estimated maker effect (± 2 sd)")
ax.set_title(f"Who is responsive: learned vs true (r = {r:.2f})"); ax.legend(frameon=False, fontsize=8, loc="upper left")
fig.tight_layout(); simulated(fig); fig.savefig(IMG / "ranker_inside.png", bbox_inches="tight")
""")

code(r"""
# Cold start: share of all shown slots that go to the 25 makers who joined on day 20 (they are ~29% of live supply).
d = daily[(daily.scenario == "ample") & daily.policy.isin(["fit", "greedy", "lints", "lints_prod"])]
d = d[d.day >= world.cfg.join_day].groupby(["policy", "day"]).new_slot.mean().unstack(0).rolling(3, min_periods=1).mean()
supply = df_race[df_race.scenario == "ample"].new_maker_supply.mean()
fig, ax = plt.subplots(figsize=(8, 3.8))
cols = dict(fit=ORANGE, greedy=GREY, lints=AQUA, lints_prod=BLUE)
ends, last, ly = sorted((d[p].iloc[-1], p) for p in d.columns), -np.inf, {}
for v, p in ends:
    last = max(v, last + 0.022); ly[p] = last
for p in d.columns:
    ax.plot(d.index, d[p], color=cols[p])
    ax.text(d.index[-1] + 0.5, ly[p], POLICY_LABELS[p].split(" +")[0].replace("Contextual Thompson (LinTS)", "LinTS")
            + (" (prod)" if p == "lints_prod" else ""), va="center", fontsize=8, color=INK)
ax.axhline(supply, color="#999999", lw=1, ls=":"); ax.text(world.cfg.join_day + 0.3, supply + 0.01, "their share of supply", fontsize=7.5, color=INK2)
ax.set_xlim(world.cfg.join_day, d.index.max() + 9); ax.set_ylim(0, None)
ax.axvline(30, color="#999999", lw=0.8); ax.text(30.3, 0.06, "1 Dec: monthly capacity resets", fontsize=7.5, color=INK2)
ax.text(20.3, 0.595, "late Nov: established makers are full,\nso newcomers are eligible more often", fontsize=7.5, color=INK2, va="top")
ax.set_ylim(0, 0.6)
ax.set_xlabel("Day"); ax.set_ylabel("Share of shown slots"); ax.set_title("New makers are shown from their first day (25 makers join on day 20)")
fig.tight_layout(); simulated(fig); fig.savefig(IMG / "ranker_coldstart.png", bbox_inches="tight")
""")

md(r"""
## 5. Off-policy evaluation: the reason to log propensities

Can we tell how a **different** ranker would have done, using only what the product logged? We rebuild everything from the tables:

1. `events.results_shown` → shown slots with their logged propensity; join `requests.status` for the reward.
2. Each brief's eligible set **as it was at the time**: the candidate SQL + load from `requests` accepted earlier that month (SQL), then the capacity filter.
3. For each target ranker, P(maker in slate) on those sets; then IPS, SNIPS, DM and doubly robust (DR) estimates, with bootstrap 90% intervals.

Because this is a simulation we also know the **truth**: the target's expected accepts on exactly these briefs and loads.
""")

code(r"""
con = connect(tables)
slots = logged_slots(tables)
lc = logged_candidates(con, cand, tables)
check = slots.merge(lc[["brief_id", "maker_id"]], how="left", indicator=True)._merge.eq("both").mean()
print(f"{len(slots):,} logged slots · {lc.brief_id.nunique():,} briefs · shown slots found in the SQL-rebuilt eligible sets: {check:.0%}")

q = fit_reward_model(slots.merge(lc, on=["brief_id", "maker_id"]), M)(lc)
truth = true_p_accept(world, lc.b_idx.to_numpy(), lc.m_idx.to_numpy(), lc.budget_ok.to_numpy(), lc.slack_t.to_numpy(), lc.load_ratio.to_numpy())

frozen = LinearPolicy(M, mode="greedy", name="learned_greedy"); frozen.model = copy.deepcopy(log_policy.model)
rule = LinearPolicy(M, mode="greedy", name="fit_plus_budget")
rule.model.mean = np.zeros_like(rule.model.mean); rule.model.mean[1], rule.model.mean[2] = 1.0, 0.3
targets = {"Random": RandomPolicy(), "Fit score (MVP)": FitPolicy(), "Fit + budget rule": rule,
           "Learned ranker, greedy (end-of-season posterior)": frozen}
ope_rows = []
for label, pol in targets.items():
    r = evaluate(lc, slots, target_probs(pol, lc), q, truth=truth)
    ope_rows.append(dict(target=label, truth=r["point"]["truth"], **{k: r["point"][k] for k in ["IPS", "SNIPS", "DM", "DR"]},
                         DR_lo=r["lo"]["DR"], DR_hi=r["hi"]["DR"], max_weight=r["max_weight"], eff_sample=r["ess"]))
ope = pd.DataFrame(ope_rows).set_index("target"); ope.round(3)
""")

code(r"""
fig, ax = plt.subplots(figsize=(9, 3.6))
y = np.arange(len(ope))[::-1]
ax.errorbar(ope.DR, y, xerr=[ope.DR - ope.DR_lo, ope.DR_hi - ope.DR], fmt="o", color=BLUE, ms=7, capsize=3,
            markeredgecolor="white", label="Estimated from logs (doubly robust, 90% CI)")
ax.scatter(ope.truth, y, marker="|", s=300, color=INK, linewidth=2.5, label="Truth (known only in simulation)", zorder=4)
ax.set_yticks(y, ope.index); ax.grid(axis="y", visible=False)
ax.set_xlabel("Accepts per brief, had we shown this ranker's slates")
ax.set_title("Evaluating rankers we never ran, from the logs alone")
ax.legend(frameon=False, fontsize=8, loc="upper right")
fig.tight_layout(); simulated(fig); fig.savefig(IMG / "ranker_ope.png", bbox_inches="tight")
""")

code(r"""
# Why randomise? Try the same with logs from the deterministic fit-score policy.
res_fit = run(FitPolicy(), world, cand, seed=0, log=True)
tab_fit = {**world.tables, **res_fit["tables"]}
slots_fit = logged_slots(tab_fit)
lc_fit = logged_candidates(connect(tab_fit), cand, tab_fit)
pt = target_probs(frozen, lc_fit)
x = lc_fit[["brief_id", "maker_id"]].assign(pi_t=pt).merge(slots_fit[["brief_id", "maker_id", "propensity"]], how="left")
unseen = x.loc[x.pi_t > 0, "propensity"].isna().mean()
print(f"With deterministic fit-score logs, {unseen:.0%} of the slots the learned ranker would show were never shown, with propensity 0.")
print("IPS/DR weights are undefined there: the learned ranker cannot be evaluated offline. LinTS + 5% uniform keeps every eligible maker's propensity above 0.")
""")

md(r"""
**Reading the OPE (simulated):** the estimates land within about 3–4% of the truth for every target, and they rank the targets correctly: the learned ranker beats the fit score by a margin well outside the intervals. For the two fixed rules, the estimates are slightly low and the truth sits just above the 90% interval. The reward model behind DM/DR doesn't see true taste, so it is somewhat misspecified. Treat OPE as good for *ranking candidate rankers*, not for precise levels. With logs from the deterministic fit score, the same exercise is impossible. That is the practical case for Thompson sampling plus a little uniform exploration: **every match we make this weekend is also an unbiased test of the next ranker.**
""")

md(r"""
## 6. Capacity price λ: volume vs quality vs fairness

Score = posterior draw − λ · load_ratio. A maker who is nearly full costs more to show, because their last slots are better spent on the briefs that fit them best. We sweep λ for LinTS in both scenarios.
""")

code(r"""
lams = [0.0, 0.1, 0.2, 0.4, 0.8]
rows = []
for sc in ["ample", "tight"]:
    for seed in range(3):
        w_, c_ = build(seed, sc)
        for lam in lams:
            m = run(make_policy("lints", len(w_.tables["makers"]), cap_price=lam), w_, c_, seed)["metrics"]
            rows.append(dict(scenario=sc, lam=lam, **m))
sweep = pd.DataFrame(rows).groupby(["scenario", "lam"])[["accepts_per_brief", "match_fit", "gini"]].mean()
fig, axes = plt.subplots(1, 3, figsize=(13, 3.6))
for ax, col, lab in zip(axes, ["accepts_per_brief", "match_fit", "gini"],
                        ["Accepts per brief", "Taste fit of accepted matches", "Exposure Gini (lower = fairer)"]):
    for sc, c in [("ample", BLUE), ("tight", ORANGE)]:
        s = sweep.loc[sc, col]; ax.plot(s.index, s.values, "o-", color=c, ms=5, markeredgecolor="white")
        ax.text(s.index[-1] + 0.03, s.values[-1], sc, va="center", fontsize=8, color=INK)
    ax.set_xlabel("Capacity price λ"); ax.set_title(lab); ax.set_xlim(-0.03, 0.95)
fig.tight_layout(); simulated(fig); fig.savefig(IMG / "ranker_capacity_price.png", bbox_inches="tight")
sweep.round(3)
""")

md(r"""
**Reading the sweep (3 seeds, so read trends, not decimals):** with ample capacity, a small λ (about 0.1–0.2) costs nothing in accepts, nudges up match fit and lowers the exposure Gini; a large λ spreads exposure further but starts to cost matches. With tight capacity the curves are flat within noise. We ship λ = 0.15 in `lints_prod`. A better price would come from the dual of a nightly allocation LP (bandits with knapsacks); that is a later step.
""")

md(r"""
## 7. Export

- The synthetic tables (including the logged `requests`, `matches` and `events`) go to `modelling/data/synthetic/*.parquet` (git-ignored), ready to load into DuckDB or ClickHouse to test the dashboard queries.
- `posterior_snapshot.json` is what a server-side ranker would load: β mean and covariance, plus each maker's effect and its uncertainty. To score a live brief: draw β̃ and ũ from these, score = β̃·x + ũ − λ·load_ratio, take the top 3, and log the propensity.
""")

code(r"""
for name, df in tables.items():
    out = df.copy()
    for c in out.columns:
        if out[c].map(lambda v: isinstance(v, (list, np.ndarray))).any():
            out[c] = out[c].map(lambda v: list(map(str, v)) if c != "embedding" else list(map(float, v)))
    out.to_parquet(DATA / "synthetic" / f"{name}.parquet", index=False)
save_snapshot(log_policy.model, DATA / "posterior_snapshot.json", maker_ids=list(world.tables["makers"].id))
snap = json.load(open(DATA / "posterior_snapshot.json"))
print("wrote", sorted(p.name for p in (DATA / "synthetic").glob("*.parquet")))
print({k: snap[k] for k in ["model", "version", "n_obs", "features", "beta_mean"]})
""")

md(r"""
## Caveats
- The DGP is invented; the coefficients drive the percentages. The **ordering** of policies and the OPE mechanics are the robust part.
- The model is a linear-probability model with maker effects (closed form, tiny). If this goes live, use a logistic model with a Laplace posterior.
- The buyer requests all 3 shown makers; position bias and choosing 1 of 3 are not modelled.
- Load counts an accept immediately; in the product it is counted when the maker answers.
- The capacity price is a constant, not the LP dual.
""")

nb = nbf.v4.new_notebook(); nb["cells"] = cells
nb["metadata"]["kernelspec"] = {"name": "marketplace-bbh", "display_name": "Python (marketplace-bbh)", "language": "python"}
out = Path(__file__).with_name("01_maker_ranking.ipynb")
nbf.write(nb, out); print("wrote", out)
