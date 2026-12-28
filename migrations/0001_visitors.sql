-- Visitor counting for Namma Theni (Cloudflare D1).
-- One row per browser. The id is a random string the game makes on the first
-- visit and keeps in that browser's localStorage. No name, no IP address, no
-- exact location: country, state and city come from Cloudflare's rough
-- guess for the connection.

CREATE TABLE IF NOT EXISTS visitors (
  id          TEXT PRIMARY KEY,
  first_seen  INTEGER NOT NULL,          -- ms since 1970 (UTC)
  last_seen   INTEGER NOT NULL,
  visits      INTEGER NOT NULL DEFAULT 1,
  played      INTEGER NOT NULL DEFAULT 0, -- 1 once they started a ride
  played_at   INTEGER,
  country     TEXT,                      -- e.g. IN, SG
  region      TEXT,                      -- e.g. Tamil Nadu
  city        TEXT,                      -- e.g. Theni (rough)
  source      TEXT,                      -- first link they came from
  device      TEXT,                      -- phone, tablet or computer
  mine        INTEGER NOT NULL DEFAULT 0  -- 1 = the owner's own device, left out of counts
);
CREATE INDEX IF NOT EXISTS idx_visitors_last_seen ON visitors(last_seen DESC);

-- One row per visitor per day (India time), for true daily counts.
CREATE TABLE IF NOT EXISTS visit_days (
  id    TEXT NOT NULL,
  day   TEXT NOT NULL,                   -- YYYY-MM-DD in Asia/Kolkata
  opens INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY (id, day)
);
CREATE INDEX IF NOT EXISTS idx_visit_days_day ON visit_days(day);

-- Running totals, so the public count is one row read, not a scan.
CREATE TABLE IF NOT EXISTS totals (
  k TEXT PRIMARY KEY,
  n INTEGER NOT NULL DEFAULT 0
);
INSERT OR IGNORE INTO totals (k, n) VALUES ('visitors', 0), ('players', 0);
