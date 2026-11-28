# Repo structure and ownership

Date: 2026-11-28 (Sat 15:35) · Source: claude.ai planning thread · For: Claude Code to set up now
Context: build plan in `_inbox/2026-11-28-build-plan.md`. Daniel owns backend, engine and data. Dylan owns frontend, design and growth.

## Task for Claude Code

Create this folder layout at the repo root. Keep existing files (`challenge.md`, `CLAUDE.md`, `README.md`, `docs/`, `_inbox/`). Add a one-line `README.md` in each new folder saying what goes there and who owns it, and add the layout and ownership table to `CLAUDE.md`.

```
marketplace-bbh/
├── web/                  # The Next.js app (deployed to Vercel, root dir = web)
│   ├── app/              # Pages and layouts                          → Dylan
│   ├── components/       # UI components                              → Dylan
│   ├── app/api/          # API routes: requests, accept/decline, intro → Daniel
│   ├── lib/server/       # Supabase server client, email, matching calls → Daniel
│   └── lib/shared/       # Types generated from the schema             → Daniel writes, both use
├── supabase/             # Backend source of truth                     → Daniel
│   ├── SCHEMA.md         # Tables + fields in plain words (write FIRST; Dylan designs against it)
│   ├── migrations/       # SQL migrations, RLS policies
│   └── seed/             # Example makers/pieces (clearly marked as examples)
├── design/               # Visual design                               → Dylan
│   ├── DESIGN.md         # Design system exported from Stitch
│   ├── DESIGN-BRIEF.md   # Art direction
│   ├── stitch/           # Stitch exports (HTML/PNG), reference only, not copied into web/
│   └── refs/             # Moodboard screenshots
├── modelling/            # Python: matching, simulation, experiments    → Daniel
│   ├── dgp/              # Synthetic data generating process
│   ├── matching/         # Ranker: filters + embeddings
│   ├── bandits/          # Thompson / LinUCB simulation, fairness metrics
│   ├── experiments/      # A/B designs, assignment, readouts
│   └── notebooks/        # Exploration; results that matter get copied to docs/plan
├── analytics/            # Events + dashboard                           → Daniel
│   ├── events.md         # Event names and fields
│   └── clickhouse/       # Table definitions and dashboard queries
├── research/             # Papers and method notes                      → Daniel
│   ├── recsys.md         # Two-sided recommendation, cold start
│   ├── matching.md       # Matching markets, reciprocal recommendation
│   ├── bandits.md        # Contextual bandits, off-policy evaluation, propensity logging
│   └── ab-testing.md     # Small-n experiments, marketplace interference
├── growth/               # Go-to-market                                 → Dylan
│   ├── channels.md       # One link per channel (?ref=...) and what it's for
│   ├── outreach/         # Message templates (1:1, never mass)
│   └── crm/              # Exports of the contacts sheet (no personal data committed, see below)
├── docs/                 # Existing: ideas/, plan/ (pitch, learnings.md), tasks/TASKS.md
└── _inbox/               # Existing: drop zone, processed per _inbox/README.md
```

## Ownership rules (to avoid stepping on each other)

| Area | Owner | The other person |
|---|---|---|
| `supabase/`, `web/app/api/`, `web/lib/server/`, `modelling/`, `analytics/`, `research/` | Daniel | Reads only |
| `web/app/` (pages), `web/components/`, `design/`, `growth/` | Dylan | Reads only |
| `web/lib/shared/` (types), `docs/` | Both | Small changes, merge often |

- **Contract between the two halves:** `supabase/SCHEMA.md` + `web/lib/shared/` types. If a field changes, the owner tells the other person first.
- **Git:** each person works on their own branch (`daniel/...`, `dylan/...`) and merges to `main` at least every 2 hours (at each sync). `main` auto-deploys.
- **Secrets:** API keys only in `.env.local` (git-ignored) and Vercel env vars. Add a `.env.example` with key names only.
- **Personal data:** never commit real names, emails or phone numbers (CRM exports included). Add `growth/crm/*.csv` to `.gitignore`.
