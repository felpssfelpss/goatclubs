# Roadmap por Fases — CLUBS LAB | EA SPORTS FC 27

> **Princípio de entrega:** Nunca comprometer a estabilidade da Fase 1 tentando implementar recursos das Fases 2 e 3 simultaneamente. Toda funcionalidade visível na interface deve funcionar de ponta a ponta com persistência real no Neon.

---

## Fase 1 — MVP Funcional (Prioridade Máxima)

Objetivo: Plataforma utilizável em produção pelo administrador e acessível a visitantes, com gestão completa de conteúdo, prints, builds, maestrias e personalização visual.

### Escopo Fechado da Fase 1
- [x] Estrutura do projeto Next.js App Router + TypeScript + Tailwind + shadcn/ui + Lucide
- [x] Identidade visual Dark Mode padrão (`#0D0F12` / `#C4F82A`) + Light Mode + layout responsivo
- [x] Banco de dados **Neon PostgreSQL** + Drizzle ORM + migrations SQL reproduzíveis
- [x] Autenticação administrativa (Better Auth no Neon) + script de bootstrap do 1º admin + proteção server-side
- [x] Navegação dinâmica recolhível (desktop) e menu mobile (apenas rotas ativas da Fase 1)
- [x] Página inicial (feed estilo blog, fixados, destaques, builds recentes, toggle cards/lista, ordenação)
- [x] Sistema completo de Publicações (CRUD, duplicar, arquivar, fixar, rascunho, publicar, preview, visibilidade)
- [x] Editor de conteúdo rico estilo Notion (TipTap com blocos, formatação, drag & drop, autosave, alerta de saída)
- [x] Sistema de Imagens e Prints (upload múltiplo, drag & drop, **`Ctrl + V`**, original preservado + miniaturas, Lightbox com zoom)
- [x] Biblioteca de Mídia completa (pastas, renomear, tags, metadados, rastreamento de uso e aviso ao excluir)
- [x] Categorias, Tags, Versões do Jogo e Status de Build personalizáveis
- [x] Pesquisa global e filtros básicos (categoria, tags, posição, arquétipo, status, patch)
- [x] Aba exclusiva de **Builds** (campos 100% opcionais, atributos manuais sem `0` falso, vínculo com maestrias e prints)
- [x] Aba exclusiva de **Maestrias** (cabeçalho rico editável + CRUD + reordenação + filtros)
- [x] **Calculadora de Maestrias** (100% orientada ao banco Neon, limite, dependências, salvar e vincular a builds)
- [x] Painel Administrativo (Dashboard com métricas reais + Configurações Gerais e Personalização do Site)
- [x] QA completo: testes dos fluxos principais, TypeScript limpo, Lint limpo, build de produção validado e guia de deploy na Vercel

---

## Fase 2 — Funcionalidades Especializadas

Objetivo: Elevar a profundidade tática, comparativa e organizacional da plataforma.

- [x] Aba exclusiva de **Playstyles** (catálogo, filtros, reordenação, comparação Normal vs Plus, vínculo às builds)
- [x] **Comparador de Builds** (2+ builds lado a lado, destaque de diferenças, `null` = "Não informado")
- [x] **Favoritos** (publicações, builds, maestrias, playstyles, táticas)
- [x] **Coleções** personalizadas (relação N:N)
- [x] **Histórico de Versões** (visualização, diff entre versões e restauração segura)
- [x] **Táticas e Formações** + **Prancheta Tática Interativa** (campo visual, drag de jogadores, setas, vínculo com builds e exportação como imagem)
- [x] Abas dedicadas de **Guias e Tutoriais**, **Configurações do Jogo** e **Atualizações**
- [x] **Pesquisa Avançada** (combinação completa por datas, autor, status, patch, posição, arquétipo)

---

## Fase 3 — Expansão e Colaboração

Objetivo: Abrir a plataforma para gestão competitiva de clubes e recursos colaborativos/IA.

- [x] Área **Meu Clube** (clube, escudo, elenco, posições, builds dos jogadores, estratégias privadas/públicas)
- [x] Cadastro público de usuários e perfis personalizados (`member`)
- [x] Comentários, curtidas e compartilhamento aprimorado de builds
- [x] Recursos colaborativos
- [x] Reconhecimento assistido de atributos em prints utilizando IA (com revisão manual obrigatória)
- [x] Importação automatizada mediante autorização e validação
