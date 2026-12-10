-- InboxBeacon tracking schema.
-- The server never stores email subjects, recipients, bodies, IP addresses
-- or user agents. Tokens are stored only as SHA-256 hashes.

CREATE TABLE installations (
  id              TEXT PRIMARY KEY,
  credential_hash TEXT NOT NULL UNIQUE,
  created_at      INTEGER NOT NULL
);

CREATE TABLE tokens (
  token_hash      TEXT PRIMARY KEY,
  installation_id TEXT NOT NULL REFERENCES installations (id) ON DELETE CASCADE,
  created_at      INTEGER NOT NULL,
  expires_at      INTEGER NOT NULL,
  revoked_at      INTEGER
);

CREATE INDEX tokens_installation ON tokens (installation_id);

CREATE TABLE events (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  token_hash TEXT NOT NULL REFERENCES tokens (token_hash) ON DELETE CASCADE,
  at         INTEGER NOT NULL,
  kind       TEXT NOT NULL CHECK (kind IN ('detected', 'automated')),
  reason     TEXT
);

CREATE INDEX events_token_at ON events (token_hash, at);
