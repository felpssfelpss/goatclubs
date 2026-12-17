# Checklist Executável — Fase 2 (Funcionalidades Especializadas)

Seguindo [docs/sdd/specs/phase2-and-phase3-modules.md](../specs/phase2-and-phase3-modules.md), cada módulo só tem seu item ativado em `navigation_items` (`phase_enabled = TRUE`) quando estiver 100% funcional e validado.

---

## P2-M1 — Biblioteca de Playstyles e Vínculo nas Builds

- [x] Adicionar `buildPlaystyles` ao schema Drizzle (`src/db/schema/content.ts`)
- [x] Implementar módulo `src/modules/playstyles/` (Zod, queries, CRUD, duplicação, reordenação `@dnd-kit`, pareamento Normal ↔ Plus, cabeçalho rico editável)
- [x] Construir `/admin/playstyles` (cabeçalho TipTap + CRUD + reordenação + vínculo Normal/Plus)
- [x] Construir `/playstyles` (cabeçalho rico + catálogo filtrável por categoria/posição/tipo + comparação lado a lado Normal vs Plus + Lightbox)
- [x] Integrar seleção e exibição de Playstyles (Normal / Plus) no editor de Builds e em `/builds/[slug]`
- [x] Ativar `/playstyles` em `navigation_items` e no menu do `/admin`

## P2-M2 — Comparador de Builds (`/comparador`)

- [x] Criar serviço puro de comparação (`src/modules/builds/comparator.ts`) com destaque de diferenças e regra estrita `null` = `"Não informado"` (ignorado no cálculo de maior/menor)
- [x] Escrever testes unitários para o comparador (`src/modules/builds/comparator.test.ts`)
- [x] Construir `/comparador` permitindo selecionar 2 ou mais builds lado a lado (ficha técnica, atributos unificados, playstyles, maestrias, pontos, fortes/fracos, prints com Lightbox e última atualização)
- [x] Ativar `/comparador` em `navigation_items`

## P2-M3 — Favoritos e Coleções (`/favoritos` e `/colecoes`)

- [x] Implementar schema Drizzle e módulo `src/modules/collections/` (`favorites`, `collections`, `collection_items`)
- [x] Adicionar botão de favoritar e "Adicionar à Coleção" em Publicações e Builds
- [x] Construir `/favoritos` e `/colecoes` (com suporte a múltiplas coleções por item)
- [x] Ativar `/favoritos` e `/colecoes` em `navigation_items`

## P2-M4 — Histórico de Versões (Diff e Restauração)

- [x] Implementar visualização detalhada, diff de conteúdo/atributos e restauração segura (com snapshot prévio) em `/admin/publicacoes/[id]` e `/admin/builds/[id]`

## P2-M5 — Táticas, Formações e Prancheta Tática Interativa (`/taticas`)

- [x] Implementar schema Drizzle e módulo `src/modules/tactics/` (`formations`, `formation_players`, `tactics`)
- [x] Construir Prancheta Tática Interativa (campo visual, formações predefinidas/customizadas, drag de jogadores, cores, instruções, setas de movimentação, vínculo com builds, salvar, duplicar e exportar PNG)
- [x] Construir `/admin/taticas`, `/taticas` e `/taticas/[slug]`
- [x] Ativar `/taticas` em `navigation_items`

## P2-M6 — Abas Dedicadas e Pesquisa Avançada

- [x] Construir `/guias`, `/configuracoes-jogo` e `/atualizacoes`
- [x] Evoluir `/buscar` com filtros avançados (posição, arquétipo, status, autor, intervalo de datas e patch)
- [x] Ativar links restantes da Fase 2 em `navigation_items` e validar build completo
