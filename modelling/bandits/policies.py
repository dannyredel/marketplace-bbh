"""
Ranking policies. Each one takes the eligible candidates for one brief and returns a slate of k makers
plus, for every candidate, the probability that the policy puts it in the slate (the propensity we log).

Candidates C (one row per eligible maker): a `Cands` with m_idx and the shared features
(fit, budget_ok, slack_t, load_ratio, verified). `Cands.from_frame(df)` builds it from a DataFrame.

Learned policies share one Bayesian linear model of P(accept):
    y = x_shared . beta + u_maker + noise,   beta ~ N(m0, s_beta^2),  u_maker ~ N(0, s_u^2)
The prior mean puts weight on `fit`, so on day 1 the learned policies rank like the fit score (our MVP)
and only learn deviations: who is responsive (u), how much budget/slack/load matter. New makers start
at u = 0 with the full prior variance, which is what gives them exposure under Thompson sampling.
Closed form and tiny (5 + n_makers dims), so a nightly refit on real data is a matrix solve.
"""
from __future__ import annotations

import json
from pathlib import Path
from dataclasses import dataclass

import numpy as np
import pandas as pd

from modelling.matching.features import SHARED_FEATURES

N_DRAWS = 200  # Monte Carlo draws to estimate propensities


class Cands:
    """Eligible candidates for one brief (or a stacked batch): maker index + shared features as numpy."""
    __slots__ = ("m_idx", "F")

    def __init__(self, m_idx, F):
        self.m_idx, self.F = np.asarray(m_idx), np.asarray(F, float)

    @classmethod
    def from_frame(cls, df: pd.DataFrame) -> "Cands":
        return cls(df["m_idx"].to_numpy(), df[SHARED_FEATURES].to_numpy(float))

    def __len__(self):
        return len(self.m_idx)

    def take(self, idx) -> "Cands":
        return Cands(self.m_idx[idx], self.F[idx])

    @staticmethod
    def stack(cs) -> "Cands":
        return Cands(np.concatenate([c.m_idx for c in cs]), np.vstack([c.F for c in cs]))

    @property
    def fit(self):
        return self.F[:, SHARED_FEATURES.index("fit")]

    @property
    def load_ratio(self):
        return self.F[:, SHARED_FEATURES.index("load_ratio")]


class BayesLinear:
    def __init__(self, n_makers: int, noise_var=0.2, s_beta=0.5, s_u=0.15, prior_fit=0.45, prior_icpt=0.25):
        self.n_makers = n_makers
        self.names = ["intercept"] + SHARED_FEATURES
        self.p = len(self.names)
        d = self.p + n_makers
        self.m0 = np.zeros(d)
        self.m0[0], self.m0[1] = prior_icpt, prior_fit
        prior_var = np.r_[np.full(self.p, s_beta ** 2), np.full(n_makers, s_u ** 2)]
        self.P0 = np.diag(1 / prior_var)
        self.noise_var = noise_var
        self.XtX = np.zeros((d, d))
        self.Xty = np.zeros(d)
        self.n_obs = 0
        self.version = 0
        self._refresh()

    def design(self, C: Cands) -> np.ndarray:
        X = np.zeros((len(C), self.p + self.n_makers))
        X[:, 0] = 1
        X[:, 1:self.p] = C.F
        X[np.arange(len(C)), self.p + C.m_idx] = 1
        return X

    def update(self, X: np.ndarray, y: np.ndarray):
        """Add a batch (e.g. one day of answered requests) and refit."""
        if len(y) == 0:
            return
        self.XtX += X.T @ X
        self.Xty += X.T @ y
        self.n_obs += len(y)
        self._refresh()

    def _refresh(self):
        prec = self.P0 + self.XtX / self.noise_var
        self.cov = np.linalg.inv(prec)
        self.cov = (self.cov + self.cov.T) / 2
        self.mean = self.cov @ (self.P0 @ self.m0 + self.Xty / self.noise_var)
        self.chol = np.linalg.cholesky(self.cov + 1e-12 * np.eye(len(self.mean)))
        self.version += 1

    def draws(self, rng, n) -> np.ndarray:
        return self.mean + rng.standard_normal((n, len(self.mean))) @ self.chol.T

    def maker_effects(self) -> pd.DataFrame:
        sl = slice(self.p, None)
        return pd.DataFrame(dict(m_idx=np.arange(self.n_makers), u_mean=self.mean[sl], u_sd=np.sqrt(np.diag(self.cov)[sl])))

    def snapshot(self, maker_ids=None) -> dict:
        """What a server would load to score live briefs (JSON-able)."""
        eff = self.maker_effects()
        return dict(
            model="bayes_linear_v1", version=self.version, n_obs=self.n_obs, noise_var=self.noise_var,
            features=self.names,
            beta_mean=self.mean[:self.p].round(5).tolist(),
            beta_cov=self.cov[:self.p, :self.p].round(6).tolist(),
            makers=[dict(maker_id=(maker_ids[i] if maker_ids is not None else int(i)), u_mean=round(float(r.u_mean), 5),
                         u_sd=round(float(r.u_sd), 5)) for i, r in eff.iterrows()],
        )


def _topk(score: np.ndarray, k: int) -> np.ndarray:
    return np.argsort(-score, kind="stable")[:k]


def _membership(scores: np.ndarray, k: int) -> np.ndarray:
    """scores (n_candidates, n_draws) -> P(candidate in top-k) across draws."""
    n = scores.shape[0]
    if n <= k:
        return np.ones(n)
    top = np.argpartition(-scores, k - 1, axis=0)[:k]
    counts = np.bincount(top.ravel(), minlength=n)
    return counts / scores.shape[1]


@dataclass
class Policy:
    name: str = "policy"
    learns: bool = False

    def rank(self, C: "Cands", k: int, rng) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
        """Returns (slate row indices into C in display order, propensity per row of C, score per row of C)."""
        raise NotImplementedError

    def update(self, C: "Cands", y: np.ndarray):
        pass


class RandomPolicy(Policy):
    def __init__(self):
        super().__init__("random")

    def rank(self, C, k, rng):
        n = len(C)
        s = rng.random(n)
        return _topk(s, k), np.full(n, min(1.0, k / n)), s


class FitPolicy(Policy):
    """Our MVP: rank by embedding similarity only. Deterministic, no learning."""
    def __init__(self):
        super().__init__("fit")

    def rank(self, C, k, rng):
        s = C.fit.copy()
        sl = _topk(s, k)
        prop = np.zeros(len(C)); prop[sl] = 1
        return sl, prop, s


class BetaTS(Policy):
    """The Black Friday method: one Beta(accepts+1, declines+1) per maker, no context."""
    def __init__(self, n_makers):
        super().__init__("beta_ts", learns=True)
        self.a, self.b = np.ones(n_makers), np.ones(n_makers)

    def rank(self, C, k, rng):
        m = C.m_idx
        S = rng.beta(self.a[m][:, None], self.b[m][:, None], (len(m), N_DRAWS))
        return _topk(S[:, 0], k), _membership(S, k), S[:, 0]

    def update(self, C, y):
        m = C.m_idx
        np.add.at(self.a, m, y); np.add.at(self.b, m, 1 - y)


class LinearPolicy(Policy):
    """Greedy / LinUCB / LinTS on the shared Bayesian linear model, with optional business rules.

    mode       'greedy' (posterior mean), 'ucb' (mean + alpha * sd), 'ts' (one posterior draw)
    cap_price  lambda: subtract lambda * load_ratio (opportunity cost of a maker's scarce slots)
    floor      relevance floor on fit: candidates below it are only shown if nothing else is left
    eps        with prob eps show a uniformly random slate (guarantees overlap for off-policy evaluation)
    """
    def __init__(self, n_makers, mode="ts", alpha=1.0, cap_price=0.0, floor=None, eps=0.0, name=None, **model_kw):
        super().__init__(name or {"greedy": "greedy", "ucb": "linucb", "ts": "lints"}[mode], learns=True)
        self.mode, self.alpha, self.cap_price, self.floor, self.eps = mode, alpha, cap_price, floor, eps
        self.model = BayesLinear(n_makers, **model_kw)

    def _adjust(self, C, s):
        """Business rules on top of the model score. Works on (n,) or (n, draws)."""
        pen = self.cap_price * C.load_ratio
        if self.floor is not None:
            pen = pen + 10.0 * (C.fit < self.floor)   # below the relevance floor: only if nothing else is left
        return s - (pen[:, None] if s.ndim == 2 else pen)

    def rank(self, C, k, rng):
        X = self.model.design(C)
        n = len(C)
        if self.mode == "ts":
            raw = X @ self.model.draws(rng, N_DRAWS).T
            S = self._adjust(C, raw)
            prop = _membership(S, k)
            sl, score = _topk(S[:, 0], k), raw[:, 0]
        else:
            mean = X @ self.model.mean
            if self.mode == "ucb":
                mean = mean + self.alpha * np.sqrt(np.einsum("ij,jk,ik->i", X, self.model.cov, X))
            sl, score = _topk(self._adjust(C, mean), k), mean
            prop = np.zeros(n); prop[sl] = 1
        if self.eps > 0:
            prop = (1 - self.eps) * prop + self.eps * min(1.0, k / n)
            if rng.random() < self.eps:
                sl = rng.permutation(n)[:k]
        return sl, prop, score

    def update(self, C, y):
        self.model.update(self.model.design(C), y)


def make_policy(name: str, n_makers: int, **kw) -> Policy:
    if name == "random":
        return RandomPolicy()
    if name == "fit":
        return FitPolicy()
    if name == "beta_ts":
        return BetaTS(n_makers)
    if name == "greedy":
        return LinearPolicy(n_makers, mode="greedy", **kw)
    if name == "linucb":
        return LinearPolicy(n_makers, mode="ucb", **kw)
    if name == "lints":
        return LinearPolicy(n_makers, mode="ts", **kw)
    if name == "lints_prod":
        # The recommended production setting: capacity price, relevance floor, 5% uniform for OPE overlap.
        return LinearPolicy(n_makers, mode="ts", name="lints_prod", **{**dict(cap_price=0.15, floor=-0.2, eps=0.05), **kw})
    raise ValueError(name)


POLICY_LABELS = dict(random="Random", fit="Fit score (MVP)", beta_ts="Thompson, Beta per maker", greedy="Greedy (learned)",
                     linucb="LinUCB", lints="Contextual Thompson (LinTS)", lints_prod="LinTS + capacity price + floor + 5% explore")


def save_snapshot(model: BayesLinear, path, maker_ids=None):
    # Only write .json files inside the modelling folder (no arbitrary paths; Aikido: file inclusion).
    base = Path(__file__).resolve().parents[1]
    target = Path(path).resolve()
    if target.suffix != ".json" or base not in target.parents:
        raise ValueError(f"snapshot path must be a .json file under {base}")
    with open(target, "w") as f:
        json.dump(model.snapshot(maker_ids), f, indent=1)
