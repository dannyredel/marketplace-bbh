# Analytics (ClickHouse)

Page views and interactions go to ClickHouse. App data (users, listings, requests, matches) stays in the app database.

## Set up (once)
In ClickHouse Cloud, open the service's **SQL console** and run, in order:
1. `clickhouse/001_schema.sql`: database `marketplace_analytics`, table `events`, three views.
2. `clickhouse/002_writer_user.sql`: an insert-only `tracker` user for the website. Set a real password first.
3. `clickhouse/003_smoke_test.sql` (optional): inserts two test events, shows the views, deletes them.

## Views
| View | Answers |
|---|---|
| `visitors_by_channel` | People per channel, sign-ups per side, matched people (for the submission) |
| `funnel` | Visit → sign-up → listing/request → match, per side |
| `events_hourly` | Activity per hour and channel (what each post did) |

## Website side (not built yet)
The site calls one server-side endpoint that inserts into `events` as `tracker`, using env vars `CLICKHOUSE_URL`, `CLICKHOUSE_USER`, `CLICKHOUSE_PASSWORD`. Credentials never reach the browser. Channel comes from the `?src=` on each tracked link. No names, emails or IP addresses are stored.
