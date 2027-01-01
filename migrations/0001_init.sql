-- Contact messages from the site's contact form (owner-accounts.md).
CREATE TABLE IF NOT EXISTS shipsite_contact_messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL,
  message TEXT NOT NULL,
  page TEXT NOT NULL DEFAULT '/contact/',
  status TEXT NOT NULL DEFAULT 'new',
  created_at INTEGER NOT NULL
);

-- First-party events from the kit's SiteEvents (aggregate mode keeps no sid).
CREATE TABLE IF NOT EXISTS shipsite_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  path TEXT NOT NULL,
  props TEXT NOT NULL DEFAULT '{}',
  sid TEXT,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS shipsite_events_name ON shipsite_events (name, created_at);

-- A paid cloud generation: who, what was asked, and where the picture is kept.
CREATE TABLE IF NOT EXISTS shipsite_generations (
  id TEXT PRIMARY KEY,
  account_id TEXT NOT NULL,
  prompt TEXT NOT NULL,
  seed INTEGER NOT NULL,
  params TEXT NOT NULL DEFAULT '{}',
  r2_key TEXT,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);
