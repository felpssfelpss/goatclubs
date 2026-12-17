"use client";

import * as React from "react";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  Maximize2,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { formatBytes } from "@/lib/utils/format";

export interface LightboxImageItem {
  id: string;
  displayName: string;
  originalUrl: string;
  downloadUrl: string;
  title?: string | null;
  caption?: string | null;
  altText?: string | null;
  creditSource?: string | null;
  width?: number | null;
  height?: number | null;
  sizeBytes?: number | null;
}

interface ImageLightboxProps {
  images: LightboxImageItem[];
  currentIndex: number | null;
  onClose: () => void;
  onNavigate?: (nextIndex: number) => void;
}

const ZOOM_STEPS = [1, 1.5, 2, 3];

export function ImageLightbox({
  images,
  currentIndex,
  onClose,
  onNavigate,
}: ImageLightboxProps) {
  const [zoomIndex, setZoomIndex] = React.useState(0);
  const [offset, setOffset] = React.useState({ x: 0, y: 0 });
  const [dragging, setDragging] = React.useState(false);
  const dragStartRef = React.useRef({ x: 0, y: 0 });

  const zoom = ZOOM_STEPS[zoomIndex] ?? 1;
  const active =
    currentIndex !== null && currentIndex >= 0 && currentIndex < images.length
      ? images[currentIndex]
      : null;

  React.useEffect(() => {
    setZoomIndex(0);
    setOffset({ x: 0, y: 0 });
  }, [currentIndex]);

  React.useEffect(() => {
    if (!active || currentIndex === null) return;

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
      if (e.key === "+" || e.key === "=") {
        setZoomIndex((i) => Math.min(i + 1, ZOOM_STEPS.length - 1));
      }
      if (e.key === "-") {
        setZoomIndex((i) => {
          const next = Math.max(i - 1, 0);
          if (next === 0) setOffset({ x: 0, y: 0 });
          return next;
        });
      }
      if (e.key === "ArrowRight" && onNavigate && images.length > 1) {
        onNavigate((currentIndex! + 1) % images.length);
      }
      if (e.key === "ArrowLeft" && onNavigate && images.length > 1) {
        onNavigate((currentIndex! - 1 + images.length) % images.length);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [active, currentIndex, images.length, onClose, onNavigate]);

  if (!active || currentIndex === null) return null;

  function handlePointerDown(e: React.PointerEvent) {
    if (zoom <= 1) return;
    setDragging(true);
    dragStartRef.current = { x: e.clientX - offset.x, y: e.clientY - offset.y };
  }

  function handlePointerMove(e: React.PointerEvent) {
    if (!dragging || zoom <= 1) return;
    setOffset({
      x: e.clientX - dragStartRef.current.x,
      y: e.clientY - dragStartRef.current.y,
    });
  }

  function handlePointerUp() {
    setDragging(false);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-black/95 text-[#F5F5F5]"
      role="dialog"
      aria-modal="true"
      aria-label={active.title || active.displayName}
    >
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-4 py-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">
            {active.title || active.displayName}
          </p>
          <p className="text-xs text-[#9CA3AF] tabular-nums">
            {active.width && active.height
              ? `${active.width} × ${active.height}px`
              : "Resolução original"}
            {active.sizeBytes ? ` · ${formatBytes(active.sizeBytes)}` : ""}
            {images.length > 1
              ? ` · ${currentIndex + 1} / ${images.length}`
              : ""}
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() =>
              setZoomIndex((i) => {
                const next = Math.max(i - 1, 0);
                if (next === 0) setOffset({ x: 0, y: 0 });
                return next;
              })
            }
            disabled={zoomIndex === 0}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-white/15 bg-white/5 hover:bg-white/10 disabled:opacity-40 cursor-pointer"
            title="Diminuir zoom (-)"
          >
            <ZoomOut className="h-4 w-4" />
          </button>
          <span className="min-w-12 text-center text-xs font-medium tabular-nums">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() =>
              setZoomIndex((i) => Math.min(i + 1, ZOOM_STEPS.length - 1))
            }
            disabled={zoomIndex === ZOOM_STEPS.length - 1}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-white/15 bg-white/5 hover:bg-white/10 disabled:opacity-40 cursor-pointer"
            title="Aumentar zoom (+)"
          >
            <ZoomIn className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              setZoomIndex(0);
              setOffset({ x: 0, y: 0 });
            }}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-white/15 bg-white/5 hover:bg-white/10 cursor-pointer"
            title="Ajustar à tela"
          >
            <Maximize2 className="h-4 w-4" />
          </button>

          <a
            href={active.originalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-white/15 bg-white/5 px-2.5 text-xs font-medium hover:bg-white/10"
            title="Abrir resolução original em nova aba"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Original</span>
          </a>

          <a
            href={active.downloadUrl}
            className="inline-flex h-8 items-center gap-1.5 rounded-md bg-[var(--accent-primary)] px-2.5 text-xs font-semibold text-[var(--accent-foreground)] hover:opacity-90"
            title="Baixar imagem original"
          >
            <Download className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Baixar</span>
          </a>

          <button
            type="button"
            onClick={onClose}
            className="ml-1 inline-flex h-8 w-8 items-center justify-center rounded-md border border-white/15 bg-white/5 hover:bg-white/15 cursor-pointer"
            aria-label="Fechar visualização"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Viewport */}
      <div
        className={`relative flex flex-1 items-center justify-center overflow-hidden select-none ${
          zoom > 1 ? (dragging ? "cursor-grabbing" : "cursor-grab") : "cursor-zoom-in"
        }`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        onDoubleClick={() => {
          if (zoomIndex === 0) {
            setZoomIndex(1);
          } else {
            setZoomIndex(0);
            setOffset({ x: 0, y: 0 });
          }
        }}
      >
        {images.length > 1 && onNavigate ? (
          <>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onNavigate((currentIndex - 1 + images.length) % images.length);
              }}
              aria-label="Imagem anterior"
              className="absolute left-3 z-10 flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-black/60 hover:bg-black/80 cursor-pointer"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onNavigate((currentIndex + 1) % images.length);
              }}
              aria-label="Próxima imagem"
              className="absolute right-3 z-10 flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-black/60 hover:bg-black/80 cursor-pointer"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </>
        ) : null}

        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={active.originalUrl}
          alt={active.altText || active.displayName}
          draggable={false}
          style={{
            transform: `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${zoom})`,
          }}
          className="max-h-[82vh] max-w-[92vw] object-contain transition-transform duration-100"
        />
      </div>

      {/* Caption / Credit Footer */}
      {active.caption || active.creditSource ? (
        <div className="border-t border-white/10 px-4 py-2.5 text-center text-xs text-[#9CA3AF]">
          {active.caption ? <p className="text-[#F5F5F5]">{active.caption}</p> : null}
          {active.creditSource ? <p>Fonte / Crédito: {active.creditSource}</p> : null}
        </div>
      ) : null}
    </div>
  );
}
