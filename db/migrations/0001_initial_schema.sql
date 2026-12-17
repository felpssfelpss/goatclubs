-- =============================================================================
-- CLUBS LAB | EA SPORTS FC 27
-- Migration 0001: Esquema Relacional Inicial para Neon (PostgreSQL 16+)
-- Referência SDD: docs/sdd/03-database-schema.md
-- =============================================================================

BEGIN;

-- Extensões suportadas nativamente no Neon PostgreSQL
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Função auxiliar para atualizar updated_at automaticamente
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- =============================================================================
-- 1. AUTENTICAÇÃO (Compatível com Better Auth no Neon) E PERFIS
-- =============================================================================

CREATE TABLE IF NOT EXISTS users (
  id              TEXT PRIMARY KEY,
  name            TEXT NOT NULL,
  email           TEXT NOT NULL UNIQUE,
  email_verified  BOOLEAN NOT NULL DEFAULT FALSE,
  image           TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS sessions (
  id              TEXT PRIMARY KEY,
  user_id         TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token           TEXT NOT NULL UNIQUE,
  expires_at      TIMESTAMPTZ NOT NULL,
  ip_address      TEXT,
  user_agent      TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);

CREATE TABLE IF NOT EXISTS accounts (
  id                         TEXT PRIMARY KEY,
  user_id                    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  account_id                 TEXT NOT NULL,
  provider_id                TEXT NOT NULL,
  access_token               TEXT,
  refresh_token              TEXT,
  access_token_expires_at    TIMESTAMPTZ,
  refresh_token_expires_at   TIMESTAMPTZ,
  scope                      TEXT,
  id_token                   TEXT,
  password                   TEXT,
  created_at                 TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at                 TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (provider_id, account_id)
);

CREATE INDEX IF NOT EXISTS idx_accounts_user_id ON accounts(user_id);

CREATE TABLE IF NOT EXISTS verifications (
  id              TEXT PRIMARY KEY,
  identifier      TEXT NOT NULL,
  value           TEXT NOT NULL,
  expires_at      TIMESTAMPTZ NOT NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS profiles (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         TEXT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  display_name    TEXT NOT NULL,
  username        TEXT UNIQUE,
  avatar_url      TEXT,
  bio             TEXT,
  role            TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('admin', 'member')),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =============================================================================
-- 2. BIBLIOTECA DE MÍDIA E PRINTS (Prioridade Máxima)
-- =============================================================================

CREATE TABLE IF NOT EXISTS media_folders (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name            TEXT NOT NULL,
  slug            TEXT NOT NULL UNIQUE,
  parent_id       UUID REFERENCES media_folders(id) ON DELETE SET NULL,
  sort_order      INTEGER NOT NULL DEFAULT 0,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS media (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  folder_id          UUID REFERENCES media_folders(id) ON DELETE SET NULL,
  storage_provider   TEXT NOT NULL DEFAULT 'vercel-blob' CHECK (storage_provider IN ('r2', 'vercel-blob')),
  storage_key        TEXT NOT NULL UNIQUE,
  thumbnail_key      TEXT,
  public_url         TEXT NOT NULL,
  thumbnail_url      TEXT,
  original_filename  TEXT NOT NULL,
  display_name       TEXT NOT NULL,
  mime_type          TEXT NOT NULL CHECK (mime_type IN ('image/png', 'image/jpeg', 'image/webp', 'image/gif')),
  size_bytes         BIGINT NOT NULL CHECK (size_bytes > 0),
  width              INTEGER,
  height             INTEGER,
  title              TEXT,
  caption            TEXT,
  description        TEXT,
  alt_text           TEXT,
  credit_source      TEXT,
  tags               TEXT[] NOT NULL DEFAULT '{}',
  visibility         TEXT NOT NULL DEFAULT 'public' CHECK (visibility IN ('public', 'private')),
  uploaded_by        UUID REFERENCES profiles(id) ON DELETE SET NULL,
  created_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at         TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_media_folder_id ON media(folder_id);
CREATE INDEX IF NOT EXISTS idx_media_visibility ON media(visibility);
CREATE INDEX IF NOT EXISTS idx_media_tags ON media USING GIN(tags);
CREATE INDEX IF NOT EXISTS idx_media_display_name_trgm ON media USING GIN(display_name gin_trgm_ops);

-- =============================================================================
-- 3. TAXONOMIA E VERSÕES DO JOGO
-- =============================================================================

CREATE TABLE IF NOT EXISTS categories (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name            TEXT NOT NULL,
  slug            TEXT NOT NULL UNIQUE,
  description     TEXT,
  color           TEXT DEFAULT '#C4F82A',
  icon            TEXT,
  sort_order      INTEGER NOT NULL DEFAULT 0,
  is_visible      BOOLEAN NOT NULL DEFAULT TRUE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS tags (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name            TEXT NOT NULL,
  slug            TEXT NOT NULL UNIQUE,
  color           TEXT DEFAULT '#2A3038',
  icon            TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_tags_name_trgm ON tags USING GIN(name gin_trgm_ops);

CREATE TABLE IF NOT EXISTS game_versions (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name            TEXT NOT NULL,
  code            TEXT NOT NULL UNIQUE,
  release_date    DATE,
  notes           TEXT,
  is_current      BOOLEAN NOT NULL DEFAULT FALSE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =============================================================================
-- 4. PUBLICAÇÕES (ENTIDADE BASE UNIFICADA) E VERSIONAMENTO
-- =============================================================================

CREATE TABLE IF NOT EXISTS posts (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_type        TEXT NOT NULL DEFAULT 'article'
                   CHECK (post_type IN ('article', 'build', 'tactic', 'guide', 'update', 'setting_page')),
  title            TEXT NOT NULL,
  slug             TEXT NOT NULL UNIQUE,
  summary          TEXT,
  content_json     JSONB NOT NULL DEFAULT '{"type":"doc","content":[]}'::jsonb,
  content_text     TEXT NOT NULL DEFAULT '',
  cover_media_id   UUID REFERENCES media(id) ON DELETE SET NULL,
  category_id      UUID REFERENCES categories(id) ON DELETE SET NULL,
  author_id        UUID REFERENCES profiles(id) ON DELETE SET NULL,
  game_version_id  UUID REFERENCES game_versions(id) ON DELETE SET NULL,
  status           TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
  visibility       TEXT NOT NULL DEFAULT 'public' CHECK (visibility IN ('public', 'private', 'unlisted')),
  is_pinned        BOOLEAN NOT NULL DEFAULT FALSE,
  is_featured      BOOLEAN NOT NULL DEFAULT FALSE,
  published_at     TIMESTAMPTZ,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_posts_feed ON posts(status, visibility, is_pinned DESC, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_posts_type_status ON posts(post_type, status, visibility);
CREATE INDEX IF NOT EXISTS idx_posts_category_id ON posts(category_id);
CREATE INDEX IF NOT EXISTS idx_posts_game_version_id ON posts(game_version_id);
CREATE INDEX IF NOT EXISTS idx_posts_title_trgm ON posts USING GIN(title gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_posts_content_text_fts ON posts USING GIN(to_tsvector('portuguese', coalesce(title, '') || ' ' || coalesce(summary, '') || ' ' || coalesce(content_text, '')));

CREATE TABLE IF NOT EXISTS post_tags (
  post_id         UUID NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  tag_id          UUID NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
  PRIMARY KEY (post_id, tag_id)
);

CREATE INDEX IF NOT EXISTS idx_post_tags_tag_id ON post_tags(tag_id);

CREATE TABLE IF NOT EXISTS post_media (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id         UUID NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  media_id        UUID NOT NULL REFERENCES media(id) ON DELETE RESTRICT,
  usage_type      TEXT NOT NULL DEFAULT 'content'
                  CHECK (usage_type IN ('cover', 'content', 'gallery', 'screenshot')),
  sort_order      INTEGER NOT NULL DEFAULT 0,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (post_id, media_id, usage_type)
);

CREATE INDEX IF NOT EXISTS idx_post_media_media_id ON post_media(media_id);

CREATE TABLE IF NOT EXISTS post_versions (
  id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id              UUID NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  version_label        TEXT NOT NULL,
  title                TEXT NOT NULL,
  summary              TEXT,
  content_json         JSONB NOT NULL,
  build_snapshot_json  JSONB,
  game_version_id      UUID REFERENCES game_versions(id) ON DELETE SET NULL,
  change_notes         TEXT,
  created_by           UUID REFERENCES profiles(id) ON DELETE SET NULL,
  created_at           TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_post_versions_post_id ON post_versions(post_id, created_at DESC);

-- =============================================================================
-- 5. MAESTRIAS E CALCULADORA
-- =============================================================================

CREATE TABLE IF NOT EXISTS masteries (
  id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name                 TEXT NOT NULL,
  slug                 TEXT NOT NULL UNIQUE,
  icon_media_id        UUID REFERENCES media(id) ON DELETE SET NULL,
  extra_media_id       UUID REFERENCES media(id) ON DELETE SET NULL,
  description          TEXT,
  points_cost          INTEGER NOT NULL DEFAULT 0 CHECK (points_cost >= 0),
  requirements         TEXT,
  benefits             TEXT,
  related_archetypes   TEXT[] NOT NULL DEFAULT '{}',
  related_positions    TEXT[] NOT NULL DEFAULT '{}',
  category             TEXT,
  stage_level          TEXT,
  notes                TEXT,
  gallery_media_ids    UUID[] NOT NULL DEFAULT '{}',
  sort_order           INTEGER NOT NULL DEFAULT 0,
  is_active            BOOLEAN NOT NULL DEFAULT TRUE,
  created_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at           TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_masteries_category ON masteries(category);
CREATE INDEX IF NOT EXISTS idx_masteries_sort_order ON masteries(sort_order ASC);
CREATE INDEX IF NOT EXISTS idx_masteries_name_trgm ON masteries USING GIN(name gin_trgm_ops);

CREATE TABLE IF NOT EXISTS mastery_dependencies (
  mastery_id           UUID NOT NULL REFERENCES masteries(id) ON DELETE CASCADE,
  requires_mastery_id  UUID NOT NULL REFERENCES masteries(id) ON DELETE CASCADE,
  PRIMARY KEY (mastery_id, requires_mastery_id),
  CHECK (mastery_id <> requires_mastery_id)
);

-- =============================================================================
-- 6. PLAYSTYLES (FASE 2, JÁ PREPARADO NO BANCO)
-- =============================================================================

CREATE TABLE IF NOT EXISTS playstyles (
  id                     UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name                   TEXT NOT NULL,
  slug                   TEXT NOT NULL UNIQUE,
  icon_media_id          UUID REFERENCES media(id) ON DELETE SET NULL,
  image_media_id         UUID REFERENCES media(id) ON DELETE SET NULL,
  description            TEXT,
  category               TEXT,
  variant                TEXT NOT NULL DEFAULT 'normal' CHECK (variant IN ('normal', 'plus')),
  paired_playstyle_id    UUID REFERENCES playstyles(id) ON DELETE SET NULL,
  benefits               TEXT,
  requirements           TEXT,
  recommended_positions  TEXT[] NOT NULL DEFAULT '{}',
  related_archetypes     TEXT[] NOT NULL DEFAULT '{}',
  notes                  TEXT,
  gallery_media_ids      UUID[] NOT NULL DEFAULT '{}',
  sort_order             INTEGER NOT NULL DEFAULT 0,
  is_active              BOOLEAN NOT NULL DEFAULT TRUE,
  created_at             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at             TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_playstyles_category ON playstyles(category);
CREATE INDEX IF NOT EXISTS idx_playstyles_variant ON playstyles(variant);

-- =============================================================================
-- 7. BUILDS (ESTENDE POSTS — TODOS OS CAMPOS DO JOGO OPCIONAIS)
-- =============================================================================

CREATE TABLE IF NOT EXISTS build_statuses (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name            TEXT NOT NULL,
  slug            TEXT NOT NULL UNIQUE,
  color           TEXT NOT NULL DEFAULT '#C4F82A',
  sort_order      INTEGER NOT NULL DEFAULT 0,
  is_default      BOOLEAN NOT NULL DEFAULT FALSE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS builds (
  id                        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id                   UUID NOT NULL UNIQUE REFERENCES posts(id) ON DELETE CASCADE,
  build_status_id           UUID REFERENCES build_statuses(id) ON DELETE SET NULL,
  primary_position          TEXT,
  secondary_positions       TEXT[] NOT NULL DEFAULT '{}',
  archetype                 TEXT,
  height                    TEXT,
  weight                    TEXT,
  preferred_foot            TEXT,
  level                     TEXT,
  playstyle_summary         TEXT,
  mode                      TEXT,
  points_invested           INTEGER CHECK (points_invested IS NULL OR points_invested >= 0),
  points_remaining          INTEGER,
  requirements              TEXT,
  strengths                 TEXT[] NOT NULL DEFAULT '{}',
  weaknesses                TEXT[] NOT NULL DEFAULT '{}',
  positioning_instructions  TEXT,
  gameplay_recommendations  TEXT,
  updated_at                TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_builds_position ON builds(primary_position);
CREATE INDEX IF NOT EXISTS idx_builds_archetype ON builds(archetype);
CREATE INDEX IF NOT EXISTS idx_builds_status_id ON builds(build_status_id);

CREATE TABLE IF NOT EXISTS build_attributes (
  id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  build_id             UUID NOT NULL REFERENCES builds(id) ON DELETE CASCADE,
  category_name        TEXT NOT NULL,
  attribute_name       TEXT,
  value                INTEGER,
  max_value            INTEGER NOT NULL DEFAULT 99,
  is_category_summary  BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order           INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_build_attributes_build_id ON build_attributes(build_id, sort_order ASC);

CREATE TABLE IF NOT EXISTS build_masteries (
  build_id        UUID NOT NULL REFERENCES builds(id) ON DELETE CASCADE,
  mastery_id      UUID NOT NULL REFERENCES masteries(id) ON DELETE CASCADE,
  notes           TEXT,
  sort_order      INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (build_id, mastery_id)
);

CREATE TABLE IF NOT EXISTS build_playstyles (
  build_id        UUID NOT NULL REFERENCES builds(id) ON DELETE CASCADE,
  playstyle_id    UUID NOT NULL REFERENCES playstyles(id) ON DELETE CASCADE,
  tier            TEXT NOT NULL DEFAULT 'normal' CHECK (tier IN ('normal', 'plus')),
  notes           TEXT,
  sort_order      INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (build_id, playstyle_id)
);

CREATE TABLE IF NOT EXISTS mastery_combinations (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name                  TEXT NOT NULL,
  description           TEXT,
  available_points      INTEGER NOT NULL DEFAULT 0 CHECK (available_points >= 0),
  total_points_used     INTEGER NOT NULL DEFAULT 0 CHECK (total_points_used >= 0),
  selected_mastery_ids  UUID[] NOT NULL DEFAULT '{}',
  build_id              UUID REFERENCES builds(id) ON DELETE SET NULL,
  created_by            UUID REFERENCES profiles(id) ON DELETE SET NULL,
  visibility            TEXT NOT NULL DEFAULT 'private' CHECK (visibility IN ('public', 'private')),
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_mastery_combinations_build_id ON mastery_combinations(build_id);

-- =============================================================================
-- 8. TÁTICAS E FORMAÇÕES (PRANCHETA INTERATIVA — FASE 2)
-- =============================================================================

CREATE TABLE IF NOT EXISTS formations (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name               TEXT NOT NULL,
  code               TEXT NOT NULL,
  description        TEXT,
  is_preset          BOOLEAN NOT NULL DEFAULT FALSE,
  board_config_json  JSONB NOT NULL DEFAULT '{"arrows":[],"annotations":[]}'::jsonb,
  created_by         UUID REFERENCES profiles(id) ON DELETE SET NULL,
  created_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at         TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS formation_players (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  formation_id          UUID NOT NULL REFERENCES formations(id) ON DELETE CASCADE,
  label_name            TEXT,
  position_code         TEXT NOT NULL,
  x_percent             NUMERIC(5,2) NOT NULL CHECK (x_percent >= 0 AND x_percent <= 100),
  y_percent             NUMERIC(5,2) NOT NULL CHECK (y_percent >= 0 AND y_percent <= 100),
  marker_color          TEXT NOT NULL DEFAULT '#C4F82A',
  instructions          TEXT,
  recommended_build_id  UUID REFERENCES builds(id) ON DELETE SET NULL,
  sort_order            INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_formation_players_formation_id ON formation_players(formation_id);

CREATE TABLE IF NOT EXISTS tactics (
  id                           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id                      UUID NOT NULL UNIQUE REFERENCES posts(id) ON DELETE CASCADE,
  formation_id                 UUID REFERENCES formations(id) ON DELETE SET NULL,
  play_style                   TEXT,
  offensive_strategy           TEXT,
  defensive_strategy           TEXT,
  individual_instructions_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  strengths                    TEXT[] NOT NULL DEFAULT '{}',
  weaknesses                   TEXT[] NOT NULL DEFAULT '{}',
  updated_at                   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =============================================================================
-- 9. FAVORITOS, COLEÇÕES E MEU CLUBE (FASES 2 E 3)
-- =============================================================================

CREATE TABLE IF NOT EXISTS favorites (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id      UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  entity_type     TEXT NOT NULL CHECK (entity_type IN ('post', 'build', 'mastery', 'playstyle', 'tactic')),
  entity_id       UUID NOT NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (profile_id, entity_type, entity_id)
);

CREATE INDEX IF NOT EXISTS idx_favorites_profile ON favorites(profile_id, entity_type);

CREATE TABLE IF NOT EXISTS collections (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id      UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  name            TEXT NOT NULL,
  slug            TEXT NOT NULL,
  description     TEXT,
  visibility      TEXT NOT NULL DEFAULT 'private' CHECK (visibility IN ('public', 'private')),
  sort_order      INTEGER NOT NULL DEFAULT 0,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (profile_id, slug)
);

CREATE TABLE IF NOT EXISTS collection_items (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  collection_id   UUID NOT NULL REFERENCES collections(id) ON DELETE CASCADE,
  entity_type     TEXT NOT NULL CHECK (entity_type IN ('post', 'build', 'mastery', 'playstyle', 'tactic')),
  entity_id       UUID NOT NULL,
  sort_order      INTEGER NOT NULL DEFAULT 0,
  added_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (collection_id, entity_type, entity_id)
);

CREATE TABLE IF NOT EXISTS clubs (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name             TEXT NOT NULL,
  slug             TEXT NOT NULL UNIQUE,
  crest_media_id   UUID REFERENCES media(id) ON DELETE SET NULL,
  description      TEXT,
  strategies_json  JSONB NOT NULL DEFAULT '{}'::jsonb,
  notes            TEXT,
  visibility       TEXT NOT NULL DEFAULT 'private' CHECK (visibility IN ('public', 'private')),
  owner_id         UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS club_players (
  id                     UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id                UUID NOT NULL REFERENCES clubs(id) ON DELETE CASCADE,
  profile_id             UUID REFERENCES profiles(id) ON DELETE SET NULL,
  player_name            TEXT NOT NULL,
  primary_position       TEXT,
  secondary_positions    TEXT[] NOT NULL DEFAULT '{}',
  role_notes             TEXT,
  assigned_build_id      UUID REFERENCES builds(id) ON DELETE SET NULL,
  tactical_instructions  TEXT,
  sort_order             INTEGER NOT NULL DEFAULT 0,
  created_at             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at             TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_club_players_club_id ON club_players(club_id);

-- =============================================================================
-- 10. CONFIGURAÇÕES GERAIS DO SITE E NAVEGAÇÃO DINÂMICA
-- =============================================================================

CREATE TABLE IF NOT EXISTS site_settings (
  id                          INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  site_name                   TEXT NOT NULL DEFAULT 'CLUBS LAB',
  site_tagline                TEXT NOT NULL DEFAULT 'EA SPORTS FC 27',
  home_title                  TEXT NOT NULL DEFAULT 'Central de Conhecimento do Modo Clubs',
  home_description            TEXT NOT NULL DEFAULT 'Builds, prints, maestrias, formações, táticas e guias organizados em um só lugar.',
  logo_media_id               UUID REFERENCES media(id) ON DELETE SET NULL,
  favicon_media_id            UUID REFERENCES media(id) ON DELETE SET NULL,
  hero_media_id               UUID REFERENCES media(id) ON DELETE SET NULL,
  theme_colors_json           JSONB NOT NULL DEFAULT '{
    "dark": {
      "bgPrimary": "#0D0F12",
      "bgSecondary": "#15181D",
      "bgCard": "#1C2026",
      "border": "#2A3038",
      "accent": "#C4F82A",
      "textPrimary": "#F5F5F5",
      "textSecondary": "#9CA3AF"
    },
    "light": {
      "bgPrimary": "#F7F8FA",
      "bgSecondary": "#FFFFFF",
      "bgCard": "#FFFFFF",
      "border": "#E2E6EC",
      "accent": "#65A30D",
      "textPrimary": "#111418",
      "textSecondary": "#525B68"
    }
  }'::jsonb,
  external_links_json         JSONB NOT NULL DEFAULT '[]'::jsonb,
  footer_text                 TEXT NOT NULL DEFAULT 'CLUBS LAB — Central independente para o modo Clubs.',
  max_upload_size_mb          INTEGER NOT NULL DEFAULT 15 CHECK (max_upload_size_mb BETWEEN 1 AND 100),
  masteries_page_header_json  JSONB NOT NULL DEFAULT '{
    "title": "Maestrias",
    "subtitle": "Catálogo gerenciável e calculadora interativa de pontos.",
    "heroMediaId": null,
    "contentJson": {"type": "doc", "content": []}
  }'::jsonb,
  playstyles_page_header_json JSONB NOT NULL DEFAULT '{
    "title": "Playstyles",
    "subtitle": "Biblioteca gerenciável de Playstyles normais e Plus.",
    "heroMediaId": null,
    "contentJson": {"type": "doc", "content": []}
  }'::jsonb,
  section_visibility_json     JSONB NOT NULL DEFAULT '{
    "showPinned": true,
    "showFeatured": true,
    "showRecentBuilds": true,
    "showPublicGallery": true
  }'::jsonb,
  updated_at                  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS navigation_items (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_key       TEXT NOT NULL CHECK (group_key IN ('main', 'personal')),
  label           TEXT NOT NULL,
  href            TEXT NOT NULL,
  icon            TEXT,
  category_id     UUID REFERENCES categories(id) ON DELETE SET NULL,
  sort_order      INTEGER NOT NULL DEFAULT 0,
  is_visible      BOOLEAN NOT NULL DEFAULT TRUE,
  requires_admin  BOOLEAN NOT NULL DEFAULT FALSE,
  phase_enabled   BOOLEAN NOT NULL DEFAULT TRUE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (group_key, href)
);

-- =============================================================================
-- 11. TRIGGERS DE UPDATED_AT
-- =============================================================================

DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'users', 'sessions', 'accounts', 'verifications', 'profiles',
    'media', 'categories', 'tags', 'posts', 'masteries', 'playstyles',
    'builds', 'mastery_combinations', 'formations', 'tactics',
    'collections', 'clubs', 'club_players', 'site_settings', 'navigation_items'
  ]
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%s_updated_at ON %I;', tbl, tbl);
    EXECUTE format(
      'CREATE TRIGGER trg_%s_updated_at BEFORE UPDATE ON %I FOR EACH ROW EXECUTE FUNCTION set_updated_at();',
      tbl, tbl
    );
  END LOOP;
END;
$$;

COMMIT;
