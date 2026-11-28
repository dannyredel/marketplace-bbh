-- ClickHouse analytics warehouse: page views and interactions.
-- Run once in the ClickHouse Cloud SQL console. Safe to re-run (IF NOT EXISTS).
-- App data (users, listings, requests, matches) lives in the app database, not here.

CREATE DATABASE IF NOT EXISTS marketplace_analytics;

-- One row per tracked event. Append-only.
CREATE TABLE IF NOT EXISTS marketplace_analytics.events
(
    event_id      UUID DEFAULT generateUUIDv4(),
    event_time    DateTime64(3, 'Europe/Berlin') DEFAULT now64(3),
    received_at   DateTime64(3, 'Europe/Berlin') DEFAULT now64(3),

    -- Who (no names, emails or IPs: privacy note on signup)
    anonymous_id  String,                    -- random id stored in a first-party cookie
    session_id    String,
    user_id       Nullable(String),          -- app user id once signed up
    side          LowCardinality(String) DEFAULT '',  -- 'supply' | 'demand' | ''

    -- What
    event_type    LowCardinality(String),    -- see allowed values below
    page_path     String DEFAULT '',
    element       String DEFAULT '',         -- button/link id for clicks
    listing_id    Nullable(String),
    match_id      Nullable(String),
    properties    Map(String, String),       -- anything else, as strings

    -- Where they came from (one tracked link per channel)
    channel       LowCardinality(String) DEFAULT 'direct',  -- from ?src=
    utm_source    String DEFAULT '',
    utm_medium    String DEFAULT '',
    utm_campaign  String DEFAULT '',
    referrer      String DEFAULT '',

    -- Device
    device_type   LowCardinality(String) DEFAULT '',  -- 'mobile' | 'desktop' | 'tablet'
    user_agent    String DEFAULT ''
)
ENGINE = MergeTree
PARTITION BY toYYYYMMDD(event_time)
ORDER BY (event_type, event_time, anonymous_id);

-- Allowed event_type values (enforced by the app's tracking helper):
--   page_view, click, signup_started, signup_completed,
--   listing_created, listing_viewed, request_sent,
--   match_accepted, match_declined, feedback_submitted

-- People per channel: first channel each visitor arrived from (submission requirement).
CREATE VIEW IF NOT EXISTS marketplace_analytics.visitors_by_channel AS
SELECT
    first_channel AS channel,
    uniqExact(anonymous_id)                                   AS visitors,
    uniqExactIf(anonymous_id, signed_up AND side = 'supply')  AS supply_signups,
    uniqExactIf(anonymous_id, signed_up AND side = 'demand')  AS demand_signups,
    uniqExactIf(anonymous_id, matched)                        AS matched_people
FROM
(
    SELECT
        anonymous_id,
        argMin(channel, event_time)                 AS first_channel,
        anyIf(side, side != '')                     AS side,
        countIf(event_type = 'signup_completed') > 0 AS signed_up,
        countIf(event_type = 'match_accepted') > 0   AS matched
    FROM marketplace_analytics.events
    GROUP BY anonymous_id
)
GROUP BY channel
ORDER BY visitors DESC;

-- Funnel by side: visit -> signup -> listing/request -> match.
CREATE VIEW IF NOT EXISTS marketplace_analytics.funnel AS
SELECT
    side,
    uniqExactIf(anonymous_id, event_type = 'page_view')        AS visited,
    uniqExactIf(anonymous_id, event_type = 'signup_completed') AS signed_up,
    uniqExactIf(anonymous_id, event_type IN ('listing_created', 'request_sent')) AS acted,
    uniqExactIf(anonymous_id, event_type = 'match_accepted')   AS matched
FROM marketplace_analytics.events
WHERE side != ''
GROUP BY side;

-- Events per hour, for the "what happened after each post" chart.
CREATE VIEW IF NOT EXISTS marketplace_analytics.events_hourly AS
SELECT
    toStartOfHour(event_time) AS hour,
    channel,
    event_type,
    count() AS events,
    uniqExact(anonymous_id) AS visitors
FROM marketplace_analytics.events
GROUP BY hour, channel, event_type
ORDER BY hour;
