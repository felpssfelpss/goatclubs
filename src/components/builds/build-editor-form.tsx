"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Award,
  Eye,
  Image as ImageIcon,
  Plus,
  Save,
  ScanText,
  Send,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import type {
  buildAttributes as buildAttributesTable,
  builds as buildsTable,
  buildStatuses as buildStatusesTable,
  categories as categoriesTable,
  gameVersions as gameVersionsTable,
  posts as postsTable,
  postVersions as postVersionsTable,
  tags as tagsTable,
} from "@/db/schema";
import type { MasteryWithDeps } from "@/modules/masteries/queries";
import type { PlaystyleRow } from "@/modules/playstyles/queries";
import { saveBuildAction } from "@/modules/builds/actions";
import {
  formatHeightForSave,
  formatHeightInput,
  formatWeightForSave,
  formatWeightInput,
} from "@/lib/utils/build-format";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Textarea } from "@/components/ui/input";
import { NotionEditor } from "@/components/editor/notion-editor";
import { ContentRenderer } from "@/components/editor/content-renderer";
import { MediaPickerModal } from "@/components/media/media-picker-modal";
import { VersionHistoryPanel } from "@/components/posts/version-history-panel";
import {
  BuildAiExtractorModal,
  type ReviewedAiBuildApplyPayload,
} from "@/components/builds/build-ai-extractor-modal";

type PostRow = typeof postsTable.$inferSelect;
type BuildRow = typeof buildsTable.$inferSelect;
type AttributeRow = typeof buildAttributesTable.$inferSelect;
type StatusRow = typeof buildStatusesTable.$inferSelect;
type CategoryRow = typeof categoriesTable.$inferSelect;
type TagRow = typeof tagsTable.$inferSelect;
type GameVersionRow = typeof gameVersionsTable.$inferSelect;
type VersionRow = typeof postVersionsTable.$inferSelect;

interface EditableAttr {
  categoryName: string;
  attributeName: string;
  value: string;
  maxValue: number;
  isCategorySummary: boolean;
}

const QUICK_ATTRIBUTE_GROUPS = [
  "Ritmo",
  "Finalização",
  "Passe",
  "Drible",
  "Defesa",
  "Físico",
  "Goleiro",
];

interface BuildEditorFormProps {
  initialPost?: PostRow | null;
  initialBuild?: BuildRow | null;
  initialAttributes?: AttributeRow[];
  initialMasteryIds?: string[];
  initialPlaystyleIds?: string[];
  initialTagIds?: string[];
  initialVersions?: VersionRow[];
  buildStatuses: StatusRow[];
  categories: CategoryRow[];
  tags: TagRow[];
  gameVersions: GameVersionRow[];
  masteries: MasteryWithDeps[];
  playstyles: PlaystyleRow[];
}

export function BuildEditorForm({
  initialPost,
  initialBuild,
  initialAttributes = [],
  initialMasteryIds = [],
  initialPlaystyleIds = [],
  initialTagIds = [],
  initialVersions = [],
  buildStatuses,
  categories,
  tags,
  gameVersions,
  masteries,
  playstyles,
}: BuildEditorFormProps) {
  const router = useRouter();
  const [postId, setPostId] = React.useState<string | undefined>(initialPost?.id);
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
  const [categoryId, setCategoryId] = React.useState(initialPost?.categoryId || "");
  const [gameVersionId, setGameVersionId] = React.useState(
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

  // Campos opcionais de Build
  const defaultBuildStatus = buildStatuses.find((s) => s.isDefault)?.id || "";
  const [buildStatusId, setBuildStatusId] = React.useState(
    initialBuild?.buildStatusId || defaultBuildStatus,
  );
  const [primaryPosition, setPrimaryPosition] = React.useState(
    initialBuild?.primaryPosition || "",
  );
  const [secondaryPositions, setSecondaryPositions] = React.useState(
    (initialBuild?.secondaryPositions || []).join(", "),
  );
  const [archetype, setArchetype] = React.useState(initialBuild?.archetype || "");
  const [height, setHeight] = React.useState(() =>
    formatHeightInput(initialBuild?.height || ""),
  );
  const [weight, setWeight] = React.useState(() =>
    formatWeightInput(initialBuild?.weight || ""),
  );
  const [preferredFoot, setPreferredFoot] = React.useState(
    initialBuild?.preferredFoot || "",
  );
  const [level, setLevel] = React.useState(initialBuild?.level || "");
  const [playstyleSummary, setPlaystyleSummary] = React.useState(
    initialBuild?.playstyleSummary || "",
  );
  const [mode, setMode] = React.useState(initialBuild?.mode || "");
  const [pointsInvested, setPointsInvested] = React.useState(
    initialBuild?.pointsInvested !== null &&
      initialBuild?.pointsInvested !== undefined
      ? String(initialBuild.pointsInvested)
      : "",
  );
  const [pointsRemaining, setPointsRemaining] = React.useState(
    initialBuild?.pointsRemaining !== null &&
      initialBuild?.pointsRemaining !== undefined
      ? String(initialBuild.pointsRemaining)
      : "",
  );
  const [requirements, setRequirements] = React.useState(
    initialBuild?.requirements || "",
  );
  const [strengthsText, setStrengthsText] = React.useState(
    (initialBuild?.strengths || []).join("\n"),
  );
  const [weaknessesText, setWeaknessesText] = React.useState(
    (initialBuild?.weaknesses || []).join("\n"),
  );
  const [positioningInstructions, setPositioningInstructions] = React.useState(
    initialBuild?.positioningInstructions || "",
  );
  const [gameplayRecommendations, setGameplayRecommendations] = React.useState(
    initialBuild?.gameplayRecommendations || "",
  );
  const [changeNotes, setChangeNotes] = React.useState("");

  // Atributos manuais (valor vazio permanece null = "Não informado")
  const [attributes, setAttributes] = React.useState<EditableAttr[]>(
    initialAttributes.map((a) => ({
      categoryName: a.categoryName,
      attributeName: a.attributeName || "",
      value: a.value !== null && a.value !== undefined ? String(a.value) : "",
      maxValue: a.maxValue,
      isCategorySummary: a.isCategorySummary,
    })),
  );

  // Maestrias e Playstyles vinculados
  const [selectedMasteryIds, setSelectedMasteryIds] =
    React.useState<string[]>(initialMasteryIds);
  const [selectedPlaystyleIds, setSelectedPlaystyleIds] =
    React.useState<string[]>(initialPlaystyleIds);

  const [saving, setSaving] = React.useState(false);
  const [coverPickerOpen, setCoverPickerOpen] = React.useState(false);
  const [aiModalOpen, setAiModalOpen] = React.useState(false);
  const [previewOpen, setPreviewOpen] = React.useState(false);

  async function handleSave(overrideStatus?: "draft" | "published") {
    if (!title.trim()) {
      toast.error("Informe o nome da build.");
      return;
    }

    setSaving(true);
    try {
      const targetStatus = overrideStatus ?? status;
      const res = await saveBuildAction({
        postId,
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
        createVersionSnapshot: targetStatus === "published",
        buildStatusId: buildStatusId || null,
        primaryPosition: primaryPosition.trim() || null,
        secondaryPositions: secondaryPositions
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        archetype: archetype.trim() || null,
        height: formatHeightForSave(height),
        weight: formatWeightForSave(weight),
        preferredFoot: preferredFoot.trim() || null,
        level: level.trim() || null,
        playstyleSummary: playstyleSummary.trim() || null,
        mode: mode.trim() || null,
        pointsInvested: pointsInvested.trim() ? Number(pointsInvested) : null,
        pointsRemaining: pointsRemaining.trim() ? Number(pointsRemaining) : null,
        requirements: requirements.trim() || null,
        strengths: strengthsText
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean),
        weaknesses: weaknessesText
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean),
        positioningInstructions: positioningInstructions.trim() || null,
        gameplayRecommendations: gameplayRecommendations.trim() || null,
        attributes: attributes
          .filter((a) => a.categoryName.trim().length > 0)
          .map((a) => ({
            categoryName: a.categoryName.trim(),
            attributeName: a.attributeName.trim() || null,
            value: a.value.trim() ? Number(a.value) : null,
            maxValue: a.maxValue || 99,
            isCategorySummary: a.isCategorySummary,
          })),
        masteryIds: selectedMasteryIds,
        playstyleIds: selectedPlaystyleIds,
      });

      if (!res.ok) {
        toast.error(res.error);
        return;
      }

      const wasNew = !postId;
      setPostId(res.post.id);
      setSlug(res.post.slug);
      setStatus(res.post.status);
      setChangeNotes("");
      toast.success(
        targetStatus === "published"
          ? "Build publicada com sucesso!"
          : "Rascunho da build salvo no Neon.",
      );
      if (wasNew) {
        router.replace(`/admin/builds/${res.post.id}`);
      }
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Erro ao salvar build. Se você reiniciou o servidor, recarregue a página e tente novamente.",
      );
    } finally {
      setSaving(false);
    }
  }

  function addAttributeRow(categoryName = "") {
    setAttributes((prev) => [
      ...prev,
      {
        categoryName,
        attributeName: "",
        value: "",
        maxValue: 99,
        isCategorySummary: false,
      },
    ]);
  }

  function applyReviewedAiDraft(payload: ReviewedAiBuildApplyPayload) {
    if (payload.primaryPosition) setPrimaryPosition(payload.primaryPosition);
    if (payload.archetype) setArchetype(payload.archetype);
    if (payload.height) setHeight(formatHeightInput(payload.height));
    if (payload.weight) setWeight(formatWeightInput(payload.weight));
    if (payload.preferredFoot) setPreferredFoot(payload.preferredFoot);
    if (payload.level) setLevel(payload.level);
    if (payload.pointsInvested) setPointsInvested(payload.pointsInvested);
    if (payload.pointsRemaining) setPointsRemaining(payload.pointsRemaining);

    if (payload.attributes.length > 0) {
      setAttributes((prev) =>
        payload.replaceExistingAttributes
          ? payload.attributes
          : [...prev, ...payload.attributes],
      );
    }

    toast.success(
      "Campos revisados aplicados ao formulário! Revise e clique em Salvar quando estiver pronto.",
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)] px-4 py-3">
        <Link
          href="/admin/builds"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <ArrowLeft className="h-4 w-4" />
          Voltar para Builds
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => setAiModalOpen(true)}
          >
            <ScanText className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
            Ler Print com IA
          </Button>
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
            disabled={saving}
            onClick={() => void handleSave("draft")}
          >
            <Save className="h-3.5 w-3.5" />
            Salvar Rascunho
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={saving}
            onClick={() => void handleSave("published")}
          >
            <Send className="h-3.5 w-3.5" />
            {status === "published" ? "Atualizar Build" : "Publicar Build"}
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Coluna Principal */}
        <div className="space-y-6 lg:col-span-2">
          {/* Título e Resumo */}
          <div className="space-y-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)] p-5">
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Nome da Build (ex.: ATA Finalizador 11v11)..."
              className="h-12 border-0 bg-transparent px-0 text-2xl font-bold focus-visible:ring-0"
            />
            <Textarea
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Descrição resumida da build (todos os campos abaixo são 100% opcionais)..."
              className="min-h-16 border-0 bg-transparent px-0 text-sm text-[var(--text-secondary)] focus-visible:ring-0"
            />
          </div>

          {/* Ficha Técnica (Opcional) */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <SlidersHorizontal className="h-4 w-4 text-[var(--accent-primary)]" />
                Ficha Técnica da Build (todos os campos opcionais)
              </CardTitle>
            </CardHeader>
            <CardContent className="grid gap-3 text-xs sm:grid-cols-3">
              <div className="space-y-1">
                <label className="text-[var(--text-secondary)]">
                  Posição Principal
                </label>
                <Input
                  value={primaryPosition}
                  onChange={(e) => setPrimaryPosition(e.target.value)}
                  placeholder="Ex.: ATA, MEI, ZAG"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[var(--text-secondary)]">
                  Posições Secundárias (vírgula)
                </label>
                <Input
                  value={secondaryPositions}
                  onChange={(e) => setSecondaryPositions(e.target.value)}
                  placeholder="Ex.: PE, PD"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[var(--text-secondary)]">Arquétipo</label>
                <Input
                  value={archetype}
                  onChange={(e) => setArchetype(e.target.value)}
                  placeholder="Ex.: Finalizador, Maestro"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[var(--text-secondary)]">
                  Altura (metros)
                </label>
                <div className="relative">
                  <Input
                    value={height}
                    inputMode="numeric"
                    onChange={(e) => setHeight(formatHeightInput(e.target.value))}
                    placeholder="1,78"
                    className="pr-9 tabular-nums"
                  />
                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-semibold text-[var(--text-secondary)]">
                    m
                  </span>
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-[var(--text-secondary)]">
                  Peso (kg)
                </label>
                <div className="relative">
                  <Input
                    value={weight}
                    inputMode="numeric"
                    onChange={(e) => setWeight(formatWeightInput(e.target.value))}
                    placeholder="72"
                    className="pr-10 tabular-nums"
                  />
                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-semibold text-[var(--text-secondary)]">
                    kg
                  </span>
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-[var(--text-secondary)]">
                  Pé Dominante
                </label>
                <Input
                  value={preferredFoot}
                  onChange={(e) => setPreferredFoot(e.target.value)}
                  placeholder="Ex.: Direito, Esquerdo"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[var(--text-secondary)]">Nível</label>
                <Input
                  value={level}
                  onChange={(e) => setLevel(e.target.value)}
                  placeholder="Ex.: 100"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[var(--text-secondary)]">
                  Modalidade
                </label>
                <Input
                  value={mode}
                  onChange={(e) => setMode(e.target.value)}
                  placeholder="Ex.: 11v11, Competitivo, Casual"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[var(--text-secondary)]">
                  Estilo de Jogo
                </label>
                <Input
                  value={playstyleSummary}
                  onChange={(e) => setPlaystyleSummary(e.target.value)}
                  placeholder="Ex.: Profundidade / Pivô"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[var(--text-secondary)]">
                  Pontos Investidos
                </label>
                <Input
                  type="number"
                  min={0}
                  value={pointsInvested}
                  onChange={(e) => setPointsInvested(e.target.value)}
                  placeholder="Opcional"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[var(--text-secondary)]">
                  Pontos Restantes
                </label>
                <Input
                  type="number"
                  value={pointsRemaining}
                  onChange={(e) => setPointsRemaining(e.target.value)}
                  placeholder="Opcional"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[var(--text-secondary)]">
                  Status da Build
                </label>
                <select
                  value={buildStatusId}
                  onChange={(e) => setBuildStatusId(e.target.value)}
                  className="h-10 w-full rounded-lg border border-[var(--border-default)] bg-[var(--bg-secondary)] px-2.5 text-xs"
                >
                  <option value="">Sem status</option>
                  {buildStatuses.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.name}
                    </option>
                  ))}
                </select>
              </div>
            </CardContent>
          </Card>

          {/* Atributos Manuais Flexíveis */}
          <Card>
            <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle className="text-base">
                  Atributos Manuais (Opcional)
                </CardTitle>
                <p className="text-xs text-[var(--text-secondary)]">
                  Campos vazios ficam como &ldquo;Não informado&rdquo; (nunca 0).
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() => addAttributeRow("")}
              >
                <Plus className="h-3.5 w-3.5" />
                Atributo personalizado
              </Button>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap gap-1.5">
                {QUICK_ATTRIBUTE_GROUPS.map((group) => (
                  <button
                    key={group}
                    type="button"
                    onClick={() => addAttributeRow(group)}
                    className="rounded-md border border-[var(--border-default)] bg-[var(--bg-secondary)] px-2.5 py-1 text-xs text-[var(--text-secondary)] hover:border-[var(--accent-primary)]/50 hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    + {group}
                  </button>
                ))}
              </div>

              {attributes.length > 0 ? (
                <div className="space-y-2">
                  {attributes.map((attr, idx) => (
                    <div
                      key={idx}
                      className="grid grid-cols-12 items-center gap-2 rounded-lg border border-[var(--border-default)] bg-[var(--bg-secondary)] p-2"
                    >
                      <Input
                        value={attr.categoryName}
                        onChange={(e) =>
                          setAttributes((prev) =>
                            prev.map((a, i) =>
                              i === idx ? { ...a, categoryName: e.target.value } : a,
                            ),
                          )
                        }
                        placeholder="Categoria (ex.: Ritmo)"
                        className="col-span-4 h-8 text-xs"
                      />
                      <Input
                        value={attr.attributeName}
                        onChange={(e) =>
                          setAttributes((prev) =>
                            prev.map((a, i) =>
                              i === idx ? { ...a, attributeName: e.target.value } : a,
                            ),
                          )
                        }
                        placeholder="Sub-atributo (vazio = geral)"
                        className="col-span-4 h-8 text-xs"
                      />
                      <Input
                        type="number"
                        min={0}
                        max={999}
                        value={attr.value}
                        onChange={(e) =>
                          setAttributes((prev) =>
                            prev.map((a, i) =>
                              i === idx ? { ...a, value: e.target.value } : a,
                            ),
                          )
                        }
                        placeholder="Valor"
                        className="col-span-3 h-8 text-xs tabular-nums"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setAttributes((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="col-span-1 flex justify-center rounded p-1 text-[#EF4444] hover:bg-[#EF4444]/10 cursor-pointer"
                        title="Remover"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : null}
            </CardContent>
          </Card>

          {/* Maestrias Vinculadas */}
          {masteries.length > 0 ? (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Award className="h-4 w-4 text-[var(--accent-primary)]" />
                  Maestrias Utilizadas ({selectedMasteryIds.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-2">
                {masteries.map((m) => {
                  const active = selectedMasteryIds.includes(m.id);
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() =>
                        setSelectedMasteryIds((prev) =>
                          active ? prev.filter((id) => id !== m.id) : [...prev, m.id],
                        )
                      }
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer ${
                        active
                          ? "border-[var(--accent-primary)] bg-[var(--accent-primary)]/15 text-[var(--accent-primary)]"
                          : "border-[var(--border-default)] bg-[var(--bg-secondary)] text-[var(--text-secondary)]"
                      }`}
                    >
                      <span>{m.name}</span>
                      <span className="opacity-70 tabular-nums">
                        ({m.pointsCost} pts)
                      </span>
                    </button>
                  );
                })}
              </CardContent>
            </Card>
          ) : null}

          {/* Playstyles Vinculados */}
          {playstyles.length > 0 ? (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Sparkles className="h-4 w-4 text-[var(--accent-primary)]" />
                  Playstyles Utilizados ({selectedPlaystyleIds.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-2">
                {playstyles.map((p) => {
                  const active = selectedPlaystyleIds.includes(p.id);
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() =>
                        setSelectedPlaystyleIds((prev) =>
                          active ? prev.filter((id) => id !== p.id) : [...prev, p.id],
                        )
                      }
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer ${
                        active
                          ? "border-[var(--accent-primary)] bg-[var(--accent-primary)]/15 text-[var(--accent-primary)]"
                          : "border-[var(--border-default)] bg-[var(--bg-secondary)] text-[var(--text-secondary)]"
                      }`}
                    >
                      <span>{p.name}</span>
                      <span className="opacity-70">
                        {p.variant === "plus" ? "Plus+" : "Normal"}
                      </span>
                    </button>
                  );
                })}
              </CardContent>
            </Card>
          ) : null}

          {/* Análise e Instruções (Opcionais) */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                Pontos Fortes, Fracos e Instruções (Opcional)
              </CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 text-xs sm:grid-cols-2">
              <div className="space-y-1">
                <label className="text-[var(--text-secondary)]">
                  Pontos fortes (1 por linha)
                </label>
                <Textarea
                  value={strengthsText}
                  onChange={(e) => setStrengthsText(e.target.value)}
                  className="min-h-20"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[var(--text-secondary)]">
                  Pontos fracos (1 por linha)
                </label>
                <Textarea
                  value={weaknessesText}
                  onChange={(e) => setWeaknessesText(e.target.value)}
                  className="min-h-20"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[var(--text-secondary)]">
                  Instruções de posicionamento
                </label>
                <Textarea
                  value={positioningInstructions}
                  onChange={(e) => setPositioningInstructions(e.target.value)}
                  className="min-h-20"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[var(--text-secondary)]">
                  Recomendações de gameplay
                </label>
                <Textarea
                  value={gameplayRecommendations}
                  onChange={(e) => setGameplayRecommendations(e.target.value)}
                  className="min-h-20"
                />
              </div>
              <div className="space-y-1 sm:col-span-2">
                <label className="text-[var(--text-secondary)]">Requisitos</label>
                <Input
                  value={requirements}
                  onChange={(e) => setRequirements(e.target.value)}
                  placeholder="Ex.: Nível mínimo, arquétipo desbloqueado..."
                />
              </div>
            </CardContent>
          </Card>

          {/* Editor Rico para Prints da Configuração, Atributos, Playstyles e Explicações */}
          <div className="space-y-2">
            <h3 className="text-sm font-semibold">
              Conteúdo Completo e Prints (cole prints com Ctrl + V)
            </h3>
            <NotionEditor
              initialContent={contentJson}
              onChange={setContentJson}
              placeholder="Cole prints dos atributos, playstyles, maestrias e escreva observações livres..."
            />
          </div>
        </div>

        {/* Coluna Lateral */}
        <div className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">Imagem de Capa (opcional)</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-[11px] text-[var(--text-secondary)]">
                Se não escolher uma capa, a 1ª imagem adicionada no conteúdo será usada automaticamente.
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
                    onClick={() => setCoverMediaId(null)}
                    className="absolute right-2 top-2 rounded bg-black/75 p-1 text-white cursor-pointer"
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
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">Publicação e Taxonomia</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div className="space-y-1">
                <label className="text-[var(--text-secondary)]">Slug</label>
                <Input
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="gerado-automaticamente"
                  className="h-9 text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-[var(--text-secondary)]">Status</label>
                  <select
                    value={status}
                    onChange={(e) =>
                      setStatus(
                        e.target.value as "draft" | "published" | "archived",
                      )
                    }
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
                    onChange={(e) =>
                      setVisibility(
                        e.target.value as "public" | "private" | "unlisted",
                      )
                    }
                    className="h-9 w-full rounded-lg border border-[var(--border-default)] bg-[var(--bg-secondary)] px-2 text-xs"
                  >
                    <option value="public">Pública</option>
                    <option value="unlisted">Não listada</option>
                    <option value="private">Privada</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[var(--text-secondary)]">Categoria</label>
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="h-9 w-full rounded-lg border border-[var(--border-default)] bg-[var(--bg-secondary)] px-2 text-xs"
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
                  Versão / Patch do Jogo
                </label>
                <select
                  value={gameVersionId}
                  onChange={(e) => setGameVersionId(e.target.value)}
                  className="h-9 w-full rounded-lg border border-[var(--border-default)] bg-[var(--bg-secondary)] px-2 text-xs"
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
                    onChange={(e) => setIsPinned(e.target.checked)}
                    className="accent-[var(--accent-primary)]"
                  />
                  Fixar na Home
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isFeatured}
                    onChange={(e) => setIsFeatured(e.target.checked)}
                    className="accent-[var(--accent-primary)]"
                  />
                  Marcar como destaque
                </label>
              </div>

              <div className="space-y-1 border-t border-[var(--border-default)] pt-2">
                <label className="text-[var(--text-secondary)]">
                  Nota de versão (histórico)
                </label>
                <Input
                  value={changeNotes}
                  onChange={(e) => setChangeNotes(e.target.value)}
                  placeholder="Ex.: Ajustado ritmo após patch"
                  className="h-8 text-xs"
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">
                Tags ({selectedTagIds.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-1.5">
              {tags.map((tag) => {
                const active = selectedTagIds.includes(tag.id);
                return (
                  <button
                    key={tag.id}
                    type="button"
                    onClick={() =>
                      setSelectedTagIds((prev) =>
                        active
                          ? prev.filter((id) => id !== tag.id)
                          : [...prev, tag.id],
                      )
                    }
                    className={`rounded-md border px-2.5 py-1 text-xs font-medium cursor-pointer ${
                      active
                        ? "border-[var(--accent-primary)] bg-[var(--accent-primary)]/15 text-[var(--accent-primary)]"
                        : "border-[var(--border-default)] bg-[var(--bg-secondary)] text-[var(--text-secondary)]"
                    }`}
                  >
                    {tag.name}
                  </button>
                );
              })}
            </CardContent>
          </Card>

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

      {/* Preview Modal */}
      {previewOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="flex max-h-[90vh] w-full max-w-4xl flex-col rounded-xl border border-[var(--border-default)] bg-[var(--bg-primary)]">
            <div className="flex items-center justify-between border-b border-[var(--border-default)] px-5 py-3">
              <span className="text-sm font-semibold">Pré-visualização da Build</span>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setPreviewOpen(false)}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
            <div className="flex-1 overflow-y-auto p-6 space-y-5">
              <h1 className="text-2xl font-bold">{title || "Sem título"}</h1>
              {summary ? (
                <p className="text-sm text-[var(--text-secondary)]">{summary}</p>
              ) : null}
              <ContentRenderer content={contentJson} />
            </div>
          </div>
        </div>
      ) : null}

      <MediaPickerModal
        open={coverPickerOpen}
        title="Selecionar imagem de capa da Build"
        onClose={() => setCoverPickerOpen(false)}
        onSelect={(item) => setCoverMediaId(item.id)}
      />

      <BuildAiExtractorModal
        open={aiModalOpen}
        onClose={() => setAiModalOpen(false)}
        onApply={applyReviewedAiDraft}
      />
    </div>
  );
}
