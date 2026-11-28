-- Experiment metrics as SQL (piece 4 of the platform plan). Same definitions as web/lib/server/experiment-metrics.ts,
-- which computes the live readout in the app; use this in the Supabase SQL editor (Postgres) or port it to ClickHouse.
-- Parameters: :experiment (e.g. 'ranker'), :started_at (the registry's startedAt). Unit = visitor (anon_id).
-- The test itself (mSPRT always-valid interval) runs on these per-visitor 0/1 outcomes: web/lib/server/stats.ts.

-- 1. Exposed visitors: arm = arm of their first exposure after the start.
with exposed as (
  select distinct on (anon_id) anon_id, arm, created_at as exposed_at
  from events
  where name = 'exposure' and experiment = :experiment and created_at >= :started_at and anon_id is not null
  order by anon_id, created_at
),

-- 2. Briefs they sent after first exposure.
briefs as (
  select x.anon_id, e.entity_id::uuid as brief_id
  from exposed x
  join events e on e.name = 'brief_sent' and e.anon_id = x.anon_id and e.created_at >= x.exposed_at
),

-- 3. Per-visitor outcomes.
per_visitor as (
  select
    x.anon_id,
    x.arm,
    (count(b.brief_id) > 0)::int as sent_brief,
    -- ranker_m1: any request from their briefs accepted within 48 h
    coalesce(bool_or(r.status = 'accepted' and r.responded_at <= r.created_at + interval '48 hours'), false)::int as m1,
    -- still open: a pending request younger than 48 h and no accept yet (excluded from m1)
    coalesce(bool_or(r.status = 'pending' and r.created_at > now() - interval '48 hours'), false) as m1_pending,
    count(r.id) filter (where r.status <> 'pending' or r.created_at <= now() - interval '48 hours') as resolved_requests,
    count(r.id) filter (where r.status <> 'accepted' and (r.status <> 'pending' or r.created_at <= now() - interval '48 hours')) as declined_requests
  from exposed x
  left join briefs b on b.anon_id = x.anon_id
  left join requests r on r.brief_id = b.brief_id
  group by x.anon_id, x.arm
)

-- 4. Per arm: exposures, brief-sent rate, M1 rate (pending excluded), decline-rate guardrail.
select
  arm,
  count(*)                                                     as visitors,
  avg(sent_brief)                                              as brief_sent_rate,
  count(*) filter (where m1 = 0 and m1_pending)                as m1_pending,
  avg(m1) filter (where not (m1 = 0 and m1_pending))           as m1_rate,
  sum(declined_requests)::float / nullif(sum(resolved_requests), 0) as decline_rate
from per_visitor
group by arm
order by arm;
