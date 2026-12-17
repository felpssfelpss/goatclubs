# 00 — Visão Geral e Metodologia SDD (Spec-Driven Development)

## 1. Objetivo do Produto

O **CLUBS LAB | EA SPORTS FC 27** é uma plataforma web completa dedicada ao modo **Clubs** do EA Sports FC 27, projetada para atuar como:

- **Blog moderno**: feed de publicações, destaques, filtros, capas e visualização em cards ou lista.
- **Workspace estilo Notion**: editor em blocos livres, arrastar e soltar, tabelas, callouts, checklists, galerias e prints colados com `Ctrl + V`.
- **Wiki estruturada**: entidades interligadas (Builds, Maestrias + Calculadora, Playstyles, Táticas/Prancheta, Formações, Versões/Patches, Categorias e Tags).

### Pilares Arquiteturais

1. **100% Gerenciável pelo Painel Admin**: identidade visual (nome, logo, cores, textos, menus), taxonomia (categorias, tags, status) e dados do jogo (maestrias, playstyles, builds, patches) residem no banco Neon PostgreSQL — nada fixo no código.
2. **Prioridade Absoluta para Prints e Imagens**: upload multi-origem (seletor, drag & drop, `Ctrl + V`, biblioteca), preservação do arquivo original em alta resolução e organização centralizada na Biblioteca de Mídia.
3. **Evolução Incremental Segura**: entrega estruturada em **Fase 1 (MVP)**, **Fase 2 (Especializada)** e **Fase 3 (Expansão)**, garantindo que toda funcionalidade entregue seja real, persistida e testada.
4. **Preparado para Escalar**: inicia com `admin` e `visitor`, mas com modelo de dados e camada de autorização prontos para membros cadastrados, perfis e gestão de clubes (`Meu Clube`).

---

## 2. Como Funciona o SDD Neste Projeto

No **Spec-Driven Development**, o código nunca é a única fonte de verdade — ele é a materialização de especificações claras e versionadas.

### Ciclo de Desenvolvimento

```mermaid
flowchart LR
    S["1. Spec (docs/sdd/specs)"] --> A["2. Arquitetura & Schema (01..05 + ADR)"]
    A --> T["3. Tarefas (docs/sdd/roadmap)"]
    T --> I["4. Implementação (src/ + db/)"]
    I --> V["5. Verificação (TS, Lint, Testes, Build)"]
    V -->|"Ajuste de escopo"| S
```

### Regras do Protocolo SDD

1. **Spec antes do código**: antes de implementar um módulo, leia sua spec em `docs/sdd/specs/` e confira critérios de aceite, regras de negócio e edge cases.
2. **Decisões arquiteturais registradas**: escolhas estruturais (como adoção do Neon, Auth e Storage) ficam em `docs/sdd/adr/` usando o template `docs/sdd/templates/adr.template.md`.
3. **Novas funcionalidades**: use `docs/sdd/templates/feature-spec.template.md` para especificar qualquer nova demanda antes de codar.
4. **Rastreabilidade de tarefas**: atualize os checkboxes em `docs/sdd/roadmap/phase-1-tasks.md` conforme cada entrega for validada.
5. **Sincronia de banco**: toda mudança de tabela/coluna precisa refletir simultaneamente em:
   - `docs/sdd/03-database-schema.md`
   - `src/db/schema/`
   - `db/migrations/*.sql`

---

## 3. Índice de Documentos SDD

| Documento | Propósito |
| --- | --- |
| `01-architecture.md` | Topologia da aplicação, stack Neon + Next.js, Auth, Storage, Segurança |
| `02-design-system.md` | Identidade visual, paleta Dark/Light, theming dinâmico, padrões de UX |
| `03-database-schema.md` | Todas as tabelas, relacionamentos, índices, JSONB e estratégia de migrations |
| `04-routes-and-api.md` | Mapa de rotas App Router, APIs, navegação e matriz de permissões |
| `05-components-and-modules.md` | Arquitetura de pastas `src/`, catálogo de componentes, TipTap e dnd-kit |
| `specs/*.md` | Especificações detalhadas por domínio funcional |
| `adr/*.md` | Registros de decisões arquiteturais (incluindo migração Supabase → Neon) |
| `roadmap/*.md` | Priorização por fases e backlog executável da Fase 1 |
