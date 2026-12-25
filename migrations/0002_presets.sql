CREATE TABLE IF NOT EXISTS ps_presets (
  id TEXT PRIMARY KEY,
  owner_user_id TEXT NOT NULL,
  label TEXT NOT NULL,
  creators INTEGER NOT NULL,
  viewers INTEGER NOT NULL,
  embeds INTEGER NOT NULL,
  cycle TEXT NOT NULL CHECK (cycle IN ('annual', 'monthly')),
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_ps_presets_owner_created ON ps_presets (owner_user_id, created_at DESC);
