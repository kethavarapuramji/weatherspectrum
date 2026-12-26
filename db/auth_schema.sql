-- Cloudflare D1 schema for Weather Spectrum B2B API Authentication & Usage Metering
CREATE TABLE IF NOT EXISTS api_keys (
  key_id TEXT PRIMARY KEY,
  secret_hash TEXT NOT NULL,
  org_name TEXT NOT NULL,
  tier TEXT NOT NULL DEFAULT 'pilot',
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'revoked')),
  daily_quota INTEGER NOT NULL DEFAULT 1000,
  expires_at TEXT,
  created_at TEXT NOT NULL,
  last_used_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_api_keys_status ON api_keys(status);

CREATE TABLE IF NOT EXISTS usage_daily (
  key_id TEXT NOT NULL,
  day_utc TEXT NOT NULL,
  requests INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (key_id, day_utc),
  FOREIGN KEY (key_id) REFERENCES api_keys(key_id)
);
