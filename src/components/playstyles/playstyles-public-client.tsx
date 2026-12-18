"use client";

import * as React from "react";
import Link from "next/link";
import { Building2, GitCompare, Search } from "lucide-react";
import type { PlaystyleRow } from "@/modules/playstyles/queries";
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

interface PlaystylesPublicClientProps {
  playstyles: PlaystyleRow[];
  isAdmin: boolean;
}

export function PlaystylesPublicClient({
  playstyles,
  isAdmin,
}: PlaystylesPublicClientProps) {
  const [tab, setTab] = React.useState<"catalog" | "compare">("catalog");
  const [search, setSearch] = React.useState("");
  const [categoryFilter, setCategoryFilter] = React.useState("");
  const [positionFilter, setPositionFilter] = React.useState("");
  const [variantFilter, setVariantFilter] = React.useState<"all" | "normal" | "plus">(
    "all",
  );

  // Comparação Normal vs Plus
  const [selectedLeftId, setSelectedLeftId] = React.useState<string>("");
  const [selectedRightId, setSelectedRightId] = React.useState<string>("");

  const [lightboxImages, setLightboxImages] = React.useState<LightboxImageItem[]>(
    [],
  );
  const [lightboxIndex, setLightboxIndex] = React.useState<number | null>(null);

  const byId = React.useMemo(
    () => new Map(playstyles.map((p) => [p.id, p])),
    [playstyles],
  );

  const uniqueCategories = React.useMemo(
    () =>
      [...new Set(playstyles.map((p) => p.category).filter((v): v is string => Boolean(v)))].sort(),
    [playstyles],
  );
  const uniquePositions = React.useMemo(
    () =>
      [...new Set(playstyles.flatMap((p) => p.recommendedPositions || []))].sort(),
    [playstyles],
  );

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return playstyles.filter((p) => {
      if (categoryFilter && p.category !== categoryFilter) return false;
      if (positionFilter && !(p.recommendedPositions || []).includes(positionFilter))
        return false;
      if (variantFilter !== "all" && p.variant !== variantFilter) return false;
      if (q) {
        const hay = [
          p.name,
          p.description || "",
          p.benefits || "",
          p.category || "",
          ...(p.recommendedPositions || []),
          ...(p.relatedArchetypes || []),
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [playstyles, search, categoryFilter, positionFilter, variantFilter]);

  function openComparePair(p: PlaystyleRow) {
    if (p.variant === "normal") {
      setSelectedLeftId(p.id);
      setSelectedRightId(p.pairedPlaystyleId || "");
    } else {
      setSelectedLeftId(p.pairedPlaystyleId || "");
      setSelectedRightId(p.id);
    }
    setTab("compare");
  }

  function openPrints(p: PlaystyleRow) {
    const ids = [
      ...(p.imageMediaId ? [p.imageMediaId] : []),
      ...(p.galleryMediaIds || []),
    ];
    if (ids.length === 0) return;
    setLightboxImages(
      ids.map((id, i) => ({
        id,
        displayName: `${p.name} — Print ${i + 1}`,
        originalUrl: `/api/media/${id}/file`,
        downloadUrl: `/api/media/${id}/file?download=1`,
      })),
    );
    setLightboxIndex(0);
  }

  const leftItem = selectedLeftId ? byId.get(selectedLeftId) || null : null;
  const rightItem = selectedRightId ? byId.get(selectedRightId) || null : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-default)] pb-3">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab("catalog")}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium cursor-pointer ${
              tab === "catalog"
                ? "bg-[var(--accent-primary)] text-[var(--accent-foreground)] font-semibold"
                : "border border-[var(--border-default)] bg-[var(--bg-secondary)] text-[var(--text-secondary)]"
            }`}
          >
            <Building2 className="h-4 w-4" />
            Instalações ({playstyles.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("compare")}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium cursor-pointer ${
              tab === "compare"
                ? "bg-[var(--accent-primary)] text-[var(--accent-foreground)] font-semibold"
                : "border border-[var(--border-default)] bg-[var(--bg-secondary)] text-[var(--text-secondary)]"
            }`}
          >
            <GitCompare className="h-4 w-4" />
            Comparar Normal vs Plus
          </button>
        </div>

        {isAdmin ? (
          <Link
            href="/admin/playstyles"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] px-3 text-xs font-medium hover:border-[var(--accent-primary)]/50"
          >
            Gerenciar no Admin
          </Link>
        ) : null}
      </div>

      {playstyles.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="Nenhuma instalação cadastrada ainda"
          description="Todo o catálogo de instalações é personalizável pelo painel administrativo sem listas fixas no código."
          action={
            isAdmin ? (
              <Link
                href="/admin/playstyles"
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-[var(--accent-primary)] px-4 text-sm font-semibold text-[var(--accent-foreground)]"
              >
                Cadastrar Instalações
              </Link>
            ) : undefined
          }
        />
      ) : tab === "catalog" ? (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)] p-3.5">
            <div className="relative flex-1 min-w-52">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Pesquisar instalação..."
                className="h-9 pl-9"
              />
            </div>

            <select
              value={variantFilter}
              onChange={(e) =>
                setVariantFilter(e.target.value as "all" | "normal" | "plus")
              }
              className="h-9 rounded-lg border border-[var(--border-default)] bg-[var(--bg-primary)] px-3 text-xs"
            >
              <option value="all">Normal e Plus</option>
              <option value="normal">Somente Normal</option>
              <option value="plus">Somente Plus (+)</option>
            </select>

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
                {uniquePositions.map((pos) => (
                  <option key={pos} value={pos}>
                    {pos}
                  </option>
                ))}
              </select>
            ) : null}
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              icon={Search}
              title="Nenhum Playstyle encontrado"
              description="Ajuste os filtros selecionados para ver mais resultados."
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((p) => {
                const printCount =
                  (p.imageMediaId ? 1 : 0) + (p.galleryMediaIds?.length || 0);
                return (
                  <Card key={p.id} className="flex flex-col">
                    <CardHeader className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          {p.iconMediaId ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={`/api/media/${p.iconMediaId}/file?variant=thumb`}
                              alt={p.name}
                              className="h-10 w-10 rounded-lg border border-[var(--border-default)] object-cover"
                            />
                          ) : (
                            <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--border-default)] bg-[var(--bg-secondary)] text-[var(--accent-primary)]">
                              <Building2 className="h-5 w-5" />
                            </div>
                          )}
                          <div>
                            <CardTitle className="text-base">{p.name}</CardTitle>
                            {p.category ? (
                              <Badge className="mt-1">{p.category}</Badge>
                            ) : null}
                          </div>
                        </div>

                        <Badge
                          className={
                            p.variant === "plus"
                              ? "border-[var(--accent-primary)]/50 bg-[var(--accent-primary)]/15 text-[var(--accent-primary)] font-bold"
                              : ""
                          }
                        >
                          {p.variant === "plus" ? "PlayStyle+" : "Normal"}
                        </Badge>
                      </div>
                      {p.description ? (
                        <CardDescription>{p.description}</CardDescription>
                      ) : null}
                    </CardHeader>

                    <CardContent className="flex-1 space-y-2.5 text-xs">
                      {p.benefits ? (
                        <div>
                          <p className="font-semibold text-[var(--text-primary)]">
                            Benefícios
                          </p>
                          <p className="text-[var(--text-secondary)]">
                            {p.benefits}
                          </p>
                        </div>
                      ) : null}

                      {p.requirements ? (
                        <div>
                          <p className="font-semibold text-[var(--text-primary)]">
                            Requisitos
                          </p>
                          <p className="text-[var(--text-secondary)]">
                            {p.requirements}
                          </p>
                        </div>
                      ) : null}

                      {p.recommendedPositions.length > 0 ? (
                        <div className="flex flex-wrap gap-1 pt-1">
                          {p.recommendedPositions.map((pos) => (
                            <Badge key={pos}>{pos}</Badge>
                          ))}
                        </div>
                      ) : null}

                      <div className="flex flex-wrap items-center gap-3 pt-2">
                        {p.pairedPlaystyleId ? (
                          <button
                            type="button"
                            onClick={() => openComparePair(p)}
                            className="inline-flex items-center gap-1 font-medium text-[var(--accent-primary)] hover:underline cursor-pointer"
                          >
                            <GitCompare className="h-3.5 w-3.5" />
                            Comparar Normal vs Plus
                          </button>
                        ) : null}
                        {printCount > 0 ? (
                          <button
                            type="button"
                            onClick={() => openPrints(p)}
                            className="font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:underline cursor-pointer"
                          >
                            Ver {printCount} print(s)
                          </button>
                        ) : null}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* COMPARAÇÃO LADO A LADO NORMAL VS PLUS */
        <div className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm text-[var(--text-secondary)]">
                  Versão 1 (Normal)
                </CardTitle>
                <select
                  value={selectedLeftId}
                  onChange={(e) => setSelectedLeftId(e.target.value)}
                  className="h-10 w-full rounded-lg border border-[var(--border-default)] bg-[var(--bg-secondary)] px-3 text-sm"
                >
                  <option value="">Selecione um Playstyle...</option>
                  {playstyles.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.variant === "plus" ? "PlayStyle+" : "Normal"})
                    </option>
                  ))}
                </select>
              </CardHeader>
              {leftItem ? (
                <CardContent className="space-y-3 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="font-bold">{leftItem.name}</span>
                    <Badge>
                      {leftItem.variant === "plus" ? "PlayStyle+" : "Normal"}
                    </Badge>
                  </div>
                  <p className="text-[var(--text-secondary)]">
                    {leftItem.description || "Sem descrição."}
                  </p>
                  <div className="rounded-lg bg-[var(--bg-secondary)] p-3 text-xs">
                    <p className="font-semibold">Benefícios</p>
                    <p className="mt-1 text-[var(--text-secondary)]">
                      {leftItem.benefits || "Não informado"}
                    </p>
                  </div>
                  <div className="rounded-lg bg-[var(--bg-secondary)] p-3 text-xs">
                    <p className="font-semibold">Requisitos</p>
                    <p className="mt-1 text-[var(--text-secondary)]">
                      {leftItem.requirements || "Não informado"}
                    </p>
                  </div>
                </CardContent>
              ) : null}
            </Card>

            <Card className="border-[var(--accent-primary)]/40">
              <CardHeader>
                <CardTitle className="text-sm text-[var(--accent-primary)]">
                  Versão 2 (PlayStyle+)
                </CardTitle>
                <select
                  value={selectedRightId}
                  onChange={(e) => setSelectedRightId(e.target.value)}
                  className="h-10 w-full rounded-lg border border-[var(--border-default)] bg-[var(--bg-secondary)] px-3 text-sm"
                >
                  <option value="">Selecione um Playstyle...</option>
                  {playstyles.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.variant === "plus" ? "PlayStyle+" : "Normal"})
                    </option>
                  ))}
                </select>
              </CardHeader>
              {rightItem ? (
                <CardContent className="space-y-3 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="font-bold">{rightItem.name}</span>
                    <Badge className="border-[var(--accent-primary)]/50 bg-[var(--accent-primary)]/15 text-[var(--accent-primary)]">
                      {rightItem.variant === "plus" ? "PlayStyle+" : "Normal"}
                    </Badge>
                  </div>
                  <p className="text-[var(--text-secondary)]">
                    {rightItem.description || "Sem descrição."}
                  </p>
                  <div className="rounded-lg bg-[var(--bg-secondary)] p-3 text-xs">
                    <p className="font-semibold">Benefícios</p>
                    <p className="mt-1 text-[var(--text-secondary)]">
                      {rightItem.benefits || "Não informado"}
                    </p>
                  </div>
                  <div className="rounded-lg bg-[var(--bg-secondary)] p-3 text-xs">
                    <p className="font-semibold">Requisitos</p>
                    <p className="mt-1 text-[var(--text-secondary)]">
                      {rightItem.requirements || "Não informado"}
                    </p>
                  </div>
                </CardContent>
              ) : null}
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
