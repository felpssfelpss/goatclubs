"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { GitCompare, History, RotateCcw, X } from "lucide-react";
import { toast } from "sonner";
import type { postVersions as postVersionsTable } from "@/db/schema";
import { formatDatePtBr } from "@/lib/utils/format";
import { computeVersionDiff } from "@/modules/posts/versions";
import { restorePostVersionAction } from "@/modules/posts/version-actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/input";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";

type VersionRow = typeof postVersionsTable.$inferSelect;

interface VersionHistoryPanelProps {
  postId: string;
  currentTitle: string;
  currentSummary: string | null;
  currentContentJson: Record<string, unknown>;
  versions: VersionRow[];
}

export function VersionHistoryPanel({
  postId,
  currentTitle,
  currentSummary,
  currentContentJson,
  versions,
}: VersionHistoryPanelProps) {
  const router = useRouter();
  const [compareVersion, setCompareVersion] = React.useState<VersionRow | null>(
    null,
  );
  const [restoreTarget, setRestoreTarget] = React.useState<VersionRow | null>(
    null,
  );
  const [restoring, setRestoring] = React.useState(false);

  if (versions.length === 0) return null;

  const diffs = compareVersion
    ? computeVersionDiff(
        {
          versionLabel: compareVersion.versionLabel,
          title: compareVersion.title,
          summary: compareVersion.summary,
          contentJson: compareVersion.contentJson,
          buildSnapshotJson: compareVersion.buildSnapshotJson,
        },
        {
          versionLabel: "Atual",
          title: currentTitle,
          summary: currentSummary,
          contentJson: currentContentJson,
        },
      )
    : [];

  return (
    <>
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-sm">
            <History className="h-4 w-4 text-[var(--accent-primary)]" />
            Histórico de Versões ({versions.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-xs">
          {versions.slice(0, 8).map((ver) => (
            <div
              key={ver.id}
              className="space-y-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-secondary)] p-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <Badge>{ver.versionLabel}</Badge>
                <span className="text-[11px] text-[var(--text-secondary)] tabular-nums">
                  {formatDatePtBr(ver.createdAt)}
                </span>
              </div>
              {ver.changeNotes ? (
                <p className="text-[var(--text-secondary)]">{ver.changeNotes}</p>
              ) : null}
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setCompareVersion(ver)}
                  className="inline-flex items-center gap-1 font-medium text-[var(--accent-primary)] hover:underline cursor-pointer"
                >
                  <GitCompare className="h-3 w-3" />
                  Comparar (Diff)
                </button>
                <button
                  type="button"
                  onClick={() => setRestoreTarget(ver)}
                  className="inline-flex items-center gap-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:underline cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" />
                  Restaurar
                </button>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Modal de Diff */}
      {compareVersion ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="flex max-h-[88vh] w-full max-w-3xl flex-col rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[var(--border-default)] px-5 py-3.5">
              <div>
                <h3 className="text-sm font-semibold">
                  Comparação: {compareVersion.versionLabel} → Versão Atual
                </h3>
                <p className="text-xs text-[var(--text-secondary)]">
                  Salva em {formatDatePtBr(compareVersion.createdAt)}
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setCompareVersion(null)}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto p-5 text-xs">
              {diffs.map((d) => (
                <div
                  key={d.field}
                  className="space-y-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-secondary)] p-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">{d.field}</span>
                    <Badge
                      className={
                        d.changed
                          ? "border-[#F59E0B]/40 bg-[#F59E0B]/15 text-[#F59E0B]"
                          : ""
                      }
                    >
                      {d.changed ? "Alterado" : "Igual"}
                    </Badge>
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <div className="rounded bg-[#EF4444]/10 p-2 text-[var(--text-secondary)]">
                      <p className="mb-1 text-[10px] font-semibold uppercase text-[#EF4444]">
                        {compareVersion.versionLabel}
                      </p>
                      <p className="whitespace-pre-wrap break-words">{d.before}</p>
                    </div>
                    <div className="rounded bg-[#22C55E]/10 p-2 text-[var(--text-primary)]">
                      <p className="mb-1 text-[10px] font-semibold uppercase text-[#22C55E]">
                        Atual
                      </p>
                      <p className="whitespace-pre-wrap break-words">{d.after}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-2 border-t border-[var(--border-default)] px-5 py-3">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setCompareVersion(null)}
              >
                Fechar
              </Button>
              <Button
                type="button"
                onClick={() => {
                  const target = compareVersion;
                  setCompareVersion(null);
                  setRestoreTarget(target);
                }}
              >
                <RotateCcw className="h-4 w-4" />
                Restaurar {compareVersion.versionLabel}
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      <ConfirmDialog
        open={Boolean(restoreTarget)}
        title={`Restaurar versão ${restoreTarget?.versionLabel || ""}?`}
        description="Um backup automático da versão atual será salvo no histórico antes da restauração, garantindo que nenhum trabalho seja perdido."
        confirmLabel="Restaurar versão"
        loading={restoring}
        onCancel={() => setRestoreTarget(null)}
        onConfirm={async () => {
          if (!restoreTarget) return;
          setRestoring(true);
          try {
            const res = await restorePostVersionAction({
              postId,
              versionId: restoreTarget.id,
            });
            if (!res.ok) {
              toast.error(res.error);
              return;
            }
            toast.success(
              `Versão ${restoreTarget.versionLabel} restaurada com backup automático!`,
            );
            setRestoreTarget(null);
            router.refresh();
            window.location.reload();
          } finally {
            setRestoring(false);
          }
        }}
      />
    </>
  );
}
