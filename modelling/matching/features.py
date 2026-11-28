"""
Pair features phi(brief, maker) and hard filters, written as DuckDB SQL over tables with production
column names. The same SQL runs on a Supabase / ClickHouse export later: register the real tables
under the same names.

Two parts:
  candidate_pairs(con)  static per (brief, maker): hard filters + fit, budget_ok, lead slack,
                        verified, is_new. One query for all briefs.
  current_load(con)     dynamic: accepted requests for the maker in the brief's calendar month,
                        created before the brief. The simulator tracks this in numpy; this SQL
                        rebuilds it from the `requests` table (used for OPE and as a check).
"""
from __future__ import annotations

import duckdb
import numpy as np
import pandas as pd

from modelling.dgp.synth import BAND_HI, BAND_LO, BUDGET_BANDS

SHARED_FEATURES = ["fit", "budget_ok", "slack_t", "load_ratio", "verified"]

CANDIDATES_SQL = """
with bands as (select * from budget_bands)
select
  b.id                              as brief_id,
  m.id                              as maker_id,
  b.b_idx, m.m_idx,
  b.created_at                      as brief_at,
  list_cosine_similarity(b.embedding, m.embedding) as fit,
  case when (m.price_min + m.price_max) / 2 between bands.lo and bands.hi then 1 else 0 end as budget_ok,
  date_diff('day', b.created_at::date, b.deadline) - m.lead_time_days as slack_days,
  tanh((date_diff('day', b.created_at::date, b.deadline) - m.lead_time_days) / 14.0) as slack_t,
  case when m.phone_verified_at is not null and m.phone_verified_at <= b.created_at then 1 else 0 end as verified,
  case when date_diff('day', m.created_at, b.created_at) < 14 then 1 else 0 end as is_new,
  m.monthly_capacity
from briefs b
join bands on bands.band = b.budget_band
cross join makers m
where m.status = 'live'
  and m.takes_commissions
  and m.created_at <= b.created_at                                       -- maker existed
  and m.price_min <= bands.hi                                            -- buyer can afford their cheapest
  and date_diff('day', b.created_at::date, b.deadline) >= m.lead_time_days -- can deliver in time
  and exists (select 1 from maker_categories mc
              where mc.maker_id = m.id and list_contains(b.category_ids, mc.category_id))
order by b.created_at, m.m_idx
"""

LOAD_SQL = """
select c.brief_id, c.maker_id, count(r.id) as load
from cand c
left join requests r
  on r.maker_id = c.maker_id
 and r.status = 'accepted'
 and date_trunc('month', r.created_at) = date_trunc('month', c.brief_at)
 and r.created_at < c.brief_at
group by all
"""


def connect(tables: dict) -> duckdb.DuckDBPyConnection:
    """Register DataFrames as DuckDB views under their production names (plus idx helper columns)."""
    con = duckdb.connect()
    t = dict(tables)
    t["makers"] = t["makers"].assign(m_idx=np.arange(len(t["makers"])))
    t["briefs"] = t["briefs"].assign(b_idx=np.arange(len(t["briefs"])))
    t["budget_bands"] = pd.DataFrame(dict(band=BUDGET_BANDS, lo=BAND_LO, hi=BAND_HI))
    for name, df in t.items():
        con.register(name, df)
    return con


def candidate_pairs(con) -> pd.DataFrame:
    df = con.sql(CANDIDATES_SQL).df()
    df["brief_at"] = pd.to_datetime(df["brief_at"])
    return df


def current_load(con, cand: pd.DataFrame) -> pd.DataFrame:
    con.register("cand", cand[["brief_id", "maker_id", "brief_at"]])
    return con.sql(LOAD_SQL).df()
