-- Insert-only user for the website's tracking endpoint.
-- Replace the password before running, and store it only as a Vercel environment
-- variable (CLICKHOUSE_PASSWORD). Never commit it.

CREATE USER IF NOT EXISTS tracker IDENTIFIED BY 'REPLACE_WITH_A_STRONG_PASSWORD';
GRANT INSERT ON marketplace_analytics.events TO tracker;
