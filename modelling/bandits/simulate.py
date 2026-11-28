"""
Online simulation of the ranker on the synthetic marketplace.

Each brief: build candidates (hard filters + features) -> policy picks 3 makers -> buyer requests all 3
-> each maker accepts with the hidden true probability. Feedback reaches the model once a day (accepts
take ~1 day). Monthly load resets on the 1st. With log=True the run writes `requests`, `matches` and
`events` (results_shown with position, score and propensity) in the production schema.

Run the policy race:  python -m modelling.bandits.simulate            (from the repo root, ~1-2 min)
"""
from __future__ import annotations

import json
import time
import uuid
from dataclasses import replace
from datetime import timedelta

import numpy as np
import pandas as pd

from modelling.bandits.policies import POLICY_LABELS, Cands, make_policy
from modelling.dgp.synth import Config, make_world, true_cos, true_p_accept
from modelling.matching.features import SHARED_FEATURES, candidate_pairs, connect

SCENARIOS = {"ample": dict(cap_range=(30, 45)), "tight": dict(cap_range=(5, 12))}
K = 3


def build(seed=0, scenario="ample", **cfg_kw):
    cfg = replace(Config(), **{**SCENARIOS[scenario], **cfg_kw})
    world = make_world(cfg, seed)
    cand = candidate_pairs(connect(world.tables))
    return world, cand


def _uid(rng):
    return str(uuid.UUID(bytes=rng.bytes(16), version=4))


def gini(x):
    x = np.sort(np.asarray(x, float)); n = len(x)
    return float((2 * np.arange(1, n + 1) - n - 1) @ x / (n * x.sum())) if x.sum() > 0 else 0.0


def run(policy, world, cand, seed=0, log=False, track=False, k=K):
    rng = np.random.default_rng(10_000 + seed)       # environment and policy randomness
    makers, briefs, cfg = world.tables["makers"], world.tables["briefs"], world.cfg
    M = len(makers)
    cap = makers["monthly_capacity"].to_numpy(float)
    is_new_maker = (pd.to_datetime(makers["created_at"]) >= cfg.start + timedelta(days=cfg.join_day)).to_numpy()

    b_idx = cand["b_idx"].to_numpy()
    starts = np.r_[0, np.flatnonzero(np.diff(b_idx)) + 1]
    ends = np.r_[starts[1:], len(cand)]
    LR = SHARED_FEATURES.index("load_ratio")
    all_m = cand["m_idx"].to_numpy()
    all_F = cand.assign(load_ratio=0.0)[SHARED_FEATURES].to_numpy(float)
    BOK, SLK = SHARED_FEATURES.index("budget_ok"), SHARED_FEATURES.index("slack_t")

    brief_at = list(pd.to_datetime(briefs["created_at"]))
    load = np.zeros(M)
    shown = np.zeros(M)
    pend_C, pend_y = [], []
    cur_day, cur_month = None, None
    rec = dict(reward=[], regret=[], new_slot=[], after_join=[], quality=[], day=[])
    req_rows, match_rows, ev_rows, daily_model = [], [], [], []
    first_accept = {}

    def flush():
        if pend_C:
            policy.update(Cands.stack(pend_C), np.concatenate(pend_y))
            pend_C.clear(); pend_y.clear()

    for s, e in zip(starts, ends):
        bi = b_idx[s]
        t = brief_at[bi]
        if t.date() != cur_day:
            flush()
            cur_day = t.date()
            if track and hasattr(policy, "model"):
                mdl = policy.model
                daily_model.append(dict(day=(t - pd.Timestamp(cfg.start)).days, n_obs=mdl.n_obs,
                                        **{f"beta_{n}": v for n, v in zip(mdl.names, mdl.mean[:mdl.p])},
                                        **{f"sd_{n}": v for n, v in zip(mdl.names, np.sqrt(np.diag(mdl.cov)[:mdl.p]))}))
        if t.month != cur_month:
            load[:] = 0; cur_month = t.month
        m = all_m[s:e]
        ok = load[m] < cap[m]
        if not ok.any():
            continue
        m = m[ok]
        F = all_F[s:e][ok].copy()
        F[:, LR] = load[m] / cap[m]
        C = Cands(m, F)
        sl, prop, score = policy.rank(C, k, rng)
        p = true_p_accept(world, np.full(len(C), bi), m, F[:, BOK], F[:, SLK], F[:, LR])
        r = (rng.random(len(sl)) < p[sl]).astype(float)
        load[m[sl]] += r
        shown[m[sl]] += 1
        pend_C.append(C.take(sl)); pend_y.append(r)

        day = (t - pd.Timestamp(cfg.start)).days
        rec["day"].append(day)
        rec["reward"].append(r.sum())
        rec["regret"].append(np.sort(p)[::-1][:len(sl)].sum() - p[sl].sum())
        rec["after_join"].append(day >= cfg.join_day)
        rec["new_slot"].append(is_new_maker[m[sl]].mean())
        if r.any():
            rec["quality"].extend(true_cos(world, np.full(int(r.sum()), bi), m[sl][r > 0]))
            for mi in m[sl][r > 0]:
                first_accept.setdefault(mi, day)

        if log:
            bid = briefs["id"].iat[bi]
            res = []
            for pos, (j, ri) in enumerate(zip(sl, r)):
                mid = makers["id"].iat[m[j]]
                rid = _uid(rng)
                status = "accepted" if ri else ("declined" if rng.random() < 0.7 else "expired")
                resp_at = t + timedelta(hours=float(rng.uniform(2, 40))) if status != "expired" else None
                req_rows.append(dict(id=rid, maker_id=mid, brief_id=bid, piece_id=None, source="suggestion", promotion_id=None,
                                     buyer_contact_id=briefs["buyer_contact_id"].iat[bi], message=None, status=status,
                                     responded_at=resp_at, reminded_at=None, ref=briefs["ref"].iat[bi], created_at=t))
                if ri:
                    match_rows.append(dict(id=_uid(rng), request_id=rid, maker_id=mid, brief_id=bid, level="M1", m1_at=resp_at,
                                           m2_at=None, m3_at=None, next_step=None, deal_value_eur=None, confirmed_by="maker",
                                           follow_up_sent_at=None, ref=briefs["ref"].iat[bi], created_at=resp_at))
                res.append(dict(maker_id=mid, position=pos + 1, score=round(float(score[j]), 4),
                                propensity=round(float(prop[j]), 4), is_promoted=False))
            ev_rows.append(dict(id=_uid(rng), name="results_shown", occurred_at=t, anon_id=_uid(rng), user_id=None, side="buyer",
                                ref=briefs["ref"].iat[bi], experiment="ranker", arm=policy.name, entity_type="brief", entity_id=bid,
                                properties=json.dumps(dict(policy=policy.name, posterior_version=getattr(getattr(policy, "model", None), "version", None),
                                                           n_eligible=len(C), k=k, results=res))))
    flush()

    rr = {k_: np.asarray(v) for k_, v in rec.items()}
    live = (makers["status"] == "live") & makers["takes_commissions"]
    aj = rr["after_join"]
    out = dict(
        policy=policy.name,
        seed=seed,
        briefs_served=len(rr["reward"]),
        accepts_per_brief=rr["reward"].mean(),
        match_fit=float(np.mean(rr["quality"])) if len(rr["quality"]) else np.nan,
        regret=rr["regret"].sum(),
        gini=gini(shown[live.to_numpy()]),
        new_maker_share=rr["new_slot"][aj].mean(),
        new_maker_supply=is_new_maker[live.to_numpy()].mean(),
        new_makers_matched=float(np.mean([mi in first_accept for mi in np.flatnonzero(is_new_maker & live.to_numpy())])),
    )
    daily = pd.DataFrame(dict(day=rr["day"], reward=rr["reward"], regret=rr["regret"], new_slot=rr["new_slot"]))
    result = dict(metrics=out, daily=daily, policy=policy, shown=shown)
    if track:
        result["model_path"] = pd.DataFrame(daily_model)
    if log:
        result["tables"] = dict(requests=pd.DataFrame(req_rows), matches=pd.DataFrame(match_rows), events=pd.DataFrame(ev_rows))
    return result


def race(policies=("random", "fit", "beta_ts", "greedy", "linucb", "lints", "lints_prod"), scenarios=("ample", "tight"),
         seeds=range(5), policy_kw=None, verbose=True):
    rows, dailies = [], []
    for sc in scenarios:
        for seed in seeds:
            world, cand = build(seed, sc)
            for name in policies:
                kw = (policy_kw or {}).get(name, {})
                res = run(make_policy(name, len(world.tables["makers"]), **kw), world, cand, seed)
                rows.append(dict(scenario=sc, **res["metrics"]))
                dailies.append(res["daily"].assign(scenario=sc, policy=name, seed=seed))
            if verbose:
                print(f"  {sc} seed {seed} done", flush=True)
    return pd.DataFrame(rows), pd.concat(dailies, ignore_index=True)


def summarise(df: pd.DataFrame) -> pd.DataFrame:
    cols = ["accepts_per_brief", "match_fit", "regret", "gini", "new_maker_share", "new_makers_matched"]
    g = df.groupby(["scenario", "policy"], sort=False)
    out = g[cols].mean().round(3)
    out.insert(1, "se_accepts", (g["accepts_per_brief"].std() / np.sqrt(g.size())).round(3))
    return out


if __name__ == "__main__":
    t0 = time.time()
    df, _ = race()
    pd.set_option("display.width", 160)
    print("\nSIMULATED DATA. Mean over seeds.\n")
    print(summarise(df).rename(index=POLICY_LABELS, level=1))
    print(f"\n{time.time() - t0:.0f}s")
