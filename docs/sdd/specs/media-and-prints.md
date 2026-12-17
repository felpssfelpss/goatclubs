# Spec — Sistema de Imagens, Prints e Biblioteca de Mídia

- **Status:** Aprovado para Fase 1 (MVP — Prioridade Máxima)
- **Módulo:** `src/modules/media/`, `src/lib/storage/`, `src/components/media/`
- **Tabelas relacionadas:** `media`, `media_folders`, `post_media`

---

## 1. Objetivo

Construir um sistema de imagens de altíssima confiabilidade pensado para prints de telas do EA Sports FC 27 (atributos, playstyles, maestrias, formações, configurações) e artes baixadas da internet, garantindo **legibilidade máxima em resolução original** e gerenciamento centralizado.

---

## 2. Métodos de Upload Obrigatórios

1. **Seletor de arquivos** do computador ou celular (`<input type="file" multiple>`).
2. **Arrastar e soltar (Drag & Drop)** sobre áreas de upload, biblioteca de mídia e editor.
3. **Colar diretamente com `Ctrl + V`** (clipboard) tanto no editor de publicações/builds quanto na biblioteca de mídia.
4. **Upload múltiplo simultâneo** com fila e barra de progresso individual por arquivo.
5. **Reutilização pela Biblioteca de Mídia** (selecionar imagens já enviadas sem reenviar).

---

## 3. Validação, Processamento e Persistência

### 3.1 Formatos Aceitos
- `PNG` (`image/png`)
- `JPG` / `JPEG` (`image/jpeg`)
- `WebP` (`image/webp`)
- `GIF` (`image/gif`)

### 3.2 Regras de Upload no Servidor (`/api/media/upload`)
1. Validar autenticação (`requireAdmin()`).
2. Ler `max_upload_size_mb` de `site_settings` (fallback `DEFAULT_MAX_UPLOAD_MB`).
3. Validar tamanho real do buffer e assinatura binária (magic bytes) do arquivo — rejeitar arquivos falsificados.
4. Extrair dimensões originais (`width`, `height`) via `sharp`.
5. **Preservar arquivo original intacto** em `originals/YYYY/MM/<uuid>.<ext>` no Storage Provider (Cloudflare R2 ou Vercel Blob — nunca `localStorage`).
6. Gerar miniatura otimizada (`thumbs/YYYY/MM/<uuid>-thumb.webp`, largura máxima 640px, sem alterar proporção) para listagens rápidas (para GIF animado, manter preview seguro ou primeiro frame).
7. Gravar metadados completos na tabela `media` no Neon PostgreSQL.

---

## 4. Recursos de Exibição em Publicações e Builds

- Inserir imagens em qualquer ponto do conteúdo ou como **imagem de capa**.
- Criar **galerias** e exibir imagens **lado a lado** (2, 3 ou 4 colunas responsivas).
- **Reorganizar**, **substituir** e **excluir** imagens dentro de blocos e galerias.
- **Redimensionar** largura na publicação (ex.: 25%, 50%, 75%, 100% ou largura em px) mantendo proporção (`height: auto`).
- **Alinhamento**: esquerda, centro, direita, largura completa.
- **Metadados editáveis**: título, legenda, descrição, texto alternativo (`alt`), fonte/crédito.
- **Lightbox em Tela Cheia**:
  - Zoom progressivo (`100%`, `150%`, `200%`, `300%`) com pan/arraste para ler números pequenos em prints do EA FC.
  - Navegação entre imagens de uma galeria (`←` / `→` / `Esc`).
  - Botão direto para **abrir ou baixar a imagem em resolução original**.

---

## 5. Biblioteca de Mídia (`/admin/midia` + Galeria Pública `/galeria`)

### Funcionalidades Administrativas (`/admin/midia`)
- Visualizar todas as imagens em grid responsivo (miniaturas proporcionais) ou tabela.
- Pesquisar por nome, título, legenda ou tags.
- Filtrar por pasta/coleção de mídia, formato ou visibilidade (`public` / `private`).
- Organizar em **pastas** (`media_folders`).
- **Renomear** (`display_name`) e editar título, legenda, descrição, texto alternativo, crédito e tags.
- Visualizar **tamanho do arquivo**, **dimensões (`W × H`)** e **data de upload**.
- **Baixar imagem original**.
- **Copiar link** (respeitando visibilidade — avisar se a imagem for `private`).
- **Rastreamento de uso**: exibir lista clicável de publicações, builds, maestrias ou configurações que utilizam aquela imagem.
- **Exclusão segura**:
  - Permitir filtro rápido "Não utilizadas" para limpeza.
  - Ao tentar excluir uma imagem utilizada em qualquer publicação/build/maestria/configuração, exibir **aviso detalhado listando onde ela está em uso** antes de exigir confirmação explícita.
  - Ao confirmar exclusão, remover o objeto original + miniatura do Storage Provider e o registro do Neon.

### Galeria Pública (`/galeria`)
- Exibe somente imagens com `visibility = 'public'` (ou vinculadas a conteúdos públicos selecionados), com busca, filtro por tags e lightbox em tela cheia.

---

## 6. Critérios de Aceite

- [ ] Upload por arquivo, drag & drop, `Ctrl + V` e multi-upload funcionam com barra de progresso real.
- [ ] Imagem original é preservada sem compressão destrutiva e acessível em resolução original pelo Lightbox.
- [ ] Biblioteca de mídia exibe dimensões, tamanho, data, permite editar metadados, organizar em pastas e copiar link.
- [ ] Tentar excluir imagem usada em uma publicação exibe aviso com os títulos das publicações afetadas antes de confirmar.
- [ ] Imagens marcadas como `private` não são retornadas na `/galeria` nem acessíveis via `/api/media/[id]/file` sem autenticação admin.
