"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Archive,
  Copy,
  ExternalLink,
  FileText,
  Pencil,
  Pin,
  Plus,
  Search,
  Send,
  Sparkles,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import type { PostSummaryItem } from "@/modules/posts/queries";
import { formatDatePtBr } from "@/lib/utils/format";
import {
  deletePostAction,
  duplicatePostAction,
  updatePostQuickStateAction,
} from "@/modules/posts/actions";
import { Button } from "@/components/ui/button";
import { Badge, Input } from "@/components/ui/input";
import { EmptyState } from "@/components/shared/empty-state";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";

export function AdminPostsTable({
  initialPosts,
}: {
  initialPosts: PostSummaryItem[];
}) {
  const router = useRouter();
  const [items, setItems] = React.useState<PostSummaryItem[]>(initialPosts);
  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<string>("all");
  const [deleteTarget, setDeleteTarget] = React.useState<PostSummaryItem | null>(
    null,
  );
  const [busyId, setBusyId] = React.useState<string | null>(null);

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (statusFilter !== "all" && item.status !== statusFilter) return false;
      if (q) {
        const hay = [
          item.title,
          item.summary || "",
          item.category?.name || "",
          ...item.tags.map((t) => t.name),
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, search, statusFilter]);

  async function handleQuickUpdate(
    post: PostSummaryItem,
    patch: {
      status?: "draft" | "published" | "archived";
      isPinned?: boolean;
      isFeatured?: boolean;
    },
    successMsg: string,
  ) {
    setBusyId(post.id);
    try {
      const res = await updatePostQuickStateAction({ id: post.id, ...patch });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      setItems((prev) =>
        prev.map((item) =>
          item.id === post.id
            ? {
                ...item,
                status: res.post.status,
                isPinned: res.post.isPinned,
                isFeatured: res.post.isFeatured,
                updatedAt: res.post.updatedAt,
              }
            : item,
        ),
      );
      toast.success(successMsg);
    } finally {
      setBusyId(null);
    }
  }

  async function handleDuplicate(post: PostSummaryItem) {
    setBusyId(post.id);
    try {
      const res = await duplicatePostAction(post.id);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success("Publicação duplicada como rascunho.");
      router.push(`/admin/publicacoes/${res.post.id}`);
    } finally {
      setBusyId(null);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setBusyId(deleteTarget.id);
    try {
      await deletePostAction(deleteTarget.id);
      setItems((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      toast.success("Publicação excluída.");
      setDeleteTarget(null);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-52 max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filtrar publicações..."
              className="h-9 pl-9"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 rounded-lg border border-[var(--border-default)] bg-[var(--bg-secondary)] px-3 text-xs"
          >
            <option value="all">Todos os status</option>
            <option value="published">Publicados</option>
            <option value="draft">Rascunhos</option>
            <option value="archived">Arquivados</option>
          </select>
        </div>

        <Link
          href="/admin/publicacoes/nova"
          className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-4 text-xs font-semibold text-[var(--accent-foreground)] hover:opacity-90"
        >
          <Plus className="h-4 w-4" />
          Nova Publicação
        </Link>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="Nenhuma publicação encontrada"
          description="Crie sua primeira publicação no editor em blocos estilo Notion com suporte a prints via Ctrl + V."
          action={
            <Link
              href="/admin/publicacoes/nova"
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-[var(--accent-primary)] px-4 text-sm font-semibold text-[var(--accent-foreground)]"
            >
              <Plus className="h-4 w-4" />
              Criar Primeira Publicação
            </Link>
          }
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)]">
          <div className="divide-y divide-[var(--border-default)]">
            {filtered.map((post) => (
              <div
                key={post.id}
                className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge
                      className={
                        post.status === "published"
                          ? "border-[#22C55E]/40 bg-[#22C55E]/15 text-[#22C55E]"
                          : post.status === "archived"
                            ? "border-[#9CA3AF]/40 text-[#9CA3AF]"
                            : "border-[#F59E0B]/40 bg-[#F59E0B]/15 text-[#F59E0B]"
                      }
                    >
                      {post.status === "published"
                        ? "Publicado"
                        : post.status === "archived"
                          ? "Arquivado"
                          : "Rascunho"}
                    </Badge>
                    <Badge>
                      {post.visibility === "public"
                        ? "Pública"
                        : post.visibility === "unlisted"
                          ? "Não listada"
                          : "Privada"}
                    </Badge>
                    {post.category ? <Badge>{post.category.name}</Badge> : null}
                    {post.isPinned ? (
                      <Badge className="border-[var(--accent-primary)]/40 text-[var(--accent-primary)]">
                        <Pin className="h-3 w-3" /> Fixado
                      </Badge>
                    ) : null}
                    {post.isFeatured ? (
                      <Badge className="border-[#F59E0B]/40 text-[#F59E0B]">
                        <Sparkles className="h-3 w-3" /> Destaque
                      </Badge>
                    ) : null}
                  </div>

                  <Link
                    href={`/admin/publicacoes/${post.id}`}
                    className="block truncate text-sm font-semibold hover:text-[var(--accent-primary)]"
                  >
                    {post.title}
                  </Link>
                  <p className="text-xs text-[var(--text-secondary)] tabular-nums">
                    /{post.slug} · Atualizado em {formatDatePtBr(post.updatedAt)}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1">
                  <Link
                    href={`/admin/publicacoes/${post.id}`}
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border-default)] bg-[var(--bg-secondary)] px-2.5 text-xs font-medium hover:text-[var(--accent-primary)]"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Editar
                  </Link>
                  <Link
                    href={`/publicacoes/${post.slug}`}
                    target="_blank"
                    title="Abrir publicação"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)] hover:text-[var(--text-primary)]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </Link>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    disabled={busyId === post.id}
                    title={post.status === "published" ? "Despublicar" : "Publicar"}
                    onClick={() =>
                      void handleQuickUpdate(
                        post,
                        {
                          status:
                            post.status === "published" ? "draft" : "published",
                        },
                        post.status === "published"
                          ? "Movido para rascunho."
                          : "Publicação publicada!",
                      )
                    }
                  >
                    <Send className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    disabled={busyId === post.id}
                    title={post.isPinned ? "Desafixar" : "Fixar no topo"}
                    onClick={() =>
                      void handleQuickUpdate(
                        post,
                        { isPinned: !post.isPinned },
                        post.isPinned ? "Desafixado." : "Fixado no topo!",
                      )
                    }
                  >
                    <Pin
                      className={`h-3.5 w-3.5 ${
                        post.isPinned ? "text-[var(--accent-primary)]" : ""
                      }`}
                    />
                  </Button>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    disabled={busyId === post.id}
                    title={post.isFeatured ? "Remover destaque" : "Destacar"}
                    onClick={() =>
                      void handleQuickUpdate(
                        post,
                        { isFeatured: !post.isFeatured },
                        post.isFeatured
                          ? "Removido dos destaques."
                          : "Marcado como destaque!",
                      )
                    }
                  >
                    <Sparkles
                      className={`h-3.5 w-3.5 ${
                        post.isFeatured ? "text-[#F59E0B]" : ""
                      }`}
                    />
                  </Button>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    disabled={busyId === post.id}
                    title="Duplicar publicação"
                    onClick={() => void handleDuplicate(post)}
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    disabled={busyId === post.id}
                    title={
                      post.status === "archived" ? "Restaurar para rascunho" : "Arquivar"
                    }
                    onClick={() =>
                      void handleQuickUpdate(
                        post,
                        {
                          status:
                            post.status === "archived" ? "draft" : "archived",
                        },
                        post.status === "archived"
                          ? "Restaurado como rascunho."
                          : "Publicação arquivada.",
                      )
                    }
                  >
                    <Archive className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    disabled={busyId === post.id}
                    title="Excluir publicação"
                    className="text-[#EF4444] hover:text-[#EF4444]"
                    onClick={() => setDeleteTarget(post)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Excluir "${deleteTarget?.title || ""}"?`}
        description="Esta ação remove permanentemente a publicação e seu histórico de versões do banco Neon."
        confirmLabel="Excluir publicação"
        destructive
        loading={Boolean(busyId)}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void confirmDelete()}
      />
    </div>
  );
}
