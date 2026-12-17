"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Copy,
  ExternalLink,
  LayoutGrid,
  Pencil,
  Plus,
  Star,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import type { TacticListItem } from "@/modules/tactics/queries";
import { formatDatePtBr } from "@/lib/utils/format";
import {
  deleteTacticAction,
  duplicateTacticAction,
  setStartingTacticAction,
} from "@/modules/tactics/actions";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/input";
import { EmptyState } from "@/components/shared/empty-state";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";

export function AdminTacticsTable({
  initialTactics,
}: {
  initialTactics: TacticListItem[];
}) {
  const router = useRouter();
  const [list, setList] = React.useState(initialTactics);
  const [deleteTarget, setDeleteTarget] = React.useState<TacticListItem | null>(
    null,
  );
  const [busyId, setBusyId] = React.useState<string | null>(null);

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Link
          href="/admin/taticas/nova"
          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-4 text-xs font-semibold text-[var(--accent-foreground)] hover:opacity-90"
        >
          <Plus className="h-4 w-4" />
          Nova Tática / Prancheta
        </Link>
      </div>

      {list.length === 0 ? (
        <EmptyState
          icon={LayoutGrid}
          title="Nenhuma tática criada ainda"
          description="Crie sua primeira formação e prancheta tática interativa com arraste de jogadores, setas e vínculo com builds."
          action={
            <Link
              href="/admin/taticas/nova"
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-[var(--accent-primary)] px-4 text-sm font-semibold text-[var(--accent-foreground)]"
            >
              <Plus className="h-4 w-4" />
              Criar Primeira Tática
            </Link>
          }
        />
      ) : (
        <div className="divide-y divide-[var(--border-default)] rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)]">
          {list.map((item) => (
            <div
              key={item.tacticId}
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
                  {item.isStartingLineup ? (
                    <Badge className="inline-flex items-center gap-1 border-[var(--accent-primary)]/50 bg-[var(--accent-primary)]/15 text-[var(--accent-primary)] font-semibold">
                      <Star className="h-3 w-3 fill-current" />
                      Formação Titular
                    </Badge>
                  ) : null}
                  {item.formationCode ? (
                    <Badge className="border-[var(--accent-primary)]/40 text-[var(--accent-primary)]">
                      {item.formationCode}
                    </Badge>
                  ) : null}
                  {item.playStyle ? <Badge>{item.playStyle}</Badge> : null}
                  <Badge className="tabular-nums">
                    {item.playerCount} jogador(es)
                  </Badge>
                </div>
                <Link
                  href={`/admin/taticas/${item.postId}`}
                  className="block truncate text-sm font-semibold hover:text-[var(--accent-primary)]"
                >
                  {item.title}
                </Link>
                <p className="text-xs text-[var(--text-secondary)] tabular-nums">
                  Atualizada em {formatDatePtBr(item.updatedAt)}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1">
                <Button
                  type="button"
                  size="sm"
                  variant={item.isStartingLineup ? "primary" : "secondary"}
                  disabled={busyId === item.postId}
                  title={
                    item.isStartingLineup
                      ? "Remover destaque de Formação Titular"
                      : "Definir como Formação Titular"
                  }
                  onClick={async () => {
                    const nextVal = !item.isStartingLineup;
                    setBusyId(item.postId);
                    try {
                      const res = await setStartingTacticAction(
                        item.postId,
                        nextVal,
                      );
                      if (!res.ok) {
                        toast.error(res.error);
                        return;
                      }
                      setList((prev) =>
                        prev.map((t) => ({
                          ...t,
                          isStartingLineup:
                            t.postId === item.postId
                              ? nextVal
                              : nextVal
                                ? false
                                : t.isStartingLineup,
                        })),
                      );
                      toast.success(
                        nextVal
                          ? `"${item.title}" definida como Formação Titular!`
                          : "Destaque de Formação Titular removido.",
                      );
                    } finally {
                      setBusyId(null);
                    }
                  }}
                >
                  <Star
                    className={`h-3.5 w-3.5 ${
                      item.isStartingLineup ? "fill-current" : ""
                    }`}
                  />
                  {item.isStartingLineup ? "Titular" : "Definir Titular"}
                </Button>
                <Link
                  href={`/admin/taticas/${item.postId}`}
                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border-default)] bg-[var(--bg-secondary)] px-2.5 text-xs font-medium hover:text-[var(--accent-primary)]"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Editar
                </Link>
                <Link
                  href={`/taticas/${item.slug}`}
                  target="_blank"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)]"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  disabled={busyId === item.postId}
                  title="Duplicar prancheta"
                  onClick={async () => {
                    setBusyId(item.postId);
                    try {
                      const res = await duplicateTacticAction(item.postId);
                      if (res.ok) {
                        toast.success("Prancheta duplicada como rascunho!");
                        router.push(`/admin/taticas/${res.post.id}`);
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
                  className="text-[#EF4444]"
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
        title={`Excluir tática "${deleteTarget?.title || ""}"?`}
        description="A tática e sua prancheta serão removidas permanentemente."
        confirmLabel="Excluir"
        destructive
        loading={Boolean(busyId)}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          setBusyId(deleteTarget.postId);
          try {
            await deleteTacticAction(deleteTarget.postId);
            setList((prev) =>
              prev.filter((t) => t.postId !== deleteTarget.postId),
            );
            setDeleteTarget(null);
            toast.success("Tática excluída.");
          } finally {
            setBusyId(null);
          }
        }}
      />
    </div>
  );
}
