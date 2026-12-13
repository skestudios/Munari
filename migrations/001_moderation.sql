-- Adds the approval queue to an existing database. Run once:
--   npx wrangler d1 execute kit-db --remote --file=migrations/001_moderation.sql
-- Rows that existed before this migration are marked approved.
ALTER TABLE components ADD COLUMN status TEXT NOT NULL DEFAULT 'approved';
ALTER TABLE components ADD COLUMN reason TEXT NOT NULL DEFAULT '';
ALTER TABLE components ADD COLUMN reviewed_at INTEGER NOT NULL DEFAULT 0;
ALTER TABLE components ADD COLUMN descr TEXT NOT NULL DEFAULT '';
ALTER TABLE components ADD COLUMN tags TEXT NOT NULL DEFAULT '';
CREATE INDEX IF NOT EXISTS idx_components_status ON components (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_components_review ON components (status, reviewed_at, id);
