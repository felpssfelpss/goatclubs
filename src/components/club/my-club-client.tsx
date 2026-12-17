"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  ExternalLink,
  Globe,
  ImagePlus,
  LayoutGrid,
  Lock,
  Pencil,
  Plus,
  Save,
  Settings,
  Shield,
  SlidersHorizontal,
  Star,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import type { clubs as clubsTable } from "@/db/schema";
import type {
  ClubBuildOption,
  ClubLinkedTacticView,
  ClubPlayerView,
} from "@/modules/club/queries";
import {
  deleteClubPlayerAction,
  reorderClubPlayersAction,
  saveClubAction,
  saveClubPlayerAction,
} from "@/modules/club/actions";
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
import { MediaPickerModal } from "@/components/media/media-picker-modal";

type ClubRecord = typeof clubsTable.$inferSelect;

interface MyClubClientProps {
  isAdmin: boolean;
  isHiddenPrivate: boolean;
  initialClub: ClubRecord | null;
  initialCrestUrl: string | null;
  initialPlayers: ClubPlayerView[];
  initialLinkedTactics: ClubLinkedTacticView[];
  availableBuilds: ClubBuildOption[];
  availableTactics: ClubLinkedTacticView[];
}

interface PlayerFormState {
  playerId?: string;
  playerName: string;
  primaryPosition: string;
  secondaryPositionsText: string;
  roleNotes: string;
  assignedBuildId: string;
  tacticalInstructions: string;
}

const EMPTY_PLAYER_FORM: PlayerFormState = {
  playerName: "",
  primaryPosition: "",
  secondaryPositionsText: "",
  roleNotes: "",
  assignedBuildId: "",
  tacticalInstructions: "",
};

export function MyClubClient({
  isAdmin,
  isHiddenPrivate,
  initialClub,
  initialCrestUrl,
  initialPlayers,
  initialLinkedTactics,
  availableBuilds,
  availableTactics,
}: MyClubClientProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = React.useState<
    "overview" | "squad" | "strategies" | "settings"
  >("overview");

  // Estado do formulário do clube
  const [clubId, setClubId] = React.useState<string | undefined>(
    initialClub?.id,
  );
  const [name, setName] = React.useState(initialClub?.name || "");
  const [crestMediaId, setCrestMediaId] = React.useState<string | null>(
    initialClub?.crestMediaId || null,
  );
  const [crestUrl, setCrestUrl] = React.useState<string | null>(initialCrestUrl);
  const [description, setDescription] = React.useState(
    initialClub?.description || "",
  );
  const [visibility, setVisibility] = React.useState<"public" | "private">(
    initialClub?.visibility || "private",
  );
  const [notes, setNotes] = React.useState(initialClub?.notes || "");
  const [linkedTacticIds, setLinkedTacticIds] = React.useState<string[]>(
    initialClub?.strategiesJson?.linkedTacticIds || [],
  );
  const [offensivePlan, setOffensivePlan] = React.useState(
    initialClub?.strategiesJson?.offensivePlan || "",
  );
  const [defensivePlan, setDefensivePlan] = React.useState(
    initialClub?.strategiesJson?.defensivePlan || "",
  );
  const [setPieces, setSetPieces] = React.useState(
    initialClub?.strategiesJson?.setPieces || "",
  );
  const [matchdayRules, setMatchdayRules] = React.useState(
    initialClub?.strategiesJson?.matchdayRules || "",
  );
  const [savingClub, setSavingClub] = React.useState(false);
  const [crestPickerOpen, setCrestPickerOpen] = React.useState(false);

  // Estado do elenco
  const [players, setPlayers] = React.useState<ClubPlayerView[]>(initialPlayers);
  const [playerFormOpen, setPlayerFormOpen] = React.useState(false);
  const [playerForm, setPlayerForm] =
    React.useState<PlayerFormState>(EMPTY_PLAYER_FORM);
  const [savingPlayer, setSavingPlayer] = React.useState(false);
  const [deleteTarget, setDeleteTarget] = React.useState<ClubPlayerView | null>(
    null,
  );
  const [deletingPlayer, setDeletingPlayer] = React.useState(false);

  React.useEffect(() => {
    setPlayers(initialPlayers);
  }, [initialPlayers]);

  // Visitante tentando acessar clube privado
  if (isHiddenPrivate) {
    return (
      <div className="mx-auto max-w-2xl py-10">
        <EmptyState
          icon={Lock}
          title="Área do Clube Privada"
          description="As informações estratégicas, elenco e táticas deste clube estão configuradas como privadas pelo administrador."
          action={
            <Link
              href="/login"
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-[var(--accent-primary)] px-4 text-sm font-semibold text-[var(--accent-foreground)]"
            >
              Entrar como Administrador
            </Link>
          }
        />
      </div>
    );
  }

  async function handleSaveClub(e?: React.FormEvent) {
    e?.preventDefault();
    if (!name.trim()) {
      toast.error("Informe o nome do clube.");
      return;
    }

    setSavingClub(true);
    try {
      const res = await saveClubAction({
        clubId,
        name: name.trim(),
        crestMediaId,
        description: description.trim() || null,
        notes: notes.trim() || null,
        visibility,
        strategies: {
          linkedTacticIds,
          offensivePlan: offensivePlan.trim(),
          defensivePlan: defensivePlan.trim(),
          setPieces: setPieces.trim(),
          matchdayRules: matchdayRules.trim(),
        },
      });

      if (!res.ok) {
        toast.error(res.error);
        return;
      }

      const wasNew = !clubId;
      setClubId(res.club.id);
      toast.success(
        wasNew
          ? "Clube criado com sucesso!"
          : "Configurações do clube atualizadas!",
      );
      if (wasNew) {
        setActiveTab("overview");
      }
      router.refresh();
    } finally {
      setSavingClub(false);
    }
  }

  function openNewPlayerForm() {
    setPlayerForm(EMPTY_PLAYER_FORM);
    setPlayerFormOpen(true);
  }

  function openEditPlayerForm(player: ClubPlayerView) {
    setPlayerForm({
      playerId: player.id,
      playerName: player.playerName,
      primaryPosition: player.primaryPosition || "",
      secondaryPositionsText: player.secondaryPositions.join(", "),
      roleNotes: player.roleNotes || "",
      assignedBuildId: player.assignedBuildId || "",
      tacticalInstructions: player.tacticalInstructions || "",
    });
    setPlayerFormOpen(true);
  }

  async function handleSavePlayer(e: React.FormEvent) {
    e.preventDefault();
    if (!clubId) return;
    if (!playerForm.playerName.trim()) {
      toast.error("Informe o nome ou nick do jogador.");
      return;
    }

    setSavingPlayer(true);
    try {
      const secondaryPositions = playerForm.secondaryPositionsText
        .split(",")
        .map((s) => s.trim().toUpperCase())
        .filter(Boolean);

      const res = await saveClubPlayerAction({
        playerId: playerForm.playerId,
        clubId,
        playerName: playerForm.playerName.trim(),
        primaryPosition:
          playerForm.primaryPosition.trim().toUpperCase() || null,
        secondaryPositions,
        roleNotes: playerForm.roleNotes.trim() || null,
        assignedBuildId: playerForm.assignedBuildId || null,
        tacticalInstructions: playerForm.tacticalInstructions.trim() || null,
      });

      if (!res.ok) {
        toast.error(res.error);
        return;
      }

      toast.success(
        playerForm.playerId
          ? "Jogador atualizado no elenco!"
          : "Jogador adicionado ao elenco!",
      );
      setPlayerFormOpen(false);
      setPlayerForm(EMPTY_PLAYER_FORM);
      router.refresh();
    } finally {
      setSavingPlayer(false);
    }
  }

  async function handleMovePlayer(index: number, direction: -1 | 1) {
    if (!clubId) return;
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= players.length) return;

    const next = [...players];
    const [moved] = next.splice(index, 1);
    next.splice(targetIdx, 0, moved);
    setPlayers(next);

    const res = await reorderClubPlayersAction({
      clubId,
      orderedIds: next.map((p) => p.id),
    });
    if (!res.ok) {
      toast.error(res.error);
      setPlayers(players);
      return;
    }
    toast.success("Ordem do elenco salva.");
  }

  async function handleConfirmDeletePlayer() {
    if (!deleteTarget) return;
    setDeletingPlayer(true);
    try {
      const res = await deleteClubPlayerAction(deleteTarget.id);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      setPlayers((prev) => prev.filter((p) => p.id !== deleteTarget.id));
      setDeleteTarget(null);
      toast.success("Jogador removido do elenco.");
      router.refresh();
    } finally {
      setDeletingPlayer(false);
    }
  }

  // Nenhum clube cadastrado ainda
  if (!clubId) {
    if (!isAdmin) {
      return (
        <div className="mx-auto max-w-2xl py-10">
          <EmptyState
            icon={Shield}
            title="Nenhum clube configurado ainda"
            description="O administrador ainda não cadastrou a página do clube competitivo."
          />
        </div>
      );
    }

    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Configurar Meu Clube
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Cadastre o seu clube competitivo com escudo personalizado, elenco, builds dos jogadores, formações e estratégias privadas ou públicas.
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Identidade do Clube</CardTitle>
            <CardDescription>
              Você poderá gerenciar elenco, formações vinculadas e estratégias assim que salvar.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveClub} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[var(--text-secondary)]">
                    Nome do Clube *
                  </label>
                  <Input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ex.: GOAT Clubs FC"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[var(--text-secondary)]">
                    Visibilidade
                  </label>
                  <select
                    value={visibility}
                    onChange={(e) =>
                      setVisibility(e.target.value as "public" | "private")
                    }
                    className="h-10 w-full rounded-lg border border-[var(--border-default)] bg-[var(--bg-secondary)] px-3 text-sm"
                  >
                    <option value="private">
                      Privado (somente Administrador)
                    </option>
                    <option value="public">
                      Público (visível para visitantes)
                    </option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[var(--text-secondary)]">
                  Escudo do Clube (opcional)
                </label>
                <div className="flex items-center gap-3">
                  {crestUrl ? (
                    <div className="relative h-16 w-16 overflow-hidden rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)] p-1.5">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={crestUrl}
                        alt="Escudo do clube"
                        className="h-full w-full object-contain"
                      />
                    </div>
                  ) : (
                    <div className="flex h-16 w-16 items-center justify-center rounded-xl border border-dashed border-[var(--border-default)] bg-[var(--bg-secondary)] text-[var(--text-secondary)]">
                      <Shield className="h-6 w-6" />
                    </div>
                  )}
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={() => setCrestPickerOpen(true)}
                    >
                      <ImagePlus className="h-3.5 w-3.5" />
                      Escolher Escudo
                    </Button>
                    {crestUrl ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          setCrestMediaId(null);
                          setCrestUrl(null);
                        }}
                      >
                        Remover
                      </Button>
                    ) : null}
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[var(--text-secondary)]">
                  Descrição (opcional)
                </label>
                <Textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Proposta do clube, competições que disputa, horários de treino..."
                  className="min-h-24"
                />
              </div>

              <Button type="submit" disabled={savingClub}>
                <Save className="h-4 w-4" />
                {savingClub ? "Criando..." : "Criar Meu Clube"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <MediaPickerModal
          open={crestPickerOpen}
          title="Escolher Escudo do Clube"
          onClose={() => setCrestPickerOpen(false)}
          onSelect={(item) => {
            setCrestMediaId(item.id);
            setCrestUrl(`/api/media/${item.id}/file`);
            setCrestPickerOpen(false);
          }}
        />
      </div>
    );
  }

  // Lista efetiva de táticas vinculadas para exibição
  const displayedTactics = isAdmin
    ? availableTactics.filter((t) => linkedTacticIds.includes(t.tacticId))
    : initialLinkedTactics;

  const hasStrategyText = Boolean(
    offensivePlan.trim() ||
      defensivePlan.trim() ||
      setPieces.trim() ||
      matchdayRules.trim() ||
      notes.trim(),
  );

  return (
    <div className="space-y-6">
      {/* Cabeçalho do Clube */}
      <section className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-secondary)] p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-2">
              {crestUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={crestUrl}
                  alt={`Escudo ${name}`}
                  className="h-full w-full object-contain"
                />
              ) : (
                <Shield className="h-9 w-9 text-[var(--accent-primary)]" />
              )}
            </div>
            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-bold tracking-tight">{name}</h1>
                <Badge
                  className={
                    visibility === "public"
                      ? "inline-flex items-center gap-1 border-[#22C55E]/40 bg-[#22C55E]/15 text-[#22C55E]"
                      : "inline-flex items-center gap-1 border-[#F59E0B]/40 bg-[#F59E0B]/15 text-[#F59E0B]"
                  }
                >
                  {visibility === "public" ? (
                    <>
                      <Globe className="h-3 w-3" />
                      Público
                    </>
                  ) : (
                    <>
                      <Lock className="h-3 w-3" />
                      Privado
                    </>
                  )}
                </Badge>
              </div>
              {description ? (
                <p className="max-w-2xl text-sm text-[var(--text-secondary)]">
                  {description}
                </p>
              ) : null}
              <div className="flex flex-wrap gap-2 text-xs text-[var(--text-secondary)] tabular-nums">
                <span className="inline-flex items-center gap-1">
                  <Users className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                  {players.length} jogador(es) no elenco
                </span>
                <span>·</span>
                <span className="inline-flex items-center gap-1">
                  <LayoutGrid className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                  {displayedTactics.length} formação(ões) vinculada(s)
                </span>
              </div>
            </div>
          </div>

          {isAdmin ? (
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  setActiveTab("squad");
                  openNewPlayerForm();
                }}
              >
                <UserPlus className="h-3.5 w-3.5" />
                Adicionar Jogador
              </Button>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() => setActiveTab("settings")}
              >
                <Settings className="h-3.5 w-3.5" />
                Editar Clube
              </Button>
            </div>
          ) : null}
        </div>

        {/* Abas internas */}
        <div className="mt-5 flex flex-wrap gap-1.5 border-t border-[var(--border-default)] pt-4">
          {[
            { id: "overview" as const, label: "Visão Geral", icon: Shield },
            {
              id: "squad" as const,
              label: `Elenco (${players.length})`,
              icon: Users,
            },
            {
              id: "strategies" as const,
              label: "Formações & Estratégias",
              icon: BookOpen,
            },
            ...(isAdmin
              ? [
                  {
                    id: "settings" as const,
                    label: "Configurar Clube",
                    icon: Settings,
                  },
                ]
              : []),
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? "bg-[var(--accent-primary)] text-[var(--accent-foreground)] font-semibold"
                    : "bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* ABA: ELENCO (exibida em "overview" e "squad") */}
      {activeTab === "overview" || activeTab === "squad" ? (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-lg font-semibold tracking-tight">
              <Users className="h-5 w-5 text-[var(--accent-primary)]" />
              Elenco do Clube
            </h2>
            {isAdmin ? (
              <Button type="button" size="sm" onClick={openNewPlayerForm}>
                <Plus className="h-3.5 w-3.5" />
                Novo Jogador
              </Button>
            ) : null}
          </div>

          {/* Formulário inline de Jogador (Admin) */}
          {isAdmin && playerFormOpen ? (
            <Card className="border-[var(--accent-primary)]/50">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm">
                    {playerForm.playerId
                      ? "Editar Jogador do Elenco"
                      : "Adicionar Jogador ao Elenco"}
                  </CardTitle>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    onClick={() => setPlayerFormOpen(false)}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSavePlayer} className="space-y-3 text-xs">
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div className="space-y-1">
                      <label className="text-[var(--text-secondary)]">
                        Nome / Nick *
                      </label>
                      <Input
                        value={playerForm.playerName}
                        onChange={(e) =>
                          setPlayerForm((prev) => ({
                            ...prev,
                            playerName: e.target.value,
                          }))
                        }
                        placeholder="Ex.: Felps"
                        required
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[var(--text-secondary)]">
                        Posição Principal
                      </label>
                      <Input
                        value={playerForm.primaryPosition}
                        onChange={(e) =>
                          setPlayerForm((prev) => ({
                            ...prev,
                            primaryPosition: e.target.value.toUpperCase(),
                          }))
                        }
                        placeholder="Ex.: ATA, MC, ZAG"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[var(--text-secondary)]">
                        Posições Secundárias (vírgula)
                      </label>
                      <Input
                        value={playerForm.secondaryPositionsText}
                        onChange={(e) =>
                          setPlayerForm((prev) => ({
                            ...prev,
                            secondaryPositionsText: e.target.value,
                          }))
                        }
                        placeholder="Ex.: PE, MEI"
                      />
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1">
                      <label className="text-[var(--text-secondary)]">
                        Função Individual
                      </label>
                      <Input
                        value={playerForm.roleNotes}
                        onChange={(e) =>
                          setPlayerForm((prev) => ({
                            ...prev,
                            roleNotes: e.target.value,
                          }))
                        }
                        placeholder="Ex.: Capitão, Pivô, Batedor de faltas"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[var(--text-secondary)]">
                        Build do Jogador (opcional)
                      </label>
                      <select
                        value={playerForm.assignedBuildId}
                        onChange={(e) =>
                          setPlayerForm((prev) => ({
                            ...prev,
                            assignedBuildId: e.target.value,
                          }))
                        }
                        className="h-10 w-full rounded-lg border border-[var(--border-default)] bg-[var(--bg-secondary)] px-3 text-xs"
                      >
                        <option value="">Nenhuma build vinculada</option>
                        {availableBuilds.map((b) => (
                          <option key={b.buildId} value={b.buildId}>
                            {b.title}
                            {b.primaryPosition ? ` (${b.primaryPosition})` : ""}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[var(--text-secondary)]">
                      Instruções Táticas Individuais
                    </label>
                    <Textarea
                      value={playerForm.tacticalInstructions}
                      onChange={(e) =>
                        setPlayerForm((prev) => ({
                          ...prev,
                          tacticalInstructions: e.target.value,
                        }))
                      }
                      placeholder="Responsabilidades defensivas, movimentação sem bola, saída de bola..."
                      className="min-h-20"
                    />
                  </div>

                  <div className="flex justify-end gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={() => setPlayerFormOpen(false)}
                    >
                      Cancelar
                    </Button>
                    <Button type="submit" size="sm" disabled={savingPlayer}>
                      <Save className="h-3.5 w-3.5" />
                      {savingPlayer ? "Salvando..." : "Salvar Jogador"}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          ) : null}

          {players.length === 0 ? (
            <EmptyState
              icon={Users}
              title="Nenhum jogador cadastrado no elenco"
              description="Cadastre os jogadores do seu clube com posições, funções individuais, builds atribuídas e instruções táticas."
              action={
                isAdmin ? (
                  <Button type="button" onClick={openNewPlayerForm}>
                    <UserPlus className="h-4 w-4" />
                    Cadastrar Primeiro Jogador
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {players.map((player, index) => (
                <Card key={player.id} className="flex flex-col">
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {player.primaryPosition ? (
                            <Badge className="border-[var(--accent-primary)]/40 bg-[var(--accent-primary)]/15 text-[var(--accent-primary)] font-bold">
                              {player.primaryPosition}
                            </Badge>
                          ) : null}
                          {player.secondaryPositions.map((pos) => (
                            <Badge key={pos}>{pos}</Badge>
                          ))}
                        </div>
                        <CardTitle className="text-base">
                          {player.playerName}
                        </CardTitle>
                        {player.roleNotes ? (
                          <CardDescription>{player.roleNotes}</CardDescription>
                        ) : null}
                      </div>

                      {isAdmin ? (
                        <div className="flex items-center gap-0.5">
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            disabled={index === 0}
                            onClick={() => void handleMovePlayer(index, -1)}
                            title="Mover para cima"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            disabled={index === players.length - 1}
                            onClick={() => void handleMovePlayer(index, 1)}
                            title="Mover para baixo"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            onClick={() => openEditPlayerForm(player)}
                            title="Editar jogador"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            className="text-[#EF4444]"
                            onClick={() => setDeleteTarget(player)}
                            title="Remover jogador"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      ) : null}
                    </div>
                  </CardHeader>

                  <CardContent className="flex-1 space-y-3 text-xs">
                    {player.assignedBuildTitle && player.assignedBuildSlug ? (
                      <Link
                        href={`/builds/${player.assignedBuildSlug}`}
                        className="flex items-center justify-between gap-2 rounded-lg border border-[var(--accent-primary)]/30 bg-[var(--accent-primary)]/10 px-3 py-2 hover:border-[var(--accent-primary)]"
                      >
                        <span className="flex min-w-0 items-center gap-2 font-medium text-[var(--text-primary)]">
                          <SlidersHorizontal className="h-3.5 w-3.5 shrink-0 text-[var(--accent-primary)]" />
                          <span className="truncate">
                            Build: {player.assignedBuildTitle}
                          </span>
                        </span>
                        <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[var(--accent-primary)]" />
                      </Link>
                    ) : null}

                    {player.tacticalInstructions ? (
                      <div className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-secondary)] p-3">
                        <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                          Instruções Táticas
                        </p>
                        <p className="whitespace-pre-line text-xs text-[var(--text-primary)]">
                          {player.tacticalInstructions}
                        </p>
                      </div>
                    ) : null}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </section>
      ) : null}

      {/* ABA: FORMAÇÕES & ESTRATÉGIAS (exibida em "overview" e "strategies") */}
      {activeTab === "overview" || activeTab === "strategies" ? (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-lg font-semibold tracking-tight">
              <LayoutGrid className="h-5 w-5 text-[var(--accent-primary)]" />
              Formações e Estratégias do Clube
            </h2>
            {isAdmin ? (
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() => setActiveTab("settings")}
              >
                <Pencil className="h-3.5 w-3.5" />
                Editar Estratégias
              </Button>
            ) : null}
          </div>

          {/* Formações vinculadas */}
          {displayedTactics.length > 0 ? (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {displayedTactics.map((tactic) => (
                <Link
                  key={tactic.tacticId}
                  href={`/taticas/${tactic.slug}`}
                  className="block group"
                >
                  <Card className="h-full transition-colors group-hover:border-[var(--accent-primary)]/50">
                    <CardHeader className="space-y-2 pb-3">
                      <div className="flex flex-wrap gap-1.5">
                        {tactic.isStartingLineup ? (
                          <Badge className="inline-flex items-center gap-1 border-[var(--accent-primary)]/50 bg-[var(--accent-primary)]/15 text-[var(--accent-primary)] font-semibold">
                            <Star className="h-3 w-3 fill-current" />
                            Titular
                          </Badge>
                        ) : null}
                        {tactic.formationCode ? (
                          <Badge className="border-[var(--accent-primary)]/40 text-[var(--accent-primary)] font-bold">
                            {tactic.formationCode}
                          </Badge>
                        ) : null}
                        {tactic.playStyle ? (
                          <Badge>{tactic.playStyle}</Badge>
                        ) : null}
                      </div>
                      <CardTitle className="text-sm group-hover:text-[var(--accent-primary)]">
                        {tactic.title}
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="pt-0 text-xs text-[var(--text-secondary)]">
                      Abrir prancheta tática interativa →
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          ) : (
            <p className="text-xs text-[var(--text-secondary)]">
              Nenhuma formação vinculada ao clube ainda.
              {isAdmin
                ? " Selecione formações na aba Configurar Clube."
                : ""}
            </p>
          )}

          {/* Planos e Anotações */}
          {hasStrategyText ? (
            <div className="grid gap-4 md:grid-cols-2">
              {offensivePlan.trim() ? (
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm text-[var(--accent-primary)]">
                      Plano Ofensivo
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="whitespace-pre-line text-sm text-[var(--text-secondary)]">
                    {offensivePlan}
                  </CardContent>
                </Card>
              ) : null}
              {defensivePlan.trim() ? (
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm text-[#38BDF8]">
                      Plano Defensivo
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="whitespace-pre-line text-sm text-[var(--text-secondary)]">
                    {defensivePlan}
                  </CardContent>
                </Card>
              ) : null}
              {setPieces.trim() ? (
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm text-[#F59E0B]">
                      Bolas Paradas (Escanteios / Faltas)
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="whitespace-pre-line text-sm text-[var(--text-secondary)]">
                    {setPieces}
                  </CardContent>
                </Card>
              ) : null}
              {matchdayRules.trim() ? (
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm text-[#A855F7]">
                      Regras & Comunicação em Partida
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="whitespace-pre-line text-sm text-[var(--text-secondary)]">
                    {matchdayRules}
                  </CardContent>
                </Card>
              ) : null}
              {notes.trim() ? (
                <Card className="md:col-span-2">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">
                      Anotações Gerais do Clube
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="whitespace-pre-line text-sm text-[var(--text-secondary)]">
                    {notes}
                  </CardContent>
                </Card>
              ) : null}
            </div>
          ) : activeTab === "strategies" ? (
            <EmptyState
              icon={BookOpen}
              title="Nenhuma estratégia registrada"
              description="Registre planos ofensivos, defensivos, bolas paradas e anotações internas do clube."
            />
          ) : null}
        </section>
      ) : null}

      {/* ABA: CONFIGURAR CLUBE (Admin) */}
      {isAdmin && activeTab === "settings" ? (
        <form onSubmit={handleSaveClub} className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                Identidade e Visibilidade do Clube
              </CardTitle>
              <CardDescription>
                Configure nome, escudo personalizado e se visitantes podem visualizar o clube.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-xs">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1">
                  <label className="text-[var(--text-secondary)]">
                    Nome do Clube *
                  </label>
                  <Input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[var(--text-secondary)]">
                    Visibilidade
                  </label>
                  <select
                    value={visibility}
                    onChange={(e) =>
                      setVisibility(e.target.value as "public" | "private")
                    }
                    className="h-10 w-full rounded-lg border border-[var(--border-default)] bg-[var(--bg-secondary)] px-3 text-sm"
                  >
                    <option value="private">
                      Privado (somente Administrador)
                    </option>
                    <option value="public">
                      Público (visível para visitantes)
                    </option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[var(--text-secondary)]">
                  Escudo do Clube
                </label>
                <div className="flex items-center gap-3">
                  <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)] p-1.5">
                    {crestUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={crestUrl}
                        alt="Escudo"
                        className="h-full w-full object-contain"
                      />
                    ) : (
                      <Shield className="h-6 w-6 text-[var(--text-secondary)]" />
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={() => setCrestPickerOpen(true)}
                    >
                      <ImagePlus className="h-3.5 w-3.5" />
                      Escolher da Biblioteca
                    </Button>
                    {crestUrl ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          setCrestMediaId(null);
                          setCrestUrl(null);
                        }}
                      >
                        Remover Escudo
                      </Button>
                    ) : null}
                  </div>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[var(--text-secondary)]">Descrição</label>
                <Textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="min-h-20"
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                Formações Utilizadas pelo Clube
              </CardTitle>
              <CardDescription>
                Selecione as pranchetas táticas cadastradas que fazem parte do repertório do clube.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {availableTactics.length === 0 ? (
                <p className="text-xs text-[var(--text-secondary)]">
                  Nenhuma tática cadastrada ainda.{" "}
                  <Link
                    href="/admin/taticas/nova"
                    className="text-[var(--accent-primary)] underline"
                  >
                    Criar primeira tática
                  </Link>
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {availableTactics.map((tactic) => {
                    const selected = linkedTacticIds.includes(tactic.tacticId);
                    return (
                      <button
                        key={tactic.tacticId}
                        type="button"
                        onClick={() =>
                          setLinkedTacticIds((prev) =>
                            selected
                              ? prev.filter((id) => id !== tactic.tacticId)
                              : [...prev, tactic.tacticId],
                          )
                        }
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer ${
                          selected
                            ? "border-[var(--accent-primary)] bg-[var(--accent-primary)]/15 text-[var(--accent-primary)]"
                            : "border-[var(--border-default)] bg-[var(--bg-secondary)] text-[var(--text-secondary)]"
                        }`}
                      >
                        {tactic.isStartingLineup ? (
                          <Star className="h-3 w-3 fill-current" />
                        ) : null}
                        {tactic.formationCode ? `[${tactic.formationCode}] ` : ""}
                        {tactic.title}
                      </button>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                Estratégias e Anotações do Clube
              </CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 text-xs sm:grid-cols-2">
              <div className="space-y-1">
                <label className="text-[var(--text-secondary)]">
                  Plano Ofensivo
                </label>
                <Textarea
                  value={offensivePlan}
                  onChange={(e) => setOffensivePlan(e.target.value)}
                  className="min-h-24"
                  placeholder="Construção de jogadas, triângulos, inversões..."
                />
              </div>
              <div className="space-y-1">
                <label className="text-[var(--text-secondary)]">
                  Plano Defensivo
                </label>
                <Textarea
                  value={defensivePlan}
                  onChange={(e) => setDefensivePlan(e.target.value)}
                  className="min-h-24"
                  placeholder="Bloco de marcação, gatilhos de pressão, cobertura..."
                />
              </div>
              <div className="space-y-1">
                <label className="text-[var(--text-secondary)]">
                  Bolas Paradas
                </label>
                <Textarea
                  value={setPieces}
                  onChange={(e) => setSetPieces(e.target.value)}
                  className="min-h-24"
                  placeholder="Jogadas ensaiadas de escanteio, faltas e marcação..."
                />
              </div>
              <div className="space-y-1">
                <label className="text-[var(--text-secondary)]">
                  Regras & Comunicação em Partida
                </label>
                <Textarea
                  value={matchdayRules}
                  onChange={(e) => setMatchdayRules(e.target.value)}
                  className="min-h-24"
                  placeholder="Callouts, postura em campeonatos, substituições..."
                />
              </div>
              <div className="space-y-1 sm:col-span-2">
                <label className="text-[var(--text-secondary)]">
                  Anotações Gerais
                </label>
                <Textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="min-h-28"
                  placeholder="Notas livres sobre adversários, metas da temporada, calendário..."
                />
              </div>
            </CardContent>
          </Card>

          <div className="flex justify-end">
            <Button type="submit" disabled={savingClub}>
              <Save className="h-4 w-4" />
              {savingClub ? "Salvando..." : "Salvar Alterações do Clube"}
            </Button>
          </div>
        </form>
      ) : null}

      {/* Modal de Escudo */}
      <MediaPickerModal
        open={crestPickerOpen}
        title="Escolher Escudo do Clube"
        onClose={() => setCrestPickerOpen(false)}
        onSelect={(item) => {
          setCrestMediaId(item.id);
          setCrestUrl(`/api/media/${item.id}/file`);
          setCrestPickerOpen(false);
        }}
      />

      {/* Confirmação de Exclusão de Jogador */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Remover "${deleteTarget?.playerName || ""}" do elenco?`}
        description="O jogador será removido da lista do clube. A build vinculada a ele não será excluída."
        confirmLabel="Remover"
        destructive
        loading={deletingPlayer}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void handleConfirmDeletePlayer()}
      />
    </div>
  );
}
