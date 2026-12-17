# AGENTS.md — Diretrizes do Projeto CLUBS LAB

Este arquivo orienta desenvolvedores humanos e agentes de IA que trabalham neste repositório sob a metodologia **Spec-Driven Development (SDD)**.

---

## 1. Fluxo Obrigatório (SDD)

Antes de criar ou modificar código:

1. **Leia a especificação correspondente** em `docs/sdd/` e `docs/sdd/specs/`.
2. **Verifique o estágio atual** em `docs/sdd/roadmap/phases.md` e `docs/sdd/roadmap/phase-1-tasks.md`.
3. **Se houver mudança de requisito ou arquitetura**, atualize a spec ou crie um novo ADR em `docs/sdd/adr/` antes de implementar.
4. **Implemente apenas o escopo aprovado da fase atual.** Não introduza botões sem ação ou páginas vazias apresentadas como prontas.
5. **Valide antes de concluir:** TypeScript (`tsc --noEmit`), Lint, testes dos fluxos alterados e build de produção.

---

## 2. Regras Inegociáveis de Produto

- **Zero dados do jogo hardcoded:** Nunca fixe no código nomes oficiais de maestrias, custos em pontos, lista fechada de playstyles, atributos oficiais do EA FC 27 ou listas imutáveis de categorias/tags/status. Tudo deve vir do banco **Neon PostgreSQL** e ser editável pelo painel administrativo.
- **Campos opcionais por padrão:** Nas publicações e builds, todos os campos específicos do jogo (posição, altura, atributos, patch, etc.) são opcionais. Deve ser possível publicar uma build apenas com título, descrição e prints.
- **Atributo não informado ≠ zero:** Nunca converta atributos vazios em `0` na exibição ou no comparador. Exiba explicitamente como "Não informado" (`null` no banco).
- **Prints em resolução original preservada:** Imagens e prints de atributos do EA FC são prioridade máxima. Miniaturas otimizadas podem existir para listagens, mas o arquivo original deve permanecer acessível em alta resolução e persistido em Storage externo (nunca `localStorage` ou base64 gigante inline).
- **Sem funcionalidades falsas:** Todo botão, filtro, ação ou item de menu visível deve funcionar de verdade. Se uma seção pertence à Fase 2 ou 3, não a exponha como se estivesse concluída na Fase 1.

---

## 3. Regras Técnicas e Arquitetura

### Banco de Dados (Neon PostgreSQL)
- O banco oficial é **Neon Serverless PostgreSQL** (substituindo Supabase).
- Utilize **Drizzle ORM** com migrations SQL versionadas em `db/migrations/`.
- Toda alteração estrutural no banco exige: atualização de `docs/sdd/03-database-schema.md` + atualização do schema Drizzle + geração de migration SQL reproduzível.
- Reutilize a tabela `posts` como base para publicações, builds, guias e táticas sempre que aplicável ([ADR-003](docs/sdd/adr/003-content-model-unified-posts.md)).

### Segurança e Permissões
- **Nunca confie apenas na ocultação de botões na UI.**
- Toda Server Action, Route Handler e mutação administrativa deve validar sessão e papel (`role === 'admin'`) no servidor via camada centralizada em `src/lib/auth/guards.ts`.
- Visitantes não autenticados nunca podem acessar rascunhos (`status = 'draft'`), conteúdos privados (`visibility = 'private'`) ou rotas `/admin/*`.
- Conteúdo `unlisted` só pode ser acessado via link direto (`slug` ou token), nunca listado em feeds, buscas ou sitemaps.
- Valide todos os inputs no servidor com **Zod**.
- Sanitize conteúdo rico do TipTap antes de renderizar/persistir e valide MIME type, extensão e tamanho real de arquivos no upload.
- Nunca exponha segredos (`DATABASE_URL`, chaves de storage, secrets de auth) em código cliente (`NEXT_PUBLIC_*` apenas para valores públicos seguros).

### Interface e Design System
- Tema padrão: **Dark Mode** (`#0D0F12`, `#15181D`, `#1C2026`, `#2A3038`, acento `#C4F82A`, texto `#F5F5F5` e `#9CA3AF`), com suporte a **Light Mode** e override dinâmico via `site_settings`.
- Evite excesso de gradientes, sombras pesadas e efeitos neon exagerados.
- Sempre respeite proporções originais de imagens (`aspect-ratio` / `object-cover` controlado / lightbox em resolução original).
- Inclua estados de carregamento (skeletons), estados vazios claros, feedback via toast e modais de confirmação para ações destrutivas.

---

## 4. Convenções de Código

- **Idioma da UI e documentação:** Português (PT-BR).
- **Idioma de código (variáveis, tabelas, funções, rotas técnicas internas):** Inglês consistente (ex.: `posts`, `builds`, `masteries`, `siteSettings`), enquanto rótulos de UI são PT-BR (e editáveis no admin).
- **Modularidade:** Regras de negócio vivem em `src/modules/<dominio>/` (schemas Zod, services, queries, actions), mantendo `src/app/` enxuto (focado em roteamento e composição).
- **Tipagem estrita:** `strict: true` no `tsconfig.json`, evitar `any`.

---

## 5. Referências Rápidas

- Visão SDD: `docs/sdd/00-overview.md`
- Arquitetura: `docs/sdd/01-architecture.md`
- Schema Neon: `docs/sdd/03-database-schema.md`
- Tarefas Fase 1: `docs/sdd/roadmap/phase-1-tasks.md`
