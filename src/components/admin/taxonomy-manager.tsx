"use client";

import * as React from "react";
import {
  DndContext,
  PointerSensor,
  KeyboardSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  Eye,
  EyeOff,
  GripVertical,
  Pencil,
  Plus,
  Search,
  Star,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import type {
  buildStatuses as buildStatusesTable,
  categories as categoriesTable,
  gameVersions as gameVersionsTable,
  tags as tagsTable,
} from "@/db/schema";
import {
  deleteBuildStatusAction,
  deleteCategoryAction,
  deleteGameVersionAction,
  deleteTagAction,
  reorderBuildStatusesAction,
  reorderCategoriesAction,
  saveBuildStatusAction,
  saveCategoryAction,
  saveGameVersionAction,
  saveTagAction,
} from "@/modules/taxonomy/actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge, Input, Textarea } from "@/components/ui/input";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";

type CategoryRow = typeof categoriesTable.$inferSelect & { postCount: number };
type TagRow = typeof tagsTable.$inferSelect & { postCount: number };
type GameVersionRow = typeof gameVersionsTable.$inferSelect;
type BuildStatusRow = typeof buildStatusesTable.$inferSelect;

interface TaxonomyManagerProps {
  initialCategories: CategoryRow[];
  initialTags: TagRow[];
  initialGameVersions: GameVersionRow[];
  initialBuildStatuses: BuildStatusRow[];
}

function SortableRow({
  id,
  children,
}: {
  id: string;
  children: React.ReactNode;
}) {
  const { attributes, listeners, setNodeRef, transform, transition } =
    useSortable({ id });

  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
      }}
      className="flex items-center justify-between gap-3 rounded-lg border border-[var(--border-default)] bg-[var(--bg-secondary)] px-3 py-2.5"
    >
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <button
          type="button"
          {...attributes}
          {...listeners}
          aria-label="Arrastar para reordenar"
          className="cursor-grab text-[var(--text-secondary)] hover:text-[var(--text-primary)] active:cursor-grabbing"
        >
          <GripVertical className="h-4 w-4" />
        </button>
        {children}
      </div>
    </div>
  );
}

export function TaxonomyManager({
  initialCategories,
  initialTags,
  initialGameVersions,
  initialBuildStatuses,
}: TaxonomyManagerProps) {
  const [tab, setTab] = React.useState<
    "categories" | "tags" | "versions" | "statuses"
  >("categories");

  const [categoriesList, setCategoriesList] =
    React.useState<CategoryRow[]>(initialCategories);
  const [tagsList, setTagsList] = React.useState<TagRow[]>(initialTags);
  const [versionsList, setVersionsList] =
    React.useState<GameVersionRow[]>(initialGameVersions);
  const [statusesList, setStatusesList] =
    React.useState<BuildStatusRow[]>(initialBuildStatuses);

  const [saving, setSaving] = React.useState(false);
  const [confirmState, setConfirmState] = React.useState<{
    title: string;
    description: string;
    onConfirm: () => Promise<void>;
  } | null>(null);

  // Forms state
  const [catId, setCatId] = React.useState<string | undefined>();
  const [catName, setCatName] = React.useState("");
  const [catDesc, setCatDesc] = React.useState("");
  const [catColor, setCatColor] = React.useState("#C4F82A");
  const [catVisible, setCatVisible] = React.useState(true);

  const [tagId, setTagId] = React.useState<string | undefined>();
  const [tagName, setTagName] = React.useState("");
  const [tagColor, setTagColor] = React.useState("#2A3038");
  const [tagSearch, setTagSearch] = React.useState("");

  const [verId, setVerId] = React.useState<string | undefined>();
  const [verName, setVerName] = React.useState("");
  const [verCode, setVerCode] = React.useState("");
  const [verDate, setVerDate] = React.useState("");
  const [verNotes, setVerNotes] = React.useState("");
  const [verCurrent, setVerCurrent] = React.useState(false);

  const [stId, setStId] = React.useState<string | undefined>();
  const [stName, setStName] = React.useState("");
  const [stColor, setStColor] = React.useState("#C4F82A");
  const [stDefault, setStDefault] = React.useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  // Category submit
  async function handleSaveCategory(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await saveCategoryAction({
        id: catId,
        name: catName,
        description: catDesc || null,
        color: catColor,
        isVisible: catVisible,
      });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      if (catId) {
        setCategoriesList((prev) =>
          prev.map((c) =>
            c.id === res.category.id ? { ...res.category, postCount: c.postCount } : c,
          ),
        );
        toast.success("Categoria atualizada.");
      } else {
        setCategoriesList((prev) => [...prev, { ...res.category, postCount: 0 }]);
        toast.success("Categoria criada.");
      }
      setCatId(undefined);
      setCatName("");
      setCatDesc("");
      setCatColor("#C4F82A");
      setCatVisible(true);
    } finally {
      setSaving(false);
    }
  }

  async function handleCategoryDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = categoriesList.findIndex((i) => i.id === active.id);
    const newIndex = categoriesList.findIndex((i) => i.id === over.id);
    if (oldIndex < 0 || newIndex < 0) return;

    const reordered = arrayMove(categoriesList, oldIndex, newIndex);
    setCategoriesList(reordered);
    const res = await reorderCategoriesAction(reordered.map((c) => c.id));
    if (res.ok) {
      toast.success("Ordem das categorias salva.");
    } else {
      toast.error(res.error);
    }
  }

  // Tag submit
  async function handleSaveTag(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await saveTagAction({
        id: tagId,
        name: tagName,
        color: tagColor,
      });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      if (tagId) {
        setTagsList((prev) =>
          prev.map((t) =>
            t.id === res.tag.id ? { ...res.tag, postCount: t.postCount } : t,
          ),
        );
        toast.success("Tag atualizada.");
      } else {
        setTagsList((prev) =>
          [...prev, { ...res.tag, postCount: 0 }].sort((a, b) =>
            a.name.localeCompare(b.name),
          ),
        );
        toast.success("Tag criada.");
      }
      setTagId(undefined);
      setTagName("");
      setTagColor("#2A3038");
    } finally {
      setSaving(false);
    }
  }

  // Game version submit
  async function handleSaveVersion(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await saveGameVersionAction({
        id: verId,
        name: verName,
        code: verCode,
        releaseDate: verDate || null,
        notes: verNotes || null,
        isCurrent: verCurrent,
      });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      setVersionsList((prev) => {
        const cleaned = verCurrent
          ? prev.map((v) => ({ ...v, isCurrent: false }))
          : prev;
        if (verId) {
          return cleaned.map((v) => (v.id === res.version.id ? res.version : v));
        }
        return [res.version, ...cleaned];
      });
      toast.success(verId ? "Patch atualizado." : "Patch cadastrado.");
      setVerId(undefined);
      setVerName("");
      setVerCode("");
      setVerDate("");
      setVerNotes("");
      setVerCurrent(false);
    } finally {
      setSaving(false);
    }
  }

  // Build status submit
  async function handleSaveStatus(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await saveBuildStatusAction({
        id: stId,
        name: stName,
        color: stColor,
        isDefault: stDefault,
      });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      setStatusesList((prev) => {
        const cleaned = stDefault
          ? prev.map((s) => ({ ...s, isDefault: false }))
          : prev;
        if (stId) {
          return cleaned.map((s) => (s.id === res.status.id ? res.status : s));
        }
        return [...cleaned, res.status];
      });
      toast.success(stId ? "Status atualizado." : "Status de build criado.");
      setStId(undefined);
      setStName("");
      setStColor("#C4F82A");
      setStDefault(false);
    } finally {
      setSaving(false);
    }
  }

  async function handleStatusDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = statusesList.findIndex((i) => i.id === active.id);
    const newIndex = statusesList.findIndex((i) => i.id === over.id);
    if (oldIndex < 0 || newIndex < 0) return;

    const reordered = arrayMove(statusesList, oldIndex, newIndex);
    setStatusesList(reordered);
    const res = await reorderBuildStatusesAction(reordered.map((s) => s.id));
    if (res.ok) {
      toast.success("Ordem dos status salva.");
    } else {
      toast.error(res.error);
    }
  }

  const filteredTags = tagsList.filter((t) =>
    t.name.toLowerCase().includes(tagSearch.trim().toLowerCase()),
  );

  return (
    <div className="space-y-6">
      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[var(--border-default)] pb-3">
        {[
          { key: "categories", label: `Categorias (${categoriesList.length})` },
          { key: "tags", label: `Tags (${tagsList.length})` },
          { key: "versions", label: `Versões / Patches (${versionsList.length})` },
          { key: "statuses", label: `Status de Build (${statusesList.length})` },
        ].map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() =>
              setTab(
                item.key as "categories" | "tags" | "versions" | "statuses",
              )
            }
            className={`rounded-lg px-3.5 py-2 text-sm font-medium transition-colors cursor-pointer ${
              tab === item.key
                ? "bg-[var(--accent-primary)] text-[var(--accent-foreground)] font-semibold"
                : "border border-[var(--border-default)] bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* ABA CATEGORIAS */}
      {tab === "categories" ? (
        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="h-fit">
            <CardHeader>
              <CardTitle>
                {catId ? "Editar Categoria" : "Nova Categoria"}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSaveCategory} className="space-y-3">
                <div className="space-y-1">
                  <label className="text-xs text-[var(--text-secondary)]">
                    Nome
                  </label>
                  <Input
                    value={catName}
                    onChange={(e) => setCatName(e.target.value)}
                    placeholder="Ex.: Builds, Maestrias, Táticas"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-[var(--text-secondary)]">
                    Descrição (opcional)
                  </label>
                  <Textarea
                    value={catDesc}
                    onChange={(e) => setCatDesc(e.target.value)}
                    className="min-h-16"
                  />
                </div>
                <div className="flex items-center gap-3">
                  <div className="space-y-1">
                    <label className="text-xs text-[var(--text-secondary)]">
                      Cor
                    </label>
                    <input
                      type="color"
                      value={catColor}
                      onChange={(e) => setCatColor(e.target.value)}
                      className="block h-10 w-16 rounded-lg border border-[var(--border-default)] bg-[var(--bg-secondary)] p-1 cursor-pointer"
                    />
                  </div>
                  <label className="mt-5 inline-flex items-center gap-2 text-xs text-[var(--text-secondary)] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={catVisible}
                      onChange={(e) => setCatVisible(e.target.checked)}
                      className="accent-[var(--accent-primary)]"
                    />
                    Visível no site
                  </label>
                </div>

                <div className="flex gap-2 pt-2">
                  <Button type="submit" className="flex-1" disabled={saving}>
                    <Plus className="h-4 w-4" />
                    {catId ? "Salvar" : "Adicionar"}
                  </Button>
                  {catId ? (
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => {
                        setCatId(undefined);
                        setCatName("");
                        setCatDesc("");
                        setCatColor("#C4F82A");
                        setCatVisible(true);
                      }}
                    >
                      Cancelar
                    </Button>
                  ) : null}
                </div>
              </form>
            </CardContent>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>
                Ordem das Categorias (arraste para reorganizar)
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragEnd={(e) => void handleCategoryDragEnd(e)}
              >
                <SortableContext
                  items={categoriesList.map((c) => c.id)}
                  strategy={verticalListSortingStrategy}
                >
                  {categoriesList.map((cat) => (
                    <SortableRow key={cat.id} id={cat.id}>
                      <span
                        className="h-3 w-3 shrink-0 rounded-full"
                        style={{ backgroundColor: cat.color || "#C4F82A" }}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">
                          {cat.name}
                        </p>
                        <p className="text-xs text-[var(--text-secondary)]">
                          /{cat.slug} · {cat.postCount} publicação(ões)
                        </p>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          title={cat.isVisible ? "Ocultar" : "Exibir"}
                          onClick={async () => {
                            const res = await saveCategoryAction({
                              id: cat.id,
                              name: cat.name,
                              description: cat.description,
                              color: cat.color || "#C4F82A",
                              isVisible: !cat.isVisible,
                            });
                            if (res.ok) {
                              setCategoriesList((prev) =>
                                prev.map((c) =>
                                  c.id === cat.id
                                    ? { ...res.category, postCount: c.postCount }
                                    : c,
                                ),
                              );
                            }
                          }}
                          className="rounded-md p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-card)] cursor-pointer"
                        >
                          {cat.isVisible ? (
                            <Eye className="h-4 w-4 text-[#22C55E]" />
                          ) : (
                            <EyeOff className="h-4 w-4" />
                          )}
                        </button>
                        <button
                          type="button"
                          title="Editar"
                          onClick={() => {
                            setCatId(cat.id);
                            setCatName(cat.name);
                            setCatDesc(cat.description || "");
                            setCatColor(cat.color || "#C4F82A");
                            setCatVisible(cat.isVisible);
                          }}
                          className="rounded-md p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)] cursor-pointer"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          title="Excluir"
                          onClick={() =>
                            setConfirmState({
                              title: `Excluir categoria "${cat.name}"?`,
                              description:
                                "Publicações vinculadas continuarão existindo, apenas sem esta categoria.",
                              onConfirm: async () => {
                                await deleteCategoryAction(cat.id);
                                setCategoriesList((prev) =>
                                  prev.filter((c) => c.id !== cat.id),
                                );
                                toast.success("Categoria excluída.");
                              },
                            })
                          }
                          className="rounded-md p-1.5 text-[#EF4444] hover:bg-[#EF4444]/10 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </SortableRow>
                  ))}
                </SortableContext>
              </DndContext>
            </CardContent>
          </Card>
        </div>
      ) : null}

      {/* ABA TAGS */}
      {tab === "tags" ? (
        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="h-fit">
            <CardHeader>
              <CardTitle>{tagId ? "Editar Tag" : "Nova Tag"}</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSaveTag} className="space-y-3">
                <div className="space-y-1">
                  <label className="text-xs text-[var(--text-secondary)]">
                    Nome
                  </label>
                  <Input
                    value={tagName}
                    onChange={(e) => setTagName(e.target.value)}
                    placeholder="Ex.: ATA, 11v11, Meta"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-[var(--text-secondary)]">
                    Cor
                  </label>
                  <input
                    type="color"
                    value={tagColor}
                    onChange={(e) => setTagColor(e.target.value)}
                    className="block h-10 w-16 rounded-lg border border-[var(--border-default)] bg-[var(--bg-secondary)] p-1 cursor-pointer"
                  />
                </div>
                <div className="flex gap-2 pt-2">
                  <Button type="submit" className="flex-1" disabled={saving}>
                    <Plus className="h-4 w-4" />
                    {tagId ? "Salvar" : "Adicionar"}
                  </Button>
                  {tagId ? (
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => {
                        setTagId(undefined);
                        setTagName("");
                        setTagColor("#2A3038");
                      }}
                    >
                      Cancelar
                    </Button>
                  ) : null}
                </div>
              </form>
            </CardContent>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <CardTitle>Tags Cadastradas</CardTitle>
              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
                <Input
                  value={tagSearch}
                  onChange={(e) => setTagSearch(e.target.value)}
                  placeholder="Filtrar tags..."
                  className="h-9 pl-9"
                />
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {filteredTags.map((tag) => (
                  <div
                    key={tag.id}
                    className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-default)] bg-[var(--bg-secondary)] px-3 py-1.5 text-xs"
                  >
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: tag.color || "#2A3038" }}
                    />
                    <span className="font-medium">{tag.name}</span>
                    <span className="text-[var(--text-secondary)] tabular-nums">
                      ({tag.postCount})
                    </span>
                    <button
                      type="button"
                      title="Editar"
                      onClick={() => {
                        setTagId(tag.id);
                        setTagName(tag.name);
                        setTagColor(tag.color || "#2A3038");
                      }}
                      className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      <Pencil className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      title="Excluir"
                      onClick={() =>
                        setConfirmState({
                          title: `Excluir tag "${tag.name}"?`,
                          description:
                            "A tag será removida de todas as publicações que a utilizam.",
                          onConfirm: async () => {
                            await deleteTagAction(tag.id);
                            setTagsList((prev) =>
                              prev.filter((t) => t.id !== tag.id),
                            );
                            toast.success("Tag excluída.");
                          },
                        })
                      }
                      className="text-[#EF4444] hover:opacity-80 cursor-pointer"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      ) : null}

      {/* ABA VERSÕES / PATCHES DO JOGO */}
      {tab === "versions" ? (
        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="h-fit">
            <CardHeader>
              <CardTitle>
                {verId ? "Editar Patch / Versão" : "Novo Patch / Versão"}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSaveVersion} className="space-y-3">
                <div className="space-y-1">
                  <label className="text-xs text-[var(--text-secondary)]">
                    Nome
                  </label>
                  <Input
                    value={verName}
                    onChange={(e) => setVerName(e.target.value)}
                    placeholder="Ex.: Title Update 1"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-[var(--text-secondary)]">
                    Código
                  </label>
                  <Input
                    value={verCode}
                    onChange={(e) => setVerCode(e.target.value)}
                    placeholder="Ex.: TU-1.0"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-[var(--text-secondary)]">
                    Data de lançamento (opcional)
                  </label>
                  <Input
                    type="date"
                    value={verDate}
                    onChange={(e) => setVerDate(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-[var(--text-secondary)]">
                    Observações (opcional)
                  </label>
                  <Textarea
                    value={verNotes}
                    onChange={(e) => setVerNotes(e.target.value)}
                    className="min-h-16"
                  />
                </div>
                <label className="inline-flex items-center gap-2 text-xs text-[var(--text-secondary)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={verCurrent}
                    onChange={(e) => setVerCurrent(e.target.checked)}
                    className="accent-[var(--accent-primary)]"
                  />
                  Marcar como patch atual do jogo
                </label>
                <div className="flex gap-2 pt-2">
                  <Button type="submit" className="flex-1" disabled={saving}>
                    <Plus className="h-4 w-4" />
                    {verId ? "Salvar" : "Adicionar"}
                  </Button>
                  {verId ? (
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => {
                        setVerId(undefined);
                        setVerName("");
                        setVerCode("");
                        setVerDate("");
                        setVerNotes("");
                        setVerCurrent(false);
                      }}
                    >
                      Cancelar
                    </Button>
                  ) : null}
                </div>
              </form>
            </CardContent>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Versões / Patches Cadastrados</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {versionsList.length === 0 ? (
                <p className="text-sm text-[var(--text-secondary)]">
                  Nenhum patch cadastrado ainda. Cadastre as versões do EA Sports FC 27 conforme forem lançadas.
                </p>
              ) : (
                versionsList.map((v) => (
                  <div
                    key={v.id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-[var(--border-default)] bg-[var(--bg-secondary)] px-3.5 py-2.5"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="truncate text-sm font-medium">{v.name}</p>
                        <Badge>{v.code}</Badge>
                        {v.isCurrent ? (
                          <Badge className="border-[var(--accent-primary)]/40 bg-[var(--accent-primary)]/15 text-[var(--accent-primary)]">
                            <Star className="h-3 w-3" /> Atual
                          </Badge>
                        ) : null}
                      </div>
                      {v.notes ? (
                        <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                          {v.notes}
                        </p>
                      ) : null}
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setVerId(v.id);
                          setVerName(v.name);
                          setVerCode(v.code);
                          setVerDate(v.releaseDate || "");
                          setVerNotes(v.notes || "");
                          setVerCurrent(v.isCurrent);
                        }}
                        className="rounded-md p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-card)] cursor-pointer"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmState({
                            title: `Excluir patch "${v.name}"?`,
                            description:
                              "Publicações e builds vinculadas serão mantidas sem esta versão.",
                            onConfirm: async () => {
                              await deleteGameVersionAction(v.id);
                              setVersionsList((prev) =>
                                prev.filter((item) => item.id !== v.id),
                              );
                              toast.success("Patch removido.");
                            },
                          })
                        }
                        className="rounded-md p-1.5 text-[#EF4444] hover:bg-[#EF4444]/10 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      ) : null}

      {/* ABA STATUS DE BUILD */}
      {tab === "statuses" ? (
        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="h-fit">
            <CardHeader>
              <CardTitle>
                {stId ? "Editar Status de Build" : "Novo Status de Build"}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSaveStatus} className="space-y-3">
                <div className="space-y-1">
                  <label className="text-xs text-[var(--text-secondary)]">
                    Nome
                  </label>
                  <Input
                    value={stName}
                    onChange={(e) => setStName(e.target.value)}
                    placeholder="Ex.: Meta 11v11, Aprovada"
                    required
                  />
                </div>
                <div className="flex items-center gap-3">
                  <div className="space-y-1">
                    <label className="text-xs text-[var(--text-secondary)]">
                      Cor
                    </label>
                    <input
                      type="color"
                      value={stColor}
                      onChange={(e) => setStColor(e.target.value)}
                      className="block h-10 w-16 rounded-lg border border-[var(--border-default)] bg-[var(--bg-secondary)] p-1 cursor-pointer"
                    />
                  </div>
                  <label className="mt-5 inline-flex items-center gap-2 text-xs text-[var(--text-secondary)] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={stDefault}
                      onChange={(e) => setStDefault(e.target.checked)}
                      className="accent-[var(--accent-primary)]"
                    />
                    Status padrão em novas builds
                  </label>
                </div>
                <div className="flex gap-2 pt-2">
                  <Button type="submit" className="flex-1" disabled={saving}>
                    <Plus className="h-4 w-4" />
                    {stId ? "Salvar" : "Adicionar"}
                  </Button>
                  {stId ? (
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => {
                        setStId(undefined);
                        setStName("");
                        setStColor("#C4F82A");
                        setStDefault(false);
                      }}
                    >
                      Cancelar
                    </Button>
                  ) : null}
                </div>
              </form>
            </CardContent>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>
                Status Personalizados de Build (arraste para reordenar)
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragEnd={(e) => void handleStatusDragEnd(e)}
              >
                <SortableContext
                  items={statusesList.map((s) => s.id)}
                  strategy={verticalListSortingStrategy}
                >
                  {statusesList.map((st) => (
                    <SortableRow key={st.id} id={st.id}>
                      <span
                        className="h-3 w-3 shrink-0 rounded-full"
                        style={{ backgroundColor: st.color }}
                      />
                      <div className="flex min-w-0 flex-1 items-center gap-2">
                        <p className="truncate text-sm font-medium">{st.name}</p>
                        {st.isDefault ? (
                          <Badge className="border-[var(--accent-primary)]/40 text-[var(--accent-primary)]">
                            Padrão
                          </Badge>
                        ) : null}
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setStId(st.id);
                            setStName(st.name);
                            setStColor(st.color);
                            setStDefault(st.isDefault);
                          }}
                          className="rounded-md p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-card)] cursor-pointer"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmState({
                              title: `Excluir status "${st.name}"?`,
                              description:
                                "Builds vinculadas permanecerão salvas sem status atribuído.",
                              onConfirm: async () => {
                                await deleteBuildStatusAction(st.id);
                                setStatusesList((prev) =>
                                  prev.filter((item) => item.id !== st.id),
                                );
                                toast.success("Status removido.");
                              },
                            })
                          }
                          className="rounded-md p-1.5 text-[#EF4444] hover:bg-[#EF4444]/10 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </SortableRow>
                  ))}
                </SortableContext>
              </DndContext>
            </CardContent>
          </Card>
        </div>
      ) : null}

      <ConfirmDialog
        open={Boolean(confirmState)}
        title={confirmState?.title || ""}
        description={confirmState?.description || ""}
        confirmLabel="Excluir"
        destructive
        onCancel={() => setConfirmState(null)}
        onConfirm={async () => {
          if (confirmState) {
            await confirmState.onConfirm();
            setConfirmState(null);
          }
        }}
      />
    </div>
  );
}
