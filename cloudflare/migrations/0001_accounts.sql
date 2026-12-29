-- Nightreel accounts, sync and site settings (Cloudflare D1). Times are milliseconds.
CREATE TABLE users (
  id TEXT PRIMARY KEY, email TEXT NOT NULL DEFAULT '', name TEXT NOT NULL DEFAULT '', avatar TEXT NOT NULL DEFAULT '',
  provider TEXT NOT NULL, verified INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL, last_sign_in_at INTEGER NOT NULL
);
-- Email + password accounts. Only salted, keyed hashes are stored, never the password or the recovery code.
CREATE TABLE passwords (
  email TEXT PRIMARY KEY, user_id TEXT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  salt TEXT NOT NULL, hash TEXT NOT NULL, recovery TEXT NOT NULL
);
-- Google / Discord accounts, matched by the provider's own id and never by email.
CREATE TABLE identities (
  provider TEXT NOT NULL, sub TEXT NOT NULL, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  PRIMARY KEY (provider, sub)
);
-- "id" is a hash of the cookie, so a copy of this table can't be used to sign in.
CREATE TABLE sessions (id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires_at INTEGER NOT NULL);
CREATE INDEX sessions_user ON sessions(user_id);
CREATE INDEX sessions_exp ON sessions(expires_at);
CREATE TABLE app_state (user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, data TEXT NOT NULL, updated_at INTEGER NOT NULL);
-- Nothing in the website can add a row here. See "Make yourself the admin" in cloudflare/SETUP.md.
CREATE TABLE admins (user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE);
CREATE TABLE site_config (key TEXT PRIMARY KEY CHECK (key IN ('announcement','ads')), value TEXT NOT NULL, updated_at TEXT NOT NULL);
CREATE TABLE limits (k TEXT PRIMARY KEY, n INTEGER NOT NULL, exp INTEGER NOT NULL);
CREATE INDEX limits_exp ON limits(exp);
