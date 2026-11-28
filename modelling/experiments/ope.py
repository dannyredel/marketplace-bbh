"""
Off-policy evaluation (OPE) of rankers from logged data only.

Question it answers: "if we had shown policy X's slates instead, how many accepts per brief would we
have got?", using just the tables the product writes (events.results_shown with propensities,
requests.status) plus the features we can rebuild from makers/briefs. No A/B test needed.

Item-level estimators for slates (the buyer requests every shown maker, so reward is additive over slots):
    IPS   = mean_b  sum_{a in S_b}  w_a r_a,              w_a = pi_target(a in S | x_b) / pi_log(a in S | x_b)
    SNIPS = IPS rescaled so the weights average to the target's slate size
    DM    = mean_b  sum_{a eligible} pi_target(a) q(x_b, a)        (q = reward model fitted on the logs)
    DR    = DM + mean_b sum_{a in S_b} w_a (r_a - q(x_b, a))       (Dudík, Langford & Li 2011)
Bootstrap over briefs for intervals.

Live data note: in production `results_shown` is logged by /api/briefs/suggest *before* the brief exists
(entity_type = 'brief_suggest', no entity_id). To evaluate on real logs, attach each results_shown row to the
`brief_sent` event that carries its id (properties.results_shown_id), then to that brief's requests
(source = 'suggestion'). Pending requests older than 48 h count as 0, as in web/lib/server/ranker.ts.
"""
from __future__ import annotations

import json

import numpy as np
import pandas as pd
from sklearn.linear_model import LogisticRegression

from modelling.bandits.policies import Cands
from modelling.matching.features import SHARED_FEATURES, current_load


def logged_slots(tables: dict) -> pd.DataFrame:
    """events.results_shown (JSON properties) joined to requests -> one row per shown slot with reward."""
    ev = tables["events"]
    ev = ev[ev["name"] == "results_shown"]
    rows = []
    for brief_id, props in zip(ev["entity_id"], ev["properties"]):
        p = json.loads(props) if isinstance(props, str) else props
        for r in p["results"]:
            rows.append(dict(brief_id=brief_id, maker_id=r["maker_id"], position=r["position"], propensity=r["propensity"],
                             policy=p["policy"]))
    slots = pd.DataFrame(rows)
    req = tables["requests"][tables["requests"]["source"] == "suggestion"][["brief_id", "maker_id", "status"]]
    slots = slots.merge(req, on=["brief_id", "maker_id"], how="left")
    slots["reward"] = (slots["status"] == "accepted").astype(float)
    return slots.drop(columns="status")


def logged_candidates(con, cand: pd.DataFrame, tables: dict) -> pd.DataFrame:
    """Rebuild each logged brief's eligible set *as it was at the time*, from tables only:
    static pair features + load from accepted requests earlier in the month, then the capacity filter."""
    con.register("requests", tables["requests"])
    served = set(tables["events"]["entity_id"])
    c = cand[cand["brief_id"].isin(served)].copy()
    c = c.merge(current_load(con, c), on=["brief_id", "maker_id"], how="left")
    c["load"] = c["load"].fillna(0)
    c = c[c["load"] < c["monthly_capacity"]].copy()
    c["load_ratio"] = c["load"] / c["monthly_capacity"]
    return c.sort_values(["brief_at", "m_idx"]).reset_index(drop=True)


def target_probs(policy, cands: pd.DataFrame, k=3, seed=0) -> np.ndarray:
    """P(candidate in slate) under `policy` for every eligible row, brief by brief."""
    rng = np.random.default_rng(seed)
    out = np.zeros(len(cands))
    for _, idx in cands.groupby("brief_id", sort=False).indices.items():
        _, prop, _ = policy.rank(Cands.from_frame(cands.iloc[idx]), k, rng)
        out[idx] = prop
    return out


def fit_reward_model(slots_feat: pd.DataFrame, n_makers: int):
    """q(x, a): logistic regression on shared features + maker dummies, fitted on the logged slots."""
    def design(df):
        X = np.zeros((len(df), len(SHARED_FEATURES) + n_makers))
        X[:, :len(SHARED_FEATURES)] = df[SHARED_FEATURES].to_numpy(float)
        X[np.arange(len(df)), len(SHARED_FEATURES) + df["m_idx"].to_numpy()] = 1
        return X
    lr = LogisticRegression(C=1.0, max_iter=2000).fit(design(slots_feat), slots_feat["reward"])
    return lambda df: lr.predict_proba(design(df))[:, 1]


def evaluate(cands: pd.DataFrame, slots: pd.DataFrame, pi_t: np.ndarray, q: np.ndarray, n_boot=300, seed=0,
             truth: np.ndarray | None = None) -> dict:
    """cands: eligible rows (with pi_t and q aligned); slots: logged shown rows with propensity and reward."""
    c = cands[["brief_id", "maker_id"]].assign(pi_t=pi_t, q=q)
    if truth is not None:
        c["p_true"] = truth
    s = slots.merge(c, on=["brief_id", "maker_id"], how="inner")
    s["w"] = s["pi_t"] / s["propensity"]
    briefs = c["brief_id"].unique()
    per_b = pd.DataFrame(index=briefs)
    per_b["ips"] = (s["w"] * s["reward"]).groupby(s["brief_id"]).sum()
    per_b["wsum"] = s["w"].groupby(s["brief_id"]).sum()
    per_b["dm"] = (c["pi_t"] * c["q"]).groupby(c["brief_id"]).sum()
    per_b["corr"] = (s["w"] * (s["reward"] - s["q"])).groupby(s["brief_id"]).sum()
    per_b["k_t"] = c["pi_t"].groupby(c["brief_id"]).sum()
    if truth is not None:
        per_b["truth"] = (c["pi_t"] * c["p_true"]).groupby(c["brief_id"]).sum()
    per_b = per_b.fillna(0)

    def est(d):
        r = dict(IPS=d["ips"].mean(), SNIPS=d["ips"].sum() / d["wsum"].sum() * d["k_t"].mean(),
                 DM=d["dm"].mean(), DR=d["dm"].mean() + d["corr"].mean())
        if truth is not None:
            r["truth"] = d["truth"].mean()
        return r

    point = est(per_b)
    rng = np.random.default_rng(seed)
    boots = pd.DataFrame([est(per_b.iloc[rng.integers(0, len(per_b), len(per_b))]) for _ in range(n_boot)])
    return dict(point=point, lo=boots.quantile(0.05).to_dict(), hi=boots.quantile(0.95).to_dict(),
                max_weight=float(s["w"].max()), ess=float(s["w"].sum() ** 2 / (s["w"] ** 2).sum()))
