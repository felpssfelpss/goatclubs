"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Image as ImageIcon, Save, Send, Star, X } from "lucide-react";
import { toast } from "sonner";
import type {
  BoardArrow,
  categories as categoriesTable,
  formations as formationsTable,
  gameVersions as gameVersionsTable,
  posts as postsTable,
  tactics as tacticsTable,
  tags as tagsTable,
} from "@/db/schema";
import {
  createPlayersFromTemplate,
  type PitchPlayer,
} from "@/modules/tactics/presets";
import { saveTacticAction } from "@/modules/tactics/actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Textarea } from "@/components/ui/input";
import { NotionEditor } from "@/components/editor/notion-editor";
import { MediaPickerModal } from "@/components/media/media-picker-modal";
import {
  TacticalBoard,
  type BuildSelectOption,
} from "@/components/tactics/tactical-board";

interface TacticEditorFormProps {
  initialPost?: typeof postsTable.$inferSelect | null;
  initialTactic?: typeof tacticsTable.$inferSelect | null;
  initialFormation?: typeof formationsTable.$inferSelect | null;
  initialPlayers?: PitchPlayer[];
  initialArrows?: BoardArrow[];
  initialTagIds?: string[];
  categories: Array<typeof categoriesTable.$inferSelect>;
  tags: Array<typeof tagsTable.$inferSelect>;
  gameVersions: Array<typeof gameVersionsTable.$inferSelect>;
  buildOptions: BuildSelectOption[];
}

export function TacticEditorForm({
  initialPost,
  initialTactic,
  initialFormation,
  initialPlayers,
  initialArrows = [],
  initialTagIds = [],
  categories,
  tags,
  gameVersions,
  buildOptions,
}: TacticEditorFormProps) {
  const router = useRouter();
  const [postId, setPostId] = React.useState<string | undefined>(initialPost?.id);
  const [title, setTitle] = React.useState(initialPost?.title || "");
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
  const [coverPickerOpen, setCoverPickerOpen] = React.useState(false);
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

  const [isStartingLineup, setIsStartingLineup] = React.useState(
    initialTactic?.isStartingLineup ?? false,
  );
  const [formationCode, setFormationCode] = React.useState(
    initialFormation?.code || "4-3-3",
  );
  const [formationName, setFormationName] = React.useState(
    initialFormation?.name || "4-3-3 Ofensivo",
  );
  const [players, setPlayers] = React.useState<PitchPlayer[]>(
    initialPlayers && initialPlayers.length > 0
      ? initialPlayers
      : createPlayersFromTemplate("4-3-3"),
  );
  const [arrows, setArrows] = React.useState<BoardArrow[]>(initialArrows);

  const [playStyle, setPlayStyle] = React.useState(initialTactic?.playStyle || "");
  const [offensiveStrategy, setOffensiveStrategy] = React.useState(
    initialTactic?.offensiveStrategy || "",
  );
  const [defensiveStrategy, setDefensiveStrategy] = React.useState(
    initialTactic?.defensiveStrategy || "",
  );
  const [strengthsText, setStrengthsText] = React.useState(
    (initialTactic?.strengths || []).join("\n"),
  );
  const [weaknessesText, setWeaknessesText] = React.useState(
    (initialTactic?.weaknesses || []).join("\n"),
  );
  const [saving, setSaving] = React.useState(false);

  async function handleSave(overrideStatus?: "draft" | "published") {
    if (!title.trim()) {
      toast.error("Informe o nome da tática.");
      return;
    }

    setSaving(true);
    try {
      const targetStatus = overrideStatus ?? status;
      const res = await saveTacticAction({
        postId,
        title: title.trim(),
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
        isPinned: false,
        isFeatured: false,
        isStartingLineup,
        formationCode: formationCode.trim() || "Custom",
        formationName: formationName.trim() || formationCode || "Formação",
        players: players.map((p) => ({
          shirtNumber: p.shirtNumber ?? null,
          labelName: p.labelName || null,
          positionCode: p.positionCode || "MC",
          xPercent: p.xPercent,
          yPercent: p.yPercent,
          markerColor: p.markerColor,
          instructions: p.instructions || null,
          recommendedBuildId: p.recommendedBuildId || null,
        })),
        arrows,
        playStyle: playStyle.trim() || null,
        offensiveStrategy: offensiveStrategy.trim() || null,
        defensiveStrategy: defensiveStrategy.trim() || null,
        strengths: strengthsText
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean),
        weaknesses: weaknessesText
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean),
      });

      if (!res.ok) {
        toast.error(res.error);
        return;
      }

      const wasNew = !postId;
      setPostId(res.post.id);
      setStatus(res.post.status);
      toast.success(
        targetStatus === "published"
          ? "Tática e prancheta publicadas!"
          : "Rascunho da tática salvo!",
      );
      if (wasNew) {
        router.replace(`/admin/taticas/${res.post.id}`);
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)] px-4 py-3">
        <Link
          href="/admin/taticas"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <ArrowLeft className="h-4 w-4" />
          Voltar para Táticas
        </Link>
        <div className="flex gap-2">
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
            {status === "published" ? "Atualizar Tática" : "Publicar Tática"}
          </Button>
        </div>
      </div>

      {/* Cabeçalho */}
      <div className="grid gap-4 rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)] p-5 sm:grid-cols-3">
        <div className="sm:col-span-2 space-y-2">
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Nome da Tática (ex.: 3-5-2 Pressão Alta 11v11)..."
            className="h-11 text-xl font-bold"
          />
          <Textarea
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="Descrição resumida da proposta tática..."
            className="min-h-14"
          />
        </div>
        <div className="space-y-2 text-xs">
          <Input
            value={formationCode}
            onChange={(e) => setFormationCode(e.target.value)}
            placeholder="Código (ex.: 4-3-3)"
          />
          <Input
            value={formationName}
            onChange={(e) => setFormationName(e.target.value)}
            placeholder="Nome da Formação"
          />
          <Input
            value={playStyle}
            onChange={(e) => setPlayStyle(e.target.value)}
            placeholder="Estilo de jogo (ex.: Posse / Contra-ataque)"
          />
          <div className="grid grid-cols-2 gap-2">
            <select
              value={visibility}
              onChange={(e) =>
                setVisibility(
                  e.target.value as "public" | "private" | "unlisted",
                )
              }
              className="h-9 rounded-lg border border-[var(--border-default)] bg-[var(--bg-primary)] px-2 text-xs"
            >
              <option value="public">Pública</option>
              <option value="unlisted">Não listada</option>
              <option value="private">Privada</option>
            </select>
            <select
              value={gameVersionId}
              onChange={(e) => setGameVersionId(e.target.value)}
              className="h-9 rounded-lg border border-[var(--border-default)] bg-[var(--bg-primary)] px-2 text-xs"
            >
              <option value="">Patch (opcional)</option>
              {gameVersions.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.code}
                </option>
              ))}
            </select>
          </div>
          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="h-9 w-full rounded-lg border border-[var(--border-default)] bg-[var(--bg-primary)] px-2 text-xs"
          >
            <option value="">Categoria (opcional)</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setIsStartingLineup((prev) => !prev)}
            className={`flex w-full items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-xs font-medium transition-colors cursor-pointer ${
              isStartingLineup
                ? "border-[var(--accent-primary)] bg-[var(--accent-primary)]/15 text-[var(--accent-primary)]"
                : "border-[var(--border-default)] bg-[var(--bg-primary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            <span className="flex items-center gap-1.5">
              <Star
                className={`h-3.5 w-3.5 ${isStartingLineup ? "fill-current" : ""}`}
              />
              Formação Titular
            </span>
            <span className="text-[11px] font-semibold">
              {isStartingLineup ? "Ativa" : "Definir"}
            </span>
          </button>

          {/* Foto de Capa */}
          <div className="space-y-2 rounded-lg border border-[var(--border-default)] bg-[var(--bg-primary)] p-2.5">
            {coverMediaId ? (
              <div className="relative overflow-hidden rounded-md border border-[var(--border-default)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`/api/media/${coverMediaId}/file?variant=thumb`}
                  alt="Capa da Tática"
                  className="aspect-video w-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => setCoverMediaId(null)}
                  className="absolute right-1.5 top-1.5 rounded bg-black/75 p-1 text-white hover:bg-black cursor-pointer"
                  title="Remover capa"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ) : null}
            <Button
              type="button"
              size="sm"
              variant="secondary"
              className="w-full"
              onClick={() => setCoverPickerOpen(true)}
            >
              <ImageIcon className="h-3.5 w-3.5" />
              {coverMediaId ? "Trocar foto de capa" : "Foto de capa (opcional)"}
            </Button>
            <p className="text-[10px] text-[var(--text-secondary)]">
              Sem capa, a 1ª imagem das anotações será usada automaticamente.
            </p>
          </div>
        </div>
      </div>

      {/* Prancheta Tática Interativa */}
      <TacticalBoard
        editable
        isStartingLineup={isStartingLineup}
        formationCode={formationCode}
        formationName={formationName}
        players={players}
        arrows={arrows}
        buildOptions={buildOptions}
        onChangeFormation={(code, name, nextPlayers) => {
          setFormationCode(code);
          setFormationName(name);
          setPlayers(nextPlayers);
        }}
        onChangePlayers={setPlayers}
        onChangeArrows={setArrows}
      />

      {/* Estratégias Ofensiva/Defensiva e Pontos Fortes/Fracos */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Estratégias e Análise Coletiva (opcional)
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 text-xs sm:grid-cols-2">
          <div className="space-y-1">
            <label className="text-[var(--text-secondary)]">
              Estratégia Ofensiva
            </label>
            <Textarea
              value={offensiveStrategy}
              onChange={(e) => setOffensiveStrategy(e.target.value)}
              className="min-h-24"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[var(--text-secondary)]">
              Estratégia Defensiva
            </label>
            <Textarea
              value={defensiveStrategy}
              onChange={(e) => setDefensiveStrategy(e.target.value)}
              className="min-h-24"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[var(--text-secondary)]">
              Pontos Fortes (1 por linha)
            </label>
            <Textarea
              value={strengthsText}
              onChange={(e) => setStrengthsText(e.target.value)}
              className="min-h-20"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[var(--text-secondary)]">
              Pontos Fracos (1 por linha)
            </label>
            <Textarea
              value={weaknessesText}
              onChange={(e) => setWeaknessesText(e.target.value)}
              className="min-h-20"
            />
          </div>
        </CardContent>
      </Card>

      {/* Tags */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Tags ({selectedTagIds.length})</CardTitle>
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
                    active ? prev.filter((id) => id !== tag.id) : [...prev, tag.id],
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

      {/* Conteúdo Rico e Prints */}
      <div className="space-y-2">
        <h3 className="text-sm font-semibold">
          Anotações Adicionais e Prints (Ctrl + V)
        </h3>
        <NotionEditor
          initialContent={contentJson}
          onChange={setContentJson}
          placeholder="Cole prints das configurações táticas do EA FC 27 ou detalhe movimentações..."
        />
      </div>

      <MediaPickerModal
        open={coverPickerOpen}
        title="Selecionar foto de capa da Tática"
        onClose={() => setCoverPickerOpen(false)}
        onSelect={(item) => setCoverMediaId(item.id)}
      />
    </div>
  );
}
