"use client";

import * as React from "react";
import Link from "next/link";
import { FolderKanban, Lock, Pencil, Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import type { CollectEntityType } from "@/db/schema";
import {
  deleteCollectionAction,
  saveCollectionAction,
  toggleCollectionItemAction,
} from "@/modules/collections/actions";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge, Input, Textarea } from "@/components/ui/input";
import { EmptyState } from "@/components/shared/empty-state";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";

interface CollectionItemView {
  itemId: string;
  entityType: CollectEntityType;
  entityId: string;
  title: string;
  subtitle: string | null;
  href: string;
  badge: string;
}

interface CollectionView {
  id: string;
  name: string;
  description: string | null;
  visibility: "public" | "private";
  items: CollectionItemView[];
}

export function CollectionsClient({
  initialCollections,
  canManage,
}: {
  initialCollections: CollectionView[];
  canManage: boolean;
}) {
  const [list, setList] = React.useState<CollectionView[]>(initialCollections);
  const [editId, setEditId] = React.useState<string | undefined>();
  const [name, setName] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [visibility, setVisibility] = React.useState<"public" | "private">(
    "public",
  );
  const [saving, setSaving] = React.useState(false);
  const [deleteTarget, setDeleteTarget] = React.useState<CollectionView | null>(
    null,
  );

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await saveCollectionAction({
        id: editId,
        name,
        description: description || null,
        visibility,
      });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }

      if (editId) {
        setList((prev) =>
          prev.map((c) =>
            c.id === res.collection.id
              ? {
                  ...c,
                  name: res.collection.name,
                  description: res.collection.description,
                  visibility: res.collection.visibility,
                }
              : c,
          ),
        );
        toast.success("Coleção atualizada.");
      } else {
        setList((prev) => [
          {
            id: res.collection.id,
            name: res.collection.name,
            description: res.collection.description,
            visibility: res.collection.visibility,
            items: [],
          },
          ...prev,
        ]);
        toast.success("Coleção criada!");
      }

      setEditId(undefined);
      setName("");
      setDescription("");
      setVisibility("public");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      {canManage ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              {editId ? "Editar Coleção" : "Nova Coleção Personalizada"}
            </CardTitle>
            <CardDescription>
              Organize conteúdos em coleções (ex.: Melhores builds de atacante, Builds para testar, Táticas 11v11). Um mesmo item pode participar de várias coleções.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSave} className="grid gap-3 sm:grid-cols-3">
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nome da coleção *"
                required
              />
              <select
                value={visibility}
                onChange={(e) =>
                  setVisibility(e.target.value === "private" ? "private" : "public")
                }
                className="h-10 rounded-lg border border-[var(--border-default)] bg-[var(--bg-secondary)] px-3 text-sm"
              >
                <option value="public">Pública (visível no site)</option>
                <option value="private">Privada (somente você)</option>
              </select>
              <div className="flex gap-2">
                <Button type="submit" className="flex-1" disabled={saving}>
                  <Plus className="h-4 w-4" />
                  {editId ? "Salvar" : "Criar Coleção"}
                </Button>
                {editId ? (
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => {
                      setEditId(undefined);
                      setName("");
                      setDescription("");
                    }}
                  >
                    Cancelar
                  </Button>
                ) : null}
              </div>
              <Textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Descrição opcional da coleção..."
                className="min-h-14 sm:col-span-3"
              />
            </form>
          </CardContent>
        </Card>
      ) : null}

      {list.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="Nenhuma coleção disponível"
          description={
            canManage
              ? "Crie sua primeira coleção acima e adicione publicações ou builds pelo botão Coleções."
              : "Nenhuma coleção pública foi publicada ainda."
          }
        />
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          {list.map((col) => (
            <Card key={col.id} className="flex flex-col">
              <CardHeader>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <CardTitle>{col.name}</CardTitle>
                      {col.visibility === "private" ? (
                        <Badge className="text-[#F59E0B]">
                          <Lock className="h-3 w-3" /> Privada
                        </Badge>
                      ) : null}
                    </div>
                    {col.description ? (
                      <CardDescription className="mt-1">
                        {col.description}
                      </CardDescription>
                    ) : null}
                  </div>
                  {canManage ? (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setEditId(col.id);
                          setName(col.name);
                          setDescription(col.description || "");
                          setVisibility(col.visibility);
                        }}
                        className="rounded-md p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)] cursor-pointer"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(col)}
                        className="rounded-md p-1.5 text-[#EF4444] hover:bg-[#EF4444]/10 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ) : null}
                </div>
              </CardHeader>

              <CardContent className="flex-1 space-y-2">
                {col.items.length === 0 ? (
                  <p className="text-xs text-[var(--text-secondary)]">
                    Nenhum item adicionado nesta coleção ainda.
                  </p>
                ) : (
                  col.items.map((item) => (
                    <div
                      key={item.itemId}
                      className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border-default)] bg-[var(--bg-secondary)] px-3 py-2 text-xs"
                    >
                      <Link
                        href={item.href}
                        className="min-w-0 flex-1 hover:text-[var(--accent-primary)]"
                      >
                        <span className="mr-2 font-semibold">{item.title}</span>
                        <Badge>{item.badge}</Badge>
                      </Link>
                      {canManage ? (
                        <button
                          type="button"
                          title="Remover desta coleção"
                          onClick={async () => {
                            await toggleCollectionItemAction({
                              collectionId: col.id,
                              entityType: item.entityType,
                              entityId: item.entityId,
                            });
                            setList((prev) =>
                              prev.map((c) =>
                                c.id === col.id
                                  ? {
                                      ...c,
                                      items: c.items.filter(
                                        (i) => i.itemId !== item.itemId,
                                      ),
                                    }
                                  : c,
                              ),
                            );
                            toast.success("Item removido da coleção.");
                          }}
                          className="rounded p-1 text-[var(--text-secondary)] hover:text-[#EF4444] cursor-pointer"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      ) : null}
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Excluir coleção "${deleteTarget?.name || ""}"?`}
        description="A coleção será removida, mas as publicações e builds continuam intactas."
        confirmLabel="Excluir coleção"
        destructive
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          await deleteCollectionAction(deleteTarget.id);
          setList((prev) => prev.filter((c) => c.id !== deleteTarget.id));
          setDeleteTarget(null);
          toast.success("Coleção excluída.");
        }}
      />
    </div>
  );
}
