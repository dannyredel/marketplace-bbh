-- Artist information sheet + questions buyers asked that the sheet couldn't answer + all buyer images on a brief.
-- Proposed by Dylan's branch; Daniel reviews and applies.

-- 1. Information sheet: answers keyed by question id (see web/lib/shared/commission-info.ts),
--    plus "faq": [{ q, a }] built from questions the artist answered. Public (shown on the profile).
alter table public.makers add column commission_info jsonb not null default '{}'::jsonb;
grant update (commission_info) on public.makers to authenticated;

-- 2. Questions the "Ask about this artist" assistant couldn't answer from the sheet.
create table public.maker_questions (
  id           uuid primary key default gen_random_uuid(),
  maker_id     uuid not null references public.makers(id) on delete cascade,
  question     text not null check (char_length(question) between 3 and 500),
  answer       text,
  status       text not null default 'open' check (status in ('open', 'answered', 'dismissed')),
  anon_id      text,
  ref          text,
  created_at   timestamptz not null default now(),
  answered_at  timestamptz
);
create index on public.maker_questions (maker_id, status);
alter table public.maker_questions enable row level security;

-- The artist sees and answers their own questions; inserts come from the server (admin client) only.
create policy "maker reads own questions" on public.maker_questions for select to authenticated
  using (maker_id = (select public.my_maker_id()));
create policy "maker answers own questions" on public.maker_questions for update to authenticated
  using (maker_id = (select public.my_maker_id())) with check (maker_id = (select public.my_maker_id()));
revoke insert, update, delete on public.maker_questions from anon, authenticated;
grant update (answer, status, answered_at) on public.maker_questions to authenticated;

-- 3. All of a buyer's own images on a brief (reference_image_path keeps the first, for compatibility).
alter table public.briefs add column reference_image_paths text[] not null default '{}';
