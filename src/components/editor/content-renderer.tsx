"use client";

import * as React from "react";
import {
  AlertTriangle,
  ChevronRight,
  Info,
  Lightbulb,
  Sparkles,
} from "lucide-react";
import {
  sanitizeEmbedUrl,
  sanitizeHref,
  type TipTapNode,
} from "@/modules/posts/service";
import {
  ImageLightbox,
  type LightboxImageItem,
} from "@/components/media/image-lightbox";
import type { GalleryImageItem } from "./extensions";

interface ContentRendererProps {
  content: Record<string, unknown> | null | undefined;
}

function collectLightboxImages(doc: TipTapNode): LightboxImageItem[] {
  const list: LightboxImageItem[] = [];

  function walk(node: TipTapNode) {
    if (node.type === "richImage" && node.attrs?.src) {
      const mediaId = String(node.attrs.mediaId || list.length);
      const src = String(node.attrs.src);
      list.push({
        id: mediaId,
        displayName: String(node.attrs.title || node.attrs.alt || "Imagem"),
        originalUrl: src,
        downloadUrl: src.includes("?") ? `${src}&download=1` : `${src}?download=1`,
        title: node.attrs.title ? String(node.attrs.title) : null,
        caption: node.attrs.caption ? String(node.attrs.caption) : null,
        altText: node.attrs.alt ? String(node.attrs.alt) : null,
        creditSource: node.attrs.credit ? String(node.attrs.credit) : null,
      });
    }
    if (node.type === "imageGallery" && Array.isArray(node.attrs?.images)) {
      for (const img of node.attrs.images as GalleryImageItem[]) {
        if (!img?.src) continue;
        list.push({
          id: img.mediaId || String(list.length),
          displayName: img.title || img.alt || "Print",
          originalUrl: img.src,
          downloadUrl: img.src.includes("?")
            ? `${img.src}&download=1`
            : `${img.src}?download=1`,
          title: img.title || null,
          caption: img.caption || null,
          altText: img.alt || null,
          creditSource: img.credit || null,
        });
      }
    }
    if (Array.isArray(node.content)) {
      for (const child of node.content) walk(child);
    }
  }

  walk(doc);
  return list;
}

export function ContentRenderer({ content }: ContentRendererProps) {
  const doc = React.useMemo(
    () => (content || { type: "doc", content: [] }) as TipTapNode,
    [content],
  );
  const lightboxImages = React.useMemo(() => collectLightboxImages(doc), [doc]);
  const [lightboxIndex, setLightboxIndex] = React.useState<number | null>(null);

  function openImageBySrc(src: string) {
    const idx = lightboxImages.findIndex((i) => i.originalUrl === src);
    setLightboxIndex(idx >= 0 ? idx : 0);
  }

  function renderTextMarks(node: TipTapNode, key: string): React.ReactNode {
    let element: React.ReactNode = node.text ?? "";
    const marks = node.marks || [];

    for (const mark of marks) {
      if (mark.type === "bold") {
        element = <strong className="font-semibold">{element}</strong>;
      } else if (mark.type === "italic") {
        element = <em className="italic">{element}</em>;
      } else if (mark.type === "underline") {
        element = <u className="underline underline-offset-2">{element}</u>;
      } else if (mark.type === "strike") {
        element = <s className="line-through opacity-75">{element}</s>;
      } else if (mark.type === "code") {
        element = (
          <code className="rounded bg-[var(--bg-secondary)] px-1.5 py-0.5 font-mono text-[0.85em]">
            {element}
          </code>
        );
      } else if (mark.type === "highlight") {
        element = (
          <mark
            className="rounded px-1 text-inherit"
            style={{
              backgroundColor:
                (mark.attrs?.color as string) || "rgba(196, 248, 42, 0.25)",
            }}
          >
            {element}
          </mark>
        );
      } else if (mark.type === "textStyle" && mark.attrs?.color) {
        element = (
          <span style={{ color: String(mark.attrs.color) }}>{element}</span>
        );
      } else if (mark.type === "link") {
        const safe = sanitizeHref(mark.attrs?.href as string);
        if (safe) {
          element = (
            <a
              href={safe}
              target={safe.startsWith("http") ? "_blank" : undefined}
              rel={safe.startsWith("http") ? "noopener noreferrer" : undefined}
              className="text-[var(--accent-primary)] underline underline-offset-2 hover:opacity-80"
            >
              {element}
            </a>
          );
        }
      }
    }

    return <React.Fragment key={key}>{element}</React.Fragment>;
  }

  function renderNode(node: TipTapNode, key: string): React.ReactNode {
    const children = (node.content || []).map((child, idx) =>
      renderNode(child, `${key}-${idx}`),
    );
    const textAlign = (node.attrs?.textAlign as React.CSSProperties["textAlign"]) || undefined;

    switch (node.type) {
      case "doc":
        return <div key={key} className="space-y-4">{children}</div>;
      case "text":
        return renderTextMarks(node, key);
      case "hardBreak":
        return <br key={key} />;
      case "paragraph":
        return (
          <p
            key={key}
            style={{ textAlign }}
            className="leading-relaxed text-[var(--text-primary)]/95"
          >
            {children.length > 0 ? children : <br />}
          </p>
        );
      case "heading": {
        const level = Number(node.attrs?.level || 2);
        if (level === 1) {
          return (
            <h1
              key={key}
              style={{ textAlign }}
              className="pt-4 text-2xl font-bold tracking-tight"
            >
              {children}
            </h1>
          );
        }
        if (level === 3) {
          return (
            <h3
              key={key}
              style={{ textAlign }}
              className="pt-2 text-lg font-semibold tracking-tight"
            >
              {children}
            </h3>
          );
        }
        return (
          <h2
            key={key}
            style={{ textAlign }}
            className="pt-3 text-xl font-bold tracking-tight"
          >
            {children}
          </h2>
        );
      }
      case "bulletList":
        return (
          <ul key={key} className="list-disc space-y-1.5 pl-6">
            {children}
          </ul>
        );
      case "orderedList":
        return (
          <ol key={key} className="list-decimal space-y-1.5 pl-6">
            {children}
          </ol>
        );
      case "listItem":
        return <li key={key}>{children}</li>;
      case "taskList":
        return (
          <ul key={key} className="space-y-1.5">
            {children}
          </ul>
        );
      case "taskItem": {
        const checked = Boolean(node.attrs?.checked);
        return (
          <li key={key} className="flex items-start gap-2.5">
            <input
              type="checkbox"
              checked={checked}
              readOnly
              className="mt-1 accent-[var(--accent-primary)]"
            />
            <div className={checked ? "line-through opacity-60" : ""}>
              {children}
            </div>
          </li>
        );
      }
      case "blockquote":
        return (
          <blockquote
            key={key}
            className="border-l-2 border-[var(--accent-primary)] bg-[var(--bg-secondary)]/60 py-2 pl-4 pr-3 italic text-[var(--text-secondary)]"
          >
            {children}
          </blockquote>
        );
      case "horizontalRule":
        return <hr key={key} className="my-6 border-[var(--border-default)]" />;
      case "table":
        return (
          <div key={key} className="overflow-x-auto rounded-lg border border-[var(--border-default)]">
            <table className="w-full border-collapse text-sm">
              <tbody>{children}</tbody>
            </table>
          </div>
        );
      case "tableRow":
        return (
          <tr key={key} className="border-b border-[var(--border-default)] last:border-b-0">
            {children}
          </tr>
        );
      case "tableHeader":
        return (
          <th
            key={key}
            className="bg-[var(--bg-secondary)] px-3 py-2 text-left font-semibold"
          >
            {children}
          </th>
        );
      case "tableCell":
        return (
          <td key={key} className="px-3 py-2 align-top">
            {children}
          </td>
        );
      case "calloutBlock": {
        const variant = String(node.attrs?.variant || "info");
        const cfg =
          variant === "tip"
            ? { cls: "border-[#22C55E]/40 bg-[#22C55E]/10", icon: Lightbulb, color: "text-[#22C55E]" }
            : variant === "warning"
              ? { cls: "border-[#F59E0B]/40 bg-[#F59E0B]/10", icon: AlertTriangle, color: "text-[#F59E0B]" }
              : variant === "highlight"
                ? { cls: "border-[var(--accent-primary)]/50 bg-[var(--accent-primary)]/10", icon: Sparkles, color: "text-[var(--accent-primary)]" }
                : { cls: "border-[#38BDF8]/40 bg-[#38BDF8]/10", icon: Info, color: "text-[#38BDF8]" };
        const Icon = cfg.icon;
        return (
          <div key={key} className={`flex gap-3 rounded-xl border p-4 ${cfg.cls}`}>
            <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${cfg.color}`} />
            <div className="min-w-0 flex-1 space-y-2 text-sm">{children}</div>
          </div>
        );
      }
      case "collapsibleBlock":
        return (
          <details
            key={key}
            className="group rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)] p-4"
          >
            <summary className="flex cursor-pointer list-none items-center gap-2 text-sm font-semibold">
              <ChevronRight className="h-4 w-4 text-[var(--accent-primary)] transition-transform group-open:rotate-90" />
              {String(node.attrs?.summary || "Ver detalhes")}
            </summary>
            <div className="mt-3 space-y-2 border-t border-[var(--border-default)] pt-3 text-sm">
              {children}
            </div>
          </details>
        );
      case "columnsBlock": {
        const cols = Number(node.attrs?.columns || 2);
        return (
          <div
            key={key}
            className={`grid gap-4 ${
              cols === 3 ? "grid-cols-1 md:grid-cols-3" : "grid-cols-1 md:grid-cols-2"
            }`}
          >
            {children}
          </div>
        );
      }
      case "columnItem":
        return (
          <div
            key={key}
            className="space-y-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)]/50 p-4"
          >
            {children}
          </div>
        );
      case "richImage": {
        const src = String(node.attrs?.src || "");
        if (!src) return null;
        const align = String(node.attrs?.align || "center");
        const width = align === "full" ? "100%" : String(node.attrs?.width || "100%");
        const alignClass =
          align === "left"
            ? "mr-auto"
            : align === "right"
              ? "ml-auto"
              : "mx-auto";

        return (
          <figure key={key} className={`my-5 ${alignClass}`} style={{ width }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={src}
              alt={String(node.attrs?.alt || node.attrs?.title || "Imagem")}
              loading="lazy"
              onClick={() => openImageBySrc(src)}
              className="h-auto w-full cursor-zoom-in rounded-xl border border-[var(--border-default)] object-contain transition-opacity hover:opacity-95"
            />
            {node.attrs?.caption || node.attrs?.credit ? (
              <figcaption className="mt-2 text-center text-xs text-[var(--text-secondary)]">
                {node.attrs?.caption ? String(node.attrs.caption) : ""}
                {node.attrs?.credit
                  ? ` — Fonte: ${String(node.attrs.credit)}`
                  : ""}
              </figcaption>
            ) : null}
          </figure>
        );
      }
      case "imageGallery": {
        const images = (node.attrs?.images || []) as GalleryImageItem[];
        const cols = Number(node.attrs?.columns || 2);
        if (images.length === 0) return null;
        return (
          <div
            key={key}
            className={`my-5 grid gap-3 ${
              cols === 4
                ? "grid-cols-2 md:grid-cols-4"
                : cols === 3
                  ? "grid-cols-2 md:grid-cols-3"
                  : "grid-cols-1 sm:grid-cols-2"
            }`}
          >
            {images.map((img, idx) => (
              <figure
                key={`${img.mediaId}-${idx}`}
                className="overflow-hidden rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)]"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={img.src}
                  alt={img.alt || img.title || "Print"}
                  loading="lazy"
                  onClick={() => openImageBySrc(img.src)}
                  className="h-auto w-full cursor-zoom-in object-cover transition-opacity hover:opacity-90"
                />
                {img.caption ? (
                  <figcaption className="px-3 py-1.5 text-xs text-[var(--text-secondary)]">
                    {img.caption}
                  </figcaption>
                ) : null}
              </figure>
            ))}
          </div>
        );
      }
      case "videoEmbed": {
        const parsed = sanitizeEmbedUrl(String(node.attrs?.url || ""));
        if (!parsed) return null;
        return (
          <div
            key={key}
            className="my-5 aspect-video w-full overflow-hidden rounded-xl border border-[var(--border-default)] bg-black"
          >
            <iframe
              src={parsed.embedUrl}
              title="Vídeo incorporado"
              className="h-full w-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        );
      }
      default:
        return <div key={key}>{children}</div>;
    }
  }

  return (
    <>
      {renderNode(doc, "root")}
      <ImageLightbox
        images={lightboxImages}
        currentIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onNavigate={(next) => setLightboxIndex(next)}
      />
    </>
  );
}
