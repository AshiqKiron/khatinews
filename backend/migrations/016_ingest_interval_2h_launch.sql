-- Launch default: scheduled RSS every 2 hours when Celery beat is running.
-- Daily Vercel cron remains a backup for DB activity and failed beat ticks.
-- Admin can still pick 15m–24h in the ingest schedule UI.
UPDATE app_settings
SET value = '120', updated_at = NOW()
WHERE key = 'ingest_interval_minutes' AND value IN ('60', '1440');

INSERT INTO app_settings (key, value)
VALUES ('ingest_interval_minutes', '120')
ON CONFLICT (key) DO NOTHING;