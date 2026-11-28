"""
Synthetic marketplace shaped like our Supabase tables (see supabase/SCHEMA.md).

Everything here is invented. Use it to build and test the ranker offline; never put these numbers
next to real ones.

What you get from `make_world(cfg, seed)`:
  world.tables  dict of pandas DataFrames with the *same column names as production*:
                categories, makers, maker_categories, briefs
                (requests, matches and events are written later by the simulator, as the product would)
  world.truth   hidden quantities the policies never see: maker style vectors, maker responsiveness,
                brief taste vectors. Only the simulator (to draw accepts) and the evaluation use them.

Acceptance model (the "truth" the bandit tries to learn), on the logit scale:
  logit P(accept) = -1.2 + 2.5 * cos(taste, style) + 0.8 * budget_ok + 0.4 * slack_t
                    - 1.0 * load_ratio + u_maker
The observed fit score is the cosine of *noisy* embeddings, our stand-in for Gemini similarity.
"""
from __future__ import annotations

import uuid
from dataclasses import dataclass, field
from datetime import datetime, timedelta

import numpy as np
import pandas as pd

# Sub-categories from docs/plan/categories-draft.md, with Christmas-season demand weights.
CATEGORIES = [
    # slug, name, parent, demand weight
    ("painting", "Painting", "wall-art", 0.18),
    ("illustration", "Illustration", "wall-art", 0.12),
    ("portrait-people", "People", "portraits", 0.12),
    ("portrait-pets", "Pets", "portraits", 0.16),
    ("vases-vessels", "Vases & vessels", "ceramics-glass", 0.12),
    ("tableware", "Tableware", "ceramics-glass", 0.10),
    ("custom-jewellery", "Custom & engagement", "jewellery", 0.12),
    ("small-wood", "Small wood objects", "furniture-wood", 0.08),
]
PARENTS = {"wall-art": "Wall art", "portraits": "Portraits", "ceramics-glass": "Ceramics & glass",
           "jewellery": "Jewellery", "furniture-wood": "Furniture & wood"}
BUDGET_BANDS = ["<100", "100-300", "300-800", "800+"]
BAND_LO = np.array([0, 100, 300, 800])
BAND_HI = np.array([100, 300, 800, 3000])
DISTRICTS = ["Neukölln", "Kreuzberg", "Friedrichshain", "Prenzlauer Berg", "Wedding", "Mitte", "Schöneberg"]
REFS = ["ig-dm", "fb-expats", "reddit", "udk", "weissensee", "mauerpark-qr", "linkedin", "whatsapp", "friends", "direct"]
STYLE_WORDS = ["minimal", "earthy", "playful", "bold", "muted", "botanical", "geometric", "romantic",
               "rustic", "colourful", "monochrome", "vintage", "abstract", "realistic", "soft", "graphic"]
USES = ["wall", "living-room", "bedroom", "kitchen", "office", "gift", "wearable"]

# True acceptance coefficients (logit scale). Policies never read these.
TRUE_COEF = dict(intercept=-1.2, cos=2.5, budget_ok=0.8, slack_t=0.4, load_ratio=-1.0)


@dataclass
class Config:
    n_makers: int = 90
    n_start: int = 65            # live from day 0; the rest join on `join_day` (cold start)
    join_day: int = 20
    n_days: int = 60             # one "season": two calendar months, so capacity resets once
    briefs_per_day: int = 50     # feedback arrives once a day, so this is the batch size
    d_latent: int = 8            # latent taste/style space
    emb_noise: float = 0.35      # how noisy our embedding fit is versus true taste fit
    resp_sd: float = 0.9         # spread of maker responsiveness u (logit scale)
    cap_range: tuple = (30, 45)  # monthly_capacity: accepts per month
    second_category_p: float = 0.7
    start: datetime = datetime(2026, 11, 1)


@dataclass
class World:
    cfg: Config
    tables: dict
    truth: dict = field(repr=False)

    @property
    def maker_idx(self) -> dict:
        return {m: i for i, m in enumerate(self.tables["makers"]["id"])}

    @property
    def brief_idx(self) -> dict:
        return {b: i for i, b in enumerate(self.tables["briefs"]["id"])}


def _uuid(rng) -> str:
    return str(uuid.UUID(bytes=rng.bytes(16), version=4))


def _unit(x):
    return x / np.linalg.norm(x, axis=-1, keepdims=True)


def make_world(cfg: Config | None = None, seed: int = 0) -> World:
    cfg = cfg or Config()
    rng = np.random.default_rng(seed)
    M, D = cfg.n_makers, cfg.d_latent

    # categories (two levels, as in the schema)
    parent_ids = {p: _uuid(rng) for p in PARENTS}
    cat_rows = [dict(id=parent_ids[p], slug=p, name=n, parent_id=None, sort_order=i) for i, (p, n) in enumerate(PARENTS.items())]
    cat_ids = {}
    for i, (slug, name, parent, _) in enumerate(CATEGORIES):
        cat_ids[slug] = _uuid(rng)
        cat_rows.append(dict(id=cat_ids[slug], slug=slug, name=name, parent_id=parent_ids[parent], sort_order=i))
    categories = pd.DataFrame(cat_rows)

    # makers
    style = _unit(rng.normal(size=(M, D)))
    u = rng.normal(0, cfg.resp_sd, M)
    emb_m = _unit(style + rng.normal(0, cfg.emb_noise, (M, D)))
    price_band = rng.integers(0, 4, M)
    price_min = (BAND_LO[price_band] * rng.uniform(0.8, 1.1, M) + 20).round(-1).astype(int)
    price_max = (BAND_HI[price_band] * rng.uniform(0.9, 1.4, M)).round(-1).astype(int)
    join_day = np.where(np.arange(M) < cfg.n_start, 0, cfg.join_day)
    created = [cfg.start + timedelta(days=int(d), hours=int(rng.integers(8, 20))) for d in join_day]
    created = [c - timedelta(days=int(rng.integers(1, 30))) if d == 0 else c for c, d in zip(created, join_day)]
    makers = pd.DataFrame(dict(
        id=[_uuid(rng) for _ in range(M)],
        user_id=[_uuid(rng) for _ in range(M)],
        status=np.where(rng.random(M) < 0.95, "live", "pending"),
        alias=[f"Synthetic maker {i:02d}" for i in range(M)],
        slug=[f"synthetic-maker-{i:02d}" for i in range(M)],
        district=rng.choice(DISTRICTS, M),
        ships=rng.random(M) < 0.6,
        price_min=price_min,
        price_max=price_max,
        takes_commissions=rng.random(M) < 0.93,
        customisation_level=rng.choice(["as-is", "variations", "fully-bespoke"], M, p=[0.15, 0.45, 0.4]),
        lead_time_days=rng.choice([5, 7, 10, 14, 21, 28], M),
        monthly_capacity=rng.integers(cfg.cap_range[0], cfg.cap_range[1] + 1, M),
        phone_verified_at=[c + timedelta(hours=2) if rng.random() < 0.6 else pd.NaT for c in created],
        approved_at=[c + timedelta(hours=5) for c in created],
        created_at=created,
        embedding=[e.tolist() for e in emb_m],
        is_example=False,
        ref=rng.choice(REFS, M),
    ))

    # maker_categories: one primary, sometimes a sibling in the same parent
    slugs = [c[0] for c in CATEGORIES]
    primary = rng.integers(0, len(slugs), M)
    mc = []
    for i in range(M):
        mc.append((makers.id[i], cat_ids[slugs[primary[i]]]))
        if rng.random() < cfg.second_category_p:
            sib = [j for j, c in enumerate(CATEGORIES) if c[2] == CATEGORIES[primary[i]][2] and j != primary[i]]
            if sib:
                mc.append((makers.id[i], cat_ids[slugs[rng.choice(sib)]]))
    maker_categories = pd.DataFrame(mc, columns=["maker_id", "category_id"])

    # briefs
    B = cfg.n_days * cfg.briefs_per_day
    taste = _unit(rng.normal(size=(B, D)))
    emb_b = _unit(taste + rng.normal(0, cfg.emb_noise, (B, D)))
    word_vecs = _unit(rng.normal(size=(len(STYLE_WORDS), D)))
    day = np.repeat(np.arange(cfg.n_days), cfg.briefs_per_day)
    sec = np.concatenate([np.sort(rng.choice(np.arange(8 * 3600, 23 * 3600), cfg.briefs_per_day, replace=False))
                          for _ in range(cfg.n_days)])
    created_b = [cfg.start + timedelta(days=int(d), seconds=int(s)) for d, s in zip(day, sec)]
    w = np.array([c[3] for c in CATEGORIES]); w = w / w.sum()
    bcat = rng.choice(len(slugs), B, p=w)
    band = rng.choice(4, B, p=[0.2, 0.4, 0.3, 0.1])
    lead = rng.choice([10, 14, 21, 30, 45, 60], B, p=[0.1, 0.2, 0.25, 0.2, 0.15, 0.1])
    words = [list(np.array(STYLE_WORDS)[np.argsort(-word_vecs @ t)[:2]]) for t in taste]
    briefs = pd.DataFrame(dict(
        id=[_uuid(rng) for _ in range(B)],
        buyer_contact_id=[_uuid(rng) for _ in range(B)],
        category_ids=[[cat_ids[slugs[c]]] for c in bcat],
        uses=[list(rng.choice(USES, 2, replace=False)) for _ in range(B)],
        for_whom=rng.choice(["partner", "parent", "friend", "myself", "home"], B),
        budget_band=np.array(BUDGET_BANDS)[band],
        deadline=[(c + timedelta(days=int(l))).date() for c, l in zip(created_b, lead)],
        style_words=words,
        description=[f"Synthetic brief: {CATEGORIES[c][1].lower()}, {' and '.join(ws)}, budget {BUDGET_BANDS[b]}"
                     for c, ws, b in zip(bcat, words, band)],
        input_mode=rng.choice(["form", "chat", "voice"], B, p=[0.6, 0.25, 0.15]),
        status="open",
        embedding=[e.tolist() for e in emb_b],
        ref=rng.choice(REFS, B),
        created_at=created_b,
    ))

    truth = dict(maker_style=style, maker_u=u, brief_taste=taste)
    return World(cfg, dict(categories=categories, makers=makers, maker_categories=maker_categories, briefs=briefs), truth)


def true_p_accept(world: World, b_idx, m_idx, budget_ok, slack_t, load_ratio):
    """Hidden truth: P(maker accepts | brief, maker, current load). Vectorised over candidate rows."""
    t = world.truth
    cos = np.einsum("ij,ij->i", t["brief_taste"][b_idx], t["maker_style"][m_idx])
    c = TRUE_COEF
    z = (c["intercept"] + c["cos"] * cos + c["budget_ok"] * budget_ok + c["slack_t"] * slack_t
         + c["load_ratio"] * load_ratio + t["maker_u"][m_idx])
    return 1 / (1 + np.exp(-z))


def true_cos(world: World, b_idx, m_idx):
    t = world.truth
    return np.einsum("ij,ij->i", t["brief_taste"][b_idx], t["maker_style"][m_idx])
