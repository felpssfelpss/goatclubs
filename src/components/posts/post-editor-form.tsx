"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Eye,
  Image as ImageIcon,
  Images,
  Save,
  Send,
  X,
} from "lucide-react";
import { toast } from "sonner";
import type {
  categories as categoriesTable,
  gameVersions as gameVersionsTable,
  posts as postsTable,
  postVersions as postVersionsTable,
  tags as tagsTable,
} from "@/db/schema";
import { savePostAction } from "@/modules/posts/actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Textarea } from "@/components/ui/input";
import { NotionEditor } from "@/components/editor/notion-editor";
import { ContentRenderer } from "@/components/editor/content-renderer";
import { MediaPickerModal } from "@/components/media/media-picker-modal";
import { VersionHistoryPanel } from "@/components/posts/version-history-panel";

type PostRow = typeof postsTable.$inferSelect;
type CategoryRow = typeof categoriesTable.$inferSelect;
type TagRow = typeof tagsTable.$inferSelect;
type GameVersionRow = typeof gameVersionsTable.$inferSelect;
type VersionRow = typeof postVersionsTable.$inferSelect;

interface PostEditorFormProps {
  initialPost?: PostRow | null;
  initialTagIds?: string[];
  initialVersions?: VersionRow[];
  categories: CategoryRow[];
  tags: TagRow[];
  gameVersions: GameVersionRow[];
}

export function PostEditorForm({
  initialPost,
  initialTagIds = [],
  initialVersions = [],
  categories,
  tags,
  gameVersions,
}: PostEditorFormProps) {
  const router = useRouter();
  const [postId, setPostId] = React.useState<string | undefined>(initialPost?.id);
  const [postType, setPostType] = React.useState<
    "article" | "guide" | "update" | "setting_page"
  >(
    initialPost?.postType === "guide" ||
      initialPost?.postType === "update" ||
      initialPost?.postType === "setting_page"
      ? initialPost.postType
      : "article",
  );
  const [title, setTitle] = React.useState(initialPost?.title || "");
  const [slug, setSlug] = React.useState(initialPost?.slug || "");
  const [summary, setSummary] = React.useState(initialPost?.summary || "");
  const [contentJson, setContentJson] = React.useState<Record<string, unknown>>(
    () =>
      JSON.parse(
        JSON.stringify(initialPost?.contentJson || { type: "doc", content: [] }),
      ) as Record<string, unknown>,
  );
  const [coverMediaId, setCoverMediaId] = React.useState<string | null>(
    initialPost?.coverMediaId ?? null,
  );
  const [categoryId, setCategoryId] = React.useState<string>(
    initialPost?.categoryId || "",
  );
  const [gameVersionId, setGameVersionId] = React.useState<string>(
    initialPost?.gameVersionId || "",
  );
  const [selectedTagIds, setSelectedTagIds] =
    React.useState<string[]>(initialTagIds);
  const [status, setStatus] = React.useState<"draft" | "published" | "archived">(
    initialPost?.status || "draft",
  );
  const [visibility, setVisibility] = React.useState<
    "public" | "private" | "unlisted"
  >(initialPost?.visibility || "public");
  const [isPinned, setIsPinned] = React.useState(initialPost?.isPinned ?? false);
  const [isFeatured, setIsFeatured] = React.useState(
    initialPost?.isFeatured ?? false,
  );
  const [changeNotes, setChangeNotes] = React.useState("");

  const [dirty, setDirty] = React.useState(false);
  const [saveState, setSaveState] = React.useState<
    "idle" | "saving" | "saved" | "error"
  >("idle");
  const [lastSavedAt, setLastSavedAt] = React.useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = React.useState(false);
  const [coverPickerOpen, setCoverPickerOpen] = React.useState(false);
  const [multiImagesPickerOpen, setMultiImagesPickerOpen] = React.useState(false);

  // Alerta ao sair com alterações não salvas
  React.useEffect(() => {
    function handleBeforeUnload(e: BeforeUnloadEvent) {
      if (!dirty) return;
      e.preventDefault();
      e.returnValue = "";
    }
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [dirty]);

  const performSave = React.useCallback(
    async (options?: {
      overrideStatus?: "draft" | "published" | "archived";
      silent?: boolean;
      snapshot?: boolean;
    }) => {
      if (!title.trim()) {
        if (!options?.silent) {
          toast.error("Informe um título antes de salvar.");
        }
        return;
      }

      setSaveState("saving");
      const targetStatus = options?.overrideStatus ?? status;

      const res = await savePostAction({
        id: postId,
        postType,
        title: title.trim(),
        slug: slug.trim() || undefined,
        summary: summary.trim() || null,
        contentJson: JSON.parse(JSON.stringify(contentJson)) as Record<
          string,
          unknown
        >,
        coverMediaId,
        categoryId: categoryId || null,
        gameVersionId: gameVersionId || null,
        tagIds: selectedTagIds,
        status: targetStatus,
        visibility,
        isPinned,
        isFeatured,
        changeNotes: changeNotes.trim() || null,
        createVersionSnapshot: Boolean(options?.snapshot),
      });

      if (!res.ok) {
        setSaveState("error");
        if (!options?.silent) toast.error(res.error);
        return;
      }

      const wasNew = !postId;
      setPostId(res.post.id);
      setSlug(res.post.slug);
      setStatus(res.post.status);
      setDirty(false);
      setSaveState("saved");
      setChangeNotes("");
      setLastSavedAt(
        new Date().toLocaleTimeString("pt-BR", {
          hour: "2-digit",
          minute: "2-digit",
        }),
      );

      if (!options?.silent) {
        toast.success(
          targetStatus === "published"
            ? "Publicação publicada com sucesso!"
            : "Rascunho salvo no Neon.",
        );
      }

      if (wasNew) {
        router.replace(`/admin/publicacoes/${res.post.id}`);
      }
    },
    [
      categoryId,
      changeNotes,
      contentJson,
      coverMediaId,
      gameVersionId,
      isFeatured,
      isPinned,
      postId,
      postType,
      router,
      selectedTagIds,
      slug,
      status,
      summary,
      title,
      visibility,
    ],
  );

  // Autosave como rascunho após 3s de inatividade quando há título e alterações pendentes
  React.useEffect(() => {
    if (!dirty || !title.trim()) return;
    if (status === "published") return; // Não sobrescreve publicação no ar automaticamente sem clique explícito

    const timer = setTimeout(() => {
      void performSave({ silent: true });
    }, 3000);

    return () => clearTimeout(timer);
  }, [dirty, title, status, performSave]);

  function toggleTag(id: string) {
    setSelectedTagIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
    setDirty(true);
  }

  return (
    <div className="space-y-6">
      {/* Barra superior de ações + indicador de salvamento */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)] px-4 py-3">
        <div className="flex items-center gap-3">
          <Link
            href="/admin/publicacoes"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <ArrowLeft className="h-4 w-4" />
            Publicações
          </Link>
          <span className="text-[var(--border-default)]">|</span>
          <span className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
            {saveState === "saving" ? (
              <>
                <Clock className="h-3.5 w-3.5 animate-spin text-[var(--accent-primary)]" />
                Salvando...
              </>
            ) : dirty ? (
              <span className="text-[#F59E0B]">Alterações não salvas</span>
            ) : lastSavedAt ? (
              <>
                <CheckCircle2 className="h-3.5 w-3.5 text-[#22C55E]" />
                Salvo às {lastSavedAt}
              </>
            ) : (
              "Pronto para editar"
            )}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => setPreviewOpen(true)}
          >
            <Eye className="h-3.5 w-3.5" />
            Visualizar
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={saveState === "saving"}
            onClick={() => void performSave({ overrideStatus: "draft" })}
          >
            <Save className="h-3.5 w-3.5" />
            Salvar Rascunho
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={saveState === "saving"}
            onClick={() =>
              void performSave({
                overrideStatus: "published",
                snapshot: true,
              })
            }
          >
            <Send className="h-3.5 w-3.5" />
            {status === "published" ? "Atualizar Publicação" : "Publicar"}
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Coluna Principal do Editor */}
        <div className="space-y-4 lg:col-span-2">
          <div className="space-y-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)] p-5">
            <Input
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setDirty(true);
              }}
              placeholder="Título da publicação..."
              className="h-12 border-0 bg-transparent px-0 text-2xl font-bold focus-visible:ring-0"
            />
            <Textarea
              value={summary}
              onChange={(e) => {
                setSummary(e.target.value);
                setDirty(true);
              }}
              placeholder="Descrição resumida (opcional, exibida nos cards do feed)..."
              className="min-h-16 border-0 bg-transparent px-0 text-sm text-[var(--text-secondary)] focus-visible:ring-0"
            />
          </div>

          <NotionEditor
            initialContent={contentJson}
            onChange={(nextJson) => {
              setContentJson(nextJson);
              setDirty(true);
            }}
          />
        </div>

        {/* Coluna Lateral de Metadados */}
        <div className="space-y-4">
          {/* Capa */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">Imagem de Capa (opcional)</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-[11px] text-[var(--text-secondary)]">
                Se ficar vazia, a 1ª imagem adicionada na publicação será usada automaticamente como capa.
              </p>
              {coverMediaId ? (
                <div className="relative overflow-hidden rounded-lg border border-[var(--border-default)]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={`/api/media/${coverMediaId}/file?variant=thumb`}
                    alt="Capa"
                    className="aspect-video w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setCoverMediaId(null);
                      setDirty(true);
                    }}
                    className="absolute right-2 top-2 rounded-md bg-black/75 p-1 text-white hover:bg-black cursor-pointer"
                    title="Remover capa"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : null}

              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="w-full"
                onClick={() => setCoverPickerOpen(true)}
              >
                <ImageIcon className="h-3.5 w-3.5" />
                {coverMediaId ? "Trocar capa" : "Escolher / Enviar capa"}
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="w-full"
                onClick={() => setMultiImagesPickerOpen(true)}
              >
                <Images className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                Adicionar várias imagens
              </Button>
            </CardContent>
          </Card>

          {/* Publicação e Visibilidade */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">Configurações</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div className="space-y-1">
                <label className="text-[var(--text-secondary)]">
                  Seção / Tipo da Publicação
                </label>
                <select
                  value={postType}
                  onChange={(e) => {
                    setPostType(
                      e.target.value as
                        | "article"
                        | "guide"
                        | "update"
                        | "setting_page",
                    );
                    setDirty(true);
                  }}
                  className="h-9 w-full rounded-lg border border-[var(--border-default)] bg-[var(--bg-secondary)] px-2.5 text-xs"
                >
                  <option value="article">Publicação Geral</option>
                  <option value="guide">Guia / Tutorial (/guias)</option>
                  <option value="setting_page">
                    Configuração do Jogo (/configuracoes-jogo)
                  </option>
                  <option value="update">Atualização / Patch (/atualizacoes)</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[var(--text-secondary)]">Slug (URL)</label>
                <Input
                  value={slug}
                  onChange={(e) => {
                    setSlug(e.target.value);
                    setDirty(true);
                  }}
                  placeholder="gerado-automaticamente"
                  className="h-9 text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-[var(--text-secondary)]">Status</label>
                  <select
                    value={status}
                    onChange={(e) => {
                      setStatus(
                        e.target.value as "draft" | "published" | "archived",
                      );
                      setDirty(true);
                    }}
                    className="h-9 w-full rounded-lg border border-[var(--border-default)] bg-[var(--bg-secondary)] px-2 text-xs"
                  >
                    <option value="draft">Rascunho</option>
                    <option value="published">Publicado</option>
                    <option value="archived">Arquivado</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[var(--text-secondary)]">
                    Visibilidade
                  </label>
                  <select
                    value={visibility}
                    onChange={(e) => {
                      setVisibility(
                        e.target.value as "public" | "private" | "unlisted",
                      );
                      setDirty(true);
                    }}
                    className="h-9 w-full rounded-lg border border-[var(--border-default)] bg-[var(--bg-secondary)] px-2 text-xs"
                  >
                    <option value="public">Pública</option>
                    <option value="unlisted">Não listada (link)</option>
                    <option value="private">Privada (admin)</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[var(--text-secondary)]">
                  Categoria (opcional)
                </label>
                <select
                  value={categoryId}
                  onChange={(e) => {
                    setCategoryId(e.target.value);
                    setDirty(true);
                  }}
                  className="h-9 w-full rounded-lg border border-[var(--border-default)] bg-[var(--bg-secondary)] px-2.5 text-xs"
                >
                  <option value="">Sem categoria</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[var(--text-secondary)]">
                  Versão / Patch do Jogo (opcional)
                </label>
                <select
                  value={gameVersionId}
                  onChange={(e) => {
                    setGameVersionId(e.target.value);
                    setDirty(true);
                  }}
                  className="h-9 w-full rounded-lg border border-[var(--border-default)] bg-[var(--bg-secondary)] px-2.5 text-xs"
                >
                  <option value="">Não aplicável</option>
                  {gameVersions.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name} ({v.code})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-2 pt-1">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isPinned}
                    onChange={(e) => {
                      setIsPinned(e.target.checked);
                      setDirty(true);
                    }}
                    className="accent-[var(--accent-primary)]"
                  />
                  Fixar no topo da página inicial
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isFeatured}
                    onChange={(e) => {
                      setIsFeatured(e.target.checked);
                      setDirty(true);
                    }}
                    className="accent-[var(--accent-primary)]"
                  />
                  Marcar como destaque
                </label>
              </div>

              <div className="space-y-1 pt-2 border-t border-[var(--border-default)]">
                <label className="text-[var(--text-secondary)]">
                  Nota da alteração (salva no histórico)
                </label>
                <Input
                  value={changeNotes}
                  onChange={(e) => setChangeNotes(e.target.value)}
                  placeholder="Ex.: Atualizado após Title Update 1"
                  className="h-8 text-xs"
                />
              </div>
            </CardContent>
          </Card>

          {/* Tags */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">Tags ({selectedTagIds.length})</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-1.5">
                {tags.map((tag) => {
                  const active = selectedTagIds.includes(tag.id);
                  return (
                    <button
                      key={tag.id}
                      type="button"
                      onClick={() => toggleTag(tag.id)}
                      className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                        active
                          ? "border-[var(--accent-primary)] bg-[var(--accent-primary)]/15 text-[var(--accent-primary)]"
                          : "border-[var(--border-default)] bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      {tag.name}
                    </button>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* Histórico de versões com Diff e Restauração */}
          {postId && initialVersions.length > 0 ? (
            <VersionHistoryPanel
              postId={postId}
              currentTitle={title}
              currentSummary={summary || null}
              currentContentJson={contentJson}
              versions={initialVersions}
            />
          ) : null}
        </div>
      </div>

      {/* Modal de Pré-visualização */}
      {previewOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="flex max-h-[90vh] w-full max-w-4xl flex-col rounded-xl border border-[var(--border-default)] bg-[var(--bg-primary)]">
            <div className="flex items-center justify-between border-b border-[var(--border-default)] px-5 py-3">
              <span className="text-sm font-semibold">
                Pré-visualização da Publicação
              </span>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setPreviewOpen(false)}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
            <div className="flex-1 overflow-y-auto p-6 sm:p-8">
              <article className="mx-auto max-w-3xl space-y-6">
                {coverMediaId ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={`/api/media/${coverMediaId}/file`}
                    alt={title || "Capa"}
                    className="aspect-video w-full rounded-xl border border-[var(--border-default)] object-cover"
                  />
                ) : null}
                <div className="space-y-2">
                  <h1 className="text-3xl font-bold tracking-tight">
                    {title || "Sem título"}
                  </h1>
                  {summary ? (
                    <p className="text-base text-[var(--text-secondary)]">
                      {summary}
                    </p>
                  ) : null}
                </div>
                <ContentRenderer content={contentJson} />
              </article>
            </div>
          </div>
        </div>
      ) : null}

      <MediaPickerModal
        open={coverPickerOpen}
        title="Selecionar imagem de capa"
        onClose={() => setCoverPickerOpen(false)}
        onSelect={(item) => {
          setCoverMediaId(item.id);
          setDirty(true);
        }}
      />

      <MediaPickerModal
        open={multiImagesPickerOpen}
        multiple
        title="Selecionar uma ou mais imagens para a publicação"
        onClose={() => setMultiImagesPickerOpen(false)}
        onSelectMultiple={(selected) => {
          const images = selected.map((item) => ({
            mediaId: item.id,
            src: `/api/media/${item.id}/file`,
            alt: item.altText || item.displayName,
            title: item.title || item.displayName,
            caption: item.caption || "",
            credit: item.creditSource || "",
          }));
          window.dispatchEvent(
            new CustomEvent("clubs-lab:insert-images", {
              detail: { images, asGallery: images.length > 1 },
            }),
          );
          if (!coverMediaId && selected[0]) {
            setCoverMediaId(selected[0].id);
          }
          setDirty(true);
          toast.success(
            images.length > 1
              ? `${images.length} imagens adicionadas em galeria na publicação!`
              : "Imagem adicionada na publicação!",
          );
        }}
      />
    </div>
  );
}
