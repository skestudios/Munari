-- Munari D1 schema (fresh install). Safe to run more than once.
-- Existing databases: run the migrations in migrations/ in order (001 to 005) instead.
CREATE TABLE IF NOT EXISTS users (
  username   TEXT PRIMARY KEY,
  name       TEXT NOT NULL DEFAULT '',
  role       TEXT NOT NULL DEFAULT '',
  bio        TEXT NOT NULL DEFAULT '',
  token_hash TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  github_id  INTEGER
);
CREATE TABLE IF NOT EXISTS components (
  id          TEXT PRIMARY KEY,
  username    TEXT NOT NULL,
  name        TEXT NOT NULL,
  cat         TEXT NOT NULL,
  v           INTEGER NOT NULL,
  html        TEXT NOT NULL,
  css         TEXT NOT NULL DEFAULT '',
  js          TEXT NOT NULL DEFAULT '',
  lang        TEXT NOT NULL DEFAULT 'web',
  files       TEXT NOT NULL DEFAULT '',
  created_at  INTEGER NOT NULL,
  status      TEXT NOT NULL DEFAULT 'pending',  -- pending | approved | rejected
  reason      TEXT NOT NULL DEFAULT '',
  reviewed_at INTEGER NOT NULL DEFAULT 0,
  descr       TEXT NOT NULL DEFAULT '',
  tags        TEXT NOT NULL DEFAULT ''
);
CREATE TABLE IF NOT EXISTS rate_limits (
  key TEXT PRIMARY KEY,
  win INTEGER NOT NULL,
  n   INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_components_created ON components (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_components_user_created ON components (username, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_components_status ON components (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_components_review ON components (status, reviewed_at, id);

-- GitHub sign-in. Existing databases: run migrations/002_github_auth.sql instead.
CREATE UNIQUE INDEX IF NOT EXISTS idx_users_github ON users (github_id) WHERE github_id IS NOT NULL;
CREATE TABLE IF NOT EXISTS sessions (
  h          TEXT PRIMARY KEY,   -- SHA-256 of the cookie value; the cookie itself is never stored
  username   TEXT NOT NULL,
  exp        INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions (username);
CREATE TABLE IF NOT EXISTS oauth_states (
  h    TEXT PRIMARY KEY,         -- SHA-256 of the one-time state value
  next TEXT NOT NULL,
  exp  INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS user_data (
  username   TEXT PRIMARY KEY,
  rev        INTEGER NOT NULL,
  data       TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);

-- Suggested categories. Existing databases: run migrations/005_categories.sql instead.
CREATE TABLE IF NOT EXISTS categories (
  name        TEXT PRIMARY KEY COLLATE NOCASE,
  username    TEXT NOT NULL,
  status      TEXT NOT NULL DEFAULT 'pending',  -- pending | approved | rejected
  created_at  INTEGER NOT NULL
);
