-- User-suggested categories. Run once on an existing database. Safe to run again.
CREATE TABLE IF NOT EXISTS categories (
  name        TEXT PRIMARY KEY COLLATE NOCASE,
  username    TEXT NOT NULL,
  status      TEXT NOT NULL DEFAULT 'pending',  -- pending | approved | rejected
  created_at  INTEGER NOT NULL
);
