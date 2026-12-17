"use client";

import * as React from "react";
import {
  Copy,
  Download,
  Eye,
  Folder,
  FolderPlus,
  Images,
  Lock,
  Save,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import type {
  media as mediaTable,
  mediaFolders as mediaFoldersTable,
} from "@/db/schema";
import { formatBytes, formatDatePtBr } from "@/lib/utils/format";
import {
  createMediaFolderAction,
  deleteMediaAction,
  deleteMediaFolderAction,
  updateMediaAction,
} from "@/modules/media/actions";
import type { MediaUsageItem } from "@/modules/media/queries";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge, Input, Textarea } from "@/components/ui/input";
import { EmptyState } from "@/components/shared/empty-state";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { ImageLightbox, type LightboxImageItem } from "./image-lightbox";
import { MediaUploader } from "./media-uploader";

type MediaItemWithUsage = typeof mediaTable.$inferSelect & {
  usageCount: number;
};
type MediaFolderRecord = typeof mediaFoldersTable.$inferSelect;

interface MediaLibraryClientProps {
  initialItems: MediaItemWithUsage[];
  initialFolders: MediaFolderRecord[];
  maxUploadMb: number;
  storageConfigured: boolean;
}

export function MediaLibraryClient({
  initialItems,
  initialFolders,
  maxUploadMb,
  storageConfigured,
}: MediaLibraryClientProps) {
  const [items, setItems] = React.useState<MediaItemWithUsage[]>(initialItems);
  const [folders, setFolders] = React.useState<MediaFolderRecord[]>(initialFolders);
  const [search, setSearch] = React.useState("");
  const [selectedFolder, setSelectedFolder] = React.useState<string>("all");
  const [visibilityFilter, setVisibilityFilter] = React.useState<
    "all" | "public" | "private"
  >("all");
  const [unusedOnly, setUnusedOnly] = React.useState(false);

  const [newFolderName, setNewFolderName] = React.useState("");
  const [creatingFolder, setCreatingFolder] = React.useState(false);

  const [selectedItem, setSelectedItem] = React.useState<MediaItemWithUsage | null>(
    null,
  );
  const [selectedUsages, setSelectedUsages] = React.useState<MediaUsageItem[]>([]);
  const [loadingUsages, setLoadingUsages] = React.useState(false);
  const [savingMeta, setSavingMeta] = React.useState(false);

  const [lightboxIndex, setLightboxIndex] = React.useState<number | null>(null);

  const [deleteTarget, setDeleteTarget] = React.useState<{
    item: MediaItemWithUsage;
    usages: MediaUsageItem[];
  } | null>(null);
  const [deleting, setDeleting] = React.useState(false);

  // Campos editáveis do inspetor
  const [editDisplayName, setEditDisplayName] = React.useState("");
  const [editTitle, setEditTitle] = React.useState("");
  const [editCaption, setEditCaption] = React.useState("");
  const [editDescription, setEditDescription] = React.useState("");
  const [editAltText, setEditAltText] = React.useState("");
  const [editCredit, setEditCredit] = React.useState("");
  const [editTags, setEditTags] = React.useState("");
  const [editFolderId, setEditFolderId] = React.useState("");
  const [editVisibility, setEditVisibility] = React.useState<"public" | "private">(
    "public",
  );

  const filteredItems = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (selectedFolder !== "all") {
        if (selectedFolder === "none" && item.folderId !== null) return false;
        if (selectedFolder !== "none" && item.folderId !== selectedFolder)
          return false;
      }
      if (visibilityFilter !== "all" && item.visibility !== visibilityFilter) {
        return false;
      }
      if (unusedOnly && item.usageCount > 0) return false;
      if (q) {
        const hay = [
          item.displayName,
          item.originalFilename,
          item.title || "",
          item.caption || "",
          ...(item.tags || []),
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, search, selectedFolder, visibilityFilter, unusedOnly]);

  const lightboxImages: LightboxImageItem[] = React.useMemo(
    () =>
      filteredItems.map((item) => ({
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
    [filteredItems],
  );

  async function openInspector(item: MediaItemWithUsage) {
    setSelectedItem(item);
    setEditDisplayName(item.displayName);
    setEditTitle(item.title || "");
    setEditCaption(item.caption || "");
    setEditDescription(item.description || "");
    setEditAltText(item.altText || "");
    setEditCredit(item.creditSource || "");
    setEditTags((item.tags || []).join(", "));
    setEditFolderId(item.folderId || "");
    setEditVisibility(item.visibility);

    setLoadingUsages(true);
    try {
      const res = await fetch(`/api/media/${item.id}/usage`);
      if (res.ok) {
        const data = await res.json();
        setSelectedUsages(data.usages || []);
      }
    } finally {
      setLoadingUsages(false);
    }
  }

  async function handleSaveMetadata(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedItem) return;
    setSavingMeta(true);

    try {
      const parsedTags = editTags
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);

      const res = await updateMediaAction({
        id: selectedItem.id,
        displayName: editDisplayName,
        title: editTitle || null,
        caption: editCaption || null,
        description: editDescription || null,
        altText: editAltText || null,
        creditSource: editCredit || null,
        tags: parsedTags,
        folderId: editFolderId || null,
        visibility: editVisibility,
      });

      if (!res.ok) {
        toast.error(res.error);
        return;
      }

      setItems((prev) =>
        prev.map((it) =>
          it.id === res.media.id ? { ...res.media, usageCount: it.usageCount } : it,
        ),
      );
      setSelectedItem({ ...res.media, usageCount: selectedItem.usageCount });
      toast.success("Metadados da imagem salvos.");
    } finally {
      setSavingMeta(false);
    }
  }

  async function requestDelete(item: MediaItemWithUsage) {
    let usages: MediaUsageItem[] = [];
    try {
      const res = await fetch(`/api/media/${item.id}/usage`);
      if (res.ok) {
        const data = await res.json();
        usages = data.usages || [];
      }
    } catch {
      // Fallback para confirmação padrão
    }
    setDeleteTarget({ item, usages });
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await deleteMediaAction({
        id: deleteTarget.item.id,
        force: true,
      });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      setItems((prev) => prev.filter((it) => it.id !== deleteTarget.item.id));
      if (selectedItem?.id === deleteTarget.item.id) setSelectedItem(null);
      setDeleteTarget(null);
      toast.success("Imagem excluída permanentemente.");
    } finally {
      setDeleting(false);
    }
  }

  async function handleCreateFolder(e: React.FormEvent) {
    e.preventDefault();
    if (!newFolderName.trim()) return;
    setCreatingFolder(true);
    try {
      const res = await createMediaFolderAction(newFolderName.trim());
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      setFolders((prev) => [...prev, res.folder]);
      setNewFolderName("");
      toast.success(`Pasta "${res.folder.name}" criada.`);
    } finally {
      setCreatingFolder(false);
    }
  }

  async function handleCopyLink(item: MediaItemWithUsage) {
    const url = `${window.location.origin}/api/media/${item.id}/file`;
    await navigator.clipboard.writeText(url);
    if (item.visibility === "private") {
      toast.warning(
        "Link copiado (atenção: esta imagem é PRIVADA e só abre para administradores logados).",
      );
    } else {
      toast.success("Link da imagem original copiado!");
    }
  }

  return (
    <div className="space-y-6">
      {!storageConfigured ? (
        <div className="rounded-xl border border-[#F59E0B]/40 bg-[#F59E0B]/10 p-4 text-sm text-[#F59E0B]">
          <strong>Vercel Blob ainda não configurado no ambiente local:</strong>{" "}
          adicione <code>BLOB_READ_WRITE_TOKEN</code> no seu <code>.env.local</code>{" "}
          para habilitar o envio de prints em alta resolução.
        </div>
      ) : null}

      {/* Área de Upload + Ctrl + V */}
      <MediaUploader
        folders={folders}
        defaultFolderId={
          selectedFolder !== "all" && selectedFolder !== "none"
            ? selectedFolder
            : null
        }
        maxUploadMb={maxUploadMb}
        onUploaded={(created) => {
          const withUsage = created.map((c) => ({ ...c, usageCount: 0 }));
          setItems((prev) => [...withUsage, ...prev]);
        }}
      />

      {/* Pastas + Filtros */}
      <div className="flex flex-col gap-4 rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)] p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedFolder("all")}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer ${
                selectedFolder === "all"
                  ? "border-[var(--accent-primary)] bg-[var(--accent-primary)]/15 text-[var(--accent-primary)]"
                  : "border-[var(--border-default)] bg-[var(--bg-card)] text-[var(--text-secondary)]"
              }`}
            >
              Todas ({items.length})
            </button>
            <button
              type="button"
              onClick={() => setSelectedFolder("none")}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer ${
                selectedFolder === "none"
                  ? "border-[var(--accent-primary)] bg-[var(--accent-primary)]/15 text-[var(--accent-primary)]"
                  : "border-[var(--border-default)] bg-[var(--bg-card)] text-[var(--text-secondary)]"
              }`}
            >
              Sem pasta
            </button>
            {folders.map((folder) => (
              <div
                key={folder.id}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium ${
                  selectedFolder === folder.id
                    ? "border-[var(--accent-primary)] bg-[var(--accent-primary)]/15 text-[var(--accent-primary)]"
                    : "border-[var(--border-default)] bg-[var(--bg-card)] text-[var(--text-secondary)]"
                }`}
              >
                <button
                  type="button"
                  onClick={() => setSelectedFolder(folder.id)}
                  className="inline-flex items-center gap-1 cursor-pointer"
                >
                  <Folder className="h-3.5 w-3.5" />
                  {folder.name}
                </button>
                <button
                  type="button"
                  title="Excluir pasta"
                  onClick={async () => {
                    await deleteMediaFolderAction(folder.id);
                    setFolders((prev) => prev.filter((f) => f.id !== folder.id));
                    if (selectedFolder === folder.id) setSelectedFolder("all");
                    toast.success("Pasta removida (imagens mantidas na raiz).");
                  }}
                  className="opacity-60 hover:opacity-100 cursor-pointer"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>

          <form onSubmit={handleCreateFolder} className="flex items-center gap-2">
            <Input
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              placeholder="Nova pasta..."
              className="h-8 w-40 text-xs"
            />
            <Button
              type="submit"
              size="sm"
              variant="secondary"
              disabled={creatingFolder || !newFolderName.trim()}
            >
              <FolderPlus className="h-3.5 w-3.5" />
              Criar
            </Button>
          </form>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Pesquisar por nome, legenda ou tag..."
              className="h-9 pl-9"
            />
          </div>

          <select
            value={visibilityFilter}
            onChange={(e) =>
              setVisibilityFilter(
                e.target.value as "all" | "public" | "private",
              )
            }
            className="h-9 rounded-lg border border-[var(--border-default)] bg-[var(--bg-primary)] px-3 text-xs text-[var(--text-primary)]"
          >
            <option value="all">Todas visibilidades</option>
            <option value="public">Somente públicas</option>
            <option value="private">Somente privadas</option>
          </select>

          <label className="inline-flex items-center gap-2 text-xs text-[var(--text-secondary)] cursor-pointer">
            <input
              type="checkbox"
              checked={unusedOnly}
              onChange={(e) => setUnusedOnly(e.target.checked)}
              className="accent-[var(--accent-primary)]"
            />
            Apenas não utilizadas
          </label>
        </div>
      </div>

      {/* Grid + Inspetor */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className={selectedItem ? "lg:col-span-2" : "lg:col-span-3"}>
          {filteredItems.length === 0 ? (
            <EmptyState
              icon={Images}
              title="Nenhuma imagem encontrada"
              description="Envie prints acima (ou pressione Ctrl + V) para começar a montar sua biblioteca central de imagens do modo Clubs."
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {filteredItems.map((item, idx) => (
                <Card
                  key={item.id}
                  className={`overflow-hidden transition-colors ${
                    selectedItem?.id === item.id
                      ? "border-[var(--accent-primary)]"
                      : "hover:border-[var(--accent-primary)]/50"
                  }`}
                >
                  <div
                    className="group relative aspect-video w-full overflow-hidden bg-[var(--bg-secondary)] cursor-pointer"
                    onClick={() => setLightboxIndex(idx)}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={`/api/media/${item.id}/file?variant=thumb`}
                      alt={item.altText || item.displayName}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
                    />
                    <div className="absolute right-2 top-2 flex items-center gap-1">
                      {item.visibility === "private" ? (
                        <span className="inline-flex items-center gap-1 rounded-md bg-black/75 px-2 py-0.5 text-[11px] font-medium text-[#F59E0B]">
                          <Lock className="h-3 w-3" /> Privada
                        </span>
                      ) : null}
                      {item.usageCount > 0 ? (
                        <span className="rounded-md bg-black/75 px-2 py-0.5 text-[11px] font-medium text-[var(--accent-primary)] tabular-nums">
                          {item.usageCount} uso(s)
                        </span>
                      ) : null}
                    </div>
                  </div>

                  <CardContent className="space-y-3 p-3.5">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">
                        {item.displayName}
                      </p>
                      <p className="text-xs text-[var(--text-secondary)] tabular-nums">
                        {item.width && item.height
                          ? `${item.width}×${item.height} · `
                          : ""}
                        {formatBytes(item.sizeBytes)} ·{" "}
                        {formatDatePtBr(item.createdAt)}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        onClick={() => void openInspector(item)}
                      >
                        Editar
                      </Button>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        title="Ampliar em tela cheia"
                        onClick={() => setLightboxIndex(idx)}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        title="Copiar link"
                        onClick={() => void handleCopyLink(item)}
                      >
                        <Copy className="h-4 w-4" />
                      </Button>
                      <a
                        href={`/api/media/${item.id}/file?download=1`}
                        title="Baixar original"
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)] hover:text-[var(--text-primary)]"
                      >
                        <Download className="h-4 w-4" />
                      </a>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        title="Excluir imagem"
                        className="ml-auto text-[#EF4444] hover:text-[#EF4444]"
                        onClick={() => void requestDelete(item)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>

        {/* Painel Inspetor Lateral */}
        {selectedItem ? (
          <Card className="h-fit lg:sticky lg:top-20">
            <CardContent className="space-y-4 p-5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold">Detalhes da Imagem</h3>
                <button
                  type="button"
                  onClick={() => setSelectedItem(null)}
                  className="rounded-md p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleSaveMetadata} className="space-y-3">
                <div className="space-y-1">
                  <label className="text-xs text-[var(--text-secondary)]">
                    Nome de exibição
                  </label>
                  <Input
                    value={editDisplayName}
                    onChange={(e) => setEditDisplayName(e.target.value)}
                    required
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs text-[var(--text-secondary)]">
                    Título
                  </label>
                  <Input
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs text-[var(--text-secondary)]">
                    Legenda
                  </label>
                  <Input
                    value={editCaption}
                    onChange={(e) => setEditCaption(e.target.value)}
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs text-[var(--text-secondary)]">
                    Descrição
                  </label>
                  <Textarea
                    value={editDescription}
                    onChange={(e) => setEditDescription(e.target.value)}
                    className="min-h-16"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs text-[var(--text-secondary)]">
                    Texto alternativo (Alt)
                  </label>
                  <Input
                    value={editAltText}
                    onChange={(e) => setEditAltText(e.target.value)}
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs text-[var(--text-secondary)]">
                    Fonte / Crédito
                  </label>
                  <Input
                    value={editCredit}
                    onChange={(e) => setEditCredit(e.target.value)}
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs text-[var(--text-secondary)]">
                    Tags (separadas por vírgula)
                  </label>
                  <Input
                    value={editTags}
                    onChange={(e) => setEditTags(e.target.value)}
                    placeholder="ATA, Atributos, Print"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label className="text-xs text-[var(--text-secondary)]">
                      Pasta
                    </label>
                    <select
                      value={editFolderId}
                      onChange={(e) => setEditFolderId(e.target.value)}
                      className="h-9 w-full rounded-lg border border-[var(--border-default)] bg-[var(--bg-secondary)] px-2 text-xs"
                    >
                      <option value="">Sem pasta</option>
                      {folders.map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs text-[var(--text-secondary)]">
                      Visibilidade
                    </label>
                    <select
                      value={editVisibility}
                      onChange={(e) =>
                        setEditVisibility(
                          e.target.value === "private" ? "private" : "public",
                        )
                      }
                      className="h-9 w-full rounded-lg border border-[var(--border-default)] bg-[var(--bg-secondary)] px-2 text-xs"
                    >
                      <option value="public">Pública</option>
                      <option value="private">Privada</option>
                    </select>
                  </div>
                </div>

                <Button type="submit" className="w-full" disabled={savingMeta}>
                  <Save className="h-4 w-4" />
                  {savingMeta ? "Salvando..." : "Salvar Metadados"}
                </Button>
              </form>

              <div className="space-y-2 border-t border-[var(--border-default)] pt-3">
                <p className="text-xs font-semibold text-[var(--text-secondary)]">
                  Onde esta imagem é utilizada
                </p>
                {loadingUsages ? (
                  <p className="text-xs text-[var(--text-secondary)]">
                    Verificando referências...
                  </p>
                ) : selectedUsages.length === 0 ? (
                  <p className="text-xs text-[var(--text-secondary)]">
                    Ainda não vinculada a nenhuma publicação ou build.
                  </p>
                ) : (
                  <ul className="space-y-1.5 text-xs">
                    {selectedUsages.map((u, i) => (
                      <li
                        key={`${u.entityId}-${i}`}
                        className="flex items-center justify-between gap-2 rounded-md bg-[var(--bg-secondary)] px-2.5 py-1.5"
                      >
                        <span className="truncate font-medium">{u.title}</span>
                        <Badge>{u.usageLabel}</Badge>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </CardContent>
          </Card>
        ) : null}
      </div>

      {/* Lightbox em Tela Cheia com Zoom */}
      <ImageLightbox
        images={lightboxImages}
        currentIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onNavigate={(next) => setLightboxIndex(next)}
      />

      {/* Modal de Confirmação com Aviso de Uso */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Excluir imagem permanentemente?"
        description={
          deleteTarget && deleteTarget.usages.length > 0
            ? "Atenção: esta imagem está sendo utilizada nos conteúdos abaixo. Excluir removerá o arquivo original do Vercel Blob."
            : "O arquivo original e a miniatura serão removidos permanentemente do Vercel Blob e do Neon."
        }
        confirmLabel={
          deleteTarget && deleteTarget.usages.length > 0
            ? "Excluir mesmo assim"
            : "Excluir imagem"
        }
        destructive
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void confirmDelete()}
      >
        {deleteTarget && deleteTarget.usages.length > 0 ? (
          <ul className="max-h-40 space-y-1.5 overflow-y-auto rounded-lg border border-[#EF4444]/30 bg-[#EF4444]/10 p-3 text-xs">
            {deleteTarget.usages.map((u, i) => (
              <li key={`${u.entityId}-${i}`} className="flex justify-between gap-2">
                <span className="truncate font-medium">{u.title}</span>
                <span className="shrink-0 text-[var(--text-secondary)]">
                  {u.usageLabel}
                </span>
              </li>
            ))}
          </ul>
        ) : null}
      </ConfirmDialog>
    </div>
  );
}
