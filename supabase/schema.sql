-- Run this in your Supabase SQL editor after creating a new project

CREATE TABLE waitlist_entries (
  id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  name        TEXT        NOT NULL,
  phone       TEXT        NOT NULL,
  party_size  INTEGER     NOT NULL CHECK (party_size BETWEEN 1 AND 20),
  status      TEXT        NOT NULL DEFAULT 'waiting'
                          CHECK (status IN ('waiting', 'notified', 'seated', 'cancelled')),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  notified_at TIMESTAMPTZ,
  seated_at   TIMESTAMPTZ
);

-- Index for fast lookup by phone (CANCEL webhook)
CREATE INDEX idx_waitlist_phone ON waitlist_entries (phone);

-- Index for active queue queries
CREATE INDEX idx_waitlist_status_created ON waitlist_entries (status, created_at);

-- Enable real-time for the dashboard
ALTER PUBLICATION supabase_realtime ADD TABLE waitlist_entries;
