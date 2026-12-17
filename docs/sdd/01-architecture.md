# 01 — Arquitetura do Sistema

## 1. Visão Geral da Arquitetura

A aplicação é construída sobre **Next.js (App Router)** com **TypeScript**, hospedada na **Vercel**, utilizando **Neon (Serverless PostgreSQL)** como banco de dados relacional principal.

```mermaid
flowchart TD
    U["Browser (Desktop / Tablet / Mobile)"]
    U -->|"SSR / RSC / Server Actions / API"| NX["Next.js App Router (Vercel)"]

    subgraph Core["Camada de Aplicação (src/)"]
        NX --> AUTH["Auth & RBAC Guards (Better Auth)"]
        NX --> MOD["Módulos de Domínio (src/modules/*)"]
        MOD --> ZOD["Validação Zod + Sanitização"]
        MOD --> DAL["Data Access Layer (Drizzle ORM)"]
        MOD --> STG["Storage Adapter (src/lib/storage)"]
    end

    AUTH --> NEON[("Neon Serverless PostgreSQL")]
    DAL -->|"HTTP / WebSocket Pooled"| NEON
    STG -->|"Original + Miniaturas"| OBJ[("Object Storage: Cloudflare R2 / Vercel Blob")]
    OBJ -->|"CDN / URL Assinada"| U
```

---

## 2. Mudança de Banco: Supabase → Neon

Conforme registrado no [ADR-001](adr/001-database-neon-drizzle.md) e [ADR-002](adr/002-auth-and-storage-strategy.md), o projeto adotou **Neon PostgreSQL** em vez de Supabase. Essa mudança exige atenção a três pilares que antes eram cobertos pelo ecossistema Supabase:

| Pilar Original (Supabase) | Arquitetura Adotada (Neon-First) | Justificativa |
| --- | --- | --- |
| Supabase Database | **Neon Serverless PostgreSQL + Drizzle ORM** | Postgres puro serverless, branching para preview/dev, baixa latência com Vercel, migrations SQL limpas. |
| Supabase Authentication | **Better Auth** (persistido no próprio Neon) | Sessões, contas e papéis (`admin`, `member`) vivem no mesmo banco Neon, sem dependência de SaaS pago extra e com total controle server-side. |
| Supabase Storage | **Storage Adapter** (`Cloudflare R2` padrão ou `Vercel Blob`) | Preserva prints em alta resolução sem custo de egress (R2) ou com integração nativa Vercel (Blob), desacoplado via interface. |
| Supabase RLS no cliente | **Autorização Server-Side obrigatória (DAL + Guards) + RLS opcional** | Como o navegador não consulta o Neon diretamente (tudo passa pelo servidor Next.js), a autorização é garantida no servidor em todas as queries e mutações. |

---

## 3. Camadas de Software

### 3.1 Apresentação (`src/app/` e `src/components/`)
- **Server Components (padrão)**: carregam dados diretamente da camada de domínio com segurança, SEO e carregamento rápido.
- **Client Components (`'use client'`)**: restritos à interatividade real — editor TipTap, drag & drop (`dnd-kit`), upload/paste `Ctrl + V`, lightbox com zoom, calculadora de maestrias, prancheta tática, filtros interativos e alternância de tema.

### 3.2 Regras de Negócio (`src/modules/<dominio>/`)
Cada domínio (`posts`, `builds`, `masteries`, `playstyles`, `tactics`, `media`, `taxonomy`, `search`, `settings`, `clubs`) segue o padrão modular:
- `schema.ts` — schemas **Zod** de entrada/saída.
- `queries.ts` — funções de leitura (sempre recebem contexto de visibilidade/sessão para evitar vazamento de rascunhos/privados).
- `actions.ts` — Server Actions autenticadas para mutações CRUD com revalidação de cache (`revalidatePath` / `revalidateTag`).
- `service.ts` — regras puras/reutilizáveis (ex.: cálculo de pontos e dependências de maestrias, diff de versões, geração de slugs).

### 3.3 Persistência (`src/db/` e `db/`)
- Driver: `@neondatabase/serverless` integrado ao `drizzle-orm/neon-http` (para queries rápidas stateless) e `drizzle-orm/neon-serverless` (quando transações multi-step exigem WebSocket/Pool).
- `DATABASE_URL` (pooled) para runtime na Vercel.
- `DATABASE_URL_UNPOOLED` (direct) para execução de migrations SQL.

### 3.4 Armazenamento de Mídia (`src/lib/storage/`)
Interface `StorageProvider`:
```ts
export interface StorageUploadResult {
  key: string;
  url: string;
  sizeBytes: number;
  mimeType: string;
}

export interface StorageProvider {
  upload(input: {
    key: string;
    body: Buffer;
    contentType: string;
    visibility: 'public' | 'private';
  }): Promise<StorageUploadResult>;
  delete(key: string): Promise<void>;
  getSignedUrl(key: string, expiresInSeconds: number): Promise<string>;
  getPublicUrl(key: string): string;
}
```
- **Arquivos originais**: sempre gravados em `originals/<yyyy>/<mm>/<uuid>.<ext>` preservando 100% da resolução para leitura de atributos dos prints.
- **Miniaturas/variantes**: geradas no servidor com `sharp` (quando não for GIF animado) em `thumbs/<yyyy>/<mm>/<uuid>-thumb.webp` para carregamento rápido nos cards e na biblioteca de mídia.
- **Mídia privada**: servida via endpoint autenticado (`/api/media/[id]/file`) que valida permissão no servidor antes de redirecionar para URL assinada de curta duração ou fazer stream seguro.

---

## 4. Segurança e Controle de Acesso

### Papéis (Roles)
- `admin`: acesso total ao painel `/admin`, CRUD de todo conteúdo, gerenciamento de mídia, taxonomia, configurações do site e usuários.
- `visitor` (não autenticado): leitura apenas de conteúdo `status = 'published'` e `visibility = 'public'` (ou `unlisted` via link direto), uso da busca e da calculadora pública de maestrias.
- `member` (preparado para Fase 3): conta cadastrada com favoritos/coleções pessoais na nuvem e participação em clubes.

### Checklist de Segurança Obrigatória
1. **Middleware + Server Guards**: `middleware.ts` redireciona acessos não autenticados a `/admin/*`, mas **toda página, Server Action e Route Handler** revalida a sessão e `role === 'admin'` no servidor (defesa em profundidade).
2. **Isolamento de Rascunhos e Privados**: funções em `queries.ts` filtram por padrão `status = 'published' AND visibility = 'public'` para visitantes; funções administrativas exigem explícito `requireAdmin()`.
3. **Validação de Arquivos no Upload**:
   - Verificar magic bytes / assinatura real do arquivo (não confiar apenas em `file.type` ou extensão).
   - Permitir somente `image/png`, `image/jpeg`, `image/webp`, `image/gif`.
   - Respeitar `max_upload_size_mb` configurado em `site_settings`.
4. **Sanitização de Conteúdo**:
   - O editor TipTap persiste JSON estruturado validado por schema de nós permitidos.
   - URLs de links e vídeos incorporados passam por allowlist de protocolos (`https://`, `http://`) e provedores confiáveis (YouTube, Twitch, Vimeo) para impedir XSS (`javascript:`).
5. **Segredos**: nenhum segredo em `NEXT_PUBLIC_*`; uso estrito de variáveis de ambiente.

---

## 5. Performance e Caching

- Uso de Server Components com cache por tag (`posts`, `builds`, `masteries`, `site-settings`, `navigation`) revalidado nas mutações administrativas.
- Imagens exibidas com `next/image` (ou `<img>` com dimensões explícitas e `loading="lazy"`) usando miniaturas nas listas e arquivo original sob demanda no Lightbox/Zoom.
- Paginação baseada em página/cursor nas listagens de publicações, builds e biblioteca de mídia.
- Índices PostgreSQL dedicados para filtros frequentes e busca textual (`pg_trgm` / `tsvector` em português).
