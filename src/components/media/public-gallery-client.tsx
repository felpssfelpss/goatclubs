"use client";

import * as React from "react";
import { Images, Search } from "lucide-react";
import { formatBytes, formatDatePtBr } from "@/lib/utils/format";
import { Badge, Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/shared/empty-state";
import { ImageLightbox, type LightboxImageItem } from "./image-lightbox";

interface PublicMediaItem {
  id: string;
  displayName: string;
  title: string | null;
  caption: string | null;
  altText: string | null;
  creditSource: string | null;
  tags: string[];
  width: number | null;
  height: number | null;
  sizeBytes: number;
  createdAt: string;
}

export function PublicGalleryClient({ items }: { items: PublicMediaItem[] }) {
  const [search, setSearch] = React.useState("");
  const [lightboxIndex, setLightboxIndex] = React.useState<number | null>(null);

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter((it) =>
      [it.displayName, it.title || "", it.caption || "", ...(it.tags || [])]
        .join(" ")
        .toLowerCase()
        .includes(q),
    );
  }, [items, search]);

  const lightboxImages: LightboxImageItem[] = React.useMemo(
    () =>
      filtered.map((item) => ({
        id: item.id,
        displayName: item.displayName,
        originalUrl: `/api/media/${item.id}/file`,
        downloadUrl: `/api/media/${item.id}/file?download=1`,
        title: item.title,
        caption: item.caption,
        altText: item.altText,
        creditSource: item.creditSource,
        width: item.width,
        height: item.height,
        sizeBytes: item.sizeBytes,
      })),
    [filtered],
  );

  return (
    <div className="space-y-6">
      {items.length > 0 ? (
        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filtrar prints por nome, legenda ou tag..."
            className="pl-9"
          />
        </div>
      ) : null}

      {filtered.length === 0 ? (
        <EmptyState
          icon={Images}
          title="Nenhuma imagem pública encontrada"
          description="As imagens públicas enviadas na Biblioteca de Mídia aparecem aqui com visualização em tela cheia e zoom em resolução original."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item, idx) => (
            <Card
              key={item.id}
              onClick={() => setLightboxIndex(idx)}
              className="group overflow-hidden transition-colors hover:border-[var(--accent-primary)]/50 cursor-pointer"
            >
              <div className="aspect-video w-full overflow-hidden bg-[var(--bg-secondary)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`/api/media/${item.id}/file?variant=thumb`}
                  alt={item.altText || item.displayName}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
                />
              </div>
              <CardContent className="space-y-2 p-4">
                <div>
                  <p className="truncate text-sm font-semibold">
                    {item.title || item.displayName}
                  </p>
                  <p className="text-xs text-[var(--text-secondary)] tabular-nums">
                    {item.width && item.height
                      ? `${item.width}×${item.height} · `
                      : ""}
                    {formatBytes(item.sizeBytes)} ·{" "}
                    {formatDatePtBr(item.createdAt)}
                  </p>
                </div>
                {item.tags.length > 0 ? (
                  <div className="flex flex-wrap gap-1">
                    {item.tags.slice(0, 4).map((tag) => (
                      <Badge key={tag}>{tag}</Badge>
                    ))}
                  </div>
                ) : null}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <ImageLightbox
        images={lightboxImages}
        currentIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onNavigate={(next) => setLightboxIndex(next)}
      />
    </div>
  );
}
