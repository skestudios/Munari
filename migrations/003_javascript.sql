-- Optional JavaScript on a component (runs only in a locked sandbox). Existing rows get ''.
-- Run once on an existing database:  npm run db:migrate:js
ALTER TABLE components ADD COLUMN js TEXT NOT NULL DEFAULT '';
