# ADR-002 — Estratégia de Autenticação e Armazenamento de Imagens (Pós-Migração para Neon)

- **Status:** Aceito (Autenticação: Better Auth no Neon | Storage: Vercel Blob padrão, R2 opcional)
- **Data:** 2026-12-16
- **Contexto:** Com a escolha do **Neon** no lugar do Supabase ([ADR-001](001-database-neon-drizzle.md)), precisamos cobrir dois requisitos críticos que antes eram atendidos pelo Supabase:
  1. **Autenticação e controle de acesso** (Admin + Visitante, escalável para futuros membros).
  2. **Armazenamento permanente de imagens e prints em alta resolução** (prioridade máxima do projeto, sem depender do `localStorage`).

---

## Decisão 1 — Autenticação: Better Auth persistido no Neon

### Escolha Recomendada
Utilizar **Better Auth** conectado diretamente ao **Neon PostgreSQL** (via adaptador Drizzle).

### Motivos
- Toda a gestão de usuários, sessões, hashes de senha e papéis (`admin` / `member`) fica dentro do próprio banco Neon — **zero novo serviço externo obrigatório**.
- Suporte nativo a Next.js App Router, cookies `HttpOnly` seguros, middleware e validação server-side em Server Components, Server Actions e Route Handlers.
- Facilita evoluir para cadastro público de usuários na Fase 3 sem migrar provedor.

### Alternativas Avaliadas
- *Auth.js (NextAuth v5)*: viável, porém com setup de credentials + sessões em banco menos direto que Better Auth.
- *Clerk / Neon Auth (Stack Auth)*: rápido para começar, mas adiciona dependência de serviço externo e limites de MAU.

---

## Decisão 2 — Armazenamento de Imagens: Interface `StorageProvider` (**Vercel Blob padrão** / Cloudflare R2 opcional)

### Escolha Aprovada
Implementar uma camada desacoplada `src/lib/storage/` com **Vercel Blob** como provedor padrão (`STORAGE_PROVIDER="vercel-blob"`), mantendo suporte a **Cloudflare R2** como adaptador opcional:
1. **`vercel-blob` (Vercel Blob — Padrão aprovado)**: integração nativa com a hospedagem na Vercel, configuração simples (`BLOB_READ_WRITE_TOKEN`) e excelente velocidade para subir o MVP da Fase 1.
2. **`r2` (Cloudflare R2 — Opcional futuro)**: S3-compatível sem taxa de egress, pronto para ativação via variável de ambiente caso o volume de mídia cresça.

### Regras de Armazenamento
- Preservar sempre o arquivo original em `originals/...` para leitura nítida dos atributos nos prints.
- Gerar miniatura otimizada `.webp` via `sharp` em `thumbs/...` para carregamento veloz nos feeds e na biblioteca.
- Mídias privadas passam por `/api/media/[id]/file`, validando `requireAdmin()` no servidor antes de servir.

---

## Consequências

- O projeto permanece 100% livre de lock-in em um único provedor de storage.
- A validação de permissões ocorre rigorosamente no servidor (`src/lib/auth/guards.ts`), substituindo a dependência do RLS client-side do Supabase.
