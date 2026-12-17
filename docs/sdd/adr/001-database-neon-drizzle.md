# ADR-001 — Adoção de Neon Serverless PostgreSQL + Drizzle ORM

- **Status:** Aceito
- **Data:** 2026-12-16
- **Contexto:** A especificação original previa Supabase Database. O time decidiu utilizar **Neon** como banco de dados PostgreSQL serverless.

---

## Decisão

Adotar **Neon (Serverless PostgreSQL)** como banco de dados relacional oficial da aplicação, acessado pelo servidor Next.js através do driver `@neondatabase/serverless` e **Drizzle ORM** com migrations SQL versionadas em `db/migrations/`.

---

## Justificativa

1. **PostgreSQL 100% padrão**: mantém suporte completo a `UUID`, `JSONB` (estrutura TipTap), `text[]`, `pg_trgm`, chaves estrangeiras, índices compostos e transações ACID.
2. **Integração excelente com Vercel**: conexões serverless via HTTP/WebSocket pooled (`DATABASE_URL`) e conexão direta (`DATABASE_URL_UNPOOLED`) para migrations.
3. **Database Branching**: permite criar branches isolados de banco no Neon para testar novas fases/migrations sem afetar produção.
4. **Drizzle ORM**: leve para ambientes serverless (cold start mínimo), inferência TypeScript nativa e geração de migrations SQL legíveis e reproduzíveis.

---

## Consequências

- **Positivas**: menor acoplamento a um BaaS proprietário; SQL puro e portável; ótima performance em Server Components.
- **Atenções necessárias**: como não usamos mais Supabase Auth nem Supabase Storage nem Supabase client-side RLS, essas responsabilidades são tratadas explicitamente no [ADR-002](002-auth-and-storage-strategy.md).
