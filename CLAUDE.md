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

**Anonymity rule (Dylan, non-negotiable):** a collector can reach a creator **only with a brief** (`/brief` → `POST /api/briefs`). Both sides stay anonymous in every scenario: never show, email or exchange names, emails, phone numbers, websites, social handles or any other contact details between them; no reply-to the other side in emails; no direct message forms. All free text one side writes and the other sees goes through `redactContacts()` (`web/lib/shared/no-contact.ts`).

## Layout and ownership

**Working mode (from Sat night, testing phase): full-stack by feature.** Either of us can change any folder; a fix touches the page *and* the code behind it in one PR. Split work by feature (e.g. "Dylan: brief flow, Daniel: dashboard"), not by layer, and say who is on what at each sync. Pull `main` often, keep PRs small.

```
web/              Next.js app (Vercel root dir = web). Two experiences, one account: marketplace (buyers, `/`, header in components/site-header.tsx) and **Mecenas Studio** (artists, `/studio`, own layout; `/dashboard` redirects there). Switch with `/mode?to=studio|buy`. Admin has its own layout.
supabase/         SCHEMA.md, migrations/, seed/
design/           Stitch exports, design notes
modelling/        dgp/, matching/, bandits/, experiments/, notebooks/ (Daniel)
analytics/        events.md, clickhouse/ (Daniel)
research/         method notes (Daniel)
growth/           channels.md, outreach/, crm/ (Dylan leads)
business/         model, ads, lock-in, ICP notes (Dylan leads)
docs/             ideas/, plan/ (build-plan, learnings), tasks/TASKS.md
_inbox/           drop zone
```

- **Schema changes:** tell the other person first. Add a migration in `supabase/migrations/` and say so at the top of the PR. **Daniel applies the migration to Supabase before merging** (`npx supabase db push --remote`), then regenerates `web/lib/shared/database.types.ts`. Keep `supabase/SCHEMA.md` in sync.
- **Git:** branches `daniel/...` and `dylan/...`; merge to `main` at least every 2 h (at each sync). `main` auto-deploys.
- **Merging (Vercel Hobby plan):** Vercel only deploys commits authored by Daniel. So **Dylan never merges to `main` himself** (no push to `main`, no merging his own PR). Dylan pushes a `dylan/...` branch and opens a PR; **Daniel merges it with "Create a merge commit"** (not squash, not rebase), so the commit on `main` is Daniel's and deploys. Dylan previews locally with `npm run dev` (Vercel preview links fail for his branches).
- **Secrets:** only in `web/.env.local` (git-ignored) and Vercel env vars; shared privately, never via GitHub. Key names in `.env.example`. Local tests with the Resend key send **real emails**.
- **Personal data:** never commit real names, emails or phone numbers. `growth/crm/*.csv` is git-ignored.
