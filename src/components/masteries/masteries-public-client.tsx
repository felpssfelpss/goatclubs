"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Award,
  Calculator,
  Check,
  FolderOpen,
  RotateCcw,
  Save,
  Search,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import type { MasteryWithDeps } from "@/modules/masteries/queries";
import {
  calculateMasterySelection,
  deselectMasteryWithDependents,
  selectMasteryWithDependencies,
} from "@/modules/masteries/service";
import {
  deleteMasteryCombinationAction,
  saveMasteryCombinationAction,
} from "@/modules/masteries/actions";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge, Input } from "@/components/ui/input";
import { EmptyState } from "@/components/shared/empty-state";
import {
  ImageLightbox,
  type LightboxImageItem,
} from "@/components/media/image-lightbox";

interface SavedCombinationItem {
  id: string;
  name: string;
  description: string | null;
  availablePoints: number;
  totalPointsUsed: number;
  selectedMasteryIds: string[];
  buildId: string | null;
  visibility: "public" | "private";
  buildTitle: string | null;
  buildSlug: string | null;
}

interface BuildOption {
  buildId: string;
  title: string;
  primaryPosition: string | null;
}

interface MasteriesPublicClientProps {
  masteries: MasteryWithDeps[];
  combinations: SavedCombinationItem[];
  buildOptions: BuildOption[];
  isAdmin: boolean;
}

export function MasteriesPublicClient({
  masteries,
  combinations: initialCombinations,
  buildOptions,
  isAdmin,
}: MasteriesPublicClientProps) {
  const [activeTab, setActiveTab] = React.useState<"catalog" | "calculator">(
    "catalog",
  );

  // Filtros do catálogo
  const [search, setSearch] = React.useState("");
  const [categoryFilter, setCategoryFilter] = React.useState("");
  const [positionFilter, setPositionFilter] = React.useState("");
  const [archetypeFilter, setArchetypeFilter] = React.useState("");
  const [groupByCategory, setGroupByCategory] = React.useState(false);

  // Estado da Calculadora
  const [availablePoints, setAvailablePoints] = React.useState<number>(100);
  const [selectedIds, setSelectedIds] = React.useState<string[]>([]);
  const [combinations, setCombinations] =
    React.useState<SavedCombinationItem[]>(initialCombinations);
  const [comboName, setComboName] = React.useState("");
  const [comboBuildId, setComboBuildId] = React.useState("");
  const [savingCombo, setSavingCombo] = React.useState(false);

  // Lightbox para prints das maestrias
  const [lightboxImages, setLightboxImages] = React.useState<LightboxImageItem[]>(
    [],
  );
  const [lightboxIndex, setLightboxIndex] = React.useState<number | null>(null);

  const uniqueCategories = React.useMemo(
    () =>
      [...new Set(masteries.map((m) => m.category).filter((v): v is string => Boolean(v)))].sort(),
    [masteries],
  );
  const uniquePositions = React.useMemo(
    () =>
      [...new Set(masteries.flatMap((m) => m.relatedPositions || []))].sort(),
    [masteries],
  );
  const uniqueArchetypes = React.useMemo(
    () =>
      [...new Set(masteries.flatMap((m) => m.relatedArchetypes || []))].sort(),
    [masteries],
  );

  const filteredMasteries = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return masteries.filter((m) => {
      if (categoryFilter && m.category !== categoryFilter) return false;
      if (positionFilter && !(m.relatedPositions || []).includes(positionFilter))
        return false;
      if (archetypeFilter && !(m.relatedArchetypes || []).includes(archetypeFilter))
        return false;
      if (q) {
        const hay = [
          m.name,
          m.description || "",
          m.benefits || "",
          m.category || "",
          ...(m.relatedArchetypes || []),
          ...(m.relatedPositions || []),
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [masteries, search, categoryFilter, positionFilter, archetypeFilter]);

  const groupedMasteries = React.useMemo(() => {
    const map = new Map<string, MasteryWithDeps[]>();
    for (const m of filteredMasteries) {
      const group = m.category || "Sem categoria";
      const list = map.get(group) || [];
      list.push(m);
      map.set(group, list);
    }
    return [...map.entries()];
  }, [filteredMasteries]);

  const masteryById = React.useMemo(
    () => new Map(masteries.map((m) => [m.id, m])),
    [masteries],
  );

  const calculation = React.useMemo(
    () =>
      calculateMasterySelection({
        masteries,
        availablePoints,
        selectedIds,
      }),
    [masteries, availablePoints, selectedIds],
  );

  function toggleMasteryInCalculator(mastery: MasteryWithDeps) {
    const alreadySelected = selectedIds.includes(mastery.id);
    if (alreadySelected) {
      const { nextSelectedIds, removedDependentNames } =
        deselectMasteryWithDependents({
          masteryId: mastery.id,
          selectedIds,
          masteries,
        });
      setSelectedIds(nextSelectedIds);
      if (removedDependentNames.length > 0) {
        toast.info(
          `Também desmarcadas por dependência: ${removedDependentNames.join(", ")}`,
        );
      }
    } else {
      const next = selectMasteryWithDependencies({
        masteryId: mastery.id,
        selectedIds,
        masteries,
      });
      const addedReqs = next.length - selectedIds.length - 1;
      setSelectedIds(next);
      if (addedReqs > 0) {
        toast.info(
          `${addedReqs} pré-requisito(s) adicionado(s) automaticamente.`,
        );
      }
    }
  }

  async function handleSaveCombination(e: React.FormEvent) {
    e.preventDefault();
    if (!comboName.trim()) {
      toast.error("Informe um nome para a combinação.");
      return;
    }
    setSavingCombo(true);
    try {
      const res = await saveMasteryCombinationAction({
        name: comboName.trim(),
        availablePoints,
        selectedMasteryIds: selectedIds,
        buildId: comboBuildId || null,
        visibility: "public",
      });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      const linkedBuild = buildOptions.find((b) => b.buildId === comboBuildId);
      setCombinations((prev) => [
        {
          id: res.combination.id,
          name: res.combination.name,
          description: res.combination.description,
          availablePoints: res.combination.availablePoints,
          totalPointsUsed: res.combination.totalPointsUsed,
          selectedMasteryIds: res.combination.selectedMasteryIds,
          buildId: res.combination.buildId,
          visibility: res.combination.visibility,
          buildTitle: linkedBuild?.title || null,
          buildSlug: null,
        },
        ...prev,
      ]);
      setComboName("");
      setComboBuildId("");
      toast.success(
        comboBuildId
          ? "Combinação salva e aplicada à build!"
          : "Combinação salva no Neon!",
      );
    } finally {
      setSavingCombo(false);
    }
  }

  function openMasteryPrints(m: MasteryWithDeps) {
    const ids = [
      ...(m.extraMediaId ? [m.extraMediaId] : []),
      ...(m.galleryMediaIds || []),
    ];
    if (ids.length === 0) return;
    setLightboxImages(
      ids.map((id, i) => ({
        id,
        displayName: `${m.name} — Print ${i + 1}`,
        originalUrl: `/api/media/${id}/file`,
        downloadUrl: `/api/media/${id}/file?download=1`,
      })),
    );
    setLightboxIndex(0);
  }

  function renderMasteryCard(m: MasteryWithDeps) {
    const printCount =
      (m.extraMediaId ? 1 : 0) + (m.galleryMediaIds?.length || 0);
    const reqNames = m.requiresIds
      .map((id) => masteryById.get(id)?.name)
      .filter(Boolean);

    return (
      <Card key={m.id} className="flex flex-col">
        <CardHeader className="space-y-2">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5">
              {m.iconMediaId ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={`/api/media/${m.iconMediaId}/file?variant=thumb`}
                  alt={m.name}
                  className="h-10 w-10 rounded-lg border border-[var(--border-default)] object-cover"
                />
              ) : (
                <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--border-default)] bg-[var(--bg-secondary)] text-[var(--accent-primary)]">
                  <Award className="h-5 w-5" />
                </div>
              )}
              <div>
                <CardTitle className="text-base">{m.name}</CardTitle>
                <div className="mt-0.5 flex flex-wrap gap-1">
                  {m.category ? <Badge>{m.category}</Badge> : null}
                  {m.stageLevel ? <Badge>{m.stageLevel}</Badge> : null}
                </div>
              </div>
            </div>
            <Badge className="shrink-0 border-[var(--accent-primary)]/40 bg-[var(--accent-primary)]/15 text-[var(--accent-primary)] font-bold tabular-nums">
              {m.pointsCost} pts
            </Badge>
          </div>

          {m.description ? (
            <CardDescription>{m.description}</CardDescription>
          ) : null}
        </CardHeader>

        <CardContent className="flex-1 space-y-2.5 text-xs">
          {m.benefits ? (
            <div>
              <p className="font-semibold text-[var(--text-primary)]">
                Benefícios
              </p>
              <p className="text-[var(--text-secondary)]">{m.benefits}</p>
            </div>
          ) : null}

          {m.requirements || reqNames.length > 0 ? (
            <div>
              <p className="font-semibold text-[var(--text-primary)]">
                Requisitos
              </p>
              <p className="text-[var(--text-secondary)]">
                {[m.requirements, reqNames.length > 0 ? `Requer: ${reqNames.join(", ")}` : ""]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            </div>
          ) : null}

          {m.relatedPositions.length > 0 || m.relatedArchetypes.length > 0 ? (
            <div className="flex flex-wrap gap-1 pt-1">
              {m.relatedPositions.map((p) => (
                <Badge key={p}>{p}</Badge>
              ))}
              {m.relatedArchetypes.map((a) => (
                <Badge key={a} className="text-[var(--text-secondary)]">
                  {a}
                </Badge>
              ))}
            </div>
          ) : null}

          {m.notes ? (
            <p className="rounded-lg bg-[var(--bg-secondary)] p-2 text-[var(--text-secondary)]">
              {m.notes}
            </p>
          ) : null}

          {printCount > 0 ? (
            <button
              type="button"
              onClick={() => openMasteryPrints(m)}
              className="mt-1 inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent-primary)] hover:underline cursor-pointer"
            >
              Ver {printCount} print(s) em tela cheia
            </button>
          ) : null}
        </CardContent>
      </Card>
    );
  }

  const usagePercent =
    calculation.availablePoints > 0
      ? Math.min(
          100,
          Math.round((calculation.usedPoints / calculation.availablePoints) * 100),
        )
      : calculation.usedPoints > 0
        ? 100
        : 0;

  return (
    <div className="space-y-6">
      {/* Alternador Catálogo ↔ Calculadora */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-default)] pb-3">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setActiveTab("catalog")}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium cursor-pointer ${
              activeTab === "catalog"
                ? "bg-[var(--accent-primary)] text-[var(--accent-foreground)] font-semibold"
                : "border border-[var(--border-default)] bg-[var(--bg-secondary)] text-[var(--text-secondary)]"
            }`}
          >
            <Award className="h-4 w-4" />
            Catálogo ({masteries.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("calculator")}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium cursor-pointer ${
              activeTab === "calculator"
                ? "bg-[var(--accent-primary)] text-[var(--accent-foreground)] font-semibold"
                : "border border-[var(--border-default)] bg-[var(--bg-secondary)] text-[var(--text-secondary)]"
            }`}
          >
            <Calculator className="h-4 w-4" />
            Calculadora de Maestrias
            {selectedIds.length > 0 ? (
              <span className="rounded-full bg-black/25 px-1.5 py-0.5 text-[11px] tabular-nums">
                {selectedIds.length}
              </span>
            ) : null}
          </button>
        </div>

        {isAdmin ? (
          <Link
            href="/admin/maestrias"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] px-3 text-xs font-medium hover:border-[var(--accent-primary)]/50"
          >
            Gerenciar no Admin
          </Link>
        ) : null}
      </div>

      {masteries.length === 0 ? (
        <EmptyState
          icon={Award}
          title="Nenhuma maestria cadastrada ainda"
          description="Nenhuma maestria fictícia fica fixa no código. Cadastre as maestrias e seus custos em pontos no painel administrativo para ativar o catálogo e a calculadora."
          action={
            isAdmin ? (
              <Link
                href="/admin/maestrias"
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-[var(--accent-primary)] px-4 text-sm font-semibold text-[var(--accent-foreground)]"
              >
                Cadastrar Maestrias
              </Link>
            ) : undefined
          }
        />
      ) : activeTab === "catalog" ? (
        <div className="space-y-5">
          {/* Filtros */}
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)] p-3.5">
            <div className="relative flex-1 min-w-52">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Pesquisar maestria..."
                className="h-9 pl-9"
              />
            </div>

            {uniqueCategories.length > 0 ? (
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="h-9 rounded-lg border border-[var(--border-default)] bg-[var(--bg-primary)] px-3 text-xs"
              >
                <option value="">Todas categorias</option>
                {uniqueCategories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            ) : null}

            {uniquePositions.length > 0 ? (
              <select
                value={positionFilter}
                onChange={(e) => setPositionFilter(e.target.value)}
                className="h-9 rounded-lg border border-[var(--border-default)] bg-[var(--bg-primary)] px-3 text-xs"
              >
                <option value="">Todas posições</option>
                {uniquePositions.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            ) : null}

            {uniqueArchetypes.length > 0 ? (
              <select
                value={archetypeFilter}
                onChange={(e) => setArchetypeFilter(e.target.value)}
                className="h-9 rounded-lg border border-[var(--border-default)] bg-[var(--bg-primary)] px-3 text-xs"
              >
                <option value="">Todos arquétipos</option>
                {uniqueArchetypes.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            ) : null}

            <label className="inline-flex items-center gap-2 text-xs text-[var(--text-secondary)] cursor-pointer">
              <input
                type="checkbox"
                checked={groupByCategory}
                onChange={(e) => setGroupByCategory(e.target.checked)}
                className="accent-[var(--accent-primary)]"
              />
              Agrupar por categoria
            </label>
          </div>

          {filteredMasteries.length === 0 ? (
            <EmptyState
              icon={Search}
              title="Nenhuma maestria corresponde aos filtros"
              description="Limpe ou ajuste os filtros selecionados."
            />
          ) : groupByCategory ? (
            <div className="space-y-6">
              {groupedMasteries.map(([group, groupItems]) => (
                <div key={group} className="space-y-3">
                  <h2 className="text-base font-semibold text-[var(--accent-primary)]">
                    {group} ({groupItems.length})
                  </h2>
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {groupItems.map(renderMasteryCard)}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredMasteries.map(renderMasteryCard)}
            </div>
          )}
        </div>
      ) : (
        /* CALCULADORA INTERATIVA DE MAESTRIAS */
        <div className="space-y-6">
          {/* Painel Sticky de Pontuação */}
          <Card
            className={
              calculation.isOverLimit
                ? "border-[#EF4444]/70 bg-[#EF4444]/10"
                : "border-[var(--accent-primary)]/30"
            }
          >
            <CardContent className="space-y-4 p-5">
              <div className="grid gap-4 sm:grid-cols-4 sm:items-end">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-[var(--text-secondary)]">
                    Pontos Disponíveis
                  </label>
                  <Input
                    type="number"
                    min={0}
                    max={9999}
                    value={availablePoints}
                    onChange={(e) =>
                      setAvailablePoints(Math.max(0, Number(e.target.value || 0)))
                    }
                    className="font-bold tabular-nums"
                  />
                </div>

                <div>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Pontos Utilizados
                  </p>
                  <p className="text-2xl font-bold tabular-nums">
                    {calculation.usedPoints}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Pontos Restantes
                  </p>
                  <p
                    className={`text-2xl font-bold tabular-nums ${
                      calculation.isOverLimit
                        ? "text-[#EF4444]"
                        : "text-[var(--accent-primary)]"
                    }`}
                  >
                    {calculation.remainingPoints}
                  </p>
                </div>

                <div className="flex justify-end">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => setSelectedIds([])}
                    disabled={selectedIds.length === 0}
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Limpar seleção
                  </Button>
                </div>
              </div>

              {/* Barra de progresso */}
              <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-secondary)]">
                <div
                  className={`h-full transition-all ${
                    calculation.isOverLimit
                      ? "bg-[#EF4444]"
                      : "bg-[var(--accent-primary)]"
                  }`}
                  style={{ width: `${usagePercent}%` }}
                />
              </div>

              {calculation.isOverLimit ? (
                <div className="flex items-center gap-2 rounded-lg bg-[#EF4444]/15 px-3 py-2 text-xs font-semibold text-[#EF4444]">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  Limite ultrapassado em {calculation.overLimitBy} ponto(s)!
                  Remova alguma maestria ou aumente os pontos disponíveis.
                </div>
              ) : null}
            </CardContent>
          </Card>

          {/* Grid selecionável */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {masteries.map((m) => {
              const selected = selectedIds.includes(m.id);
              const reqNames = m.requiresIds
                .map((id) => masteryById.get(id)?.name)
                .filter(Boolean);

              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => toggleMasteryInCalculator(m)}
                  className={`flex flex-col gap-2 rounded-xl border p-4 text-left transition-colors cursor-pointer ${
                    selected
                      ? "border-[var(--accent-primary)] bg-[var(--accent-primary)]/10"
                      : "border-[var(--border-default)] bg-[var(--bg-card)] hover:border-[var(--accent-primary)]/50"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border ${
                          selected
                            ? "border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-foreground)]"
                            : "border-[var(--border-default)]"
                        }`}
                      >
                        {selected ? <Check className="h-3.5 w-3.5" /> : null}
                      </span>
                      <span className="text-sm font-semibold">{m.name}</span>
                    </div>
                    <Badge className="shrink-0 tabular-nums">
                      {m.pointsCost} pts
                    </Badge>
                  </div>
                  {m.description ? (
                    <p className="line-clamp-2 text-xs text-[var(--text-secondary)]">
                      {m.description}
                    </p>
                  ) : null}
                  {reqNames.length > 0 ? (
                    <p className="text-[11px] text-[var(--accent-primary)]">
                      Pré-requisito: {reqNames.join(", ")}
                    </p>
                  ) : null}
                </button>
              );
            })}
          </div>

          {/* Salvar Combinação (Admin) e Combinações Salvas */}
          <div className="grid gap-6 lg:grid-cols-2">
            {isAdmin ? (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">
                    Salvar Combinação / Associar a uma Build
                  </CardTitle>
                  <CardDescription>
                    Salve a combinação atual no Neon e opcionalmente aplique-a direto a uma build.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleSaveCombination} className="space-y-3">
                    <Input
                      value={comboName}
                      onChange={(e) => setComboName(e.target.value)}
                      placeholder="Nome da combinação (ex.: ATA Finalizador 100pts)"
                      required
                    />
                    <select
                      value={comboBuildId}
                      onChange={(e) => setComboBuildId(e.target.value)}
                      className="h-10 w-full rounded-lg border border-[var(--border-default)] bg-[var(--bg-secondary)] px-3 text-sm"
                    >
                      <option value="">Não associar a nenhuma build</option>
                      {buildOptions.map((b) => (
                        <option key={b.buildId} value={b.buildId}>
                          {b.title}
                          {b.primaryPosition ? ` (${b.primaryPosition})` : ""}
                        </option>
                      ))}
                    </select>
                    <Button
                      type="submit"
                      disabled={savingCombo || selectedIds.length === 0}
                    >
                      <Save className="h-4 w-4" />
                      {savingCombo ? "Salvando..." : "Salvar Combinação"}
                    </Button>
                  </form>
                </CardContent>
              </Card>
            ) : null}

            <Card className={isAdmin ? "" : "lg:col-span-2"}>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <FolderOpen className="h-4 w-4 text-[var(--accent-primary)]" />
                  Combinações Salvas ({combinations.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {combinations.length === 0 ? (
                  <p className="text-xs text-[var(--text-secondary)]">
                    Nenhuma combinação salva ainda.
                  </p>
                ) : (
                  combinations.map((combo) => (
                    <div
                      key={combo.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border-default)] bg-[var(--bg-secondary)] px-3 py-2.5 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-semibold">{combo.name}</p>
                        <p className="text-[var(--text-secondary)] tabular-nums">
                          {combo.totalPointsUsed} / {combo.availablePoints} pts ·{" "}
                          {combo.selectedMasteryIds.length} maestria(s)
                          {combo.buildTitle ? ` · Build: ${combo.buildTitle}` : ""}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Button
                          type="button"
                          size="sm"
                          variant="secondary"
                          onClick={() => {
                            setAvailablePoints(combo.availablePoints);
                            setSelectedIds(combo.selectedMasteryIds);
                            toast.success(`Combinação "${combo.name}" carregada.`);
                          }}
                        >
                          Carregar
                        </Button>
                        {isAdmin ? (
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            className="text-[#EF4444]"
                            onClick={async () => {
                              await deleteMasteryCombinationAction(combo.id);
                              setCombinations((prev) =>
                                prev.filter((c) => c.id !== combo.id),
                              );
                              toast.success("Combinação removida.");
                            }}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        ) : null}
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      <ImageLightbox
        images={lightboxImages}
        currentIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onNavigate={(next) => setLightboxIndex(next)}
      />
    </div>
  );
}
