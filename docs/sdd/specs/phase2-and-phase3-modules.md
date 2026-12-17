# Spec — Módulos das Fases 2 e 3 (Planejamento SDD)

- **Status:** Especificado para Arquitetura e Banco; implementação programada após validação da Fase 1 (MVP)
- **Regra importante:** Botões, menus e rotas destes módulos só são ativados na interface quando suas entregas estiverem 100% funcionais.

---

## 1. Fase 2 — Funcionalidades Especializadas

### 1.1 Biblioteca de Playstyles (`/playstyles` e `/admin/playstyles`)
- Segue a mesma estrutura editorial e cadastral de Maestrias (cabeçalho rico editável + catálogo completo).
- Campos: nome, ícone, imagem, descrição, categoria, tipo (`normal` ou `plus`), vínculo opcional de par Normal↔Plus (`paired_playstyle_id`), benefícios, requisitos, posições recomendadas, arquétipos relacionados, observações e prints.
- Funcionalidades: CRUD, reordenação manual (`dnd-kit`), busca, filtros por categoria e posição, **comparação lado a lado Normal vs Plus**, vínculo às builds.

### 1.2 Comparador de Builds (`/comparador`)
- Permite selecionar **2 ou mais builds** simultaneamente.
- Exibe lado a lado: altura, peso, posição, arquétipo, grade unificada de atributos, playstyles, maestrias, pontos investidos, pontos fortes, pontos fracos, prints e última atualização.
- Destaca visualmente diferenças numéricas entre atributos (maior/menor valor).
- **Regra crítica:** atributos `null` são exibidos como **"Não informado"** e ignorados no cálculo de maior/menor — nunca tratados como `0`.

### 1.3 Táticas, Formações e Prancheta Tática Interativa (`/taticas` e `/admin/taticas`)
- Cadastro de táticas (estendendo `posts` com `post_type = 'tactic'`): nome, formação, descrição, estilo de jogo, estratégia ofensiva, estratégia defensiva, instruções individuais, pontos fortes/fracos, prints e builds recomendadas por posição.
- **Prancheta Tática Interativa (Canvas/SVG + `@dnd-kit`)**:
  - Campo de futebol visual limpo na estética CLUBS LAB.
  - Selecionar formações predefinidas (cadastráveis) ou criar formações personalizadas.
  - Adicionar e remover jogadores, arrastar jogadores livremente pelo campo (`x_percent`, `y_percent`).
  - Alterar posição, nome, cor do marcador e instruções individuais de cada jogador.
  - Desenhar setas de movimentação (ofensiva/defensiva).
  - Vincular uma build cadastrada a cada jogador da formação.
  - Salvar, duplicar e **exportar a prancheta como imagem PNG**.

### 1.4 Favoritos e Coleções (`/favoritos` e `/colecoes`)
- Favoritar publicações, builds, maestrias, playstyles e táticas.
- Criar coleções personalizadas (ex.: *Melhores builds de atacante*, *Builds para testar*, *Formações 11v11*).
- Relação N:N via `collection_items` permitindo que um item pertença a múltiplas coleções.

### 1.5 Histórico de Versões (`/admin/publicacoes/[id]` e `/admin/builds/[id]`)
- Listagem cronológica de snapshots (`post_versions`) com rótulo de versão (ex.: `1.0`, `1.1`, `2.0`), patch do jogo, data e observações.
- Comparação visual (diff) entre duas versões (texto e atributos da build).
- Restauração segura de uma versão anterior (gerando novo snapshot antes de restaurar para nunca perder histórico).

### 1.6 Seções Dedicadas e Pesquisa Avançada
- Visões filtradas dedicadas para **Guias e Tutoriais**, **Configurações do Jogo** e **Atualizações**.
- Pesquisa avançada com combinação completa de filtros: categoria, tags, posição, arquétipo, status, autor, intervalo de datas (criação/atualização) e versão do jogo.

---

## 2. Fase 3 — Expansão e Colaboração

### 2.1 Área Meu Clube (`/meu-clube`)
- Cadastro de clube competitivo: nome, escudo personalizado, descrição, estratégias e anotações.
- Gestão de elenco (`club_players`): jogadores, posições principal e secundárias, funções individuais, builds atribuídas, instruções táticas e formações utilizadas.
- Controle de visibilidade (`private` / `public`) para proteger estratégias competitivas.

### 2.2 Comunidade e Expansões Futuras
- Cadastro público opcional de usuários (`member`) com perfis personalizados.
- Comentários, curtidas e links de compartilhamento rico de builds.
- Recursos colaborativos de revisão/sugestão.
- **Reconhecimento de atributos em prints via IA (OCR/Vision)**: leitura assistida de prints do EA FC para preencher o formulário de build — sempre com revisão e confirmação manual do usuário antes de salvar.
- Importação automatizada mediante autorização e validação explícita.
