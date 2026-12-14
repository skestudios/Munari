-- Component language and source files (stored as text, never run). Existing rows become plain 'web' components.
-- Run once on an existing database:  npm run db:migrate:lang
ALTER TABLE components ADD COLUMN lang TEXT NOT NULL DEFAULT 'web';
ALTER TABLE components ADD COLUMN files TEXT NOT NULL DEFAULT '';
