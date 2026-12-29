-- Accounts the admin made ad-free. Tied to the account itself, so signing up later with the same email gets nothing.
CREATE TABLE adfree (user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE);
-- Emails on the current list, so the server knows which ones are new.
CREATE TABLE adfree_emails (email TEXT PRIMARY KEY);
CREATE INDEX users_email ON users(email);
