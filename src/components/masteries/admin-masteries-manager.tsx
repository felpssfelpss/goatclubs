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
  Award,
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
import type { MasteryWithDeps } from "@/modules/masteries/queries";
import {
  deleteMasteryAction,
  duplicateMasteryAction,
  reorderMasteriesAction,
  saveMasteriesHeaderAction,
  saveMasteryAction,
} from "@/modules/masteries/actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge, Input, Textarea } from "@/components/ui/input";
import { NotionEditor } from "@/components/editor/notion-editor";
import { MediaPickerModal } from "@/components/media/media-picker-modal";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";

function SortableMasteryRow({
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

interface AdminMasteriesManagerProps {
  initialHeader: PageHeaderConfig;
  initialMasteries: MasteryWithDeps[];
}

export function AdminMasteriesManager({
  initialHeader,
  initialMasteries,
}: AdminMasteriesManagerProps) {
  const [tab, setTab] = React.useState<"catalog" | "header">("catalog");
  const [list, setList] = React.useState<MasteryWithDeps[]>(initialMasteries);
  const [saving, setSaving] = React.useState(false);

  // Header state
  const [headerTitle, setHeaderTitle] = React.useState(initialHeader.title || "Maestrias");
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

  // Mastery form state
  const [editId, setEditId] = React.useState<string | undefined>();
  const [name, setName] = React.useState("");
  const [pointsCost, setPointsCost] = React.useState("0");
  const [category, setCategory] = React.useState("");
  const [stageLevel, setStageLevel] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [requirements, setRequirements] = React.useState("");
  const [benefits, setBenefits] = React.useState("");
  const [archetypes, setArchetypes] = React.useState("");
  const [positions, setPositions] = React.useState("");
  const [notes, setNotes] = React.useState("");
  const [iconMediaId, setIconMediaId] = React.useState<string | null>(null);
  const [extraMediaId, setExtraMediaId] = React.useState<string | null>(null);
  const [galleryIds, setGalleryIds] = React.useState<string[]>([]);
  const [depIds, setDepIds] = React.useState<string[]>([]);
  const [isActive, setIsActive] = React.useState(true);

  const [pickerTarget, setPickerTarget] = React.useState<
    "hero" | "icon" | "extra" | "gallery" | null
  >(null);
  const [deleteTarget, setDeleteTarget] = React.useState<MasteryWithDeps | null>(
    null,
  );

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function resetForm() {
    setEditId(undefined);
    setName("");
    setPointsCost("0");
    setCategory("");
    setStageLevel("");
    setDescription("");
    setRequirements("");
    setBenefits("");
    setArchetypes("");
    setPositions("");
    setNotes("");
    setIconMediaId(null);
    setExtraMediaId(null);
    setGalleryIds([]);
    setDepIds([]);
    setIsActive(true);
  }

  function loadForEdit(m: MasteryWithDeps) {
    setEditId(m.id);
    setName(m.name);
    setPointsCost(String(m.pointsCost));
    setCategory(m.category || "");
    setStageLevel(m.stageLevel || "");
    setDescription(m.description || "");
    setRequirements(m.requirements || "");
    setBenefits(m.benefits || "");
    setArchetypes((m.relatedArchetypes || []).join(", "));
    setPositions((m.relatedPositions || []).join(", "));
    setNotes(m.notes || "");
    setIconMediaId(m.iconMediaId);
    setExtraMediaId(m.extraMediaId);
    setGalleryIds(m.galleryMediaIds || []);
    setDepIds(m.requiresIds || []);
    setIsActive(m.isActive);
  }

  async function handleSaveMastery(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await saveMasteryAction({
        id: editId,
        name,
        pointsCost: Number(pointsCost || 0),
        category: category || null,
        stageLevel: stageLevel || null,
        description: description || null,
        requirements: requirements || null,
        benefits: benefits || null,
        relatedArchetypes: archetypes
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        relatedPositions: positions
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        notes: notes || null,
        iconMediaId,
        extraMediaId,
        galleryMediaIds: galleryIds,
        dependencyIds: depIds,
        isActive,
      });

      if (!res.ok) {
        toast.error(res.error);
        return;
      }

      if (editId) {
        setList((prev) =>
          prev.map((item) => (item.id === res.mastery.id ? res.mastery : item)),
        );
        toast.success("Maestria atualizada.");
      } else {
        setList((prev) => [...prev, res.mastery]);
        toast.success("Maestria cadastrada no Neon!");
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
      const res = await saveMasteriesHeaderAction({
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
      toast.success("Cabeçalho da página de Maestrias salvo!");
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
    const res = await reorderMasteriesAction(reordered.map((m) => m.id));
    if (res.ok) {
      toast.success("Ordem das maestrias salva.");
    } else {
      toast.error(res.error);
    }
  }

  return (
    <div className="space-y-6">
      {/* Tabs */}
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
          Catálogo de Maestrias ({list.length})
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
          Cabeçalho Explicativo da Página (/maestrias)
        </button>
      </div>

      {tab === "header" ? (
        <form onSubmit={handleSaveHeader} className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Cabeçalho e Explicação das Maestrias</CardTitle>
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

              <div className="space-y-2">
                <label className="text-xs text-[var(--text-secondary)]">
                  Imagem de Apresentação (opcional)
                </label>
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
                    {headerHeroId ? "Trocar imagem" : "Selecionar imagem"}
                  </Button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs text-[var(--text-secondary)]">
                  Descrição geral e funcionamento (Editor Rico)
                </label>
                <NotionEditor
                  initialContent={headerContent}
                  onChange={setHeaderContent}
                  placeholder="Explique como funcionam as maestrias, desbloqueios e pontuação..."
                />
              </div>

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
          {/* Formulário CRUD */}
          <Card className="h-fit lg:col-span-2">
            <CardHeader>
              <CardTitle>
                {editId ? "Editar Maestria" : "Nova Maestria"}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSaveMastery} className="space-y-3 text-xs">
                <div className="grid grid-cols-3 gap-2">
                  <div className="col-span-2 space-y-1">
                    <label className="text-[var(--text-secondary)]">Nome *</label>
                    <Input
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                      placeholder="Nome oficial da maestria"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[var(--text-secondary)]">
                      Pontos *
                    </label>
                    <Input
                      type="number"
                      min={0}
                      max={9999}
                      value={pointsCost}
                      onChange={(e) => setPointsCost(e.target.value)}
                      required
                    />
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
                      placeholder="Ex.: Ataque, Meio, Defesa"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[var(--text-secondary)]">
                      Nível / Estágio
                    </label>
                    <Input
                      value={stageLevel}
                      onChange={(e) => setStageLevel(e.target.value)}
                      placeholder="Ex.: Nível 1, Tier 2"
                    />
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
                    Requisitos (texto)
                  </label>
                  <Input
                    value={requirements}
                    onChange={(e) => setRequirements(e.target.value)}
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label className="text-[var(--text-secondary)]">
                      Arquétipos (vírgula)
                    </label>
                    <Input
                      value={archetypes}
                      onChange={(e) => setArchetypes(e.target.value)}
                      placeholder="Finalizador, Maestro"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[var(--text-secondary)]">
                      Posições (vírgula)
                    </label>
                    <Input
                      value={positions}
                      onChange={(e) => setPositions(e.target.value)}
                      placeholder="ATA, MEI, PE"
                    />
                  </div>
                </div>

                {/* Dependências estruturadas para a Calculadora */}
                {list.filter((m) => m.id !== editId).length > 0 ? (
                  <div className="space-y-1.5">
                    <label className="text-[var(--text-secondary)]">
                      Pré-requisitos na Calculadora (outras maestrias)
                    </label>
                    <div className="flex max-h-28 flex-wrap gap-1.5 overflow-y-auto rounded-lg border border-[var(--border-default)] bg-[var(--bg-secondary)] p-2">
                      {list
                        .filter((m) => m.id !== editId)
                        .map((other) => {
                          const selected = depIds.includes(other.id);
                          return (
                            <button
                              key={other.id}
                              type="button"
                              onClick={() =>
                                setDepIds((prev) =>
                                  selected
                                    ? prev.filter((id) => id !== other.id)
                                    : [...prev, other.id],
                                )
                              }
                              className={`rounded-md border px-2 py-0.5 text-[11px] cursor-pointer ${
                                selected
                                  ? "border-[var(--accent-primary)] bg-[var(--accent-primary)]/15 text-[var(--accent-primary)]"
                                  : "border-[var(--border-default)] bg-[var(--bg-card)] text-[var(--text-secondary)]"
                              }`}
                            >
                              {other.name}
                            </button>
                          );
                        })}
                    </div>
                  </div>
                ) : null}

                {/* Imagens / Prints */}
                <div className="flex flex-wrap gap-2 pt-1">
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() => setPickerTarget("icon")}
                  >
                    <ImageIcon className="h-3.5 w-3.5" />
                    {iconMediaId ? "Trocar ícone" : "Ícone/Imagem"}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() => setPickerTarget("extra")}
                  >
                    {extraMediaId ? "Trocar complementar" : "+ Imagem extra"}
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
                  Ativa no catálogo e na calculadora pública
                </label>

                <div className="flex gap-2 pt-2">
                  <Button type="submit" className="flex-1" disabled={saving}>
                    <Plus className="h-4 w-4" />
                    {editId ? "Salvar Alterações" : "Cadastrar Maestria"}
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

          {/* Lista reordenável com dnd-kit */}
          <Card className="lg:col-span-3">
            <CardHeader>
              <CardTitle>
                Maestrias Cadastradas (arraste para reordenar)
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {list.length === 0 ? (
                <div className="flex flex-col items-center gap-2 py-12 text-center text-sm text-[var(--text-secondary)]">
                  <Award className="h-8 w-8 text-[var(--accent-primary)]" />
                  <p>Nenhuma maestria cadastrada ainda.</p>
                  <p className="text-xs">
                    Cadastre ao lado as maestrias e custos em pontos para alimentar automaticamente o catálogo e a calculadora.
                  </p>
                </div>
              ) : (
                <DndContext
                  sensors={sensors}
                  collisionDetection={closestCenter}
                  onDragEnd={(e) => void handleDragEnd(e)}
                >
                  <SortableContext
                    items={list.map((m) => m.id)}
                    strategy={verticalListSortingStrategy}
                  >
                    {list.map((m) => (
                      <SortableMasteryRow key={m.id} id={m.id}>
                        {m.iconMediaId ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={`/api/media/${m.iconMediaId}/file?variant=thumb`}
                            alt={m.name}
                            className="h-9 w-9 shrink-0 rounded-lg border border-[var(--border-default)] object-cover"
                          />
                        ) : (
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] text-[var(--accent-primary)]">
                            <Award className="h-4 w-4" />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="truncate text-sm font-semibold">
                              {m.name}
                            </p>
                            <Badge className="border-[var(--accent-primary)]/40 text-[var(--accent-primary)] tabular-nums">
                              {m.pointsCost} pts
                            </Badge>
                            {m.category ? <Badge>{m.category}</Badge> : null}
                            {!m.isActive ? (
                              <Badge className="text-[#9CA3AF]">Inativa</Badge>
                            ) : null}
                          </div>
                          <p className="truncate text-xs text-[var(--text-secondary)]">
                            {m.requiresIds.length > 0
                              ? `${m.requiresIds.length} pré-requisito(s) · `
                              : ""}
                            {m.relatedPositions.join(", ") || "Todas as posições"}
                          </p>
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            title="Editar"
                            onClick={() => loadForEdit(m)}
                            className="rounded-md p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)] cursor-pointer"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            title="Duplicar"
                            onClick={async () => {
                              const res = await duplicateMasteryAction(m.id);
                              if (res.ok) {
                                setList((prev) => [...prev, res.mastery]);
                                toast.success("Maestria duplicada.");
                              } else {
                                toast.error(res.error);
                              }
                            }}
                            className="rounded-md p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)] cursor-pointer"
                          >
                            <Copy className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            title="Excluir"
                            onClick={() => setDeleteTarget(m)}
                            className="rounded-md p-1.5 text-[#EF4444] hover:bg-[#EF4444]/10 cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </SortableMasteryRow>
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
        onClose={() => setPickerTarget(null)}
        onSelect={(item) => {
          if (pickerTarget === "hero") setHeaderHeroId(item.id);
          if (pickerTarget === "icon") setIconMediaId(item.id);
          if (pickerTarget === "extra") setExtraMediaId(item.id);
          if (pickerTarget === "gallery") {
            setGalleryIds((prev) =>
              prev.includes(item.id) ? prev : [...prev, item.id],
            );
          }
          setPickerTarget(null);
        }}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Excluir maestria "${deleteTarget?.name || ""}"?`}
        description="A maestria será removida permanentemente do catálogo, da calculadora e de vínculos em builds."
        confirmLabel="Excluir"
        destructive
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          await deleteMasteryAction(deleteTarget.id);
          setList((prev) => prev.filter((item) => item.id !== deleteTarget.id));
          if (editId === deleteTarget.id) resetForm();
          setDeleteTarget(null);
          toast.success("Maestria excluída.");
        }}
      />
    </div>
  );
}
