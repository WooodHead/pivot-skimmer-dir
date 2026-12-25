CREATE TABLE IF NOT EXISTS ps_submissions (
  id TEXT PRIMARY KEY,
  tool_slug TEXT NOT NULL,
  tool_name TEXT NOT NULL,
  website TEXT NOT NULL,
  category TEXT NOT NULL,
  summary TEXT NOT NULL,
  pricing_model TEXT NOT NULL,
  starting_price TEXT NOT NULL DEFAULT '',
  contact_email TEXT NOT NULL,
  owner_user_id TEXT,
  tier TEXT NOT NULL DEFAULT 'free' CHECK (tier IN ('free', 'featured')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'hidden')),
  badge_verified INTEGER NOT NULL DEFAULT 0,
  dofollow INTEGER NOT NULL DEFAULT 0,
  checkout_session_id TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_ps_submissions_status_created ON ps_submissions (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ps_submissions_owner_created ON ps_submissions (owner_user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ps_submissions_slug_status ON ps_submissions (tool_slug, status);

CREATE TABLE IF NOT EXISTS discovered_bi_tools (
  slug TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  website TEXT NOT NULL,
  github_url TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  topic TEXT NOT NULL DEFAULT 'bi-dashboards',
  stars INTEGER NOT NULL DEFAULT 0,
  license TEXT NOT NULL DEFAULT '',
  source_updated_at TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'hidden')),
  discovered_at TEXT NOT NULL,
  refreshed_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_discovered_bi_status_stars ON discovered_bi_tools (status, stars DESC);
CREATE INDEX IF NOT EXISTS idx_discovered_bi_topic_status_stars ON discovered_bi_tools (topic, status, stars DESC);

CREATE TABLE IF NOT EXISTS ps_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  event_name TEXT NOT NULL,
  route_path TEXT NOT NULL,
  locale TEXT NOT NULL DEFAULT 'en',
  meta_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_ps_events_name_created ON ps_events (event_name, created_at DESC);
