# 05 — Componentes Reutilizáveis e Arquitetura Modular

## 1. Estrutura do Diretório `src/`

```text
src/
├── app/
│   ├── (public)/               # Layout público com Sidebar + Header + Theme
│   │   ├── page.tsx            # Home feed
│   │   ├── publicacoes/
│   │   ├── builds/
│   │   ├── maestrias/
│   │   ├── galeria/
│   │   └── buscar/
│   ├── (auth)/
│   │   └── login/
│   ├── admin/                  # Layout administrativo protegido (requireAdmin)
│   │   ├── page.tsx            # Dashboard
│   │   ├── publicacoes/
│   │   ├── builds/
│   │   ├── maestrias/
│   │   ├── midia/
│   │   ├── categorias/
│   │   └── configuracoes/
│   ├── api/
│   │   ├── auth/[...all]/
│   │   ├── media/
│   │   ├── search/
│   │   └── health/
│   ├── layout.tsx              # RootLayout: fontes, tema dinâmico (site_settings), Toaster
│   └── globals.css             # Tokens CSS Dark/Light + Tailwind
├── components/
│   ├── ui/                     # Componentes base shadcn/ui (Button, Card, Dialog, Table, etc.)
│   ├── layout/                 # AppShell, CollapsibleSidebar, MobileNav, Topbar, Breadcrumbs, ThemeToggle
│   ├── editor/                 # NotionEditor (TipTap), SlashMenu, BlockHandle (dnd-kit), CustomBlocks, ContentRenderer
│   ├── media/                  # MediaUploader (drop + Ctrl+V), MediaPickerModal, MediaLibraryGrid, ImageLightbox
│   ├── posts/                  # PostCard, PostListItem, PostFilters, PostHeader, PostPreviewModal
│   ├── builds/                 # BuildCard, BuildAttributeTable, BuildSpecsPanel, BuildEditorForm, BuildComparator
│   ├── masteries/              # MasteryCard, MasteryGrid, MasteryCalculator, MasteryDependencyEditor
│   ├── search/                 # GlobalSearchCommand (Ctrl+K), SearchFilterBar
│   ├── admin/                  # AdminSidebar, MetricCard, ConfirmDeleteDialog, DynamicThemeForm
│   └── shared/                 # EmptyState, PageSkeleton, StatusBadge, TagBadge, CopyLinkButton
├── db/
│   ├── index.ts                # Conexão Neon (@neondatabase/serverless + Drizzle)
│   └── schema/                 # Schemas Drizzle divididos por domínio
├── lib/
│   ├── auth/                   # Better Auth config + guards (getSession, requireAdmin)
│   ├── storage/                # Interface StorageProvider + drivers R2 e Vercel Blob + Sharp thumbs
│   ├── validation/             # Helpers Zod, validação de arquivos (magic bytes), sanitização TipTap
│   └── utils/                  # cn(), formatDate(), slugify(), extractPlainText()
├── modules/                    # Lógica de negócio por domínio (schema.ts, queries.ts, actions.ts, service.ts)
│   ├── posts/
│   ├── builds/
│   ├── masteries/
│   ├── media/
│   ├── taxonomy/
│   ├── search/
│   ├── settings/
│   ├── playstyles/             # Fase 2
│   ├── tactics/                # Fase 2
│   └── clubs/                  # Fase 3
└── types/                      # Tipos globais (TipTap JSON, entidades de domínio, respostas de Action)
```

---

## 2. Catálogo de Componentes Críticos

### 2.1 Layout & Navegação (`src/components/layout/`)
- **`AppShell`**: orquestra sidebar desktop recolhível (estado persistido em cookie/preferência), topbar responsiva e container principal.
- **`CollapsibleSidebar`**: renderiza `navigation_items` vindos do banco; exibe apenas links ativos na fase atual e respeita permissões.
- **`ThemeProvider` + `DynamicThemeStyle`**: gerencia Dark Mode (padrão) / Light Mode via `next-themes` e aplica tokens personalizados de `site_settings`.
- **`Breadcrumbs`**: trilha de navegação acessível com separadores sutis.

### 2.2 Editor Rico Estilo Notion (`src/components/editor/`)
- **`NotionEditor`**: wrapper TipTap configurado com:
  - Blocos nativos e customizados: parágrafo, H1/H2/H3, listas (numerada, marcadores, checklist), tabela redimensionável, citação, divisor, link, vídeo incorporado (YouTube/Twitch/Vimeo), bloco de observação/callout, bloco de destaque, bloco recolhível (`details`/`summary`), colunas (2–3 colunas), imagem avançada (alinhamento, largura, título, legenda, alt, crédito) e galeria de imagens lado a lado.
  - Formatação: negrito, itálico, sublinhado, tachado, cor do texto, destaque (highlight), alinhamento.
  - **`SlashCommandMenu`**: digitar `/` abre paleta filtrável para inserir qualquer bloco.
  - **`BlockDragController`**: integração com `@dnd-kit` (ou DragHandle TipTap) para arrastar, duplicar e excluir blocos.
  - **`PasteImagePlugin`**: intercepta `Ctrl + V` com imagem no clipboard → envia imediatamente para `/api/media/upload` com indicador de progresso → insere o bloco de imagem persistido (nunca base64 permanente).
  - **`AutosaveIndicator`**: debounce de salvamento automático como rascunho + aviso `beforeunload` para alterações não salvas.
- **`ContentRenderer`**: renderizador somente leitura (seguro e rápido) do JSON estruturado do TipTap para páginas públicas, com suporte a clique em qualquer imagem para abrir o `ImageLightbox`.

### 2.3 Sistema de Imagens e Mídia (`src/components/media/`)
- **`MediaUploader`**: suporta seleção múltipla, drag & drop, colagem `Ctrl + V` global no modal/editor, barra de progresso por arquivo e validação prévia de formato/tamanho.
- **`MediaPickerModal`**: permite escolher imagens já enviadas na Biblioteca de Mídia ou fazer upload novo sem sair do editor.
- **`ImageLightbox`**: visualização em tela cheia com zoom (`1x`, `1.5x`, `2x`, `3x`), arraste (pan), navegação por setas em galerias, exibição de legenda/crédito e botão "Abrir resolução original".
- **`MediaUsageWarningDialog`**: antes de excluir mídia na biblioteca, consulta `/api/media/[id]/usage` e lista todas as publicações/builds que a utilizam.

### 2.4 Builds (`src/components/builds/`)
- **`BuildCard`**: capa proporcional, posição principal, arquétipo, status badge (cor do banco), patch, tags e data.
- **`BuildAttributeEditor` / `BuildAttributeTable`**: suporta categorias padrão ou customizadas + sub-atributos individuais; trata `null` explicitamente como `"Não informado"` (jamais `0`).
- **`BuildForm`**: reutiliza o `NotionEditor` e o seletor de taxonomia/mídia de `posts`, acrescentando abas/seções colapsáveis opcionais para ficha técnica, atributos, playstyles, maestrias e prints.

### 2.5 Maestrias e Calculadora (`src/components/masteries/`)
- **`MasteryCatalog`**: busca, filtros por categoria/arquétipo/posição, agrupamento e visualização clara de custo em pontos.
- **`MasteryCalculator`**: estado reativo 100% alimentado pelos dados do banco Neon:
  - Input de pontos disponíveis.
  - Toggle de maestrias com cálculo instantâneo de pontos usados e restantes.
  - Alerta visual claro quando `usados > disponíveis`.
  - Validação interativa de pré-requisitos (`mastery_dependencies`).
  - Ações: limpar seleção, salvar combinação e associar a uma build.
