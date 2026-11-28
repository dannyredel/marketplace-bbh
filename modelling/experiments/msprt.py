"""
Always-valid A/B readouts: mixture sequential probability ratio test (mSPRT) for a difference in conversion rates.

Johari, Pekelis & Walsh (2017), "Always valid inference: bringing sequential analysis to A/B testing" (the
normal-mixture mSPRT behind Optimizely's stats engine). With theta_hat = p_B - p_A and its variance V:
    Lambda_n = sqrt(V / (V + tau^2)) * exp(tau^2 * theta_hat^2 / (2 V (V + tau^2)))
    always-valid p_n = min(p_{n-1}, 1 / Lambda_n)                      (running minimum over looks)
    confidence sequence: theta_hat +- sqrt(V (V + tau^2) / tau^2 * (log((V + tau^2) / V) - 2 log alpha))
tau = the effect size we care about, fixed in advance. You can look after every visitor and the false-positive
rate stays <= alpha. The TypeScript port is web/lib/server/stats.ts; check_against_ts() compares the two.

Run: python -m modelling.experiments.msprt     (A/A peeking simulation + figure, ~30 s)
"""
from __future__ import annotations

import numpy as np

MIN_PER_ARM = 5


def msprt_step(sa, na, sb, nb, tau=0.1, alpha=0.05):
    """One look. Returns (theta_hat, 1/Lambda, ci_lo, ci_hi) or None if too little data."""
    if na < MIN_PER_ARM or nb < MIN_PER_ARM:
        return None
    pa, pb = sa / na, sb / nb
    # Floor the variance so 0/n or n/n doesn't give V = 0 (use p in [0.5/n, 1 - 0.5/n]).
    pa_v = min(max(pa, 0.5 / na), 1 - 0.5 / na)
    pb_v = min(max(pb, 0.5 / nb), 1 - 0.5 / nb)
    V = pa_v * (1 - pa_v) / na + pb_v * (1 - pb_v) / nb
    t2 = tau * tau
    theta = pb - pa
    log_lam = 0.5 * np.log(V / (V + t2)) + t2 * theta * theta / (2 * V * (V + t2))
    half = np.sqrt(V * (V + t2) / t2 * (np.log((V + t2) / V) - 2 * np.log(alpha)))
    return theta, float(np.exp(-log_lam)), theta - half, theta + half


def readout(outcomes_a, outcomes_b, tau=0.1, alpha=0.05):
    """Sequential readout over units in arrival order (each list = 0/1 outcomes in time order, looked at after every unit)."""
    seq = sorted([(i, 0, y) for i, y in enumerate(outcomes_a)] + [(i, 1, y) for i, y in enumerate(outcomes_b)], key=lambda r: (r[0], r[1]))
    s, n, p = [0, 0], [0, 0], 1.0
    last = None
    for _, arm, y in seq:
        s[arm] += y; n[arm] += 1
        step = msprt_step(s[0], n[0], s[1], n[1], tau, alpha)
        if step:
            p = min(p, step[1]); last = step
    return dict(p_value=p, theta=last[0] if last else None, ci=(last[2], last[3]) if last else None,
                significant=p < alpha)


def aa_peeking_sim(n_per_arm=60, rate=0.30, lift=0.0, peek_every=5, runs=2000, tau=0.1, alpha=0.05, seed=0):
    """False-positive rate (lift=0) or power (lift>0) of a naive z-test vs mSPRT when you peek every `peek_every` units per arm."""
    from scipy.stats import norm
    rng = np.random.default_rng(seed)
    naive_hits = msprt_hits = 0
    z = norm.ppf(1 - alpha / 2)
    for _ in range(runs):
        a = rng.random(n_per_arm) < rate
        b = rng.random(n_per_arm) < rate + lift
        naive = msp = False
        p_run = 1.0
        for n in range(peek_every, n_per_arm + 1, peek_every):
            sa, sb = a[:n].sum(), b[:n].sum()
            pa, pb = sa / n, sb / n
            pp = (sa + sb) / (2 * n)
            se = np.sqrt(max(pp * (1 - pp) * 2 / n, 1e-12))
            if abs(pb - pa) / se > z:
                naive = True
            st = msprt_step(sa, n, sb, n, tau, alpha)
            if st:
                p_run = min(p_run, st[1])
                if p_run < alpha:
                    msp = True
        naive_hits += naive; msprt_hits += msp
    return naive_hits / runs, msprt_hits / runs


def check_against_ts():
    """Reference values the TS port must reproduce (also printed by the __main__ block)."""
    cases = [(6, 20, 11, 20), (30, 100, 45, 100), (3, 12, 3, 12), (0, 8, 4, 9)]
    return [(c, [round(float(x), 6) for x in msprt_step(*c, tau=0.1, alpha=0.05)]) for c in cases]


if __name__ == "__main__":
    import matplotlib; matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    from pathlib import Path
    print("reference values (sa, na, sb, nb) -> theta, 1/Lambda, lo, hi")
    for c, v in check_against_ts():
        print(" ", c, v)
    rows = []
    for n in (60, 200, 500):
        fp_naive, fp_m = aa_peeking_sim(n_per_arm=n, lift=0.0, runs=2000)
        pw_naive, pw_m = aa_peeking_sim(n_per_arm=n, lift=0.15, runs=1000, seed=1)
        rows.append((n, fp_naive, fp_m, pw_naive, pw_m))
        print(f"n/arm={n:4d}  false positives: naive {fp_naive:.1%}, mSPRT {fp_m:.1%} | power (+15 pp): naive {pw_naive:.0%}, mSPRT {pw_m:.0%}")
    ns = [r[0] for r in rows]
    fig, ax = plt.subplots(figsize=(7, 3.6), dpi=140)
    ax.plot(ns, [r[1] for r in rows], "o-", color="#f47230", lw=2, label="Naive z-test, peeking every 5 visitors")
    ax.plot(ns, [r[2] for r in rows], "o-", color="#257de0", lw=2, label="mSPRT (always valid)")
    ax.axhline(0.05, color="#999", ls=":", lw=1); ax.text(ns[-1], 0.055, "5% promised", ha="right", fontsize=8, color="#666")
    for r in rows:
        ax.text(r[0], r[1] + 0.015, f"{r[1]:.0%}", ha="center", fontsize=8)
    ax.set_xlabel("Visitors per arm"); ax.set_ylabel("False-positive rate (A/A test)")
    ax.set_title("Peeking at a naive A/B test creates fake wins", loc="left", fontsize=11, fontweight="bold")
    ax.spines[["top", "right"]].set_visible(False); ax.set_ylim(0, max(r[1] for r in rows) + 0.08)
    ax.legend(frameon=False, fontsize=8, loc="center right")
    fig.text(0.99, 0.01, "SIMULATED DATA · 30% base rate, 2,000 A/A runs", ha="right", fontsize=7, color="#666")
    fig.tight_layout()
    out = Path(__file__).resolve().parents[2] / "research" / "img" / "msprt_peeking.png"
    fig.savefig(out); print("saved", out)
