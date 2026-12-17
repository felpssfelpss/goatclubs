# Spec — Painel Administrativo, Personalização do Site e Segurança

- **Status:** Aprovado para Fase 1 (MVP)
- **Módulo:** `src/modules/settings/`, `src/modules/taxonomy/`, `src/lib/auth/`, `src/app/admin/`
- **Tabelas relacionadas:** `users`, `sessions`, `profiles`, `site_settings`, `navigation_items`, `categories`, `tags`, `game_versions`, `build_statuses`

---

## 1. Dashboard Administrativo (`/admin`)

Exibe visão operacional real consultada diretamente no Neon PostgreSQL:
- **Cards de métricas**:
  - Total de publicações (por status: publicadas vs rascunhos)
  - Total de builds
  - Total de maestrias
  - Total de playstyles (0 enquanto não cadastrados / Fase 2)
  - Total de imagens na biblioteca
  - Total de rascunhos pendentes
  - Espaço de armazenamento utilizado (soma de `media.size_bytes` formatado em MB/GB)
- **Listas rápidas**:
  - Conteúdos atualizados recentemente (com link direto para editar)
  - Conteúdos publicados recentemente
  - Atalhos rápidos: Nova Publicação, Nova Build, Nova Maestria, Enviar Prints.

---

## 2. Personalização do Site sem Alterar Código (`/admin/configuracoes`)

Persistido em `site_settings` e `navigation_items`:
1. **Identidade**:
   - Nome da plataforma (padrão: `CLUBS LAB | EA SPORTS FC 27`)
   - Tagline / subtítulo
   - Logo (upload ou Biblioteca de Mídia)
   - Favicon
   - Imagem de apresentação da Home (hero)
2. **Textos da Página Inicial e Rodapé**:
   - Título e descrição geral da página inicial
   - Texto do rodapé
   - Links externos configuráveis (ex.: Discord do clube, YouTube, X/Twitter — lista dinâmica de `{ label, url }`)
3. **Paleta de Cores**:
   - Override das cores principais (Fundo principal, Fundo secundário, Cards, Bordas, Cor de destaque `#C4F82A`, Textos) com botão "Restaurar padrão CLUBS LAB" e pré-visualização imediata.
4. **Menus e Seções (`navigation_items`)**:
   - Reordenar itens da barra lateral com `@dnd-kit`.
   - Renomear rótulos, ocultar/exibir seções e vincular novas categorias personalizadas ao menu.
5. **Uploads**:
   - Configurar limite máximo de tamanho por arquivo (`max_upload_size_mb`).

---

## 3. Gerenciamento de Categorias, Tags e Versões (`/admin/categorias`)

- **Categorias**: criar, editar nome/slug/descrição/cor/ícone, ocultar/exibir, reordenar com drag & drop, excluir (com confirmação e tratamento seguro de posts vinculados — `ON DELETE SET NULL`).
- **Tags**: criar, editar nome/slug/cor/ícone, pesquisar, excluir. Nenhuma lista bloqueia criação de novas tags.
- **Versões/Patches do Jogo (`game_versions`)**: cadastrar patch (ex.: `Title Update 1`), data, notas e marcar versão atual.
- **Status de Build (`build_statuses`)**: criar, editar, colorir, reordenar e excluir status.

---

## 4. Autenticação e Segurança (Neon + Better Auth)

### 4.1 Estratégia de Login e Bootstrap do 1º Admin
- Login via e-mail e senha com hash seguro (Better Auth — `scrypt`/Argon2).
- Registro público **desabilitado na Fase 1** (arquitetura preparada para habilitar na Fase 3 via flag de configuração).
- Script CLI reproduzível (`npm run db:bootstrap-admin`) que lê `ADMIN_BOOTSTRAP_EMAIL`, `ADMIN_BOOTSTRAP_NAME` e `ADMIN_BOOTSTRAP_PASSWORD` do ambiente local para criar ou promover o primeiro administrador com segurança, sem credenciais fixas no código.

### 4.2 Proteção Server-Side Obrigatória
- **Middleware (`src/middleware.ts`)**: intercepta `/admin/:path*` e redireciona visitantes sem cookie de sessão para `/login`.
- **Guards no Servidor (`src/lib/auth/guards.ts`)**:
  - `getCurrentSession()`: valida sessão real no Neon.
  - `requireAdmin()`: lança/retorna `401`/`403` ou redireciona em páginas se não houver sessão ou se `profile.role !== 'admin'`.
- Toda Server Action administrativa e todo Route Handler de escrita (`/api/media/upload`, delete, etc.) **deve chamar `await requireAdmin()` na primeira linha**.

### 4.3 Proteção de Dados e Sanitização
- Validação de todos os payloads com **Zod**.
- Sanitização de links e iframes de vídeo no editor (allowlist de domínios e protocolos).
- Validação de binário (magic bytes) e tamanho no upload de imagens.
- Confirmação obrigatória em todas as ações destrutivas.
- Cabeçalhos de segurança HTTP no `next.config.ts` (`X-Content-Type-Options: nosniff`, `Referrer-Policy`, `X-Frame-Options: SAMEORIGIN`).

---

## 5. Critérios de Aceite

- [ ] Alterar nome, logo, cor de destaque ou textos em `/admin/configuracoes` atualiza imediatamente o site público sem alterar código.
- [ ] Visitante não autenticado que tenta acessar `/admin`, `/admin/midia` ou chamar uma Server Action / `POST /api/media/upload` é bloqueado no servidor.
- [ ] Métricas do dashboard refletem contagem real das tabelas no Neon e soma real de bytes de mídia.
- [ ] Script de bootstrap cria o primeiro administrador de forma idempotente e documentada no README.
