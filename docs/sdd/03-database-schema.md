# 03 — Esquema do Banco de Dados (Neon PostgreSQL)

## 1. Visão Geral

O banco de dados utiliza **Neon Serverless PostgreSQL** (PostgreSQL 16+), gerenciado com **Drizzle ORM** e migrations SQL reproduzíveis em `db/migrations/`.

### Princípios de Modelagem
1. **Unificação via `posts`**: publicações gerais, builds, guias, atualizações e táticas podem reutilizar `posts` como entidade base (evitando duplicação de título, capa, editor TipTap, tags, status, visibilidade e histórico de versões) — ver [ADR-003](adr/003-content-model-unified-posts.md).
2. **Nenhuma taxonomia fixa**: categorias, tags, status personalizados de builds, versões do jogo, maestrias, playstyles e itens de navegação são todos tabelas editáveis.
3. **Campos do jogo opcionais**: todas as colunas específicas de EA FC nas builds/publicações aceitam `NULL`.
4. **Rastreamento real de mídia**: toda imagem vinculada a uma capa, conteúdo ou galeria fica indexada em `post_media` (ou referenciada via FK `media_id`) para permitir avisar antes de excluir imagens em uso.
5. **Extensões PostgreSQL úteis no Neon**: `pgcrypto` (UUIDv4 / gen_random_uuid) e `pg_trgm` (busca aproximada rápida em títulos e tags).

---

## 2. Diagrama Entidade-Relacionamento (Núcleo)

```mermaid
erDiagram
    profiles ||--o{ posts : authors
    categories ||--o{ posts : categorizes
    game_versions ||--o{ posts : targets
    media ||--o{ posts : cover_image

    posts ||--o{ post_versions : history
    posts ||--o{ post_tags : tagged
    tags ||--o{ post_tags : links
    posts ||--o{ post_media : uses_media
    media ||--o{ post_media : referenced_in

    posts ||--o| builds : extends_as_build
    build_statuses ||--o{ builds : status
    builds ||--o{ build_attributes : has_attributes
    builds ||--o{ build_masteries : uses_masteries
    builds ||--o{ build_playstyles : uses_playstyles

    masteries ||--o{ build_masteries : linked
    masteries ||--o{ mastery_dependencies : requires
    mastery_combinations ||--o| builds : optional_build
    playstyles ||--o{ build_playstyles : linked

    posts ||--o| tactics : extends_as_tactic
    formations ||--o{ tactics : uses_formation
    formations ||--o{ formation_players : slots
    builds ||--o{ formation_players : recommended_build

    profiles ||--o{ favorites : saves
    profiles ||--o{ collections : owns
    collections ||--o{ collection_items : contains

    clubs ||--o{ club_players : roster
```

---

## 3. Catálogo Completo de Tabelas

### 3.1 Autenticação e Perfis
> Como o projeto migrou de Supabase Auth para Better Auth no Neon, as tabelas padrão de sessão/conta do Better Auth convivem com `profiles`.

- **`users` / `sessions` / `accounts` / `verifications`**: tabelas padrão de autenticação (Better Auth) armazenadas no Neon.
- **`profiles`**: dados públicos/aplicação do usuário (`id`, `user_id`, `display_name`, `username`, `avatar_media_id`, `bio`, `role` [`admin` | `member`], `created_at`, `updated_at`).

### 3.2 Conteúdo Base e Versionamento
- **`posts`**: entidade central para blog/wiki/builds/táticas/guias.
  - `id` (uuid PK), `post_type` (`article` | `build` | `tactic` | `guide` | `update` | `setting_page`), `title`, `slug` (unique), `summary`, `content_json` (`jsonb` — documento TipTap), `content_text` (texto plano extraído para busca), `cover_media_id` (FK `media`), `category_id` (FK `categories`), `author_id` (FK `profiles`), `game_version_id` (FK `game_versions`, opcional), `status` (`draft` | `published` | `archived`), `visibility` (`public` | `private` | `unlisted`), `is_pinned` (bool), `is_featured` (bool), `published_at`, `created_at`, `updated_at`.
- **`post_versions`**: histórico de versões de publicações e builds.
  - `id`, `post_id` (FK `posts`), `version_label` (ex.: `1.0`, `1.1`, `2.0`), `title`, `summary`, `content_json` (`jsonb`), `build_snapshot_json` (`jsonb` opcional para congelar atributos/playstyles/maestrias de builds antigas), `game_version_id` (FK `game_versions`), `change_notes`, `created_by` (FK `profiles`), `created_at`.

### 3.3 Taxonomia e Versões do Jogo
- **`categories`**: `id`, `name`, `slug` (unique), `description`, `color`, `icon`, `sort_order`, `is_visible`, `created_at`, `updated_at`.
- **`tags`**: `id`, `name`, `slug` (unique), `color`, `icon`, `created_at`, `updated_at`.
- **`post_tags`**: chave composta (`post_id`, `tag_id`).
- **`game_versions`**: patches/atualizações cadastráveis pelo admin (`id`, `name`, `code`, `release_date`, `notes`, `is_current`, `created_at`).

### 3.4 Mídia e Prints (Prioridade Máxima)
- **`media_folders`**: organização opcional em pastas/coleções na biblioteca (`id`, `name`, `slug`, `parent_id`, `sort_order`, `created_at`).
- **`media`**:
  - `id` (uuid PK), `folder_id` (FK `media_folders`), `storage_key` (chave do original), `thumbnail_key` (chave da miniatura otimizada), `public_url`, `thumbnail_url`, `original_filename`, `display_name`, `mime_type`, `size_bytes`, `width`, `height`, `title`, `caption`, `description`, `alt_text`, `credit_source`, `tags` (`text[]`), `visibility` (`public` | `private`), `uploaded_by` (FK `profiles`), `created_at`, `updated_at`.
- **`post_media`**: tabela de relacionamento para rastreamento de uso (`id`, `post_id`, `media_id`, `usage_type` [`cover` | `content` | `gallery` | `screenshot`], `sort_order`, `created_at`).

### 3.5 Módulo de Builds
- **`build_statuses`**: status totalmente gerenciáveis no admin (`id`, `name`, `slug`, `color`, `sort_order`, `is_default`). Exemplos iniciais opcionais: *Em desenvolvimento*, *Em teste*, *Aprovada*, *Competitiva*, *Desatualizada*.
- **`builds`**: extensão 1:1 de `posts` (`id`, `post_id` unique FK `posts`), todos os campos específicos **opcionais**:
  - `primary_position`, `secondary_positions` (`text[]`), `archetype`, `height`, `weight`, `preferred_foot`, `level`, `playstyle_summary`, `mode` (ex.: `11v11`, `Casual`, texto livre), `build_status_id` (FK `build_statuses`), `points_invested` (int nullable), `points_remaining` (int nullable), `requirements`, `strengths` (`text[]` ou markdown), `weaknesses`, `positioning_instructions`, `gameplay_recommendations`, `updated_at`.
- **`build_attributes`**: atributos cadastráveis manualmente por categoria e sub-atributo:
  - `id`, `build_id` (FK `builds`), `category_name` (ex.: Ritmo, Finalização, Passe, Drible, Defesa, Físico, Goleiro ou categoria customizada), `attribute_name` (opcional se for nota agregada da categoria), `value` (`integer` nullable — `NULL` significa "Não informado", nunca `0`), `max_value` (`integer` default 99), `is_category_summary` (bool), `sort_order`.
- **`build_masteries`**: relacionamento (`build_id`, `mastery_id`, `notes`, `sort_order`).
- **`build_playstyles`**: relacionamento (`build_id`, `playstyle_id`, `tier` [`normal` | `plus`], `notes`, `sort_order`).

### 3.6 Módulo de Maestrias e Calculadora
- **`masteries`**:
  - `id`, `name`, `slug` (unique), `icon_media_id` (FK `media`), `extra_media_id` (FK `media`), `description`, `points_cost` (`integer` NOT NULL DEFAULT 0), `requirements`, `benefits`, `related_archetypes` (`text[]`), `related_positions` (`text[]`), `category`, `stage_level`, `notes`, `gallery_media_ids` (`uuid[]`), `sort_order`, `is_active` (bool), `created_at`, `updated_at`.
- **`mastery_dependencies`**: grafo de dependências/pré-requisitos para a calculadora (`mastery_id` FK `masteries`, `requires_mastery_id` FK `masteries`, PK composta, `CHECK (mastery_id <> requires_mastery_id)`).
- **`mastery_combinations`**: combinações salvas na calculadora (`id`, `name`, `description`, `available_points`, `total_points_used`, `selected_mastery_ids` (`uuid[]`), `build_id` (FK `builds`, opcional), `created_by` (FK `profiles`), `visibility` (`public` | `private`), `created_at`, `updated_at`).

### 3.7 Módulo de Playstyles (Fase 2)
- **`playstyles`**:
  - `id`, `name`, `slug` (unique), `icon_media_id` (FK `media`), `image_media_id` (FK `media`), `description`, `category`, `variant` (`normal` | `plus`), `paired_playstyle_id` (self-FK opcional para comparar Normal vs Plus), `benefits`, `requirements`, `recommended_positions` (`text[]`), `related_archetypes` (`text[]`), `notes`, `gallery_media_ids` (`uuid[]`), `sort_order`, `is_active`, `created_at`, `updated_at`.

### 3.8 Módulo de Táticas e Formações (Fase 2)
- **`formations`**:
  - `id`, `name`, `code` (ex.: `4-3-3`, `3-5-2` — cadastrável), `description`, `is_preset` (bool), `board_config_json` (`jsonb` — setas de movimentação, anotações visuais, cores), `created_by` (FK `profiles`), `created_at`, `updated_at`.
- **`formation_players`**:
  - `id`, `formation_id` (FK `formations`), `shirt_number` (`integer` nullable `1..99` — número da camisa na escalação), `label_name` (nome do jogador/função), `position_code`, `x_percent` (`numeric(5,2)`), `y_percent` (`numeric(5,2)`), `marker_color`, `instructions`, `recommended_build_id` (FK `builds`, opcional), `sort_order`.
- **`tactics`**: extensão 1:1 de `posts` (`id`, `post_id` unique FK `posts`), `formation_id` (FK `formations`), `is_starting_lineup` (`boolean` NOT NULL DEFAULT `false` — marca uma tática como a Formação Titular em destaque, com índice único parcial para `TRUE`), `play_style`, `offensive_strategy`, `defensive_strategy`, `individual_instructions_json` (`jsonb`), `strengths`, `weaknesses`, `updated_at`.

### 3.9 Favoritos, Coleções, Comunidade e Meu Clube (Fases 2 e 3)
- **`favorites`**: polimórfico seguro (`id`, `profile_id` FK `profiles`, `entity_type` [`post` | `build` | `mastery` | `playstyle` | `tactic`], `entity_id` uuid, `created_at`, UNIQUE(`profile_id`, `entity_type`, `entity_id`)).
- **`collections`**: `id`, `profile_id` (FK `profiles`), `name`, `slug`, `description`, `visibility` (`public` | `private`), `sort_order`, `created_at`, `updated_at`.
- **`collection_items`**: `id`, `collection_id` (FK `collections`), `entity_type`, `entity_id`, `sort_order`, `added_at` — permite que uma publicação/build pertença a múltiplas coleções.
- **`post_likes`**: curtidas em publicações, builds e táticas (`id`, `post_id` FK `posts`, `profile_id` FK `profiles`, `created_at`, UNIQUE(`post_id`, `profile_id`)).
- **`post_comments`**: comentários com suporte a moderação (`id`, `post_id` FK `posts`, `profile_id` FK `profiles`, `content`, `is_hidden`, `created_at`, `updated_at`).
- **`clubs`**: `id`, `name`, `slug`, `crest_media_id` (FK `media`), `description`, `strategies_json` (`jsonb`), `notes`, `visibility` (`public` | `private`), `owner_id` (FK `profiles`), `created_at`, `updated_at`.
- **`club_players`**: `id`, `club_id` (FK `clubs`), `profile_id` (FK `profiles`, opcional), `player_name`, `primary_position`, `secondary_positions` (`text[]`), `role_notes`, `assigned_build_id` (FK `builds`, opcional), `tactical_instructions`, `sort_order`.

### 3.10 Configurações Dinâmicas do Site e Navegação
- **`site_settings`**: registro singleton (`id = 1`) com toda a personalização do site:
  - `site_name`, `site_tagline`, `home_title`, `home_description`, `logo_media_id`, `favicon_media_id`, `hero_media_id`, `theme_colors_json` (`jsonb` — override de cores dark/light), `external_links_json` (`jsonb`), `footer_text`, `max_upload_size_mb`, `masteries_page_header_json` (`jsonb` — título, subtítulo, imagem, descrição rica TipTap da página de Maestrias), `playstyles_page_header_json` (`jsonb`), `section_visibility_json` (`jsonb`), `updated_at`.
- **`navigation_items`**: itens de menu gerenciáveis pelo admin (`id`, `group_key` [`main` | `personal`], `label`, `href`, `icon`, `category_id` opcional, `sort_order`, `is_visible`, `requires_admin`, `phase_enabled`).

---

## 4. Migrations e Seeds

- **Migration inicial completa**: [`db/migrations/0001_initial_schema.sql`](../../db/migrations/0001_initial_schema.sql) — pronta para ser executada no Neon (via Drizzle Kit ou `psql $DATABASE_URL_UNPOOLED -f db/migrations/0001_initial_schema.sql`).
- **Seed inicial opcional**: [`db/seeds/001_optional_initial_data.sql`](../../db/seeds/001_optional_initial_data.sql) — popula apenas `site_settings` padrão, `navigation_items` da Fase 1, `build_statuses` iniciais e as categorias/tags sugeridas editáveis. **Zero dados fictícios ou oficiais de maestrias/playstyles/builds do EA FC.**
