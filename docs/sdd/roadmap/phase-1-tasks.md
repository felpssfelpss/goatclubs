# Checklist Executável — Fase 1 (MVP Funcional)

Este backlog traduz as especificações em `docs/sdd/specs/` em milestones sequenciais e verificáveis. Atualize cada item conforme concluído e validado.

---

## M1 — Setup do Projeto, UI Base e Infraestrutura

- [x] Inicializar projeto Next.js (App Router + TypeScript strict) no diretório raiz (remover `index.html` inicial após setup)
- [x] Configurar Tailwind CSS, tokens Dark/Light em `src/app/globals.css` e `next-themes` (Dark Mode padrão)
- [x] Instalar e configurar `shadcn/ui` e `lucide-react`
- [x] Configurar ESLint, Prettier, Vitest (testes unitários/integração) e scripts no `package.json`
- [x] Configurar cabeçalhos de segurança e domínios de imagem no `next.config.ts`

## M2 — Banco de Dados (Neon) e Autenticação

- [x] Instalar `@neondatabase/serverless`, `drizzle-orm` e `drizzle-kit`
- [x] Implementar conexão Neon em `src/db/index.ts` e schemas Drizzle em `src/db/schema/` alinhados a `db/migrations/0001_initial_schema.sql`
- [x] Aplicar migration `0001_initial_schema.sql` no Neon e validar `/api/health`
- [x] Configurar **Better Auth** persistido no Neon (`src/lib/auth/auth.ts`, `/api/auth/[...all]`)
- [x] Criar guards server-side (`getCurrentSession`, `requireAdmin`) e `src/middleware.ts` protegendo `/admin/*`
- [x] Criar tela `/login` e script `npm run db:bootstrap-admin` (usando variáveis `.env.local`)
- [x] Validar bloqueio real de visitantes em rotas `/admin/*` e mutações no servidor

## M3 — Layout Responsivo, Navegação e Configurações do Site

- [x] Implementar módulo `src/modules/settings/` (`site_settings` + `navigation_items`)
- [x] Implementar `AppShell`, `CollapsibleSidebar` (desktop recolhível), `MobileNav`, `Topbar`, `Breadcrumbs` e `ThemeToggle`
- [x] Implementar injeção dinâmica de identidade visual no `RootLayout` (nome, logo, favicon, override de cores)
- [ ] Construir `/admin/configuracoes` com personalização completa, reordenação de menus (`@dnd-kit`), visibilidade de seções e limite de upload *(base de personalização de textos, cores e limite de upload concluída; reordenação de menus com `@dnd-kit` pendente)*

## M4 — Sistema de Imagens, Prints e Biblioteca de Mídia (Prioridade Máxima)

- [x] Implementar `StorageProvider` (`src/lib/storage/`) com suporte a Vercel Blob (padrão ADR-002) + validação de magic bytes + miniaturas `sharp`
- [x] Implementar `/api/media/upload` (multi-arquivo + progresso + preservação do arquivo original)
- [x] Implementar `/api/media/[id]/file` (servindo original e miniatura respeitando visibilidade `public`/`private`)
- [x] Implementar `/api/media/[id]/usage` (verificação de uso em posts, builds, maestrias e configurações)
- [x] Construir `MediaUploader` (seletor, drag & drop, **`Ctrl + V`**), `MediaPickerModal` e `ImageLightbox` (tela cheia + zoom + link original)
- [x] Construir Biblioteca de Mídia completa em `/admin/midia` (pastas, busca, renomear, tags, metadados, download, copiar link, alerta de exclusão se em uso)
- [x] Construir Galeria Pública em `/galeria` (apenas imagens `public`, com busca e Lightbox com zoom)

## M5 — Taxonomia (Categorias, Tags, Versões e Status)

- [x] Implementar módulo `src/modules/taxonomy/` (Zod + queries + Server Actions)
- [x] Construir `/admin/categorias` com abas para Categorias (com drag & drop `@dnd-kit`), Tags, Versões do Jogo (`game_versions`) e Status de Build (`build_statuses`)
- [x] Garantir criação ilimitada de categorias, tags e status personalizados

## M6 — Publicações e Editor Rico Estilo Notion (TipTap)

- [x] Implementar módulo `src/modules/posts/` (CRUD completo, duplicar, arquivar, fixar, destaque, visibilidade, extração de `content_text`, sincronização de `post_media`, snapshot inicial em `post_versions`)
- [x] Construir `NotionEditor` (TipTap) com os 16 tipos de blocos, formatação inline, menu de blocos, reorganização/duplicação/exclusão de blocos, undo/redo
- [x] Integrar colagem de prints via `Ctrl + V` e `MediaPickerModal` diretamente no editor
- [x] Implementar autosave com indicador de status e alerta `beforeunload` para alterações não salvas
- [x] Construir `ContentRenderer` seguro (sanitização de links/embeds) + abertura de `ImageLightbox` em qualquer imagem
- [x] Construir `/admin/publicacoes`, `/admin/publicacoes/nova`, `/admin/publicacoes/[id]` e Preview modal
- [x] Construir `/publicacoes` e `/publicacoes/[slug]` (validando regras de visibilidade `public`/`unlisted`/`private`/`draft`)

## M7 — Página Inicial e Pesquisa Global

- [x] Construir `/` (Home Feed) com cabeçalho editável, busca global, filtros rápidos, conteúdos fixados, destaques, publicações recentes, builds recentes, toggle cards/lista e ordenação
- [x] Implementar `/api/search` pesquisando em títulos, descrições, conteúdo textual, tags, categorias e maestrias
- [x] Construir paleta rápida `Ctrl + K` (`GlobalSearchCommand`) e página `/buscar` com filtros combináveis e botão limpar

## M8 — Módulo de Builds

- [x] Implementar módulo `src/modules/builds/` (estendendo `posts` com `post_type = 'build'`, atributos opcionais `build_attributes`, vínculos `build_masteries`)
- [x] Construir editor de Builds (`/admin/builds`, `/admin/builds/nova`, `/admin/builds/[id]`) garantindo que todos os campos específicos sejam opcionais
- [x] Garantir que atributos vazios fiquem `null` e sejam exibidos como `"Não informado"` (nunca `0`)
- [x] Construir páginas públicas `/builds` (filtros + ordenação) e `/builds/[slug]` (ficha, grade de atributos, maestrias, prints com zoom, conteúdo TipTap)

## M9 — Módulo de Maestrias e Calculadora Interativa

- [x] Implementar módulo `src/modules/masteries/` (CRUD, duplicação, reordenação `@dnd-kit`, dependências `mastery_dependencies`, serviço puro de cálculo e validação de pré-requisitos, combinações `mastery_combinations`)
- [x] Construir `/admin/maestrias` (edição do cabeçalho rico TipTap + gestão completa de maestrias e dependências)
- [x] Construir `/maestrias` com cabeçalho rico editável, catálogo filtrável/agrupável e **Calculadora Interativa de Maestrias** (pontos disponíveis, usados, restantes, alerta de excesso, dependências, limpar, salvar combinação e associar a build)

## M10 — Dashboard Administrativo, Testes e Deploy

- [x] Construir `/admin` (Dashboard com métricas reais do Neon, uso real de armazenamento e atividades recentes)
- [x] Escrever testes automatizados para fluxos críticos:
  - Motor da Calculadora de Maestrias (soma, excesso, dependências)
  - Regras de visibilidade/acesso (`public`, `unlisted`, `private`, `draft`) e guards de admin
  - Validação de upload de imagem por magic bytes e limites
  - Tratamento de atributos de Build (`null` ≠ `0`) e sanitização de links/embeds do TipTap
- [x] Validar `tsc --noEmit`, `npm run lint`, testes e `npm run build`
- [x] Atualizar `README.md` com instruções finais testadas (local, Neon, Vercel Blob, bootstrap admin e Vercel)
