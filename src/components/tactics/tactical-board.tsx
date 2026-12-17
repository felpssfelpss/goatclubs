"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Download,
  Move,
  Plus,
  Star,
  Trash2,
  Undo2,
  UserPlus,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import type { BoardArrow } from "@/db/schema";
import {
  FORMATION_TEMPLATES,
  createPlayersFromTemplate,
  type PitchPlayer,
} from "@/modules/tactics/presets";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge, Input, Textarea } from "@/components/ui/input";

export interface BuildSelectOption {
  buildId: string;
  title: string;
  slug?: string;
  primaryPosition: string | null;
}

interface TacticalBoardProps {
  formationCode: string;
  formationName?: string;
  isStartingLineup?: boolean;
  players: PitchPlayer[];
  arrows: BoardArrow[];
  buildOptions?: BuildSelectOption[];
  editable?: boolean;
  onChangeFormation?: (code: string, name: string, players: PitchPlayer[]) => void;
  onChangePlayers?: (players: PitchPlayer[]) => void;
  onChangeArrows?: (arrows: BoardArrow[]) => void;
}

const MARKER_COLORS = ["#C4F82A", "#38BDF8", "#F59E0B", "#EF4444", "#A855F7", "#F5F5F5"];

function parseShirtNumberInput(raw: string): number | null {
  const digits = raw.replace(/\D/g, "").slice(0, 2);
  if (!digits) return null;
  const num = Number.parseInt(digits, 10);
  if (!Number.isFinite(num) || num < 1) return null;
  return Math.min(99, num);
}

export function TacticalBoard({
  formationCode,
  formationName,
  isStartingLineup = false,
  players,
  arrows,
  buildOptions = [],
  editable = false,
  onChangeFormation,
  onChangePlayers,
  onChangeArrows,
}: TacticalBoardProps) {
  const boardRef = React.useRef<HTMLDivElement>(null);
  const [mode, setMode] = React.useState<"move" | "arrow">("move");
  const [arrowColor, setArrowColor] = React.useState("#C4F82A");
  const [selectedPlayerId, setSelectedPlayerId] = React.useState<string | null>(
    players[0]?.id ?? null,
  );
  const [draggingPlayerId, setDraggingPlayerId] = React.useState<string | null>(
    null,
  );
  const [draftArrow, setDraftArrow] = React.useState<BoardArrow | null>(null);

  const selectedPlayer =
    players.find((p) => p.id === selectedPlayerId) || null;
  const buildMap = React.useMemo(
    () => new Map(buildOptions.map((b) => [b.buildId, b])),
    [buildOptions],
  );

  function getCoords(clientX: number, clientY: number) {
    const rect = boardRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return { x: 50, y: 50 };
    const x = Math.min(96, Math.max(4, ((clientX - rect.left) / rect.width) * 100));
    const y = Math.min(96, Math.max(4, ((clientY - rect.top) / rect.height) * 100));
    return { x: Number(x.toFixed(2)), y: Number(y.toFixed(2)) };
  }

  function handleBoardPointerDown(e: React.PointerEvent) {
    if (!editable || mode !== "arrow") return;
    const { x, y } = getCoords(e.clientX, e.clientY);
    setDraftArrow({
      id: `arr-${Date.now()}`,
      fromX: x,
      fromY: y,
      toX: x,
      toY: y,
      color: arrowColor,
    });
  }

  function handleBoardPointerMove(e: React.PointerEvent) {
    if (!editable) return;
    if (draggingPlayerId && onChangePlayers) {
      const { x, y } = getCoords(e.clientX, e.clientY);
      onChangePlayers(
        players.map((p) =>
          p.id === draggingPlayerId ? { ...p, xPercent: x, yPercent: y } : p,
        ),
      );
      return;
    }

    if (draftArrow) {
      const { x, y } = getCoords(e.clientX, e.clientY);
      setDraftArrow((prev) => (prev ? { ...prev, toX: x, toY: y } : null));
    }
  }

  function handleBoardPointerUp() {
    if (draggingPlayerId) {
      setDraggingPlayerId(null);
    }
    if (draftArrow && onChangeArrows) {
      const dist = Math.hypot(
        draftArrow.toX - draftArrow.fromX,
        draftArrow.toY - draftArrow.fromY,
      );
      if (dist >= 3) {
        onChangeArrows([...arrows, draftArrow]);
      }
      setDraftArrow(null);
    }
  }

  function updatePlayerById(id: string, patch: Partial<PitchPlayer>) {
    if (!onChangePlayers) return;
    onChangePlayers(
      players.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    );
  }

  function updateSelectedPlayer(patch: Partial<PitchPlayer>) {
    if (!selectedPlayer) return;
    updatePlayerById(selectedPlayer.id, patch);
  }

  function addPlayer() {
    if (!onChangePlayers) return;
    const usedNumbers = new Set(
      players.map((p) => p.shirtNumber).filter((n): n is number => n !== null),
    );
    let nextNumber: number | null = null;
    for (let n = 1; n <= 99; n += 1) {
      if (!usedNumbers.has(n)) {
        nextNumber = n;
        break;
      }
    }

    const newId = `p-${Date.now().toString(36)}`;
    const next: PitchPlayer = {
      id: newId,
      shirtNumber: nextNumber,
      labelName: "",
      positionCode: "MC",
      xPercent: 50,
      yPercent: 50,
      markerColor: "#C4F82A",
      instructions: "",
      recommendedBuildId: null,
    };
    onChangePlayers([...players, next]);
    setSelectedPlayerId(newId);
  }

  function removeSelectedPlayer() {
    if (!selectedPlayer || !onChangePlayers) return;
    onChangePlayers(players.filter((p) => p.id !== selectedPlayer.id));
    setSelectedPlayerId(null);
  }

  // Exporta a formação e setas como imagem PNG nítida (1200x1600 vertical)
  function exportAsPng() {
    const canvas = document.createElement("canvas");
    const width = 900;
    const height = 1260;
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Fundo esportivo escuro
    ctx.fillStyle = "#0D0F12";
    ctx.fillRect(0, 0, width, height);

    const pad = 42;
    const fieldW = width - pad * 2;
    const fieldH = height - pad * 2;

    // Gramado com faixas sutis
    const stripes = 10;
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? "#122119" : "#15281E";
      ctx.fillRect(
        pad,
        pad + (fieldH / stripes) * i,
        fieldW,
        fieldH / stripes + 1,
      );
    }

    // Marcações do campo
    ctx.strokeStyle = "rgba(245, 245, 245, 0.35)";
    ctx.lineWidth = 3;
    ctx.strokeRect(pad, pad, fieldW, fieldH);

    // Linha do meio-campo
    ctx.beginPath();
    ctx.moveTo(pad, pad + fieldH / 2);
    ctx.lineTo(pad + fieldW, pad + fieldH / 2);
    ctx.stroke();

    // Círculo central
    ctx.beginPath();
    ctx.arc(pad + fieldW / 2, pad + fieldH / 2, fieldW * 0.13, 0, Math.PI * 2);
    ctx.stroke();

    // Grandes áreas (topo e base)
    const penW = fieldW * 0.54;
    const penH = fieldH * 0.16;
    ctx.strokeRect(pad + (fieldW - penW) / 2, pad, penW, penH);
    ctx.strokeRect(pad + (fieldW - penW) / 2, pad + fieldH - penH, penW, penH);

    // Pequenas áreas
    const boxW = fieldW * 0.26;
    const boxH = fieldH * 0.06;
    ctx.strokeRect(pad + (fieldW - boxW) / 2, pad, boxW, boxH);
    ctx.strokeRect(pad + (fieldW - boxW) / 2, pad + fieldH - boxH, boxW, boxH);

    // Setas táticas
    for (const arr of arrows) {
      const x1 = pad + (arr.fromX / 100) * fieldW;
      const y1 = pad + (arr.fromY / 100) * fieldH;
      const x2 = pad + (arr.toX / 100) * fieldW;
      const y2 = pad + (arr.toY / 100) * fieldH;
      const angle = Math.atan2(y2 - y1, x2 - x1);

      ctx.strokeStyle = arr.color;
      ctx.fillStyle = arr.color;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      const headLen = 18;
      ctx.beginPath();
      ctx.moveTo(x2, y2);
      ctx.lineTo(
        x2 - headLen * Math.cos(angle - Math.PI / 6),
        y2 - headLen * Math.sin(angle - Math.PI / 6),
      );
      ctx.lineTo(
        x2 - headLen * Math.cos(angle + Math.PI / 6),
        y2 - headLen * Math.sin(angle + Math.PI / 6),
      );
      ctx.closePath();
      ctx.fill();
    }

    // Jogadores
    for (const p of players) {
      const cx = pad + (p.xPercent / 100) * fieldW;
      const cy = pad + (p.yPercent / 100) * fieldH;

      ctx.fillStyle = p.markerColor;
      ctx.beginPath();
      ctx.arc(cx, cy, 30, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#0D0F12";
      ctx.lineWidth = 4;
      ctx.stroke();

      ctx.fillStyle = "#0D0F12";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      if (p.shirtNumber !== null) {
        ctx.font = "800 20px Inter, sans-serif";
        ctx.fillText(String(p.shirtNumber), cx, cy - 5);
        ctx.font = "700 11px Inter, sans-serif";
        ctx.fillText(p.positionCode, cx, cy + 12);
      } else {
        ctx.font = "bold 17px Inter, sans-serif";
        ctx.fillText(p.positionCode, cx, cy);
      }

      if (p.labelName) {
        ctx.fillStyle = "#F5F5F5";
        ctx.font = "600 15px Inter, sans-serif";
        ctx.fillText(p.labelName, cx, cy + 48);
      }
    }

    // Assinatura discreta
    ctx.fillStyle = "#9CA3AF";
    ctx.font = "600 16px Inter, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(
      `CLUBS LAB · ${formationName || formationCode}${isStartingLineup ? " · FORMAÇÃO TITULAR" : ""}`,
      pad,
      height - 14,
    );

    const link = document.createElement("a");
    link.download = `formacao-${formationCode || "clubs-lab"}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
    toast.success("Prancheta exportada como imagem PNG!");
  }

  const allArrows = draftArrow ? [...arrows, draftArrow] : arrows;

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)] p-3">
        <div className="flex flex-wrap items-center gap-2">
          {editable && onChangeFormation ? (
            <select
              value={
                FORMATION_TEMPLATES.some((f) => f.code === formationCode)
                  ? formationCode
                  : ""
              }
              onChange={(e) => {
                const code = e.target.value;
                if (!code) return;
                const tpl = FORMATION_TEMPLATES.find((f) => f.code === code);
                if (!tpl) return;
                const nextPlayers = createPlayersFromTemplate(tpl.code);
                onChangeFormation(tpl.code, tpl.name, nextPlayers);
                setSelectedPlayerId(nextPlayers[0]?.id ?? null);
                toast.success(`Formação ${tpl.code} aplicada na prancheta.`);
              }}
              className="h-8 rounded-lg border border-[var(--border-default)] bg-[var(--bg-primary)] px-2.5 text-xs"
            >
              <option value="">Carregar formação base...</option>
              {FORMATION_TEMPLATES.map((tpl) => (
                <option key={tpl.code} value={tpl.code}>
                  {tpl.code} — {tpl.name}
                </option>
              ))}
            </select>
          ) : (
            <Badge className="border-[var(--accent-primary)]/40 text-[var(--accent-primary)]">
              Formação {formationCode}
            </Badge>
          )}

          {editable ? (
            <>
              <Button
                type="button"
                size="sm"
                variant={mode === "move" ? "primary" : "secondary"}
                onClick={() => setMode("move")}
              >
                <Move className="h-3.5 w-3.5" />
                Mover jogadores
              </Button>
              <Button
                type="button"
                size="sm"
                variant={mode === "arrow" ? "primary" : "secondary"}
                onClick={() => setMode("arrow")}
              >
                <ArrowUpRight className="h-3.5 w-3.5" />
                Desenhar setas
              </Button>

              {mode === "arrow" ? (
                <div className="flex items-center gap-1">
                  {["#C4F82A", "#38BDF8", "#F59E0B", "#EF4444"].map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setArrowColor(c)}
                      style={{ backgroundColor: c }}
                      className={`h-5 w-5 rounded-full cursor-pointer ${
                        arrowColor === c ? "ring-2 ring-white" : ""
                      }`}
                    />
                  ))}
                </div>
              ) : null}

              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={addPlayer}
              >
                <UserPlus className="h-3.5 w-3.5" />
                + Jogador
              </Button>

              {arrows.length > 0 && onChangeArrows ? (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => onChangeArrows(arrows.slice(0, -1))}
                  title="Desfazer última seta"
                >
                  <Undo2 className="h-3.5 w-3.5" />
                  Desfazer seta
                </Button>
              ) : null}
            </>
          ) : null}
        </div>

        <Button type="button" size="sm" variant="secondary" onClick={exportAsPng}>
          <Download className="h-3.5 w-3.5" />
          Exportar PNG
        </Button>
      </div>

      {/* Campo + Inspetor */}
      <div className="grid gap-5 lg:grid-cols-3">
        {/* Campo Visual Interativo */}
        <div className="lg:col-span-2">
          <div
            ref={boardRef}
            onPointerDown={handleBoardPointerDown}
            onPointerMove={handleBoardPointerMove}
            onPointerUp={handleBoardPointerUp}
            onPointerLeave={handleBoardPointerUp}
            className={`relative mx-auto aspect-[3/4] w-full max-w-[540px] overflow-hidden rounded-2xl border border-[var(--border-default)] bg-[#122119] select-none touch-none ${
              editable && mode === "arrow" ? "cursor-crosshair" : ""
            }`}
          >
            {/* SVG do Gramado e Setas */}
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 h-full w-full"
            >
              <defs>
                {["#C4F82A", "#38BDF8", "#F59E0B", "#EF4444"].map((color) => (
                  <marker
                    key={color}
                    id={`arrow-${color.slice(1)}`}
                    markerWidth="4"
                    markerHeight="4"
                    refX="3"
                    refY="2"
                    orient="auto"
                  >
                    <path d="M0,0 L4,2 L0,4 Z" fill={color} />
                  </marker>
                ))}
              </defs>

              {/* Faixas sutis do gramado */}
              {Array.from({ length: 10 }).map((_, idx) => (
                <rect
                  key={idx}
                  x="0"
                  y={idx * 10}
                  width="100"
                  height="10"
                  fill={idx % 2 === 0 ? "#122119" : "#15281E"}
                />
              ))}

              {/* Linhas do campo */}
              <rect
                x="3"
                y="3"
                width="94"
                height="94"
                fill="none"
                stroke="rgba(245,245,245,0.28)"
                strokeWidth="0.4"
              />
              <line
                x1="3"
                y1="50"
                x2="97"
                y2="50"
                stroke="rgba(245,245,245,0.28)"
                strokeWidth="0.4"
              />
              <circle
                cx="50"
                cy="50"
                r="10"
                fill="none"
                stroke="rgba(245,245,245,0.28)"
                strokeWidth="0.4"
              />
              {/* Áreas */}
              <rect
                x="23"
                y="3"
                width="54"
                height="15"
                fill="none"
                stroke="rgba(245,245,245,0.28)"
                strokeWidth="0.4"
              />
              <rect
                x="23"
                y="82"
                width="54"
                height="15"
                fill="none"
                stroke="rgba(245,245,245,0.28)"
                strokeWidth="0.4"
              />
              <rect
                x="37"
                y="3"
                width="26"
                height="6"
                fill="none"
                stroke="rgba(245,245,245,0.28)"
                strokeWidth="0.4"
              />
              <rect
                x="37"
                y="91"
                width="26"
                height="6"
                fill="none"
                stroke="rgba(245,245,245,0.28)"
                strokeWidth="0.4"
              />

              {/* Setas de movimentação */}
              {allArrows.map((arr) => (
                <line
                  key={arr.id}
                  x1={arr.fromX}
                  y1={arr.fromY}
                  x2={arr.toX}
                  y2={arr.toY}
                  stroke={arr.color}
                  strokeWidth="0.8"
                  strokeLinecap="round"
                  markerEnd={`url(#arrow-${arr.color.slice(1)})`}
                />
              ))}
            </svg>

            {/* Marcadores de Jogadores */}
            {players.map((p) => {
              const isSelected = p.id === selectedPlayerId;
              return (
                <button
                  key={p.id}
                  type="button"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    setSelectedPlayerId(p.id);
                    if (editable && mode === "move") {
                      setDraggingPlayerId(p.id);
                    }
                  }}
                  style={{
                    left: `${p.xPercent}%`,
                    top: `${p.yPercent}%`,
                  }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-0.5 ${
                    editable && mode === "move"
                      ? "cursor-grab active:cursor-grabbing"
                      : "cursor-pointer"
                  }`}
                >
                  <span
                    style={{ backgroundColor: p.markerColor }}
                    className={`flex h-11 w-11 flex-col items-center justify-center rounded-full border-2 border-[#0D0F12] text-[#0D0F12] shadow-md transition-transform ${
                      isSelected ? "scale-110 ring-2 ring-white" : ""
                    }`}
                  >
                    {p.shirtNumber !== null ? (
                      <>
                        <span className="text-sm font-extrabold leading-none tabular-nums">
                          {p.shirtNumber}
                        </span>
                        <span className="mt-0.5 text-[8px] font-bold uppercase leading-none opacity-85">
                          {p.positionCode}
                        </span>
                      </>
                    ) : (
                      <span className="text-[11px] font-extrabold leading-none">
                        {p.positionCode}
                      </span>
                    )}
                  </span>
                  {p.labelName ? (
                    <span className="max-w-28 truncate rounded bg-black/80 px-1.5 py-0.5 text-[10px] font-medium text-[#F5F5F5]">
                      {p.labelName}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>

        {/* Painel do Jogador Selecionado */}
        <Card className="h-fit">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm">
              {selectedPlayer
                ? `${
                    selectedPlayer.shirtNumber !== null
                      ? `#${selectedPlayer.shirtNumber} · `
                      : ""
                  }${selectedPlayer.positionCode}${
                    selectedPlayer.labelName ? ` — ${selectedPlayer.labelName}` : ""
                  }`
                : "Clique em um jogador no campo"}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            {!selectedPlayer ? (
              <p className="text-[var(--text-secondary)]">
                Selecione qualquer marcador na prancheta para ver instruções individuais e build recomendada.
              </p>
            ) : editable ? (
              <>
                <div className="grid grid-cols-3 gap-2">
                  <div className="space-y-1">
                    <label className="text-[var(--text-secondary)]">
                      Nº Camisa
                    </label>
                    <Input
                      type="number"
                      min={1}
                      max={99}
                      value={selectedPlayer.shirtNumber ?? ""}
                      onChange={(e) =>
                        updateSelectedPlayer({
                          shirtNumber: parseShirtNumberInput(e.target.value),
                        })
                      }
                      placeholder="Nº"
                      className="h-9 text-center text-xs tabular-nums"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[var(--text-secondary)]">
                      Posição
                    </label>
                    <Input
                      value={selectedPlayer.positionCode}
                      onChange={(e) =>
                        updateSelectedPlayer({
                          positionCode: e.target.value.toUpperCase().slice(0, 6),
                        })
                      }
                      className="h-9 text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[var(--text-secondary)]">
                      Nome
                    </label>
                    <Input
                      value={selectedPlayer.labelName}
                      onChange={(e) =>
                        updateSelectedPlayer({ labelName: e.target.value })
                      }
                      placeholder="Ex.: Felps"
                      className="h-9 text-xs"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[var(--text-secondary)]">
                    Cor do marcador
                  </label>
                  <div className="flex items-center gap-2">
                    {MARKER_COLORS.map((color) => (
                      <button
                        key={color}
                        type="button"
                        onClick={() =>
                          updateSelectedPlayer({ markerColor: color })
                        }
                        style={{ backgroundColor: color }}
                        className={`h-6 w-6 rounded-full cursor-pointer ${
                          selectedPlayer.markerColor === color
                            ? "ring-2 ring-white ring-offset-2 ring-offset-[var(--bg-card)]"
                            : ""
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[var(--text-secondary)]">
                    Build recomendada (opcional)
                  </label>
                  <select
                    value={selectedPlayer.recommendedBuildId || ""}
                    onChange={(e) =>
                      updateSelectedPlayer({
                        recommendedBuildId: e.target.value || null,
                      })
                    }
                    className="h-9 w-full rounded-lg border border-[var(--border-default)] bg-[var(--bg-secondary)] px-2 text-xs"
                  >
                    <option value="">Nenhuma build vinculada</option>
                    {buildOptions.map((b) => (
                      <option key={b.buildId} value={b.buildId}>
                        {b.title}
                        {b.primaryPosition ? ` (${b.primaryPosition})` : ""}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[var(--text-secondary)]">
                    Instruções individuais
                  </label>
                  <Textarea
                    value={selectedPlayer.instructions}
                    onChange={(e) =>
                      updateSelectedPlayer({ instructions: e.target.value })
                    }
                    placeholder="Ex.: Ficar na defesa, chegar por trás, cobrir o centro..."
                    className="min-h-20 text-xs"
                  />
                </div>

                <Button
                  type="button"
                  size="sm"
                  variant="destructive"
                  className="w-full"
                  onClick={removeSelectedPlayer}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Remover jogador da prancheta
                </Button>
              </>
            ) : (
              /* Modo leitura na página pública /taticas/[slug] */
              <div className="space-y-3">
                <div>
                  <p className="text-[11px] uppercase text-[var(--text-secondary)]">
                    Instruções individuais
                  </p>
                  <p className="mt-1 whitespace-pre-line text-sm text-[var(--text-primary)]">
                    {selectedPlayer.instructions ||
                      "Nenhuma instrução específica cadastrada para esta posição."}
                  </p>
                </div>

                {selectedPlayer.recommendedBuildId &&
                buildMap.get(selectedPlayer.recommendedBuildId) ? (
                  <div className="rounded-lg border border-[var(--accent-primary)]/40 bg-[var(--accent-primary)]/10 p-3">
                    <p className="text-[11px] uppercase text-[var(--accent-primary)]">
                      Build Recomendada
                    </p>
                    {buildMap.get(selectedPlayer.recommendedBuildId)?.slug ? (
                      <Link
                        href={`/builds/${buildMap.get(selectedPlayer.recommendedBuildId)!.slug}`}
                        className="mt-1 inline-flex items-center gap-1 text-sm font-semibold hover:underline"
                      >
                        {buildMap.get(selectedPlayer.recommendedBuildId)!.title}
                        <Plus className="h-3.5 w-3.5 rotate-45" />
                      </Link>
                    ) : (
                      <p className="mt-1 text-sm font-semibold">
                        {buildMap.get(selectedPlayer.recommendedBuildId)!.title}
                      </p>
                    )}
                  </div>
                ) : null}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Lista de Escalação abaixo da prancheta (edição rápida de número e nome ou visualização) */}
      {players.length > 0 ? (
        <Card>
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2 text-sm">
                <Users className="h-4 w-4 text-[var(--accent-primary)]" />
                Escalação — Número e Nome dos Jogadores ({players.length})
              </CardTitle>
              {isStartingLineup ? (
                <Badge className="inline-flex items-center gap-1 border-[var(--accent-primary)]/40 bg-[var(--accent-primary)]/15 text-[var(--accent-primary)] font-semibold">
                  <Star className="h-3 w-3 fill-current" />
                  Formação Titular
                </Badge>
              ) : null}
            </div>
          </CardHeader>
          <CardContent>
            {editable ? (
              <div className="grid gap-2 sm:grid-cols-2">
                {players.map((p) => {
                  const isSelected = p.id === selectedPlayerId;
                  return (
                    <div
                      key={p.id}
                      onClick={() => setSelectedPlayerId(p.id)}
                      className={`flex items-center gap-2 rounded-lg border p-2 transition-colors ${
                        isSelected
                          ? "border-[var(--accent-primary)] bg-[var(--accent-primary)]/10"
                          : "border-[var(--border-default)] bg-[var(--bg-secondary)]"
                      }`}
                    >
                      <span
                        style={{ backgroundColor: p.markerColor }}
                        className="h-3 w-3 shrink-0 rounded-full border border-[#0D0F12]"
                        title={`Cor: ${p.markerColor}`}
                      />
                      <Input
                        type="number"
                        min={1}
                        max={99}
                        value={p.shirtNumber ?? ""}
                        onFocus={() => setSelectedPlayerId(p.id)}
                        onChange={(e) =>
                          updatePlayerById(p.id, {
                            shirtNumber: parseShirtNumberInput(e.target.value),
                          })
                        }
                        placeholder="Nº"
                        aria-label={`Número da camisa (${p.positionCode})`}
                        className="h-8 w-16 shrink-0 px-2 text-center text-xs font-bold tabular-nums"
                      />
                      <Input
                        value={p.positionCode}
                        onFocus={() => setSelectedPlayerId(p.id)}
                        onChange={(e) =>
                          updatePlayerById(p.id, {
                            positionCode: e.target.value.toUpperCase().slice(0, 6),
                          })
                        }
                        placeholder="POS"
                        aria-label="Posição"
                        className="h-8 w-16 shrink-0 px-2 text-center text-xs font-semibold uppercase"
                      />
                      <Input
                        value={p.labelName}
                        onFocus={() => setSelectedPlayerId(p.id)}
                        onChange={(e) =>
                          updatePlayerById(p.id, { labelName: e.target.value })
                        }
                        placeholder="Nome do jogador..."
                        aria-label={`Nome do jogador (${p.positionCode})`}
                        className="h-8 min-w-0 flex-1 text-xs"
                      />
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {players.map((p) => {
                  const isSelected = p.id === selectedPlayerId;
                  const linkedBuild = p.recommendedBuildId
                    ? buildMap.get(p.recommendedBuildId)
                    : undefined;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setSelectedPlayerId(p.id)}
                      className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left transition-colors cursor-pointer ${
                        isSelected
                          ? "border-[var(--accent-primary)] bg-[var(--accent-primary)]/10"
                          : "border-[var(--border-default)] bg-[var(--bg-secondary)] hover:border-[var(--accent-primary)]/40"
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          style={{ backgroundColor: p.markerColor }}
                          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#0D0F12] text-xs font-extrabold text-[#0D0F12] tabular-nums"
                        >
                          {p.shirtNumber ?? "—"}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-[var(--text-primary)]">
                            {p.labelName || "A definir"}
                          </p>
                          <p className="text-[11px] text-[var(--text-secondary)]">
                            {p.positionCode}
                            {linkedBuild ? ` · ${linkedBuild.title}` : ""}
                          </p>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
