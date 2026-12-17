# CLUBS LAB | EA SPORTS FC 27

Central de conhecimento, organização e gestão voltada exclusivamente ao modo **Clubs** do EA Sports FC 27. Combina a fluidez de um **blog moderno**, a flexibilidade de blocos do **Notion** e a estrutura relacional de uma **Wiki**.

> **Princípio fundamental:** Nenhuma informação específica sobre o jogo (atributos oficiais, custos de maestrias, listas fechadas de playstyles, categorias fixas) fica hardcoded no código-fonte. Todo conteúdo é cadastrável e gerenciável pelo painel administrativo.

---

## Stack Tecnológica

| Camada | Tecnologia | Notas |
| --- | --- | --- |
| Framework | Next.js (App Router) + TypeScript | RSC + Server Actions + Route Handlers |
| Estilização & UI | Tailwind CSS + shadcn/ui + Lucide Icons | Dark Mode padrão (`#0D0F12` + `#C4F82A`) + Light Mode |
| Banco de Dados | **Neon (Serverless PostgreSQL)** | Substitui Supabase DB — ver [ADR-001](docs/sdd/adr/001-database-neon-drizzle.md) |
| ORM & Migrations | Drizzle ORM + SQL Migrations | Tipagem forte + migrations SQL reproduzíveis |
| Autenticação | Better Auth (recomendado, tabelas no Neon) | Substitui Supabase Auth — ver [ADR-002](docs/sdd/adr/002-auth-and-storage-strategy.md) |
| Armazenamento de Mídia | Storage Adapter (Cloudflare R2 ou Vercel Blob) | Substitui Supabase Storage — ver [ADR-002](docs/sdd/adr/002-auth-and-storage-strategy.md) |
| Editor Rico | TipTap (estilo Notion em blocos) | Armazenado em JSON estruturado (`jsonb`) |
| Drag and Drop | `@dnd-kit` | Reordenação de blocos, categorias, maestrias e prancheta |
| Validação | Zod | Validação compartilhada cliente/servidor |
| Hospedagem | Vercel | Deploy integrado com branches do Neon |

---

## Desenvolvimento Guiado por Especificações (SDD)

Este repositório adota **Spec-Driven Development (SDD)**. Toda implementação parte de uma especificação versionada em `docs/sdd/`.

### Mapa da Documentação

- **[AGENTS.md](AGENTS.md)** — Diretrizes obrigatórias para desenvolvedores e agentes de IA.
- **[00 — Visão Geral e Protocolo SDD](docs/sdd/00-overview.md)** — Fluxo `Spec → Plan → Tasks → Implement → Verify`.
- **[01 — Arquitetura do Sistema](docs/sdd/01-architecture.md)** — Camadas, Neon, Auth, Storage, Segurança e RBAC.
- **[02 — Design System e UX](docs/sdd/02-design-system.md)** — Paleta, tokens, temas, acessibilidade e estados de UI.
- **[03 — Esquema do Banco de Dados (Neon)](docs/sdd/03-database-schema.md)** — Modelagem relacional completa + diagrama ER.
- **[04 — Rotas, Navegação e API](docs/sdd/04-routes-and-api.md)** — App Router, Route Handlers, menus e permissões.
- **[05 — Componentes e Módulos](docs/sdd/05-components-and-modules.md)** — Organização de `src/`, componentes reutilizáveis e extensões.

### Especificações por Domínio (`docs/sdd/specs/`)

1. [Publicações e Editor Estilo Notion](docs/sdd/specs/posts-and-editor.md)
2. [Sistema de Imagens, Prints e Biblioteca de Mídia](docs/sdd/specs/media-and-prints.md)
3. [Módulo de Builds](docs/sdd/specs/builds.md)
4. [Módulo de Maestrias e Calculadora Interativa](docs/sdd/specs/masteries-and-calculator.md)
5. [Painel Administrativo, Personalização e Segurança](docs/sdd/specs/admin-and-security.md)
6. [Módulos das Fases 2 e 3](docs/sdd/specs/phase2-and-phase3-modules.md)

### Decisões de Arquitetura (`docs/sdd/adr/`)

- [ADR-001: Migração de Supabase para Neon PostgreSQL + Drizzle ORM](docs/sdd/adr/001-database-neon-drizzle.md)
- [ADR-002: Estratégia de Autenticação e Armazenamento de Imagens sem Supabase](docs/sdd/adr/002-auth-and-storage-strategy.md)
- [ADR-003: Modelo Unificado de Conteúdo baseado em Publicações (`posts`)](docs/sdd/adr/003-content-model-unified-posts.md)

### Roadmap e Execução (`docs/sdd/roadmap/`)

- [Fases do Projeto (Fase 1, 2 e 3)](docs/sdd/roadmap/phases.md)
- [Checklist Executável — Fase 1 (MVP)](docs/sdd/roadmap/phase-1-tasks.md)
- [Checklist Executável — Fase 2 (Funcionalidades Especializadas)](docs/sdd/roadmap/phase-2-tasks.md)
- [Checklist Executável — Fase 3 (Meu Clube, Comunidade e IA)](docs/sdd/roadmap/phase-3-tasks.md)

### Banco de Dados (`db/`)

- [0001 — Migration SQL Inicial (Neon Postgres)](db/migrations/0001_initial_schema.sql)
- [0002 — Formação Titular e Numeração na Prancheta](db/migrations/0002_tactics_starting_and_jersey.sql)
- [0003 — Comunidade: Curtidas e Comentários](db/migrations/0003_community_likes_comments.sql)
- [Seed Inicial Opcional (taxonomia base sem dados oficiais fixos)](db/seeds/001_optional_initial_data.sql)

---

## Estrutura de Pastas

```text
.
├── AGENTS.md                   # Regras do projeto para agentes e devs
├── README.md                   # Visão geral e mapa de documentação
├── .env.example                # Variáveis de ambiente (Neon, Auth, Storage)
├── db/
│   ├── migrations/             # Migrations SQL reproduzíveis para Neon
│   └── seeds/                  # Dados iniciais opcionais (sem dados fixos do jogo)
├── docs/
│   └── sdd/                    # Especificações SDD, ADRs, Roadmap e Templates
│       ├── adr/
│       ├── roadmap/
│       ├── specs/
│       └── templates/
└── src/                        # Código-fonte modular (Next.js App Router)
    ├── app/                    # Rotas públicas, painel admin e API routes
    ├── components/             # UI base (shadcn), layout, editor, mídia
    ├── db/                     # Conexão Neon, schema Drizzle e queries
    ├── lib/                    # Auth, storage, validação, sanitização, utils
    ├── modules/                # Regras de negócio por domínio
    └── types/                  # Tipagens compartilhadas
```

---

## Instalação e Execução Local

### 1. Instalar dependências
```bash
npm install
```

### 2. Configurar variáveis de ambiente
Copie `.env.example` para `.env.local` e preencha:
- **Neon PostgreSQL:** `DATABASE_URL` (pooled) e `DATABASE_URL_UNPOOLED` (direta para migrations) — ou execute `neon link` / `neon env pull`.
- **Autenticação (Better Auth):** `BETTER_AUTH_SECRET` (gere com `openssl rand -base64 32`) e `BETTER_AUTH_URL="http://localhost:3000"`.
- **Vercel Blob (Prints em alta resolução):** `STORAGE_PROVIDER="vercel-blob"` e `BLOB_READ_WRITE_TOKEN` (suporta tanto **Private** quanto **Public** Blob Store automaticamente).
- **Bootstrap do 1º Admin:** `ADMIN_BOOTSTRAP_EMAIL`, `ADMIN_BOOTSTRAP_NAME` e `ADMIN_BOOTSTRAP_PASSWORD`.
- **Leitura de Prints com IA (Opcional):** defina `GEMINI_API_KEY` (padrão `gemini-3.5-flash-lite`) **ou** `OPENAI_API_KEY` (compatível com OpenAI / Neon AI Gateway) para habilitar o botão **"Ler Print com IA"** (sempre com revisão manual obrigatória) no editor de Builds.

### 3. Aplicar migrations e seed inicial opcional no Neon
```bash
npm run db:migrate
npm run db:seed
```

### 4. Criar o primeiro administrador
```bash
npm run db:bootstrap-admin
```

### 5. Executar localmente
```bash
npm run dev
```
Acesse `http://localhost:3000` (e `/login` para acessar o painel `/admin`).

---

## Validação e Testes

```bash
npm run typecheck   # Verificação TypeScript strict
npm test            # Testes unitários Vitest
npm run lint        # ESLint Next.js
npm run build       # Build de produção
```

---

## Publicação na Vercel

1. **Banco de Produção no Neon:** certifique-se de aplicar a migration e o seed na branch `production` do Neon:
   ```bash
   neon checkout production
   npm run db:migrate
   npm run db:seed
   npm run db:bootstrap-admin
   ```
2. **Storage na Vercel:** em **Storage → Blob**, crie uma Blob Store (recomendado: **Private**) e conecte ao projeto na Vercel (isso injeta `BLOB_READ_WRITE_TOKEN` automaticamente).
3. **Variáveis de Ambiente na Vercel (Production):**
   - `DATABASE_URL` e `DATABASE_URL_UNPOOLED` (da branch `production` do Neon)
   - `BETTER_AUTH_SECRET` (chave aleatória segura de 32 bytes)
   - `BETTER_AUTH_URL` e `NEXT_PUBLIC_APP_URL` (URL final da aplicação, ex.: `https://clubslab.vercel.app`)
   - `STORAGE_PROVIDER="vercel-blob"`
   - `BLOB_READ_WRITE_TOKEN`
   - *(Opcional)* `GEMINI_API_KEY` ou `OPENAI_API_KEY` para leitura assistida de prints com IA
4. Faça o deploy pela Vercel (push na `main` ou `vercel --prod`) e valide `/api/health`.
