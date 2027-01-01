-- AI Lyric Creator: first-party measurement. Browser events land here through
-- POST /api/_site/events; the server's own settlement writes verified
-- server-only events (checkout_started, purchase, refund, trial_task) with
-- evs_ ids. No automatic deletion: retention is a later, explicit decision.
CREATE TABLE IF NOT EXISTS shipsite_events (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  path TEXT NOT NULL DEFAULT '/',
  props TEXT NOT NULL DEFAULT '{}',
  occurred_at TEXT NOT NULL,
  sid TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS shipsite_events_occurred_at ON shipsite_events (occurred_at);
CREATE INDEX IF NOT EXISTS shipsite_events_name_time ON shipsite_events (name, occurred_at);
