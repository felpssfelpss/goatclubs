# Checklist Executável — Fase 3 (Expansão e Colaboração)

Seguindo [docs/sdd/specs/phase2-and-phase3-modules.md](../specs/phase2-and-phase3-modules.md), os módulos da Fase 3 são ativados incrementalmente somente quando 100% funcionais e validados com persistência real no Neon PostgreSQL.

---

## P3-M1 — Área Meu Clube (`/meu-clube`)

- [x] Mapear `clubs` e `club_players` no schema Drizzle (`src/db/schema/content.ts`)
- [x] Implementar módulo `src/modules/club/` (Zod, queries com controle de visibilidade `public`/`private`, Server Actions protegidas por `requireAdmin()` e testes unitários)
- [x] Construir `/meu-clube` com gestão de clube (nome, escudo via Biblioteca de Mídia, descrição, visibilidade), gestão de elenco (`club_players` com posições, função, build vinculada e instruções), formações/táticas vinculadas, estratégias e anotações
- [x] Adicionar ícone `Shield` na barra lateral e ativar `/meu-clube` em `navigation_items`

## P3-M2 — Comunidade, Perfis e Compartilhamento

- [x] Cadastro público opcional de usuários (`member`) controlado pelo admin em `site_settings` (`/cadastro` + `/admin/usuarios`)
- [x] Perfis personalizados (`/perfil`) e compartilhamento rico de builds/táticas (link direto + resumo formatado para Discord/WhatsApp)
- [x] Comentários (`post_comments`) e curtidas (`post_likes`) em publicações, builds e táticas (com moderação admin)

## P3-M3 — Assistente de Prints com IA e Importação Validada

- [x] Reconhecimento assistido de atributos em prints do EA FC (`POST /api/ai/extract-build` com Gemini Vision ou OpenAI Vision) e revisão manual obrigatória no formulário de Builds
- [x] Importação e exportação estruturada (`/admin/importar` + `GET /api/admin/export`) com validação Zod e autorização explícita antes de gravar no Neon
