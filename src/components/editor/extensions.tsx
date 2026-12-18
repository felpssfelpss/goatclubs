"use client";

import * as React from "react";
import { Node, mergeAttributes } from "@tiptap/core";
import {
  NodeViewContent,
  NodeViewWrapper,
  ReactNodeViewRenderer,
  type NodeViewProps,
} from "@tiptap/react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  ChevronRight,
  Columns2,
  ImagePlus,
  Info,
  Lightbulb,
  Sparkles,
  Trash2,
} from "lucide-react";
import { sanitizeEmbedUrl } from "@/modules/posts/service";

export interface GalleryImageItem {
  mediaId: string;
  src: string;
  alt?: string;
  caption?: string;
  title?: string;
  credit?: string;
}

// =============================================================================
// 1. RICH IMAGE NODE (alinhamento, largura, título, legenda, alt, crédito)
// =============================================================================

function RichImageNodeView(props: NodeViewProps) {
  const { node, updateAttributes, deleteNode, selected } = props;
  const attrs = node.attrs as {
    mediaId: string;
    src: string;
    width: string;
    align: "left" | "center" | "right" | "full";
    title: string;
    caption: string;
    description: string;
    alt: string;
    credit: string;
  };
  const [editingMeta, setEditingMeta] = React.useState(false);

  const alignClass =
    attrs.align === "left"
      ? "mr-auto"
      : attrs.align === "right"
        ? "ml-auto"
        : "mx-auto";

  const widthStyle =
    attrs.align === "full" ? "100%" : attrs.width || "100%";

  return (
    <NodeViewWrapper
      className={`my-4 rounded-xl border p-3 transition-colors ${
        selected
          ? "border-[var(--accent-primary)] bg-[var(--bg-secondary)]"
          : "border-[var(--border-default)] bg-[var(--bg-secondary)]/50"
      }`}
    >
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-1">
          {(["25%", "50%", "75%", "100%"] as const).map((w) => (
            <button
              key={w}
              type="button"
              onClick={() => updateAttributes({ width: w, align: w === "100%" ? "full" : attrs.align })}
              className={`rounded px-2 py-0.5 cursor-pointer ${
                widthStyle === w
                  ? "bg-[var(--accent-primary)] text-[var(--accent-foreground)] font-semibold"
                  : "bg-[var(--bg-card)] text-[var(--text-secondary)]"
              }`}
            >
              {w}
            </button>
          ))}
          <span className="mx-1 text-[var(--border-default)]">|</span>
          {(
            [
              ["left", "Esq"],
              ["center", "Centro"],
              ["right", "Dir"],
              ["full", "Total"],
            ] as const
          ).map(([val, label]) => (
            <button
              key={val}
              type="button"
              onClick={() => updateAttributes({ align: val })}
              className={`rounded px-2 py-0.5 cursor-pointer ${
                attrs.align === val
                  ? "bg-[var(--accent-primary)]/20 text-[var(--accent-primary)] font-semibold"
                  : "bg-[var(--bg-card)] text-[var(--text-secondary)]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setEditingMeta((v) => !v)}
            className="rounded bg-[var(--bg-card)] px-2 py-0.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            {editingMeta ? "Ocultar detalhes" : "Legenda / Alt / Crédito"}
          </button>
          <button
            type="button"
            onClick={() => deleteNode()}
            className="rounded bg-[#EF4444]/15 p-1 text-[#EF4444] hover:bg-[#EF4444]/25 cursor-pointer"
            title="Remover imagem"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <figure className={alignClass} style={{ width: widthStyle }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={attrs.src}
          alt={attrs.alt || attrs.title || "Imagem da publicação"}
          className="h-auto w-full rounded-lg border border-[var(--border-default)] object-contain"
        />
        {attrs.caption || attrs.credit ? (
          <figcaption className="mt-1.5 text-center text-xs text-[var(--text-secondary)]">
            {attrs.caption}
            {attrs.credit ? ` — Crédito: ${attrs.credit}` : ""}
          </figcaption>
        ) : null}
      </figure>

      {editingMeta ? (
        <div className="mt-3 grid gap-2 border-t border-[var(--border-default)] pt-3 text-xs sm:grid-cols-2">
          <input
            value={attrs.title || ""}
            onChange={(e) => updateAttributes({ title: e.target.value })}
            placeholder="Título da imagem"
            className="h-8 rounded-md border border-[var(--border-default)] bg-[var(--bg-primary)] px-2.5"
          />
          <input
            value={attrs.caption || ""}
            onChange={(e) => updateAttributes({ caption: e.target.value })}
            placeholder="Legenda"
            className="h-8 rounded-md border border-[var(--border-default)] bg-[var(--bg-primary)] px-2.5"
          />
          <input
            value={attrs.alt || ""}
            onChange={(e) => updateAttributes({ alt: e.target.value })}
            placeholder="Texto alternativo (Alt)"
            className="h-8 rounded-md border border-[var(--border-default)] bg-[var(--bg-primary)] px-2.5"
          />
          <input
            value={attrs.credit || ""}
            onChange={(e) => updateAttributes({ credit: e.target.value })}
            placeholder="Fonte / Crédito"
            className="h-8 rounded-md border border-[var(--border-default)] bg-[var(--bg-primary)] px-2.5"
          />
          <input
            value={attrs.description || ""}
            onChange={(e) => updateAttributes({ description: e.target.value })}
            placeholder="Descrição complementar"
            className="h-8 rounded-md border border-[var(--border-default)] bg-[var(--bg-primary)] px-2.5 sm:col-span-2"
          />
        </div>
      ) : null}
    </NodeViewWrapper>
  );
}

export const RichImageExtension = Node.create({
  name: "richImage",
  group: "block",
  atom: true,
  draggable: true,

  addAttributes() {
    return {
      mediaId: { default: "" },
      src: { default: "" },
      width: { default: "100%" },
      align: { default: "center" },
      title: { default: "" },
      caption: { default: "" },
      description: { default: "" },
      alt: { default: "" },
      credit: { default: "" },
    };
  },

  parseHTML() {
    return [{ tag: 'figure[data-type="rich-image"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      "figure",
      mergeAttributes(HTMLAttributes, { "data-type": "rich-image" }),
    ];
  },

  addNodeView() {
    return ReactNodeViewRenderer(RichImageNodeView);
  },
});

// =============================================================================
// 2. IMAGE GALLERY NODE (lado a lado, reordenável)
// =============================================================================

function ImageGalleryNodeView(props: NodeViewProps) {
  const { node, updateAttributes, deleteNode, selected } = props;
  const images = (node.attrs.images || []) as GalleryImageItem[];
  const columns = Number(node.attrs.columns || 2);

  function moveImage(index: number, delta: -1 | 1) {
    const target = index + delta;
    if (target < 0 || target >= images.length) return;
    const copy = [...images];
    [copy[index], copy[target]] = [copy[target], copy[index]];
    updateAttributes({ images: copy });
  }

  function removeImage(index: number) {
    updateAttributes({ images: images.filter((_, i) => i !== index) });
  }

  return (
    <NodeViewWrapper
      className={`my-4 rounded-xl border p-3 ${
        selected
          ? "border-[var(--accent-primary)] bg-[var(--bg-secondary)]"
          : "border-[var(--border-default)] bg-[var(--bg-secondary)]/50"
      }`}
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-1.5">
          <ImagePlus className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
          <span className="font-semibold">Galeria ({images.length})</span>
          {[2, 3, 4].map((col) => (
            <button
              key={col}
              type="button"
              onClick={() => updateAttributes({ columns: col })}
              className={`rounded px-2 py-0.5 cursor-pointer ${
                columns === col
                  ? "bg-[var(--accent-primary)] text-[var(--accent-foreground)] font-semibold"
                  : "bg-[var(--bg-card)] text-[var(--text-secondary)]"
              }`}
            >
              {col} col
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              window.dispatchEvent(
                new CustomEvent("clubs-lab:gallery-add-image", {
                  detail: {
                    onPickMany: (imgs: GalleryImageItem[]) => {
                      updateAttributes({ images: [...images, ...imgs] });
                    },
                  },
                }),
              );
            }}
            className="rounded bg-[var(--accent-primary)]/15 px-2.5 py-1 font-medium text-[var(--accent-primary)] hover:bg-[var(--accent-primary)]/25 cursor-pointer"
          >
            + Adicionar imagens
          </button>
          <button
            type="button"
            onClick={() => deleteNode()}
            className="rounded bg-[#EF4444]/15 p-1 text-[#EF4444] cursor-pointer"
            title="Remover galeria"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {images.length === 0 ? (
        <p className="py-6 text-center text-xs text-[var(--text-secondary)]">
          Clique em &ldquo;+ Adicionar imagem&rdquo; para incluir prints lado a lado nesta galeria.
        </p>
      ) : (
        <div
          className={`grid gap-3 ${
            columns === 4
              ? "grid-cols-2 md:grid-cols-4"
              : columns === 3
                ? "grid-cols-2 md:grid-cols-3"
                : "grid-cols-1 sm:grid-cols-2"
          }`}
        >
          {images.map((img, idx) => (
            <div
              key={`${img.mediaId}-${idx}`}
              className="group relative overflow-hidden rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)]"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={img.src}
                alt={img.alt || img.title || "Print"}
                className="h-auto w-full object-cover"
              />
              <div className="flex items-center justify-between gap-1 p-1.5 text-[11px]">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => moveImage(idx, -1)}
                    disabled={idx === 0}
                    className="rounded bg-[var(--bg-secondary)] p-1 disabled:opacity-30 cursor-pointer"
                    title="Mover à esquerda"
                  >
                    <ArrowLeft className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveImage(idx, 1)}
                    disabled={idx === images.length - 1}
                    className="rounded bg-[var(--bg-secondary)] p-1 disabled:opacity-30 cursor-pointer"
                    title="Mover à direita"
                  >
                    <ArrowRight className="h-3 w-3" />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => removeImage(idx)}
                  className="rounded bg-[#EF4444]/15 p-1 text-[#EF4444] cursor-pointer"
                  title="Remover da galeria"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </NodeViewWrapper>
  );
}

export const ImageGalleryExtension = Node.create({
  name: "imageGallery",
  group: "block",
  atom: true,
  draggable: true,

  addAttributes() {
    return {
      columns: { default: 2 },
      images: { default: [] },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-type="image-gallery"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      "div",
      mergeAttributes(HTMLAttributes, { "data-type": "image-gallery" }),
    ];
  },

  addNodeView() {
    return ReactNodeViewRenderer(ImageGalleryNodeView);
  },
});

// =============================================================================
// 3. CALLOUT / DESTAQUE BLOCK (Observações & Destaque)
// =============================================================================

const CALLOUT_STYLES = {
  info: {
    label: "Observação",
    border: "border-[#38BDF8]/40 bg-[#38BDF8]/10",
    iconColor: "text-[#38BDF8]",
    Icon: Info,
  },
  tip: {
    label: "Dica",
    border: "border-[#22C55E]/40 bg-[#22C55E]/10",
    iconColor: "text-[#22C55E]",
    Icon: Lightbulb,
  },
  warning: {
    label: "Atenção",
    border: "border-[#F59E0B]/40 bg-[#F59E0B]/10",
    iconColor: "text-[#F59E0B]",
    Icon: AlertTriangle,
  },
  highlight: {
    label: "Destaque",
    border: "border-[var(--accent-primary)]/50 bg-[var(--accent-primary)]/10",
    iconColor: "text-[var(--accent-primary)]",
    Icon: Sparkles,
  },
} as const;

type CalloutVariant = keyof typeof CALLOUT_STYLES;

function CalloutNodeView(props: NodeViewProps) {
  const { node, updateAttributes, deleteNode } = props;
  const variant = ((node.attrs.variant as CalloutVariant) || "info") as CalloutVariant;
  const style = CALLOUT_STYLES[variant] || CALLOUT_STYLES.info;
  const Icon = style.Icon;

  return (
    <NodeViewWrapper className={`my-4 rounded-xl border p-4 ${style.border}`}>
      <div
        contentEditable={false}
        className="mb-2 flex items-center justify-between gap-2 text-xs"
      >
        <div className="flex items-center gap-1.5">
          <Icon className={`h-4 w-4 ${style.iconColor}`} />
          {(Object.keys(CALLOUT_STYLES) as CalloutVariant[]).map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => updateAttributes({ variant: v })}
              className={`rounded px-2 py-0.5 cursor-pointer ${
                variant === v
                  ? "bg-black/30 font-semibold text-[var(--text-primary)]"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              {CALLOUT_STYLES[v].label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => deleteNode()}
          className="rounded p-1 text-[#EF4444] hover:bg-[#EF4444]/15 cursor-pointer"
          title="Remover bloco"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
      <NodeViewContent className="prose-content text-sm" />
    </NodeViewWrapper>
  );
}

export const CalloutExtension = Node.create({
  name: "calloutBlock",
  group: "block",
  content: "block+",
  draggable: true,

  addAttributes() {
    return {
      variant: { default: "info" },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-type="callout-block"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      "div",
      mergeAttributes(HTMLAttributes, { "data-type": "callout-block" }),
      0,
    ];
  },

  addNodeView() {
    return ReactNodeViewRenderer(CalloutNodeView);
  },
});

// =============================================================================
// 4. COLLAPSIBLE / TOGGLE BLOCK (Bloco Recolhível estilo Notion)
// =============================================================================

function CollapsibleNodeView(props: NodeViewProps) {
  const { node, updateAttributes, deleteNode } = props;
  const [open, setOpen] = React.useState(true);
  const summary = (node.attrs.summary as string) || "";

  return (
    <NodeViewWrapper className="my-4 rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)] p-3">
      <div contentEditable={false} className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="rounded p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-card)] cursor-pointer"
        >
          {open ? (
            <ChevronDown className="h-4 w-4" />
          ) : (
            <ChevronRight className="h-4 w-4" />
          )}
        </button>
        <input
          value={summary}
          onChange={(e) => updateAttributes({ summary: e.target.value })}
          placeholder="Título do bloco recolhível..."
          className="h-8 flex-1 bg-transparent text-sm font-semibold text-[var(--text-primary)] focus:outline-none"
        />
        <button
          type="button"
          onClick={() => deleteNode()}
          className="rounded p-1 text-[#EF4444] hover:bg-[#EF4444]/15 cursor-pointer"
          title="Remover bloco recolhível"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
      <div className={open ? "mt-2 border-t border-[var(--border-default)] pt-2 pl-7" : "hidden"}>
        <NodeViewContent className="text-sm" />
      </div>
    </NodeViewWrapper>
  );
}

export const CollapsibleExtension = Node.create({
  name: "collapsibleBlock",
  group: "block",
  content: "block+",
  draggable: true,

  addAttributes() {
    return {
      summary: { default: "Clique para expandir" },
    };
  },

  parseHTML() {
    return [{ tag: 'details[data-type="collapsible-block"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      "details",
      mergeAttributes(HTMLAttributes, { "data-type": "collapsible-block" }),
      0,
    ];
  },

  addNodeView() {
    return ReactNodeViewRenderer(CollapsibleNodeView);
  },
});

// =============================================================================
// 5. COLUMNS BLOCK (2 ou 3 colunas lado a lado)
// =============================================================================

export const ColumnItemExtension = Node.create({
  name: "columnItem",
  content: "block+",
  isolating: true,

  parseHTML() {
    return [{ tag: 'div[data-type="column-item"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      "div",
      mergeAttributes(HTMLAttributes, {
        "data-type": "column-item",
        class:
          "rounded-lg border border-[var(--border-default)] bg-[var(--bg-primary)] p-3 min-h-[72px]",
      }),
      0,
    ];
  },
});

function ColumnsNodeView(props: NodeViewProps) {
  const { node, deleteNode } = props;
  const count = Number(node.attrs.columns || 2);

  return (
    <NodeViewWrapper className="my-4 rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)]/50 p-3">
      <div
        contentEditable={false}
        className="mb-2 flex items-center justify-between text-xs text-[var(--text-secondary)]"
      >
        <span className="inline-flex items-center gap-1.5 font-medium">
          <Columns2 className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
          Colunas ({count})
        </span>
        <button
          type="button"
          onClick={() => deleteNode()}
          className="rounded p-1 text-[#EF4444] hover:bg-[#EF4444]/15 cursor-pointer"
          title="Remover colunas"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
      <NodeViewContent
        className={`grid gap-3 ${
          count === 3 ? "grid-cols-1 md:grid-cols-3" : "grid-cols-1 md:grid-cols-2"
        }`}
      />
    </NodeViewWrapper>
  );
}

export const ColumnsExtension = Node.create({
  name: "columnsBlock",
  group: "block",
  content: "columnItem{2,3}",
  draggable: true,

  addAttributes() {
    return {
      columns: { default: 2 },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-type="columns-block"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      "div",
      mergeAttributes(HTMLAttributes, { "data-type": "columns-block" }),
      0,
    ];
  },

  addNodeView() {
    return ReactNodeViewRenderer(ColumnsNodeView);
  },
});

// =============================================================================
// 6. VIDEO EMBED NODE (YouTube, Vimeo, Twitch com sanitização estrita)
// =============================================================================

function VideoEmbedNodeView(props: NodeViewProps) {
  const { node, deleteNode } = props;
  const parsed = sanitizeEmbedUrl(node.attrs.url as string);

  return (
    <NodeViewWrapper className="my-4 rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)] p-3">
      <div className="mb-2 flex items-center justify-between text-xs text-[var(--text-secondary)]">
        <span className="truncate font-medium">
          Vídeo incorporado ({parsed?.provider || "URL inválida"})
        </span>
        <button
          type="button"
          onClick={() => deleteNode()}
          className="rounded p-1 text-[#EF4444] hover:bg-[#EF4444]/15 cursor-pointer"
          title="Remover vídeo"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
      {parsed ? (
        <div className="aspect-video w-full overflow-hidden rounded-lg bg-black">
          <iframe
            src={parsed.embedUrl}
            title="Vídeo incorporado"
            className="h-full w-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
      ) : (
        <p className="py-4 text-center text-xs text-[#EF4444]">
          URL de vídeo não suportada. Use links do YouTube, Vimeo ou Twitch.
        </p>
      )}
    </NodeViewWrapper>
  );
}

export const VideoEmbedExtension = Node.create({
  name: "videoEmbed",
  group: "block",
  atom: true,
  draggable: true,

  addAttributes() {
    return {
      url: { default: "" },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-type="video-embed"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      "div",
      mergeAttributes(HTMLAttributes, { "data-type": "video-embed" }),
    ];
  },

  addNodeView() {
    return ReactNodeViewRenderer(VideoEmbedNodeView);
  },
});
