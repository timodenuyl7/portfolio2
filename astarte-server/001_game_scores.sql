-- Astarte Scorebord Migratie voor members-db (PostgreSQL 16)
-- Uitvoeren op de server:
--   docker exec -i members-db psql -U postgres -d astarte < /srv/timo-site/astarte-server/001_game_scores.sql
-- (Pas -U / -d eventueel aan naar POSTGRES_USER en POSTGRES_DB uit /opt/stack/.env)

CREATE TABLE IF NOT EXISTS game_member_profiles (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  custom_name VARCHAR(24),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS game_scores (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  game VARCHAR(32) NOT NULL CHECK (game IN ('groupiecooked', 'bierclicker')),
  period_key VARCHAR(16) NOT NULL,
  score BIGINT NOT NULL DEFAULT 0 CHECK (score >= 0),
  stats JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, game, period_key)
);

-- Zorg dat eventuele eerdere versies van de tabel netjes worden bijgewerkt:
ALTER TABLE game_scores ADD COLUMN IF NOT EXISTS period_key VARCHAR(16);
UPDATE game_scores SET period_key = to_char(NOW() AT TIME ZONE 'Europe/Amsterdam', 'YYYY-MM') WHERE period_key IS NULL;
ALTER TABLE game_scores ALTER COLUMN period_key SET NOT NULL;
ALTER TABLE game_scores DROP CONSTRAINT IF EXISTS game_scores_user_id_game_key;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'game_scores_user_game_period_key'
  ) THEN
    ALTER TABLE game_scores
      ADD CONSTRAINT game_scores_user_game_period_key UNIQUE (user_id, game, period_key);
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_game_scores_ranking
  ON game_scores (game, period_key, score DESC, updated_at ASC);
