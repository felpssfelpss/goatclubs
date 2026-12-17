"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Copy,
  ExternalLink,
  Pencil,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import type { BuildListItem } from "@/modules/builds/queries";
import { formatDatePtBr } from "@/lib/utils/format";
import { deleteBuildAction, duplicateBuildAction } from "@/modules/builds/actions";
import { Button } from "@/components/ui/button";
import { Badge, Input } from "@/components/ui/input";
import { EmptyState } from "@/components/shared/empty-state";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";

export function AdminBuildsTable({
  initialBuilds,
}: {
  initialBuilds: BuildListItem[];
}) {
  const router = useRouter();
  const [items, setItems] = React.useState(initialBuilds);
  const [search, setSearch] = React.useState("");
  const [deleteTarget, setDeleteTarget] = React.useState<BuildListItem | null>(
    null,
  );
  const [busyId, setBusyId] = React.useState<string | null>(null);

  const filtered = items.filter((b) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return [
      b.title,
      b.primaryPosition || "",
      b.archetype || "",
      b.mode || "",
      b.buildStatus?.name || "",
    ]
      .join(" ")
      .toLowerCase()
      .includes(q);
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filtrar builds por nome, posição, arquétipo..."
            className="h-9 pl-9"
          />
        </div>

        <Link
          href="/admin/builds/nova"
          className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-4 text-xs font-semibold text-[var(--accent-foreground)] hover:opacity-90"
        >
          <Plus className="h-4 w-4" />
          Nova Build
        </Link>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={SlidersHorizontal}
          title="Nenhuma build cadastrada ainda"
          description="Crie sua primeira build — basta título, descrição e prints; todos os campos técnicos e atributos são opcionais."
          action={
            <Link
              href="/admin/builds/nova"
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-[var(--accent-primary)] px-4 text-sm font-semibold text-[var(--accent-foreground)]"
            >
              <Plus className="h-4 w-4" />
              Criar Primeira Build
            </Link>
          }
        />
      ) : (
        <div className="divide-y divide-[var(--border-default)] rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)]">
          {filtered.map((item) => (
            <div
              key={item.buildId}
              className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge
                    className={
                      item.status === "published"
                        ? "border-[#22C55E]/40 bg-[#22C55E]/15 text-[#22C55E]"
                        : "border-[#F59E0B]/40 bg-[#F59E0B]/15 text-[#F59E0B]"
                    }
                  >
                    {item.status === "published" ? "Publicada" : "Rascunho"}
                  </Badge>
                  {item.buildStatus ? (
                    <Badge>
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: item.buildStatus.color }}
                      />
                      {item.buildStatus.name}
                    </Badge>
                  ) : null}
                  {item.primaryPosition ? <Badge>{item.primaryPosition}</Badge> : null}
                  {item.archetype ? <Badge>{item.archetype}</Badge> : null}
                  {item.mode ? <Badge>{item.mode}</Badge> : null}
                </div>
                <Link
                  href={`/admin/builds/${item.postId}`}
                  className="block truncate text-sm font-semibold hover:text-[var(--accent-primary)]"
                >
                  {item.title}
                </Link>
                <p className="text-xs text-[var(--text-secondary)] tabular-nums">
                  Atualizada em {formatDatePtBr(item.updatedAt)}
                </p>
              </div>

              <div className="flex items-center gap-1">
                <Link
                  href={`/admin/builds/${item.postId}`}
                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border-default)] bg-[var(--bg-secondary)] px-2.5 text-xs font-medium hover:text-[var(--accent-primary)]"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Editar
                </Link>
                <Link
                  href={`/builds/${item.slug}`}
                  target="_blank"
                  title="Ver página da build"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)]"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  disabled={busyId === item.postId}
                  title="Duplicar build"
                  onClick={async () => {
                    setBusyId(item.postId);
                    try {
                      const res = await duplicateBuildAction(item.postId);
                      if (res.ok) {
                        toast.success("Build duplicada como rascunho.");
                        router.push(`/admin/builds/${res.post.id}`);
                      } else {
                        toast.error(res.error);
                      }
                    } finally {
                      setBusyId(null);
                    }
                  }}
                >
                  <Copy className="h-3.5 w-3.5" />
                </Button>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  disabled={busyId === item.postId}
                  title="Excluir build"
                  className="text-[#EF4444] hover:text-[#EF4444]"
                  onClick={() => setDeleteTarget(item)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Excluir build "${deleteTarget?.title || ""}"?`}
        description="Todos os atributos, vínculos e histórico desta build serão removidos permanentemente."
        confirmLabel="Excluir build"
        destructive
        loading={Boolean(busyId)}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          setBusyId(deleteTarget.postId);
          try {
            await deleteBuildAction(deleteTarget.postId);
            setItems((prev) =>
              prev.filter((b) => b.postId !== deleteTarget.postId),
            );
            setDeleteTarget(null);
            toast.success("Build excluída.");
          } finally {
            setBusyId(null);
          }
        }}
      />
    </div>
  );
}
