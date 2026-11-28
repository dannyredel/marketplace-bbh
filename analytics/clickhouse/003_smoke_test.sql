-- Optional: check the setup with two fake events, then remove them.
INSERT INTO marketplace_analytics.events (anonymous_id, session_id, event_type, page_path, channel, side)
VALUES ('test-visitor', 'test-session', 'page_view', '/', 'test', ''),
       ('test-visitor', 'test-session', 'signup_completed', '/signup', 'test', 'supply');

SELECT * FROM marketplace_analytics.visitors_by_channel;
SELECT * FROM marketplace_analytics.funnel;

DELETE FROM marketplace_analytics.events WHERE anonymous_id = 'test-visitor';
