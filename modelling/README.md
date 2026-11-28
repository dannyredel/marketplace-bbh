# modelling

Python: matching, simulation, experiments. Owner: Daniel. **All data here is synthetic.**

## Maker ranking (offline)

Notebook: [notebooks/01_maker_ranking.ipynb](notebooks/01_maker_ranking.ipynb) (generated from `notebooks/build_01.py`). Write-up: [research/2026-11-28-bandit-maker-ranking.md](../research/2026-11-28-bandit-maker-ranking.md).

| Module | What it does |
|---|---|
| `dgp/synth.py` | Synthetic world with **production table and column names** (`categories`, `makers`, `maker_categories`, `briefs`); hidden truth (taste, responsiveness) kept apart |
| `matching/features.py` | DuckDB SQL: hard filters + pair features (`fit`, `budget_ok`, `slack_t`, `verified`, `is_new`); `current_load` rebuilds load from `requests` |
| `bandits/policies.py` | Random, fit score, Beta-TS, greedy, LinUCB, LinTS (+ capacity price, relevance floor, ε-uniform). Each returns a slate **and a propensity per candidate**. `BayesLinear.snapshot()` is the JSON a server would load |
| `bandits/simulate.py` | Online loop with daily feedback; with `log=True` it writes `requests`, `matches` and `events.results_shown` in schema shape |
| `experiments/ope.py` | Off-policy evaluation from the logged tables: IPS, SNIPS, DM, doubly robust, with bootstrap CIs |
| `bandits/sim_maker_ranking.py` | Original toy sim behind `research/img/bandit_results.png` (kept as is) |

### Run
From the repo root:
```bash
pip install -r modelling/requirements.txt
python -m modelling.bandits.simulate                 # policy race table, ~1 min
python modelling/notebooks/build_01.py               # regenerate the notebook from code
jupyter nbconvert --execute --to notebook --inplace --ExecutePreprocessor.kernel_name=base modelling/notebooks/01_maker_ranking.ipynb   # ~2 min
```
Use a kernel whose Python has the requirements (on Daniel's machine that is `base`; the `python3` kernel points to another project's venv). The outputs are `research/img/ranker_*.png`, plus `modelling/data/` (git-ignored): synthetic parquet tables and `posterior_snapshot.json`.

### Libraries (checked on PyPI, 2026-11-28)
- **Own numpy LinTS/LinUCB.** No library combines slates, capacity prices, a fit prior and Monte Carlo propensities; ours is closed form and about 150 lines.
- **scikit-learn** for the reward model in doubly robust OPE. **DuckDB** for feature SQL that ports to the Supabase/ClickHouse export.
- Considered, not used: MABWiser 2.7.4 (fine, but single-arm only), Vowpal Wabbit 9.11.9 (`cb_explore_adf`, industry-grade, more than we need), Open Bandit Pipeline 0.5.7 (last release 2023; risky with numpy 2 / pandas 3). Collaborative filtering (implicit, cornac, LensKit, LightFM) doesn't fit: briefs are one-off, so there is no repeat-interaction matrix.
