"use client";

import * as React from "react";
import { Check, FolderKanban, Plus } from "lucide-react";
import { toast } from "sonner";
import type { CollectEntityType } from "@/db/schema";
import {
  saveCollectionAction,
  toggleCollectionItemAction,
} from "@/modules/collections/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface CollectionOption {
  id: string;
  name: string;
  visibility: "public" | "private";
  contains: boolean;
}

interface CollectionPickerButtonProps {
  entityType: CollectEntityType;
  entityId: string;
  initialCollections: CollectionOption[];
  isAuthenticated: boolean;
}

export function CollectionPickerButton({
  entityType,
  entityId,
  initialCollections,
  isAuthenticated,
}: CollectionPickerButtonProps) {
  const [open, setOpen] = React.useState(false);
  const [list, setList] = React.useState<CollectionOption[]>(initialCollections);
  const [newName, setNewName] = React.useState("");
  const [busy, setBusy] = React.useState(false);

  const count = list.filter((c) => c.contains).length;

  async function handleToggle(collectionId: string) {
    setBusy(true);
    try {
      const res = await toggleCollectionItemAction({
        collectionId,
        entityType,
        entityId,
      });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      setList((prev) =>
        prev.map((c) =>
          c.id === collectionId ? { ...c, contains: res.added } : c,
        ),
      );
      toast.success(
        res.added ? "Adicionado à coleção." : "Removido da coleção.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleQuickCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim()) return;
    setBusy(true);
    try {
      const created = await saveCollectionAction({
        name: newName.trim(),
        visibility: "public",
      });
      if (!created.ok) {
        toast.error(created.error);
        return;
      }
      const added = await toggleCollectionItemAction({
        collectionId: created.collection.id,
        entityType,
        entityId,
      });
      setList((prev) => [
        ...prev,
        {
          id: created.collection.id,
          name: created.collection.name,
          visibility: created.collection.visibility,
          contains: added.ok ? added.added : false,
        },
      ]);
      setNewName("");
      toast.success(`Coleção "${created.collection.name}" criada e item salvo!`);
    } finally {
      setBusy(false);
    }
  }

  if (!isAuthenticated) return null;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors cursor-pointer ${
          count > 0
            ? "border-[var(--accent-primary)]/50 bg-[var(--accent-primary)]/15 text-[var(--accent-primary)]"
            : "border-[var(--border-default)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        }`}
      >
        <FolderKanban className="h-3.5 w-3.5" />
        <span>{count > 0 ? `Coleções (${count})` : "Coleções"}</span>
      </button>

      {open ? (
        <div className="absolute right-0 top-10 z-30 w-72 space-y-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-3.5 shadow-xl">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold">Salvar em coleções</span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              Fechar
            </button>
          </div>

          {list.length > 0 ? (
            <div className="max-h-44 space-y-1 overflow-y-auto">
              {list.map((col) => (
                <button
                  key={col.id}
                  type="button"
                  disabled={busy}
                  onClick={() => void handleToggle(col.id)}
                  className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs hover:bg-[var(--bg-secondary)] cursor-pointer"
                >
                  <span className="truncate">{col.name}</span>
                  <span
                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                      col.contains
                        ? "border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-foreground)]"
                        : "border-[var(--border-default)]"
                    }`}
                  >
                    {col.contains ? <Check className="h-3 w-3" /> : null}
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <p className="text-xs text-[var(--text-secondary)]">
              Nenhuma coleção ainda. Crie uma abaixo:
            </p>
          )}

          <form
            onSubmit={handleQuickCreate}
            className="flex items-center gap-1.5 border-t border-[var(--border-default)] pt-2.5"
          >
            <Input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Nova coleção..."
              className="h-8 text-xs"
            />
            <Button
              type="submit"
              size="icon"
              disabled={busy || !newName.trim()}
              className="h-8 w-8 shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
            </Button>
          </form>
        </div>
      ) : null}
    </div>
  );
}
