# ADR-003 — Modelo Unificado de Conteúdo Baseado em `posts`

- **Status:** Aceito
- **Data:** 2026-12-16
- **Contexto:** O projeto possui Publicações gerais, Builds, Guias, Configurações do Jogo, Atualizações e Táticas. Todos compartilham editor estilo Notion, capa, categorias, tags, status (`draft`/`published`/`archived`), visibilidade (`public`/`private`/`unlisted`), patch do jogo, busca global e histórico de versões.

---

## Decisão

Utilizar a tabela `posts` como entidade base unificada (diferenciada por `post_type`), com tabelas de extensão 1:1 somente para domínios com atributos estruturados próprios:
- `builds` (`post_id` UNIQUE FK → `posts.id`)
- `tactics` (`post_id` UNIQUE FK → `posts.id`)

Conteúdo rico do editor TipTap é persistido em `posts.content_json` (`jsonb`), acompanhado de `posts.content_text` (texto extraído) para busca eficiente no Neon PostgreSQL.

---

## Justificativa

1. **Zero duplicação de código**: o motor de editor TipTap, autosave, preview, duplicação, arquivamento, tags, rastreamento de mídia (`post_media`) e versionamento (`post_versions`) funciona automaticamente para publicações, builds e táticas.
2. **Busca global simplificada**: uma única consulta indexada em `posts` já cobre publicações, builds, guias e táticas.
3. **Flexibilidade total**: permite criar uma build contendo apenas título, descrição e prints sem exigir campos técnicos obrigatórios.
