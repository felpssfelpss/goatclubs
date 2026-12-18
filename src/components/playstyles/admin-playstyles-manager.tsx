"use client";

import * as React from "react";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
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
  Building2,
  Copy,
  GripVertical,
  Image as ImageIcon,
  Pencil,
  Plus,
  Save,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import type { PageHeaderConfig } from "@/db/schema";
import type { PlaystyleRow } from "@/modules/playstyles/queries";
import {
  deletePlaystyleAction,
  duplicatePlaystyleAction,
  reorderPlaystylesAction,
  savePlaystyleAction,
  savePlaystylesHeaderAction,
} from "@/modules/playstyles/actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge, Input, Textarea } from "@/components/ui/input";
import { NotionEditor } from "@/components/editor/notion-editor";
import { MediaPickerModal } from "@/components/media/media-picker-modal";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";

function SortablePlaystyleRow({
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
      style={{ transform: CSS.Transform.toString(transform), transition }}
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

interface AdminPlaystylesManagerProps {
  initialHeader: PageHeaderConfig;
  initialPlaystyles: PlaystyleRow[];
}

export function AdminPlaystylesManager({
  initialHeader,
  initialPlaystyles,
}: AdminPlaystylesManagerProps) {
  const [tab, setTab] = React.useState<"catalog" | "header">("catalog");
  const [list, setList] = React.useState<PlaystyleRow[]>(initialPlaystyles);
  const [saving, setSaving] = React.useState(false);

  // Header state (clonado como JSON puro)
  const [headerTitle, setHeaderTitle] = React.useState(
    initialHeader.title || "Instalações",
  );
  const [headerSubtitle, setHeaderSubtitle] = React.useState(
    initialHeader.subtitle || "",
  );
  const [headerHeroId, setHeaderHeroId] = React.useState<string | null>(
    initialHeader.heroMediaId ?? null,
  );
  const [headerContent, setHeaderContent] = React.useState<Record<string, unknown>>(
    () =>
      JSON.parse(
        JSON.stringify(initialHeader.contentJson || { type: "doc", content: [] }),
      ) as Record<string, unknown>,
  );

  // Form state
  const [editId, setEditId] = React.useState<string | undefined>();
  const [name, setName] = React.useState("");
  const [category, setCategory] = React.useState("");
  const [variant, setVariant] = React.useState<"normal" | "plus">("normal");
  const [pairedId, setPairedId] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [benefits, setBenefits] = React.useState("");
  const [requirements, setRequirements] = React.useState("");
  const [positions, setPositions] = React.useState("");
  const [archetypes, setArchetypes] = React.useState("");
  const [notes, setNotes] = React.useState("");
  const [iconMediaId, setIconMediaId] = React.useState<string | null>(null);
  const [imageMediaId, setImageMediaId] = React.useState<string | null>(null);
  const [galleryIds, setGalleryIds] = React.useState<string[]>([]);
  const [isActive, setIsActive] = React.useState(true);

  const [pickerTarget, setPickerTarget] = React.useState<
    "hero" | "icon" | "image" | "gallery" | null
  >(null);
  const [deleteTarget, setDeleteTarget] = React.useState<PlaystyleRow | null>(
    null,
  );

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function resetForm() {
    setEditId(undefined);
    setName("");
    setCategory("");
    setVariant("normal");
    setPairedId("");
    setDescription("");
    setBenefits("");
    setRequirements("");
    setPositions("");
    setArchetypes("");
    setNotes("");
    setIconMediaId(null);
    setImageMediaId(null);
    setGalleryIds([]);
    setIsActive(true);
  }

  function loadForEdit(p: PlaystyleRow) {
    setEditId(p.id);
    setName(p.name);
    setCategory(p.category || "");
    setVariant(p.variant);
    setPairedId(p.pairedPlaystyleId || "");
    setDescription(p.description || "");
    setBenefits(p.benefits || "");
    setRequirements(p.requirements || "");
    setPositions((p.recommendedPositions || []).join(", "));
    setArchetypes((p.relatedArchetypes || []).join(", "));
    setNotes(p.notes || "");
    setIconMediaId(p.iconMediaId);
    setImageMediaId(p.imageMediaId);
    setGalleryIds(p.galleryMediaIds || []);
    setIsActive(p.isActive);
  }

  async function handleSavePlaystyle(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await savePlaystyleAction({
        id: editId,
        name,
        category: category || null,
        variant,
        pairedPlaystyleId: pairedId || null,
        description: description || null,
        benefits: benefits || null,
        requirements: requirements || null,
        recommendedPositions: positions
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        relatedArchetypes: archetypes
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        notes: notes || null,
        iconMediaId,
        imageMediaId,
        galleryMediaIds: galleryIds,
        isActive,
      });

      if (!res.ok) {
        toast.error(res.error);
        return;
      }

      if (editId) {
        setList((prev) =>
          prev.map((item) => {
            if (item.id === res.playstyle.id) return res.playstyle;
            if (
              res.playstyle.pairedPlaystyleId &&
              item.id === res.playstyle.pairedPlaystyleId
            ) {
              return { ...item, pairedPlaystyleId: res.playstyle.id };
            }
            return item;
          }),
        );
        toast.success("Instalação atualizada.");
      } else {
        setList((prev) => {
          const updatedPrev = res.playstyle.pairedPlaystyleId
            ? prev.map((item) =>
                item.id === res.playstyle.pairedPlaystyleId
                  ? { ...item, pairedPlaystyleId: res.playstyle.id }
                  : item,
              )
            : prev;
          return [...updatedPrev, res.playstyle];
        });
        toast.success("Instalação cadastrada no Neon!");
      }
      resetForm();
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveHeader(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await savePlaystylesHeaderAction({
        title: headerTitle,
        subtitle: headerSubtitle,
        heroMediaId: headerHeroId,
        contentJson: JSON.parse(JSON.stringify(headerContent)) as Record<
          string,
          unknown
        >,
      });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success("Cabeçalho da página de Instalações salvo!");
    } finally {
      setSaving(false);
    }
  }

  async function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = list.findIndex((i) => i.id === active.id);
    const newIndex = list.findIndex((i) => i.id === over.id);
    if (oldIndex < 0 || newIndex < 0) return;

    const reordered = arrayMove(list, oldIndex, newIndex);
    setList(reordered);
    const res = await reorderPlaystylesAction(reordered.map((p) => p.id));
    if (res.ok) {
      toast.success("Ordem das instalações salva.");
    } else {
      toast.error(res.error);
    }
  }

  const pairableCandidates = list.filter(
    (p) => p.id !== editId && p.variant !== variant,
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2 border-b border-[var(--border-default)] pb-3">
        <button
          type="button"
          onClick={() => setTab("catalog")}
          className={`rounded-lg px-3.5 py-2 text-sm font-medium cursor-pointer ${
            tab === "catalog"
              ? "bg-[var(--accent-primary)] text-[var(--accent-foreground)] font-semibold"
              : "border border-[var(--border-default)] bg-[var(--bg-secondary)] text-[var(--text-secondary)]"
          }`}
        >
          Biblioteca de Instalações ({list.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("header")}
          className={`rounded-lg px-3.5 py-2 text-sm font-medium cursor-pointer ${
            tab === "header"
              ? "bg-[var(--accent-primary)] text-[var(--accent-foreground)] font-semibold"
              : "border border-[var(--border-default)] bg-[var(--bg-secondary)] text-[var(--text-secondary)]"
          }`}
        >
          Cabeçalho Explicativo (Instalações)
        </button>
      </div>

      {tab === "header" ? (
        <form onSubmit={handleSaveHeader} className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Cabeçalho da Página de Instalações</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1">
                  <label className="text-xs text-[var(--text-secondary)]">
                    Título da Página
                  </label>
                  <Input
                    value={headerTitle}
                    onChange={(e) => setHeaderTitle(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-[var(--text-secondary)]">
                    Subtítulo
                  </label>
                  <Input
                    value={headerSubtitle}
                    onChange={(e) => setHeaderSubtitle(e.target.value)}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {headerHeroId ? (
                  <div className="relative overflow-hidden rounded-lg border border-[var(--border-default)]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={`/api/media/${headerHeroId}/file?variant=thumb`}
                      alt="Apresentação"
                      className="h-20 w-36 object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => setHeaderHeroId(null)}
                      className="absolute right-1 top-1 rounded bg-black/75 p-0.5 text-white cursor-pointer"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ) : null}
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setPickerTarget("hero")}
                >
                  <ImageIcon className="h-3.5 w-3.5" />
                  {headerHeroId ? "Trocar imagem" : "Imagem de apresentação"}
                </Button>
              </div>

              <NotionEditor
                initialContent={headerContent}
                onChange={setHeaderContent}
                placeholder="Explique como funcionam as instalações do clube..."
              />

              <div className="flex justify-end">
                <Button type="submit" disabled={saving}>
                  <Save className="h-4 w-4" />
                  {saving ? "Salvando..." : "Salvar Cabeçalho"}
                </Button>
              </div>
            </CardContent>
          </Card>
        </form>
      ) : (
        <div className="grid gap-6 lg:grid-cols-5">
          <Card className="h-fit lg:col-span-2">
            <CardHeader>
              <CardTitle>
                {editId ? "Editar Instalação" : "Nova Instalação"}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSavePlaystyle} className="space-y-3 text-xs">
                <div className="grid grid-cols-3 gap-2">
                  <div className="col-span-2 space-y-1">
                    <label className="text-[var(--text-secondary)]">Nome *</label>
                    <Input
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                      placeholder="Nome da Instalação"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[var(--text-secondary)]">Tipo</label>
                    <select
                      value={variant}
                      onChange={(e) =>
                        setVariant(e.target.value === "plus" ? "plus" : "normal")
                      }
                      className="h-10 w-full rounded-lg border border-[var(--border-default)] bg-[var(--bg-secondary)] px-2 text-xs"
                    >
                      <option value="normal">Normal</option>
                      <option value="plus">Plus (+)</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label className="text-[var(--text-secondary)]">
                      Categoria
                    </label>
                    <Input
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      placeholder="Ex.: Finalização, Passe, Defesa"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[var(--text-secondary)]">
                      Par Normal ↔ Plus (comparação)
                    </label>
                    <select
                      value={pairedId}
                      onChange={(e) => setPairedId(e.target.value)}
                      className="h-10 w-full rounded-lg border border-[var(--border-default)] bg-[var(--bg-secondary)] px-2 text-xs"
                    >
                      <option value="">Sem vínculo</option>
                      {pairableCandidates.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} ({p.variant === "plus" ? "Plus" : "Normal"})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[var(--text-secondary)]">Descrição</label>
                  <Textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="min-h-16"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[var(--text-secondary)]">
                    Benefícios
                  </label>
                  <Textarea
                    value={benefits}
                    onChange={(e) => setBenefits(e.target.value)}
                    className="min-h-14"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[var(--text-secondary)]">
                    Requisitos
                  </label>
                  <Input
                    value={requirements}
                    onChange={(e) => setRequirements(e.target.value)}
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label className="text-[var(--text-secondary)]">
                      Posições recomendadas (vírgula)
                    </label>
                    <Input
                      value={positions}
                      onChange={(e) => setPositions(e.target.value)}
                      placeholder="ATA, PE, MEI"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[var(--text-secondary)]">
                      Arquétipos (vírgula)
                    </label>
                    <Input
                      value={archetypes}
                      onChange={(e) => setArchetypes(e.target.value)}
                      placeholder="Gatilho, Maestro"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() => setPickerTarget("icon")}
                  >
                    <ImageIcon className="h-3.5 w-3.5" />
                    {iconMediaId ? "Trocar ícone" : "Ícone"}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() => setPickerTarget("image")}
                  >
                    {imageMediaId ? "Trocar imagem" : "+ Imagem"}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() => setPickerTarget("gallery")}
                  >
                    + Print ({galleryIds.length})
                  </Button>
                </div>

                <div className="space-y-1">
                  <label className="text-[var(--text-secondary)]">
                    Observações
                  </label>
                  <Textarea
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="min-h-14"
                  />
                </div>

                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="accent-[var(--accent-primary)]"
                  />
                  Ativo na biblioteca pública e nas builds
                </label>

                <div className="flex gap-2 pt-2">
                  <Button type="submit" className="flex-1" disabled={saving}>
                    <Plus className="h-4 w-4" />
                    {editId ? "Salvar" : "Cadastrar Instalação"}
                  </Button>
                  {editId ? (
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={resetForm}
                    >
                      Cancelar
                    </Button>
                  ) : null}
                </div>
              </form>
            </CardContent>
          </Card>

          <Card className="lg:col-span-3">
            <CardHeader>
              <CardTitle>
                Instalações Cadastradas (arraste para reordenar)
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {list.length === 0 ? (
                <div className="flex flex-col items-center gap-2 py-12 text-center text-sm text-[var(--text-secondary)]">
                  <Building2 className="h-8 w-8 text-[var(--accent-primary)]" />
                  <p>Nenhuma instalação cadastrada ainda.</p>
                </div>
              ) : (
                <DndContext
                  sensors={sensors}
                  collisionDetection={closestCenter}
                  onDragEnd={(e) => void handleDragEnd(e)}
                >
                  <SortableContext
                    items={list.map((p) => p.id)}
                    strategy={verticalListSortingStrategy}
                  >
                    {list.map((p) => (
                      <SortablePlaystyleRow key={p.id} id={p.id}>
                        {p.iconMediaId ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={`/api/media/${p.iconMediaId}/file?variant=thumb`}
                            alt={p.name}
                            className="h-9 w-9 shrink-0 rounded-lg border border-[var(--border-default)] object-cover"
                          />
                        ) : (
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] text-[var(--accent-primary)]">
                            <Building2 className="h-4 w-4" />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="truncate text-sm font-semibold">
                              {p.name}
                            </p>
                            <Badge
                              className={
                                p.variant === "plus"
                                  ? "border-[var(--accent-primary)]/50 bg-[var(--accent-primary)]/15 text-[var(--accent-primary)] font-bold"
                                  : ""
                              }
                            >
                              {p.variant === "plus" ? "PlayStyle+" : "Normal"}
                            </Badge>
                            {p.category ? <Badge>{p.category}</Badge> : null}
                          </div>
                          <p className="truncate text-xs text-[var(--text-secondary)]">
                            {p.recommendedPositions.join(", ") || "Todas posições"}
                            {p.pairedPlaystyleId ? " · Pareado Normal↔Plus" : ""}
                          </p>
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => loadForEdit(p)}
                            className="rounded-md p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-card)] cursor-pointer"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              const res = await duplicatePlaystyleAction(p.id);
                              if (res.ok) {
                                setList((prev) => [...prev, res.playstyle]);
                                toast.success("Instalação duplicada.");
                              } else {
                                toast.error(res.error);
                              }
                            }}
                            className="rounded-md p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-card)] cursor-pointer"
                          >
                            <Copy className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(p)}
                            className="rounded-md p-1.5 text-[#EF4444] hover:bg-[#EF4444]/10 cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </SortablePlaystyleRow>
                    ))}
                  </SortableContext>
                </DndContext>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      <MediaPickerModal
        open={Boolean(pickerTarget)}
        multiple={pickerTarget === "gallery"}
        onClose={() => setPickerTarget(null)}
        onSelect={(item) => {
          if (pickerTarget === "hero") setHeaderHeroId(item.id);
          if (pickerTarget === "icon") setIconMediaId(item.id);
          if (pickerTarget === "image") setImageMediaId(item.id);
          setPickerTarget(null);
        }}
        onSelectMultiple={(selected) => {
          if (pickerTarget === "gallery") {
            setGalleryIds((prev) => [
              ...prev,
              ...selected.map((s) => s.id).filter((id) => !prev.includes(id)),
            ]);
          }
          setPickerTarget(null);
        }}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Excluir instalação "${deleteTarget?.name || ""}"?`}
        description="A instalação será removida do catálogo."
        confirmLabel="Excluir"
        destructive
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          await deletePlaystyleAction(deleteTarget.id);
          setList((prev) => prev.filter((item) => item.id !== deleteTarget.id));
          if (editId === deleteTarget.id) resetForm();
          setDeleteTarget(null);
          toast.success("Instalação excluída.");
        }}
      />
    </div>
  );
}
