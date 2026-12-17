# 04 — Mapa de Rotas, Navegação e APIs

## 1. Estrutura de Rotas (Next.js App Router)

> Regra de escopo: rotas da Fase 2 e Fase 3 não aparecem ativas no menu da Fase 1 enquanto não estiverem funcionalmente implementadas.

### 1.1 Rotas Públicas (`src/app/(public)/`)

| Rota | Fase | Descrição |
| --- | --- | --- |
| `/` | Fase 1 | Página inicial: identidade editável, busca global, filtros rápidos, fixados, destaques, publicações recentes, builds recentes, toggle lista/cards e ordenação. |
| `/publicacoes` | Fase 1 | Feed completo de publicações com filtros (categoria, tags, patch, ordenação, paginação). |
| `/publicacoes/[slug]` | Fase 1 | Leitura completa da publicação (blocos TipTap, lightbox nos prints, metadados, data criação/atualização). Aceita `public` e `unlisted`; bloqueia `draft`/`private` para não-admins. |
| `/builds` | Fase 1 | Listagem de builds com filtros (posição, arquétipo, modalidade, status, patch, tags). |
| `/builds/[slug]` | Fase 1 | Página completa da build: ficha técnica opcional, grade de atributos (`null` = "Não informado"), playstyles/maestrias vinculados, prints com zoom e conteúdo rico. |
| `/maestrias` | Fase 1 | Cabeçalho rico editável + catálogo completo de maestrias (busca, filtros, agrupamento) + aba/seção da **Calculadora Interativa de Maestrias**. |
| `/galeria` | Fase 1 | Galeria pública de imagens/prints marcados como `public` com busca, tags e lightbox em tela cheia. |
| `/buscar` | Fase 1 | Página dedicada de busca global com filtros combináveis e botão "Limpar filtros". |
| `/playstyles` | Fase 2 | Biblioteca de Playstyles + comparação Normal vs Plus. |
| `/taticas` | Fase 2 | Lista de táticas e formações + acesso à visualização de pranchetas. |
| `/taticas/[slug]` | Fase 2 | Detalhe da tática + prancheta tática interativa (somente leitura/exportação para visitantes). |
| `/guias` | Fase 2 | Visão filtrada dedicada para Guias e Tutoriais. |
| `/configuracoes-jogo` | Fase 2 | Visão filtrada para Configurações do Jogo. |
| `/atualizacoes` | Fase 2 | Linha do tempo de atualizações e patches do jogo. |
| `/comparador` | Fase 2 | Comparador de 2 ou mais builds lado a lado com destaque visual de diferenças. |
| `/favoritos` | Fase 2 | Itens favoritados (local/autenticado conforme perfil). |
| `/colecoes` | Fase 2 | Coleções personalizadas de conteúdos. |
| `/meu-clube` | Fase 3 | Gestão de clube competitivo (elenco, formações, estratégias com controle de privacidade). |

### 1.2 Autenticação (`src/app/(auth)/`)

| Rota | Fase | Descrição |
| --- | --- | --- |
| `/login` | Fase 1 | Tela de login limpa para administradores (preparada para usuários futuros). |

### 1.3 Painel Administrativo (`src/app/admin/`) — Protegido (`role === 'admin'`)

| Rota | Fase | Descrição |
| --- | --- | --- |
| `/admin` | Fase 1 | Dashboard com métricas reais (posts, builds, maestrias, playstyles, imagens, rascunhos, uso de storage, atualizações recentes). |
| `/admin/publicacoes` | Fase 1 | Tabela gerenciável de publicações (busca, status, fixar, duplicar, arquivar, excluir). |
| `/admin/publicacoes/nova` | Fase 1 | Editor completo estilo Notion (TipTap) + capa + taxonomia + preview + autosave. |
| `/admin/publicacoes/[id]` | Fase 1 | Edição de publicação existente + histórico de alterações. |
| `/admin/builds` | Fase 1 | Gerenciamento de builds e status personalizados de build. |
| `/admin/builds/nova` | Fase 1 | Criação de build (editor rico + ficha técnica opcional + atributos + vínculos). |
| `/admin/builds/[id]` | Fase 1 | Edição de build existente + versões. |
| `/admin/maestrias` | Fase 1 | Edição do cabeçalho rico da página de Maestrias + CRUD de maestrias + reordenação (`dnd-kit`) + dependências. |
| `/admin/midia` | Fase 1 | Biblioteca de mídia completa (upload múltiplo, drag & drop, `Ctrl + V`, pastas, tags, renomear, ver uso em posts, excluir com alerta). |
| `/admin/categorias` | Fase 1 | CRUD e reordenação (`dnd-kit`) de categorias, tags, versões do jogo e status de build. |
| `/admin/configuracoes` | Fase 1 | Personalização do site (nome, logo, favicon, capa, cores, textos da home, rodapé, menus, visibilidade de seções, limite de upload). |
| `/admin/playstyles` | Fase 2 | CRUD, reordenação e pareamento Normal/Plus de Playstyles. |
| `/admin/taticas` | Fase 2 | CRUD de táticas, formações e editor da Prancheta Tática Interativa. |
| `/admin/colecoes` | Fase 2 | Gerenciamento de coleções em destaque. |
| `/admin/usuarios` | Fase 2/3 | Gestão de administradores e futuros usuários cadastrados. |

---

## 2. API Route Handlers (`src/app/api/`)

> Mutações de formulário simples preferem **Next.js Server Actions**; Route Handlers são usados para autenticação, upload binário/streaming, preview/download de mídia privada e busca instantânea.

| Endpoint | Método | Acesso | Responsabilidade |
| --- | --- | --- | --- |
| `/api/auth/[...all]` | GET/POST | Público | Handler do Better Auth (login, logout, sessão). |
| `/api/media/upload` | POST | Admin | Upload multipart (1 ou mais imagens), validação magic bytes/tamanho, geração de miniatura `sharp`, persistência no Storage + tabela `media`. |
| `/api/media/[id]/file` | GET | Público (se `public`) / Admin (se `private`) | Serve imagem original ou miniatura (`?variant=thumb`) respeitando permissões. |
| `/api/media/[id]/usage` | GET | Admin | Retorna lista de publicações/builds/maestrias que referenciam a mídia antes de confirmar exclusão. |
| `/api/search` | GET | Público (filtra por permissão) | Busca global instantânea (usada pelo `Ctrl + K` e `/buscar`). |
| `/api/masteries/combinations` | GET/POST | Público (leitura pública) / Admin ou dono (salvar) | Salvar e consultar combinações da calculadora de maestrias. |
| `/api/health` | GET | Público | Healthcheck básico da aplicação e conectividade com o Neon. |

---

## 3. Estrutura de Navegação (Sidebar + Mobile)

A navegação lê `navigation_items` do banco de dados, respeitando `is_visible`, `sort_order` e `requires_admin`.

### Menu Principal (Fase 1 ativos)
- Início (`/`)
- Publicações (`/publicacoes`)
- Builds (`/builds`)
- Maestrias (`/maestrias`)
- Galeria de Imagens (`/galeria`)
- *(Ativados automaticamente na Fase 2: Playstyles, Táticas e Formações, Guias e Tutoriais, Configurações do Jogo, Atualizações)*

### Área Pessoal / Gestão
- Painel Administrativo (`/admin`) — visível apenas quando autenticado como `admin`
- Configurações do Site (`/admin/configuracoes`) — apenas `admin`
- Entrar (`/login`) — discreto no rodapé da sidebar para visitante acessar admin
- *(Ativados na Fase 2: Favoritos, Coleções, Comparador de Builds; Fase 3: Meu Clube)*

---

## 4. Matriz de Permissões

| Recurso / Ação | Visitante | Admin |
| --- | --- | --- |
| Ver conteúdo `published` + `public` | Sim | Sim |
| Ver conteúdo `published` + `unlisted` via link | Sim | Sim |
| Ver conteúdo `draft`, `archived` ou `private` | **Não (404/403)** | Sim |
| Usar busca global e filtros | Sim (somente públicos) | Sim (inclui rascunhos no admin) |
| Usar calculadora de maestrias | Sim | Sim (+ salvar combinações vinculadas a builds) |
| Criar / editar / duplicar / arquivar / excluir | **Não (401/403)** | Sim |
| Fazer upload ou excluir mídia | **Não (401/403)** | Sim |
| Acessar `/admin/*` | **Não (redirect `/login`)** | Sim |
