# Spec — Módulo de Maestrias e Calculadora Interativa

- **Status:** Aprovado para Fase 1 (MVP)
- **Módulo:** `src/modules/masteries/` e `src/components/masteries/`
- **Tabelas relacionadas:** `masteries`, `mastery_dependencies`, `mastery_combinations`, `build_masteries`, `site_settings`

---

## 1. Objetivo

Fornecer uma página independente e gerenciável para documentar todas as **Maestrias** do modo Clubs e oferecer uma **Calculadora Interativa de Maestrias** 100% orientada aos dados cadastrados no banco Neon — sem nenhum custo, nome ou regra hardcoded.

---

## 2. Cabeçalho Editável da Página (`/maestrias`)

Persistido em `site_settings.masteries_page_header_json` e editável via `/admin/maestrias`:
- Título da página (padrão: `Maestrias`).
- Subtítulo.
- Imagem de apresentação (selecionada da Biblioteca de Mídia).
- Descrição geral / conteúdo explicativo utilizando o **mesmo editor rico TipTap** das publicações.

---

## 3. Catálogo de Maestrias (`masteries`)

### 3.1 Campos de Cada Maestria
- `name` (obrigatório) e `slug` (único).
- `icon_media_id` (ícone ou imagem principal) e `extra_media_id` (imagem complementar).
- `description` (descrição detalhada).
- `points_cost` (quantidade de pontos necessários — inteiro `>= 0`, editável).
- `requirements` (texto livre de requisitos) + `dependencies` (relações estruturadas com outras maestrias em `mastery_dependencies`).
- `benefits` (benefícios).
- `related_archetypes` (`text[]`), `related_positions` (`text[]`).
- `category` (texto livre / grupo cadastrado dinamicamente).
- `stage_level` (nível ou estágio, quando aplicável).
- `notes` (observações).
- `gallery_media_ids` (prints vinculados com Lightbox).
- `sort_order` (reordenação manual via `@dnd-kit`).
- `updated_at` (data da última atualização).

### 3.2 Funcionalidades do Catálogo
- **Admin**: criar, editar, duplicar, excluir (com confirmação), configurar dependências e reordenar manualmente com drag & drop.
- **Público e Admin**: pesquisar por nome/descrição, filtrar por categoria, arquétipo e posição, agrupar por categoria/arquétipo e visualizar claramente a pontuação necessária em cada card.
- **Vínculo com Builds**: qualquer maestria pode ser vinculada a builds (e a página/modal da maestria pode listar em quais builds ela aparece).

> **Regra obrigatória:** Não pré-cadastrar nomes, requisitos ou custos fictícios como se fossem oficiais do EA FC 27. Se a tabela estiver vazia, exibir um Empty State elegante orientando o administrador a cadastrar a primeira maestria.

---

## 4. Calculadora Interativa de Maestrias

Disponível na própria página `/maestrias` (aba ou painel interativo dedicado) e reutilizável no formulário de Builds.

### 4.1 Regras Funcionais
1. **Fonte de dados 100% dinâmica**: carrega maestrias e dependências (`mastery_dependencies`) diretamente do banco Neon.
2. **Pontos disponíveis**: campo numérico configurável pelo usuário (ex.: informar quantos pontos tem disponíveis no seu nível atual).
3. **Seleção / Desmarcação**: clique no card/item seleciona ou remove a maestria da combinação.
4. **Cálculo automático em tempo real**:
   - `pontos_utilizados = soma(points_cost das maestrias selecionadas)`
   - `pontos_restantes = pontos_disponiveis - pontos_utilizados`
5. **Alerta de limite excedido**:
   - Quando `pontos_utilizados > pontos_disponiveis`, exibir alerta visual claro em destaque (`--status-error`) informando exatamente quantos pontos passaram do limite.
6. **Validação de dependências / pré-requisitos**:
   - Se a Maestria B depende da Maestria A (`mastery_dependencies`), ao tentar selecionar B sem A, a calculadora sinaliza o pré-requisito faltante e oferece um clique rápido para selecionar os pré-requisitos automaticamente (ou impede seleção inválida conforme modo configurado).
   - Ao desmarcar A quando B está selecionada, alerta/desmarca dependentes em cascata de forma transparente.
7. **Limpar seleção**: botão para resetar todas as escolhas com 1 clique.
8. **Salvar combinação** (`mastery_combinations`):
   - Permite dar nome, descrição e salvar a combinação no banco (para Admin ou futuramente usuários autenticados; visitantes podem exportar resumo/copiar ou compartilhar estado via querystring).
9. **Associar combinação a uma Build**:
   - Administrador pode vincular diretamente uma combinação salva (ou aplicar a seleção atual) a uma build existente ou nova, atualizando `build_masteries` e `points_invested` / `points_remaining`.

---

## 5. Critérios de Aceite

- [ ] Cabeçalho da página de Maestrias é editável com TipTap no painel admin e refletido imediatamente em `/maestrias`.
- [ ] CRUD completo + duplicação + reordenação drag & drop de maestrias funcionam no Neon.
- [ ] Calculadora reflete imediatamente qualquer alteração de custo ou dependência feita no admin (zero valores fixos no código).
- [ ] Calculadora soma pontos utilizados, calcula restantes, alerta ao ultrapassar o limite, valida dependências, limpa seleção, salva combinações e associa a builds.
- [ ] Testes unitários validam o motor de cálculo e resolução de dependências (`src/modules/masteries/service.ts`).
