# web

The Next.js 16 app, deployed to Vercel (root directory = `web`). Pages/components → Dylan; `app/api/`, `lib/server/` → Daniel. Next 16 differs from older versions (e.g. `proxy.ts` instead of middleware, session reads inside `<Suspense>`): read `AGENTS.md` and `node_modules/next/dist/docs/` before writing code.

## Run locally

1. `cd web && npm install`
2. Fill in `web/.env.local` (git-ignored; key names in `../.env.example`).
3. `npm run dev` → http://localhost:3000

## What's wired up

| Path | What |
|---|---|
| `proxy.ts` | Refreshes the login session; sets `bbh_anon` and first-touch `bbh_ref` cookies from `?ref=`; logs `visit` events |
| `lib/server/supabase.ts` | `createServerSupabase()` (as the user, RLS) and `createAdminSupabase()` (secret key, server only) |
| `lib/server/tracking.ts` | `getTracking()` → `{ ref, anonId }` to copy onto new rows; `logEvent()` |
| `lib/shared/supabase-browser.ts` | Browser client for Client Components |
| `lib/shared/database.types.ts` | Generated from the live schema |
| `app/login` | Maker magic-link login with privacy consent (stored on the auth user with the `ref`) |
| `app/auth/callback`, `app/auth/confirm` | Magic-link landing (code flow / token-hash flow) |
| `app/dashboard` | Placeholder maker dashboard (proves login works) |
| `app/privacy` | Privacy note |
