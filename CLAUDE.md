# marketplace-bbh

Big Berlin Hack two-sided marketplace. Deadline **Sunday 14:00**. Full brief: [challenge.md](challenge.md).

## Inbox workflow

The team drops raw input into `_inbox/`. When asked to process the inbox (or when new files are noticed there), follow the routing rules in [_inbox/README.md](_inbox/README.md):

- Split mixed notes into the relevant destinations; merge into existing files rather than creating duplicates.
- Tasks go into `docs/tasks/TASKS.md` as checklist items with owner and status.
- User feedback goes into `docs/plan/learnings.md`, including what we changed because of it.
- Move each original to its destination, or to `_inbox/processed/` if it was only instructions; log it in `_inbox/processed/LOG.md`. Never delete.
- Report a short summary of what went where.

## Constraints from the rules

No spam, no paid ads, no rewarding signups, privacy note on signup, no holding money, everything built this weekend.

## Layout and ownership

Daniel owns backend, engine and data. Dylan owns frontend, design and growth.

```
web/              Next.js app (Vercel root dir = web)
  app/            pages, layouts                       → Dylan
  components/     UI components                        → Dylan
  app/api/        API routes (requests, accept, intro) → Daniel
  lib/server/     Supabase server client, email, matching → Daniel
  lib/shared/     types from the schema                → Daniel writes, both use
supabase/         SCHEMA.md, migrations/, seed/        → Daniel
design/           DESIGN.md, DESIGN-BRIEF.md, TOOLING.md, stitch/, refs/ → Dylan
modelling/        dgp/, matching/, bandits/, experiments/, notebooks/ → Daniel
analytics/        events.md, clickhouse/               → Daniel
research/         recsys, matching, bandits, ab-testing notes → Daniel
growth/           channels.md, outreach/, crm/         → Dylan
business/         model, ads, lock-in, ICP notes       → Dylan (Daniel contributes)
docs/             ideas/, plan/ (build-plan, learnings), tasks/TASKS.md → both
_inbox/           drop zone
```

| Area | Owner | Other person |
|---|---|---|
| `supabase/`, `web/app/api/`, `web/lib/server/`, `modelling/`, `analytics/`, `research/` | Daniel | reads only |
| `web/app/` (pages), `web/components/`, `design/`, `growth/`, `business/` | Dylan | reads only (Daniel adds to `business/`) |
| `web/lib/shared/`, `docs/` | both | small changes, merge often |

- **Contract between halves:** `supabase/SCHEMA.md` + `web/lib/shared/` types. If a field changes, the owner tells the other person first.
- **Git:** branches `daniel/...` and `dylan/...`; merge to `main` at least every 2 h (at each sync). `main` auto-deploys.
- **Merging (Vercel Hobby plan):** Vercel only deploys commits authored by Daniel. So **Dylan never merges to `main` himself** (no push to `main`, no merging his own PR). Dylan pushes a `dylan/...` branch and opens a PR; **Daniel merges it with "Create a merge commit"** (not squash, not rebase), so the commit on `main` is Daniel's and deploys. Dylan previews locally with `npm run dev` (Vercel preview links fail for his branches).
- **Secrets:** only in `web/.env.local` (git-ignored) and Vercel env vars. Key names in `.env.example`.
- **Personal data:** never commit real names, emails or phone numbers. `growth/crm/*.csv` is git-ignored.
