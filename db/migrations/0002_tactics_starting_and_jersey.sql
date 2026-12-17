-- =============================================================================
-- CLUBS LAB | EA SPORTS FC 27
-- Migration 0002: Formação Titular e Número da Camisa na Prancheta Tática
-- =============================================================================

BEGIN;

ALTER TABLE formation_players
  ADD COLUMN IF NOT EXISTS shirt_number INTEGER
    CHECK (shirt_number IS NULL OR (shirt_number >= 1 AND shirt_number <= 99));

ALTER TABLE tactics
  ADD COLUMN IF NOT EXISTS is_starting_lineup BOOLEAN NOT NULL DEFAULT FALSE;

CREATE UNIQUE INDEX IF NOT EXISTS uq_tactics_starting_lineup
  ON tactics (is_starting_lineup)
  WHERE is_starting_lineup = TRUE;

COMMIT;
