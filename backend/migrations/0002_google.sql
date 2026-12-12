ALTER TABLE users ADD COLUMN googleSub TEXT;
-- statement
CREATE UNIQUE INDEX google_identity ON users(googleSub) WHERE googleSub IS NOT NULL;
