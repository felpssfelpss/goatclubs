# Spec — Módulo de Builds (EA Sports FC 27 Clubs)

- **Status:** Aprovado para Fase 1 (MVP) | Comparador na Fase 2
- **Módulo:** `src/modules/builds/` e `src/components/builds/`
- **Tabelas relacionadas:** `posts`, `builds`, `build_statuses`, `build_attributes`, `build_masteries`, `build_playstyles`, `masteries`, `playstyles`, `game_versions`

---

## 1. Objetivo

Oferecer uma seção dedicada ao armazenamento, consulta e organização de **Builds** do modo Clubs, unindo a liberdade total do editor em blocos (igual às publicações) com campos estruturados **100% opcionais** para atributos, ficha física, maestrias, playstyles e prints.

---

## 2. Princípio de Flexibilidade Obrigatória

- **Todos os campos específicos de build são opcionais.**
- O administrador deve conseguir cadastrar e publicar uma build apenas com **nome (título), descrição e prints**, sem preencher nenhum atributo ou dado físico.
- Atributos não preenchidos ficam como `NULL` no banco e são exibidos como **"Não informado"** (ou omitidos no cartão resumido) — **nunca tratados como `0`**.

---

## 3. Estrutura de Dados da Build

A build herda todos os recursos de `posts` (`post_type = 'build'`): capa, slug, categoria, tags, editor TipTap completo, status de publicação (`draft`/`published`/`archived`), visibilidade (`public`/`private`/`unlisted`), patch do jogo, fixação, destaque e histórico de versões.

### 3.1 Ficha Técnica (Opcional)
- Posição principal (`primary_position`, texto livre / sugestão das tags cadastradas)
- Posições secundárias (`secondary_positions[]`)
- Arquétipo (`archetype`)
- Altura (`height`) e Peso (`weight`)
- Pé dominante (`preferred_foot`)
- Nível (`level`)
- Estilo de jogo (`playstyle_summary`)
- Modalidade (`mode` — ex.: 11v11, 5v5, Casual)
- Status personalizado da build (`build_status_id` → tabela `build_statuses` gerenciada no admin)

### 3.2 Atributos Manuais Flexíveis (`build_attributes`)
- Suporta grupos de atributos sugeridos (Ritmo, Finalização, Passe, Drible, Defesa, Físico, Goleiro) **e criação livre de categorias ou atributos personalizados**.
- Permite cadastrar:
  - **Nota geral da categoria** (ex.: Ritmo = 91), e/ou
  - **Atributos individuais** dentro da categoria (ex.: Aceleração = 92, Pique = 90).
- Cada campo aceita valor numérico inteiro opcional ou vazio (`null`).

### 3.3 Informações Complementares (Opcionais)
- **Maestrias utilizadas** (vínculo relacional com tabela `masteries` + opção de importar combinação salva da Calculadora de Maestrias).
- **Playstyles utilizados** (vínculo relacional com tabela `playstyles`, indicando Normal ou Plus — ativo quando Playstyles cadastrados).
- Pontos investidos (`points_invested`) e pontos restantes (`points_remaining`).
- Requisitos, Pontos fortes, Pontos fracos, Instruções de posicionamento e Recomendações de gameplay.
- Galerias dedicadas de prints (configuração, distribuição de atributos, Playstyles, Maestrias) — integradas à Biblioteca de Mídia e Lightbox com zoom.

---

## 4. Status Personalizados de Build (`build_statuses`)

- Totalmente gerenciáveis no Painel Administrativo (`/admin/categorias` ou aba dedicada em `/admin/builds`).
- Sugestões iniciais opcionais no seed (editáveis/removíveis):
  - `Em desenvolvimento`
  - `Em teste`
  - `Aprovada`
  - `Competitiva`
  - `Desatualizada`
- Cada status possui nome, slug, cor e ordem.

---

## 5. Experiência de Consulta (`/builds` e `/builds/[slug]`)

### Listagem (`/builds`)
- Busca por nome, posição, arquétipo ou descrição.
- Filtros combináveis: posição, arquétipo, modalidade, status personalizado, versão/patch do jogo, tags.
- Alternância entre visualização em **cards** e **lista/tabela**.
- Ordenação por atualização recente, data de criação e nome.

### Detalhe (`/builds/[slug]`)
- Cabeçalho esportivo limpo com capa, status badge, patch, posição, arquétipo, altura/peso/pé dominante (mostrando apenas o que foi preenchido).
- Painel visual de atributos agrupados por categoria (com barras discretas e números em `tabular-nums`, omitindo ou sinalizando "Não informado" quando `null`).
- Seções de Maestrias e Playstyles vinculados com links rápidos.
- Blocos de Pontos Fortes, Pontos Fracos, Instruções de Posicionamento e Conteúdo Rico (TipTap) com prints ampliáveis em tela cheia.

---

## 6. Critérios de Aceite

- [ ] É possível criar e publicar uma build apenas com título, resumo e 1 print (todos os demais campos vazios).
- [ ] É possível cadastrar categorias de atributos padrão ou personalizadas e sub-atributos individuais.
- [ ] Nenhum atributo vazio é convertido em `0`.
- [ ] Administrador pode criar, editar, colorir, reordenar e excluir status personalizados de build.
- [ ] É possível vincular maestrias do banco a uma build e exibi-las corretamente na página da build.
