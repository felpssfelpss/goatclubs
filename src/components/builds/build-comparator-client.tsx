"use client";

import * as React from "react";
import Link from "next/link";
import { GitCompare, Plus, X } from "lucide-react";
import { formatAttributeValue, formatDatePtBr } from "@/lib/utils/format";
import {
  buildAttributeComparisonMatrix,
  type ComparableBuildData,
} from "@/modules/builds/comparator";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/input";
import { EmptyState } from "@/components/shared/empty-state";
import {
  ImageLightbox,
  type LightboxImageItem,
} from "@/components/media/image-lightbox";

interface BuildComparatorClientProps {
  allBuilds: ComparableBuildData[];
  initialSelectedSlugs: string[];
}

export function BuildComparatorClient({
  allBuilds,
  initialSelectedSlugs,
}: BuildComparatorClientProps) {
  const [selectedIds, setSelectedIds] = React.useState<string[]>(() => {
    const matched = initialSelectedSlugs
      .map((slug) => allBuilds.find((b) => b.slug === slug)?.buildId)
      .filter((v): v is string => Boolean(v));
    if (matched.length >= 2) return matched;
    if (matched.length === 1) {
      const other = allBuilds.find((b) => b.buildId !== matched[0])?.buildId;
      return other ? [matched[0], other] : [matched[0]];
    }
    return allBuilds.slice(0, 2).map((b) => b.buildId);
  });

  const [onlyDifferences, setOnlyDifferences] = React.useState(false);
  const [lightboxImages, setLightboxImages] = React.useState<LightboxImageItem[]>(
    [],
  );
  const [lightboxIndex, setLightboxIndex] = React.useState<number | null>(null);

  const selectedBuilds = React.useMemo(
    () =>
      selectedIds
        .map((id) => allBuilds.find((b) => b.buildId === id))
        .filter((v): v is ComparableBuildData => Boolean(v)),
    [selectedIds, allBuilds],
  );

  const attributeMatrix = React.useMemo(() => {
    const rows = buildAttributeComparisonMatrix(selectedBuilds);
    return onlyDifferences ? rows.filter((r) => r.hasDifference) : rows;
  }, [selectedBuilds, onlyDifferences]);

  function addSlot() {
    const next = allBuilds.find((b) => !selectedIds.includes(b.buildId));
    if (!next) return;
    setSelectedIds((prev) => [...prev, next.buildId]);
  }

  function openPrints(build: ComparableBuildData) {
    if (build.printMediaIds.length === 0) return;
    setLightboxImages(
      build.printMediaIds.map((id, i) => ({
        id,
        displayName: `${build.title} — Print ${i + 1}`,
        originalUrl: `/api/media/${id}/file`,
        downloadUrl: `/api/media/${id}/file?download=1`,
      })),
    );
    setLightboxIndex(0);
  }

  if (allBuilds.length === 0) {
    return (
      <EmptyState
        icon={GitCompare}
        title="Nenhuma build publicada para comparar"
        description="Publique pelo menos 2 builds para comparar atributos, playstyles, maestrias, pontos e prints lado a lado."
      />
    );
  }

  const specRows: Array<{
    label: string;
    render: (b: ComparableBuildData) => React.ReactNode;
  }> = [
    { label: "Posição", render: (b) => b.primaryPosition || "Não informado" },
    { label: "Arquétipo", render: (b) => b.archetype || "Não informado" },
    { label: "Altura", render: (b) => b.height || "Não informado" },
    { label: "Peso", render: (b) => b.weight || "Não informado" },
    { label: "Pé dominante", render: (b) => b.preferredFoot || "Não informado" },
    { label: "Modalidade", render: (b) => b.mode || "Não informado" },
    {
      label: "Pontos investidos",
      render: (b) => formatAttributeValue(b.pointsInvested),
    },
    {
      label: "Última atualização",
      render: (b) => formatDatePtBr(b.updatedAt),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Seletores de Builds */}
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle className="text-base">
            Selecione 2 ou mais builds ({selectedBuilds.length} selecionadas)
          </CardTitle>
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-2 text-xs text-[var(--text-secondary)] cursor-pointer">
              <input
                type="checkbox"
                checked={onlyDifferences}
                onChange={(e) => setOnlyDifferences(e.target.checked)}
                className="accent-[var(--accent-primary)]"
              />
              Mostrar apenas atributos diferentes
            </label>
            {selectedIds.length < allBuilds.length && selectedIds.length < 4 ? (
              <Button type="button" size="sm" variant="secondary" onClick={addSlot}>
                <Plus className="h-3.5 w-3.5" />
                Adicionar build
              </Button>
            ) : null}
          </div>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {selectedIds.map((selectedId, idx) => (
            <div key={idx} className="flex items-center gap-1.5">
              <select
                value={selectedId}
                onChange={(e) =>
                  setSelectedIds((prev) =>
                    prev.map((id, i) => (i === idx ? e.target.value : id)),
                  )
                }
                className="h-10 flex-1 rounded-lg border border-[var(--border-default)] bg-[var(--bg-secondary)] px-3 text-xs text-[var(--text-primary)]"
              >
                {allBuilds.map((b) => (
                  <option key={b.buildId} value={b.buildId}>
                    {b.title}
                    {b.primaryPosition ? ` (${b.primaryPosition})` : ""}
                  </option>
                ))}
              </select>
              {selectedIds.length > 2 ? (
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  onClick={() =>
                    setSelectedIds((prev) => prev.filter((_, i) => i !== idx))
                  }
                  aria-label="Remover coluna"
                >
                  <X className="h-4 w-4" />
                </Button>
              ) : null}
            </div>
          ))}
        </CardContent>
      </Card>

      {selectedBuilds.length < 2 ? (
        <EmptyState
          icon={GitCompare}
          title="Selecione pelo menos 2 builds"
          description="Publique uma segunda build ou adicione outra coluna acima para visualizar a comparação lado a lado."
        />
      ) : (
        <div className="space-y-6">
          {/* Tabela Unificada de Ficha Técnica + Atributos */}
          <div className="overflow-x-auto rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)]">
            <table className="w-full min-w-[640px] border-collapse text-sm">
              <thead>
                <tr className="border-b border-[var(--border-default)] bg-[var(--bg-secondary)]">
                  <th className="w-52 px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                    Critério
                  </th>
                  {selectedBuilds.map((b) => (
                    <th key={b.buildId} className="px-4 py-3 text-left align-top">
                      <Link
                        href={`/builds/${b.slug}`}
                        className="block text-sm font-bold hover:text-[var(--accent-primary)]"
                      >
                        {b.title}
                      </Link>
                      <div className="mt-1 flex flex-wrap gap-1">
                        {b.primaryPosition ? (
                          <Badge className="text-[11px]">{b.primaryPosition}</Badge>
                        ) : null}
                        {b.buildStatusName ? (
                          <Badge className="text-[11px]">
                            <span
                              className="h-2 w-2 rounded-full"
                              style={{
                                backgroundColor: b.buildStatusColor || "#C4F82A",
                              }}
                            />
                            {b.buildStatusName}
                          </Badge>
                        ) : null}
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody className="divide-y divide-[var(--border-default)] text-xs">
                {/* Ficha Técnica */}
                {specRows.map((row) => (
                  <tr key={row.label}>
                    <td className="bg-[var(--bg-secondary)]/40 px-4 py-2.5 font-medium text-[var(--text-secondary)]">
                      {row.label}
                    </td>
                    {selectedBuilds.map((b) => {
                      const val = row.render(b);
                      const isMissing = val === "Não informado";
                      return (
                        <td
                          key={b.buildId}
                          className={`px-4 py-2.5 tabular-nums ${
                            isMissing
                              ? "italic text-[var(--text-secondary)]"
                              : "font-medium"
                          }`}
                        >
                          {val}
                        </td>
                      );
                    })}
                  </tr>
                ))}

                {/* Seção Atributos */}
                {attributeMatrix.length > 0 ? (
                  <>
                    <tr className="bg-[var(--bg-secondary)]">
                      <td
                        colSpan={selectedBuilds.length + 1}
                        className="px-4 py-2 text-[11px] font-bold uppercase tracking-wider text-[var(--accent-primary)]"
                      >
                        Comparação de Atributos (atributos vazios = Não informado)
                      </td>
                    </tr>
                    {attributeMatrix.map((row) => (
                      <tr key={row.key}>
                        <td className="bg-[var(--bg-secondary)]/40 px-4 py-2.5">
                          <span className="text-[11px] text-[var(--text-secondary)]">
                            {row.categoryName} ·{" "}
                          </span>
                          <span className="font-medium">{row.label}</span>
                        </td>
                        {row.cells.map((cell) => (
                          <td
                            key={cell.buildId}
                            className={`px-4 py-2.5 tabular-nums ${
                              cell.status === "best"
                                ? "bg-[#22C55E]/10 font-bold text-[#22C55E]"
                                : cell.status === "worst"
                                  ? "bg-[#EF4444]/10 font-semibold text-[#EF4444]"
                                  : cell.status === "missing"
                                    ? "italic text-[var(--text-secondary)]"
                                    : "font-medium"
                            }`}
                          >
                            {cell.value === null ? (
                              "Não informado"
                            ) : (
                              <span>
                                {cell.value}
                                {cell.deltaFromFirst !== null &&
                                cell.deltaFromFirst !== 0 ? (
                                  <span className="ml-1.5 text-[11px] opacity-80">
                                    ({cell.deltaFromFirst > 0 ? "+" : ""}
                                    {cell.deltaFromFirst})
                                  </span>
                                ) : null}
                              </span>
                            )}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </>
                ) : null}

                {/* Playstyles */}
                <tr>
                  <td className="bg-[var(--bg-secondary)]/40 px-4 py-3 font-medium text-[var(--text-secondary)] align-top">
                    Playstyles
                  </td>
                  {selectedBuilds.map((b) => (
                    <td key={b.buildId} className="px-4 py-3 align-top">
                      {b.playstyles.length === 0 ? (
                        <span className="italic text-[var(--text-secondary)]">
                          Não informado
                        </span>
                      ) : (
                        <div className="flex flex-wrap gap-1">
                          {b.playstyles.map((ps) => (
                            <Badge
                              key={ps.id}
                              className={
                                ps.variant === "plus"
                                  ? "border-[var(--accent-primary)]/40 text-[var(--accent-primary)]"
                                  : ""
                              }
                            >
                              {ps.name}
                              {ps.variant === "plus" ? "+" : ""}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </td>
                  ))}
                </tr>

                {/* Maestrias */}
                <tr>
                  <td className="bg-[var(--bg-secondary)]/40 px-4 py-3 font-medium text-[var(--text-secondary)] align-top">
                    Maestrias
                  </td>
                  {selectedBuilds.map((b) => (
                    <td key={b.buildId} className="px-4 py-3 align-top">
                      {b.masteries.length === 0 ? (
                        <span className="italic text-[var(--text-secondary)]">
                          Não informado
                        </span>
                      ) : (
                        <div className="flex flex-wrap gap-1">
                          {b.masteries.map((m) => (
                            <Badge key={m.id} className="tabular-nums">
                              {m.name} ({m.pointsCost} pts)
                            </Badge>
                          ))}
                        </div>
                      )}
                    </td>
                  ))}
                </tr>

                {/* Pontos Fortes e Fracos */}
                <tr>
                  <td className="bg-[var(--bg-secondary)]/40 px-4 py-3 font-medium text-[#22C55E] align-top">
                    Pontos fortes
                  </td>
                  {selectedBuilds.map((b) => (
                    <td key={b.buildId} className="px-4 py-3 align-top">
                      {b.strengths.length === 0 ? (
                        <span className="italic text-[var(--text-secondary)]">
                          Não informado
                        </span>
                      ) : (
                        <ul className="list-disc space-y-0.5 pl-4">
                          {b.strengths.map((s, i) => (
                            <li key={i}>{s}</li>
                          ))}
                        </ul>
                      )}
                    </td>
                  ))}
                </tr>

                <tr>
                  <td className="bg-[var(--bg-secondary)]/40 px-4 py-3 font-medium text-[#EF4444] align-top">
                    Pontos fracos
                  </td>
                  {selectedBuilds.map((b) => (
                    <td key={b.buildId} className="px-4 py-3 align-top">
                      {b.weaknesses.length === 0 ? (
                        <span className="italic text-[var(--text-secondary)]">
                          Não informado
                        </span>
                      ) : (
                        <ul className="list-disc space-y-0.5 pl-4">
                          {b.weaknesses.map((w, i) => (
                            <li key={i}>{w}</li>
                          ))}
                        </ul>
                      )}
                    </td>
                  ))}
                </tr>

                {/* Prints */}
                <tr>
                  <td className="bg-[var(--bg-secondary)]/40 px-4 py-3 font-medium text-[var(--text-secondary)] align-top">
                    Prints
                  </td>
                  {selectedBuilds.map((b) => (
                    <td key={b.buildId} className="px-4 py-3 align-top">
                      {b.printMediaIds.length === 0 ? (
                        <span className="italic text-[var(--text-secondary)]">
                          Sem prints
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => openPrints(b)}
                          className="font-medium text-[var(--accent-primary)] hover:underline cursor-pointer"
                        >
                          Ver {b.printMediaIds.length} print(s) com zoom
                        </button>
                      )}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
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
