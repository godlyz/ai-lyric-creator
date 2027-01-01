-- AI Lyric Creator: accounts, subscriptions, metering, exports, contact.
-- Sessions are created by the sign-in kit (shipsite_sessions); it is listed here for the record.
CREATE TABLE IF NOT EXISTS shipsite_sessions (
  id TEXT PRIMARY KEY,
  token_hash TEXT NOT NULL,
  user_sub TEXT,
  user_email TEXT,
  expires_at TEXT NOT NULL,
  host TEXT
);
CREATE TABLE IF NOT EXISTS subscriptions (
  account_id TEXT PRIMARY KEY,
  tier_id TEXT NOT NULL,
  period TEXT,
  status TEXT NOT NULL DEFAULT 'active',
  reset_day TEXT,
  pack_credits INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS usage_counts (
  account_id TEXT NOT NULL,
  day TEXT NOT NULL,
  route TEXT NOT NULL,
  count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (account_id, day, route)
);
CREATE INDEX IF NOT EXISTS usage_counts_account_day ON usage_counts (account_id, day);
CREATE TABLE IF NOT EXISTS rate_hits (
  account_id TEXT NOT NULL,
  hour TEXT NOT NULL,
  route TEXT NOT NULL,
  count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (account_id, hour, route)
);
CREATE TABLE IF NOT EXISTS exports (
  id TEXT PRIMARY KEY,
  account_id TEXT NOT NULL,
  format TEXT NOT NULL,
  text TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS exports_account ON exports (account_id);
CREATE TABLE IF NOT EXISTS shipsite_contact_messages (
  id TEXT PRIMARY KEY,
  path TEXT,
  name TEXT,
  email TEXT NOT NULL,
  message TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
