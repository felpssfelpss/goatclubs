# 02 — Identidade Visual, Design System e Experiência do Usuário

## 1. Direção Visual

Interface moderna, premium, minimalista e esportiva, combinando:
- A estética tática e de alto contraste do **EA Sports FC**;
- A clareza editorial e respiração visual do **Notion**;
- A organização analítica de plataformas de estatísticas de futebol (ex.: FBref, Sofascore).

### Princípios Estéticos
- **Dark Mode como tema padrão**, com alternância fluida para **Light Mode** (persistida por preferência do usuário).
- **Zero poluição visual**: evitar gradientes exagerados, sombras pesadas e brilho neon excessivo.
- **Contraste e legibilidade primeiro**: tabelas de atributos, custos de maestrias e prints do jogo devem ser imediatamente legíveis.
- **Bordas discretamente arredondadas** (`radius-sm: 6px`, `radius-md: 8px`, `radius-lg: 12px`).
- **Animações sutis** (`150ms–200ms`, respeitando `prefers-reduced-motion`).

---

## 2. Tokens de Cores

### Dark Mode (Padrão)

| Token CSS | Valor Padrão | Uso |
| --- | --- | --- |
| `--bg-primary` | `#0D0F12` | Fundo principal da aplicação |
| `--bg-secondary` | `#15181D` | Sidebar, header, superfícies elevadas |
| `--bg-card` | `#1C2026` | Cards de publicações, builds, painéis |
| `--border-default` | `#2A3038` | Bordas sutis, divisores e tabelas |
| `--accent-primary` | `#C4F82A` | CTA principal, estado ativo, destaques táticos |
| `--accent-foreground` | `#0D0F12` | Texto sobre cor de destaque (alto contraste) |
| `--text-primary` | `#F5F5F5` | Títulos e texto principal |
| `--text-secondary` | `#9CA3AF` | Metadados, subtítulos, labels |

### Light Mode (Alternativo)

| Token CSS | Valor Padrão | Uso |
| --- | --- | --- |
| `--bg-primary` | `#F7F8FA` | Fundo principal |
| `--bg-secondary` | `#FFFFFF` | Sidebar, header |
| `--bg-card` | `#FFFFFF` | Cards e painéis |
| `--border-default` | `#E2E6EC` | Bordas e divisores |
| `--accent-primary` | `#65A30D` | Destaque acessível em fundo claro (ajustável no admin) |
| `--accent-foreground` | `#FFFFFF` | Texto sobre destaque |
| `--text-primary` | `#111418` | Texto principal |
| `--text-secondary` | `#525B68` | Texto secundário |

### Cores Semânticas
- **Sucesso**: `#22C55E`
- **Alerta**: `#F59E0B`
- **Erro / Limite excedido**: `#EF4444`
- **Informação**: `#38BDF8`

### Personalização Dinâmica pelo Admin (`site_settings`)
O `RootLayout` carrega `site_settings` no servidor e injeta CSS custom properties no `<html>` (override de `--accent-primary`, cores configuradas, nome da plataforma, logo e favicon), sem precisar alterar o código-fonte ou fazer redeploy.

---

## 3. Tipografia

- **UI e Corpo**: `Inter` (via `next/font/google`), limpa e legível em tabelas e textos longos.
- **Títulos / Display Esportivo (opcional sutil)**: `Space Grotesk` ou `Inter` semibold/bold com tracking `-0.02em`.
- **Números e Atributos**: `font-variant-numeric: tabular-nums` obrigatório em atributos de build, pontos de maestria, datas e métricas do dashboard.

---

## 4. Layout e Responsividade

### Breakpoints
- **Mobile (`< 768px`)**: topbar compacta + drawer lateral (Sheet) para navegação; cards em 1 coluna; barra de busca acessível em 1 toque.
- **Tablet (`768px – 1024px`)**: sidebar recolhida por padrão (ou drawer), grid de 2 colunas.
- **Desktop (`>= 1024px`)**: sidebar recolhível (expandida `256px` / recolhida `68px` com tooltips), área de conteúdo com largura máxima confortável (`max-w-7xl` para grids e `max-w-4xl` para leitura de publicações/editor).

---

## 5. Padrões de Experiência do Usuário (UX)

1. **Skeleton Loading**: cada página e lista possui `loading.tsx` / skeleton correspondente à estrutura real do card ou tabela.
2. **Estados Vazios (Empty States)**: quando ainda não há builds, maestrias ou publicações cadastradas, exibir mensagem clara explicando que o conteúdo é gerenciado pelo painel, com botão de ação direta para criar (visível apenas para Admin).
3. **Feedback Imediato**: toasts (Sonner) para criação, edição, duplicação, arquivamento, cópia de link e erros amigáveis.
4. **Confirmação de Ações Destrutivas**: AlertDialog explícito ao excluir publicações, builds, maestrias, categorias ou imagens (com aviso extra caso uma imagem esteja em uso em publicações).
5. **Breadcrumbs**: presentes em todas as páginas internas e no painel administrativo.
6. **Imagens sem Distorção**:
   - Capas em cards: container com proporção controlada (`aspect-video` / `aspect-[16/9]`) com `object-cover`.
   - Prints no conteúdo e builds: respeitam a proporção natural da imagem (`w-full h-auto`) com clique para abrir Lightbox em tela cheia + zoom (`100%`, `150%`, `200%`, pan) + botão "Abrir original".
7. **Acessibilidade e Teclado**:
   - Foco visível com `--accent-primary`.
   - Navegação por teclado em menus, modais e lightbox (`Esc`, setas `←`/`→`).
   - Atalho global `Ctrl + K` / `Cmd + K` para abrir a pesquisa rápida.
   - Atalhos no editor TipTap (`Ctrl+B`, `Ctrl+I`, `Ctrl+Z`, `Ctrl+Shift+Z`, `Ctrl+V` para colar prints, `/` para menu de blocos).
