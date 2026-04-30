-- ============================================================
-- Migration 06: Quote of the Day Overrides
-- Lets admin pin a specific quote to a specific date.
-- If no override exists for today, system falls back to deterministic rotation.
-- ============================================================

CREATE TABLE IF NOT EXISTS quote_overrides (
  override_id   SERIAL PRIMARY KEY,
  quote_date    DATE NOT NULL UNIQUE,
  quote_id      INTEGER NOT NULL REFERENCES quotes_library(quote_id) ON DELETE CASCADE,
  pinned_by     INTEGER REFERENCES staff(staff_id) ON DELETE SET NULL,
  pinned_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  note          TEXT
);

CREATE INDEX IF NOT EXISTS idx_quote_overrides_date ON quote_overrides(quote_date DESC);
