"use client";

import * as React from "react";
import { Check, Search, X } from "lucide-react";
import type { media as mediaTable, mediaFolders as mediaFoldersTable } from "@/db/schema";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MediaUploader } from "./media-uploader";

type MediaRecord = typeof mediaTable.$inferSelect;
type MediaFolderRecord = typeof mediaFoldersTable.$inferSelect;

interface MediaPickerModalProps {
  open: boolean;
  maxUploadMb?: number;
  title?: string;
  onSelect: (item: MediaRecord) => void;
  onClose: () => void;
}

export function MediaPickerModal({
  open,
  maxUploadMb = 15,
  title = "Selecionar imagem da Biblioteca de Mídia",
  onSelect,
  onClose,
}: MediaPickerModalProps) {
  const [items, setItems] = React.useState<MediaRecord[]>([]);
  const [folders, setFolders] = React.useState<MediaFolderRecord[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [search, setSearch] = React.useState("");
  const [tab, setTab] = React.useState<"library" | "upload">("library");
  const [selectedId, setSelectedId] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!open) return;
    setLoading(true);
    fetch("/api/media")
      .then((res) => res.json())
      .then((data) => {
        setItems(data.items || []);
        setFolders(data.folders || []);
      })
      .finally(() => setLoading(false));
  }, [open]);

  if (!open) return null;

  const filtered = items.filter((it) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return [it.displayName, it.title || "", ...(it.tags || [])]
      .join(" ")
      .toLowerCase()
      .includes(q);
  });

  const selectedItem = items.find((i) => i.id === selectedId) || null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="flex max-h-[88vh] w-full max-w-4xl flex-col rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--border-default)] px-5 py-4">
          <h3 className="text-base font-semibold">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex items-center gap-2 border-b border-[var(--border-default)] px-5 py-2.5 text-sm">
          <button
            type="button"
            onClick={() => setTab("library")}
            className={`rounded-lg px-3 py-1.5 font-medium cursor-pointer ${
              tab === "library"
                ? "bg-[var(--accent-primary)]/15 text-[var(--accent-primary)]"
                : "text-[var(--text-secondary)]"
            }`}
          >
            Biblioteca ({items.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("upload")}
            className={`rounded-lg px-3 py-1.5 font-medium cursor-pointer ${
              tab === "upload"
                ? "bg-[var(--accent-primary)]/15 text-[var(--accent-primary)]"
                : "text-[var(--text-secondary)]"
            }`}
          >
            Enviar nova (ou Ctrl + V)
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {tab === "upload" ? (
            <MediaUploader
              folders={folders}
              maxUploadMb={maxUploadMb}
              onUploaded={(uploaded) => {
                setItems((prev) => [...uploaded, ...prev]);
                if (uploaded[0]) {
                  setSelectedId(uploaded[0].id);
                  setTab("library");
                }
              }}
            />
          ) : (
            <div className="space-y-4">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Buscar imagem na biblioteca..."
                  className="pl-9"
                />
              </div>

              {loading ? (
                <p className="py-8 text-center text-sm text-[var(--text-secondary)]">
                  Carregando imagens...
                </p>
              ) : filtered.length === 0 ? (
                <p className="py-8 text-center text-sm text-[var(--text-secondary)]">
                  Nenhuma imagem encontrada. Use a aba &ldquo;Enviar nova&rdquo;.
                </p>
              ) : (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                  {filtered.map((item) => {
                    const isSelected = selectedId === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSelectedId(item.id)}
                        className={`group relative overflow-hidden rounded-lg border text-left transition-colors cursor-pointer ${
                          isSelected
                            ? "border-[var(--accent-primary)] ring-2 ring-[var(--accent-primary)]"
                            : "border-[var(--border-default)] hover:border-[var(--accent-primary)]/50"
                        }`}
                      >
                        <div className="aspect-video w-full bg-[var(--bg-secondary)]">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={`/api/media/${item.id}/file?variant=thumb`}
                            alt={item.altText || item.displayName}
                            className="h-full w-full object-cover"
                          />
                        </div>
                        {isSelected ? (
                          <span className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-[var(--accent-primary)] text-[var(--accent-foreground)]">
                            <Check className="h-3 w-3" />
                          </span>
                        ) : null}
                        <p className="truncate p-2 text-xs font-medium">
                          {item.displayName}
                        </p>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-[var(--border-default)] px-5 py-3">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            type="button"
            disabled={!selectedItem}
            onClick={() => {
              if (selectedItem) {
                onSelect(selectedItem);
                onClose();
              }
            }}
          >
            Usar imagem selecionada
          </Button>
        </div>
      </div>
    </div>
  );
}
