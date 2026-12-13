-- Adds GitHub sign-in to an existing database. Run once:
--   npx wrangler d1 execute kit-db --remote --file=migrations/002_github_auth.sql
-- Or paste it into Cloudflare dashboard > Storage & databases > D1 > kit-db > Console.
-- Existing accounts keep working with their token. Fresh installs use schema.sql instead.
ALTER TABLE users ADD COLUMN github_id INTEGER;
CREATE UNIQUE INDEX IF NOT EXISTS idx_users_github ON users (github_id) WHERE github_id IS NOT NULL;
CREATE TABLE IF NOT EXISTS sessions (
  h          TEXT PRIMARY KEY,
  username   TEXT NOT NULL,
  exp        INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions (username);
CREATE TABLE IF NOT EXISTS oauth_states (
  h    TEXT PRIMARY KEY,
  next TEXT NOT NULL,
  exp  INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS user_data (
  username   TEXT PRIMARY KEY,
  rev        INTEGER NOT NULL,
  data       TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);
