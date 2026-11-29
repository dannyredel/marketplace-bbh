-- Experiments console: live overrides for experiments registered in web/lib/shared/experiments.ts, plus an audit log.
-- The code registry stays the default (variants, metrics, tau); this table only holds what the admin can change
-- without a deploy: status, weights and the start of the current phase. Server-only (admin client), like events.

create table public.experiment_settings (
  key         text primary key,                 -- matches Experiment.key in the code registry
  status      text not null check (status in ('draft', 'running', 'stopped')),
  weights     jsonb not null,                   -- {"<variant key>": share, ...}, sums to 1
  started_at  timestamptz,                      -- start of the current phase (readouts count exposures from here)
  updated_at  timestamptz not null default now(),
  updated_by  text
);

create table public.experiment_changes (
  id          uuid primary key default gen_random_uuid(),
  key         text not null,
  change      jsonb not null,                   -- {"status": [old, new], "weights": [old, new], "new_phase": true}
  reason      text,
  changed_by  text,
  created_at  timestamptz not null default now()
);
create index on public.experiment_changes (key, created_at desc);

alter table public.experiment_settings enable row level security;
alter table public.experiment_changes  enable row level security;
-- No policies: only the server (secret key) reads and writes these, from the admin console.
revoke all on public.experiment_settings, public.experiment_changes from anon, authenticated;
