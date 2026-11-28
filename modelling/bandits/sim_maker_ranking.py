"""
Toy simulation: ranking makers for a buyer brief as a contextual bandit.

Policies compared (each shows a slate of K=3 makers per brief):
  random    - uniform over eligible makers
  fit       - our MVP: rank by embedding fit score only, no learning
  greedy    - learned model (fit + per-maker intercept), argmax of the mean, no exploration
  beta_ts   - non-contextual Thompson sampling, one Beta per maker (the Black Friday method)
  linucb    - contextual, optimism: mean + alpha * std
  lints     - contextual Thompson sampling: draw weights from the posterior, rank by the draw

Synthetic DGP (all invented, never mix with real numbers):
  - 60 makers in 4 categories. 40 exist at t=0, 20 join at brief 1000 (cold start).
  - Each maker has a latent style vector and an unobserved responsiveness.
  - Each brief has a category, a latent taste vector and a budget.
  - Observed fit score = cosine(taste, style) + noise   (stand-in for Gemini similarity).
  - True P(accept) = sigmoid(-1.2 + 2.5*true_cos + 0.8*budget_ok + responsiveness_a).
  - Monthly capacity 2..6 accepts; full makers are filtered out (hard rule), loads reset every 300 briefs.
Reward per request = maker accepts (an M1 match). Buyer sends a request to all 3 shown makers.

Run: python sim_maker_ranking.py   (about 1 minute, numpy + matplotlib)
"""
import numpy as np

N_MAKERS, N_START, JOIN_AT = 60, 40, 1000
N_BRIEFS, K, N_CAT, D_LAT = 3000, 3, 4, 6
MONTH = 300
SEEDS = 20
CAP_LO, CAP_HI = 2, 6
NOISE = 0.5
DELAY = 1        # model updates arrive in batches of DELAY briefs (accepts take ~a day)
CAP_PRICE = 0.3 # shadow price on used capacity, for lints_cap


def make_world(rng):
    cat = rng.integers(0, N_CAT, N_MAKERS)
    style = rng.normal(size=(N_MAKERS, D_LAT))
    style /= np.linalg.norm(style, axis=1, keepdims=True)
    resp = rng.normal(0, 0.9, N_MAKERS)          # unobserved responsiveness (logit scale)
    price = rng.integers(0, 4, N_MAKERS)         # budget band the maker serves
    cap = rng.integers(CAP_LO, CAP_HI + 1, N_MAKERS)
    join = np.where(np.arange(N_MAKERS) < N_START, 0, JOIN_AT)
    return dict(cat=cat, style=style, resp=resp, price=price, cap=cap, join=join)


def brief_context(rng, w):
    c = rng.integers(0, N_CAT)
    taste = rng.normal(size=D_LAT); taste /= np.linalg.norm(taste)
    budget = rng.integers(0, 4)
    true_cos = w["style"] @ taste
    fit = true_cos + rng.normal(0, 0.15, N_MAKERS)   # noisy observed similarity
    budget_ok = (np.abs(w["price"] - budget) <= 1).astype(float)
    p = 1 / (1 + np.exp(-(-1.2 + 2.5 * true_cos + 0.8 * budget_ok + w["resp"])))
    return c, fit, budget_ok, p


def features(a_idx, fit, budget_ok):
    """phi(brief, maker) = [fit, budget_ok, one-hot maker intercept]  (a 'hybrid' linear model)."""
    X = np.zeros((len(a_idx), 2 + N_MAKERS))
    X[:, 0] = fit[a_idx]; X[:, 1] = budget_ok[a_idx]
    X[np.arange(len(a_idx)), 2 + a_idx] = 1.0
    return X


class Ridge:
    """Bayesian linear regression (ridge) with rank-1 updates; linear-probability model of acceptance."""
    def __init__(self, d, lam=1.0, prior_mean=None, noise=0.5):
        self.Ainv = np.eye(d) / lam
        self.b = np.zeros(d) if prior_mean is None else lam * prior_mean
        self.noise = noise

    @property
    def theta(self):
        return self.Ainv @ self.b

    def update(self, x, r):
        Ax = self.Ainv @ x
        self.Ainv -= np.outer(Ax, Ax) / (1 + x @ Ax)
        self.b += r * x


def run(policy, seed):
    rng = np.random.default_rng(seed)
    w = make_world(rng)
    d = 2 + N_MAKERS
    # Prior: a weak belief that fit helps (what the MVP assumes); intercepts start at 0.
    prior = np.zeros(d); prior[0] = 0.3; prior[1] = 0.1
    model = Ridge(d, lam=1.0, prior_mean=prior, noise=NOISE)
    alpha_b, beta_b = np.ones(N_MAKERS), np.ones(N_MAKERS)
    load = np.zeros(N_MAKERS)
    shown = np.zeros(N_MAKERS)
    rewards, regrets = np.zeros(N_BRIEFS), np.zeros(N_BRIEFS)
    new_share, pending, quality = [], [], []
    for t in range(N_BRIEFS):
        if t % MONTH == 0:
            load[:] = 0
        c, fit, bok, p = brief_context(rng, w)
        elig = np.where((w["cat"] == c) & (w["join"] <= t) & (load < w["cap"]))[0]
        if len(elig) == 0:
            continue
        k = min(K, len(elig))
        X = features(elig, fit, bok)
        if policy == "random":
            score = rng.random(len(elig))
        elif policy == "fit":
            score = fit[elig]
        elif policy == "greedy":
            score = X @ model.theta
        elif policy == "beta_ts":
            score = rng.beta(alpha_b[elig], beta_b[elig])
        elif policy == "linucb":
            std = np.sqrt(np.einsum("ij,jk,ik->i", X, model.Ainv, X))
            score = X @ model.theta + 1.0 * std
        elif policy in ("lints", "lints_cap"):
            # Sample weights from N(theta, v^2 A^-1). Only the 2 shared + eligible intercepts matter.
            cols = np.r_[0, 1, 2 + elig]
            S = model.Ainv[np.ix_(cols, cols)] * model.noise ** 2
            th = rng.multivariate_normal(model.theta[cols], S, method="cholesky")
            score = X[:, cols] @ th
            if policy == "lints_cap":
                score = score - CAP_PRICE * load[elig] / w["cap"][elig]
        pick = elig[np.argsort(-score)[:k]]
        r = rng.random(k) < p[pick]
        for a, ri, x in zip(pick, r, features(pick, fit, bok)):
            pending.append((a, float(ri), x))
            load[a] += ri
            if ri:
                quality.append(true_cos_of(w, a, fit))
        if (t + 1) % DELAY == 0:
            for a, ri, x in pending:
                model.update(x, ri)
                alpha_b[a] += ri; beta_b[a] += 1 - ri
            pending = []
        shown[pick] += 1
        rewards[t] = r.sum()
        regrets[t] = np.sort(p[elig])[::-1][:k].sum() - p[pick].sum()
        if t >= JOIN_AT:
            new_share.append(np.mean(w["join"][pick] > 0))
    live = shown[w["join"] <= N_BRIEFS]
    return dict(
        accepts_per_brief=rewards.mean(),
        match_quality=np.mean(quality),
        cum_regret=regrets.cumsum(),
        regret_first300=regrets[:300].sum(),
        regret_after_join=regrets[JOIN_AT:JOIN_AT+500].sum(),
        gini=gini(live),
        new_maker_share=np.mean(new_share),
        new_makers_never_shown=int(np.sum((w["join"] > 0) & (shown == 0))),
    )


def true_cos_of(w, a, fit):
    """Proxy for match quality (taste fit of accepted pairs): the observed fit score."""
    return fit[a]


def gini(x):
    x = np.sort(x); n = len(x)
    return (2 * np.arange(1, n + 1) - n - 1) @ x / (n * x.sum())


if __name__ == "__main__":
    import matplotlib; matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    DELAY, CAP_PRICE = 50, 1.0
    policies = ["random", "fit", "greedy", "beta_ts", "linucb", "lints", "lints_cap"]
    names = dict(random="Random", fit="Fit score only (MVP)", greedy="Greedy (learned)",
                 beta_ts="Thompson, Beta per maker", linucb="LinUCB", lints="Contextual Thompson (LinTS)",
                 lints_cap="LinTS + capacity price")
    scenarios = {"A: ample capacity (30-40/month)": (30, 40), "B: tight capacity (4-10/month)": (4, 10)}
    results = {}
    for sc, (lo, hi) in scenarios.items():
        CAP_LO, CAP_HI = lo, hi
        results[sc] = {p: [run(p, s) for s in range(SEEDS)] for p in policies}
        print(f"\n{sc}, delay={DELAY}, {SEEDS} seeds")
        print(f"{'policy':10s} {'accepts/brief':>15s} {'fit of matches':>15s} {'regret 1st 300':>15s} {'regret 3000':>12s} {'gini':>5s} {'new share':>9s}")
        for p in policies:
            rs = results[sc][p]
            acc = np.array([r["accepts_per_brief"] for r in rs])
            print(f"{p:10s} {acc.mean():9.3f} ±{acc.std()/np.sqrt(SEEDS):.3f} {np.mean([r['match_quality'] for r in rs]):15.2f}"
                  f" {np.mean([r['regret_first300'] for r in rs]):15.0f} {np.mean([r['cum_regret'][-1] for r in rs]):12.0f}"
                  f" {np.mean([r['gini'] for r in rs]):5.2f} {np.mean([r['new_maker_share'] for r in rs]):9.2f}")
    fig, axes = plt.subplots(1, 3, figsize=(15, 4.6), dpi=150)
    sc_a = list(scenarios)[0]
    for p in policies:
        m = np.mean([r["cum_regret"] for r in results[sc_a][p]], axis=0)
        axes[0].plot(m, label=names[p], lw=2.2 if p.startswith("lints") else 1.3)
    axes[0].axvline(JOIN_AT, color="grey", ls=":", lw=1)
    axes[0].text(JOIN_AT + 40, axes[0].get_ylim()[1] * 0.9, "20 new makers join", color="grey", fontsize=8)
    axes[0].set_title("A: cumulative regret (per-brief, myopic)", fontsize=10)
    axes[0].set_xlabel("Briefs"); axes[0].set_ylabel("Expected missed accepts")
    axes[0].legend(fontsize=7, frameon=False)
    for ax, sc in zip(axes[1:], scenarios):
        acc = [np.mean([r["accepts_per_brief"] for r in results[sc][p]]) for p in policies]
        ax.barh([names[p] for p in policies][::-1], acc[::-1], color=["#4c78a8" if not p.startswith("lints") else "#f58518" for p in policies][::-1])
        for y, v in enumerate(acc[::-1]):
            ax.text(v + 0.01, y, f"{v:.2f}", va="center", fontsize=8)
        ax.set_title(f"{sc}: accepts per brief", fontsize=10); ax.set_xlim(0, max(acc) * 1.15)
    for ax in axes:
        ax.spines[["top", "right"]].set_visible(False); ax.tick_params(labelsize=8)
    fig.suptitle(f"Ranking makers for briefs: synthetic DGP, 3,000 briefs, feedback in batches of {DELAY}, mean of {SEEDS} seeds", fontsize=11)
    fig.tight_layout(); fig.savefig("bandit_results.png")
    print("saved bandit_results.png")
