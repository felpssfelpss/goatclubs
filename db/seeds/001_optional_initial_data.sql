-- =============================================================================
-- CLUBS LAB | EA SPORTS FC 27
-- Seed Inicial Opcional (001_optional_initial_data.sql)
--
-- IMPORTANTE:
-- Este seed contém APENAS configurações base editáveis, menus iniciais da Fase 1,
-- status de build e sugestões de categorias/tags editáveis pelo painel admin.
-- NÃO contém dados fictícios ou oficiais de maestrias, playstyles ou builds.
-- =============================================================================

BEGIN;

-- 1. Configuração singleton do site
INSERT INTO site_settings (id)
VALUES (1)
ON CONFLICT (id) DO NOTHING;

-- 2. Itens iniciais de navegação (Fase 1 ativos; Fase 2/3 desativados até implementação)
INSERT INTO navigation_items (group_key, label, href, icon, sort_order, is_visible, requires_admin, phase_enabled)
VALUES
  ('main', 'Início', '/', 'Home', 10, TRUE, FALSE, TRUE),
  ('main', 'Publicações', '/publicacoes', 'FileText', 20, TRUE, FALSE, TRUE),
  ('main', 'Builds', '/builds', 'SlidersHorizontal', 30, TRUE, FALSE, TRUE),
  ('main', 'Maestrias', '/maestrias', 'Award', 40, TRUE, FALSE, TRUE),
  ('main', 'Galeria de Imagens', '/galeria', 'Images', 50, TRUE, TRUE, TRUE),
  -- Itens da Fase 2 (ativos) e Fase 3 (desativados até implementação)
  ('main', 'Instalações', '/playstyles', 'Building2', 60, TRUE, FALSE, TRUE),
  ('main', 'Táticas e Formações', '/taticas', 'LayoutGrid', 70, TRUE, FALSE, TRUE),
  ('main', 'Guias e Tutoriais', '/guias', 'BookOpen', 80, TRUE, FALSE, TRUE),
  ('main', 'Configurações do Jogo', '/configuracoes-jogo', 'Sliders', 90, TRUE, FALSE, TRUE),
  ('main', 'Atualizações', '/atualizacoes', 'RefreshCw', 100, TRUE, FALSE, TRUE),
  -- Área pessoal / administrativa
  ('personal', 'Favoritos', '/favoritos', 'Star', 10, TRUE, FALSE, TRUE),
  ('personal', 'Coleções', '/colecoes', 'FolderKanban', 20, TRUE, FALSE, TRUE),
  ('personal', 'Comparador de Builds', '/comparador', 'GitCompare', 30, TRUE, FALSE, TRUE),
  ('personal', 'Meu Clube', '/meu-clube', 'Shield', 40, TRUE, FALSE, TRUE),
  ('personal', 'Painel Administrativo', '/admin', 'LayoutDashboard', 50, TRUE, TRUE, TRUE),
  ('personal', 'Configurações', '/admin/configuracoes', 'Settings', 60, TRUE, TRUE, TRUE)
ON CONFLICT (group_key, href) DO NOTHING;

-- 3. Categorias iniciais sugeridas (100% editáveis/removíveis no painel admin)
INSERT INTO categories (name, slug, color, icon, sort_order, is_visible)
VALUES
  ('Builds', 'builds', '#C4F82A', 'SlidersHorizontal', 10, TRUE),
  ('Maestrias', 'maestrias', '#38BDF8', 'Award', 20, TRUE),
  ('Playstyles', 'playstyles', '#A855F7', 'Sparkles', 30, TRUE),
  ('Táticas', 'taticas', '#22C55E', 'Compass', 40, TRUE),
  ('Formações', 'formacoes', '#14B8A6', 'LayoutGrid', 50, TRUE),
  ('Guias', 'guias', '#F59E0B', 'BookOpen', 60, TRUE),
  ('Prints', 'prints', '#EC4899', 'Camera', 70, TRUE),
  ('Configurações', 'configuracoes', '#64748B', 'Settings2', 80, TRUE),
  ('Atualizações', 'atualizacoes', '#EF4444', 'RefreshCw', 90, TRUE),
  ('Dicas', 'dicas', '#EAB308', 'Lightbulb', 100, TRUE),
  ('Arquétipos', 'arquetipos', '#6366F1', 'Users', 110, TRUE)
ON CONFLICT (slug) DO NOTHING;

-- 4. Tags iniciais sugeridas (100% editáveis/removíveis no painel admin)
INSERT INTO tags (name, slug, color)
VALUES
  ('ATA', 'ata', '#2A3038'),
  ('PE', 'pe', '#2A3038'),
  ('PD', 'pd', '#2A3038'),
  ('MEI', 'mei', '#2A3038'),
  ('MC', 'mc', '#2A3038'),
  ('VOL', 'vol', '#2A3038'),
  ('ME', 'me', '#2A3038'),
  ('MD', 'md', '#2A3038'),
  ('LE', 'le', '#2A3038'),
  ('LD', 'ld', '#2A3038'),
  ('ZAG', 'zag', '#2A3038'),
  ('GOL', 'gol', '#2A3038'),
  ('Competitivo', 'competitivo', '#C4F82A'),
  ('11v11', '11v11', '#38BDF8'),
  ('Casual', 'casual', '#64748B'),
  ('Meta', 'meta', '#22C55E'),
  ('Em teste', 'em-teste', '#F59E0B')
ON CONFLICT (slug) DO NOTHING;

-- 5. Status personalizados iniciais para Builds (100% gerenciáveis no admin)
INSERT INTO build_statuses (name, slug, color, sort_order, is_default)
VALUES
  ('Em desenvolvimento', 'em-desenvolvimento', '#64748B', 10, TRUE),
  ('Em teste', 'em-teste', '#F59E0B', 20, FALSE),
  ('Aprovada', 'aprovada', '#22C55E', 30, FALSE),
  ('Competitiva', 'competitiva', '#C4F82A', 40, FALSE),
  ('Desatualizada', 'desatualizada', '#EF4444', 50, FALSE)
ON CONFLICT (slug) DO NOTHING;

COMMIT;
