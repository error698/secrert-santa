-- Secret Santa: first schema (PostgreSQL 17, runs on Neon and on the local test database).
-- Privacy: draws hold who-gives-to-whom and are only read through a giver's own reveal
-- link, and only after the event is finalised. Organiser views never read this table.

CREATE TABLE events (
  id                   TEXT PRIMARY KEY,
  name                 TEXT NOT NULL,
  organizer_name       TEXT NOT NULL,
  organizer_whatsapp   TEXT,
  description          TEXT NOT NULL DEFAULT '',
  budget_inr           INTEGER NOT NULL CHECK (budget_inr > 0),
  delivery_date        DATE NOT NULL,
  organizer_token_hash TEXT NOT NULL,
  status               TEXT NOT NULL DEFAULT 'registering'
                         CHECK (status IN ('registering', 'drawn', 'finalised')),
  created_at           TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE participants (
  id           INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  event_id     TEXT NOT NULL REFERENCES events (id) ON DELETE CASCADE,
  name         TEXT NOT NULL,
  whatsapp     TEXT NOT NULL,
  reveal_token TEXT NOT NULL UNIQUE,
  preferences  JSONB NOT NULL DEFAULT '[]'::jsonb,
  UNIQUE (event_id, whatsapp)
);

CREATE TABLE draws (
  event_id     TEXT NOT NULL REFERENCES events (id) ON DELETE CASCADE,
  giver_id     INTEGER NOT NULL REFERENCES participants (id) ON DELETE CASCADE,
  recipient_id INTEGER NOT NULL REFERENCES participants (id) ON DELETE CASCADE,
  finalised    BOOLEAN NOT NULL DEFAULT false,
  PRIMARY KEY (event_id, giver_id, finalised)
);

CREATE TABLE deliveries (
  participant_id INTEGER PRIMARY KEY REFERENCES participants (id) ON DELETE CASCADE,
  status         TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'sent_manual')),
  updated_at     TIMESTAMPTZ
);
