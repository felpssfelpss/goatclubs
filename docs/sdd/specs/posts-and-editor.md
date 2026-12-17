# Spec — Publicações e Editor de Conteúdo Estilo Notion

- **Status:** Aprovado para Fase 1 (MVP)
- **Módulo:** `src/modules/posts/` e `src/components/editor/`
- **Tabelas relacionadas:** `posts`, `post_versions`, `categories`, `tags`, `post_tags`, `post_media`, `game_versions`

---

## 1. Objetivo

Oferecer um sistema completo de CRUD de publicações aliado a um editor em blocos (TipTap) com a liberdade editorial do Notion, servindo de motor único para artigos, builds, guias, configurações e táticas.

---

## 2. Requisitos Funcionais — Publicações

### 2.1 Operações CRUD e Ciclo de Vida
- **Criar** nova publicação (inicia em `draft` por padrão).
- **Editar** publicação existente com preservação de formatação estruturada.
- **Excluir** publicação com confirmação explícita em modal.
- **Duplicar** publicação (copia título com sufixo `(Cópia)`, gera novo slug único, copia conteúdo JSON, tags e vínculos de mídia, inicia como `draft`).
- **Arquivar / Desarquivar** (`status = 'archived'`).
- **Fixar / Desafixar** no topo do feed (`is_pinned`) e marcar como **Destaque** (`is_featured`).
- **Publicar / Despublicar** alternando entre `published` e `draft` (registra `published_at` na primeira publicação).
- **Visualização prévia (Preview)** antes de publicar, renderizando exatamente o `ContentRenderer` público.
- **Histórico de alterações**: salvar snapshot em `post_versions` a cada marco importante (publicação ou salvamento com nota de atualização) — exibição/restauração completa na Fase 2, captura de snapshot já preparada na Fase 1.

### 2.2 Campos da Publicação
- `title` (obrigatório) e `slug` (gerado automaticamente e editável, único).
- `summary` (descrição curta opcional).
- `content_json` (documento estruturado TipTap) + `content_text` (texto extraído para pesquisa).
- `cover_media_id` (imagem de capa opcional).
- `category_id` (categoria opcional).
- `tags` (múltiplas tags opcionais).
- `author_id` (preenchido pelo admin autenticado).
- `status`: `draft` | `published` | `archived`.
- `visibility`: `public` | `private` | `unlisted`.
- `game_version_id`: versão/patch do jogo (**opcional**).
- `created_at` e `updated_at` exibidos claramente na leitura e no admin.

### 2.3 Regras de Visibilidade e Acesso
| Status | Visibility | Listado no Feed/Busca Pública? | Acessível por Link Direto (Visitante)? | Acessível por Admin? |
| --- | --- | --- | --- | --- |
| `published` | `public` | Sim | Sim | Sim |
| `published` | `unlisted` | **Não** | Sim | Sim |
| `published` | `private` | **Não** | **Não (404)** | Sim |
| `draft` | qualquer | **Não** | **Não (404)** | Sim |
| `archived` | qualquer | **Não** | **Não (404)** | Sim |

---

## 3. Requisitos Funcionais — Editor TipTap Estilo Notion

### 3.1 Blocos Obrigatórios
1. Texto simples / Parágrafo
2. Títulos `H1`, `H2`, `H3`
3. Imagem (com alinhamento esquerda/centro/direita/largura total, redimensionamento, título, legenda, descrição, texto alternativo, fonte/crédito)
4. Galeria de imagens (grid lado a lado, reordenável, adição/substituição/remoção)
5. Lista numerada (`ol`)
6. Lista com marcadores (`ul`)
7. Checklist (`taskList` / `taskItem`)
8. Tabela (inserir/remover linhas e colunas, cabeçalho)
9. Citação (`blockquote`)
10. Divisor horizontal (`hr`)
11. Links (com validação de protocolo seguro)
12. Vídeos incorporados (YouTube, Twitch, Vimeo — embed responsivo seguro)
13. Bloco de observações (Callout com variantes: info, dica, alerta, atenção)
14. Bloco de destaque (Highlight box / card tático)
15. Bloco recolhível (`details` / toggle estilo Notion)
16. Colunas de conteúdo (2 ou 3 colunas lado a lado, empilhadas no mobile)

### 3.2 Formatação Inline e de Bloco
- Negrito, Itálico, Sublinhado, Tachado.
- Cor do texto e Destaque de texto (highlight).
- Alinhamento (esquerda, centro, direita, justificado).
- Hierarquia de títulos (`H1`, `H2`, `H3`).

### 3.3 Comportamento e UX do Editor
- **Menu `/` (Slash Command)** para inserir blocos rapidamente pelo teclado.
- **Toolbar flutuante (Bubble Menu)** ao selecionar texto.
- **Manipulação por bloco**: adicionar, editar, duplicar, excluir e **reorganizar via arrastar e soltar** (`dnd-kit` / drag handle).
- **Undo / Redo** (`Ctrl+Z` / `Ctrl+Shift+Z`).
- **Colar imagem com `Ctrl + V`** diretamente no editor (faz upload real via `/api/media/upload` e substitui placeholder pela URL persistida + registra em `post_media`).
- **Autosave de rascunho**: salva automaticamente após inatividade (ex.: 2–3s debounce) com indicador de estado (`Salvando...`, `Salvo às HH:MM`, `Alterações não salvas`, `Erro ao salvar`).
- **Alerta de saída**: dispara aviso do navegador (`beforeunload`) caso existam alterações pendentes não salvas.

---

## 4. Critérios de Aceite

- [ ] Criar, editar, salvar rascunho, publicar, duplicar, arquivar, fixar e excluir publicação funcionam com persistência real no Neon.
- [ ] Todos os 16 tipos de blocos e formatações persistem em `content_json` e renderizam fielmente na página pública sem distorção.
- [ ] Visitante não consegue acessar rascunhos nem publicações privadas mesmo sabendo o slug.
- [ ] Colar print via `Ctrl + V` no editor envia o arquivo ao storage, cria registro em `media` e vincula em `post_media`.
- [ ] Alterações pendentes exibem indicador visual e alertam ao tentar fechar a aba.
