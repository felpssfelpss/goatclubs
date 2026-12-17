"use client";

import * as React from "react";
import {
  AlertTriangle,
  Check,
  Image as ImageIcon,
  Loader2,
  ScanText,
  Upload,
  X,
} from "lucide-react";
import { toast } from "sonner";
import type { ExtractedBuildDraft } from "@/modules/ai/build-extractor";
import { Button } from "@/components/ui/button";
import { Badge, Input } from "@/components/ui/input";
import { MediaPickerModal } from "@/components/media/media-picker-modal";

export interface ReviewedAiBuildApplyPayload {
  primaryPosition?: string;
  archetype?: string;
  height?: string;
  weight?: string;
  preferredFoot?: string;
  level?: string;
  pointsInvested?: string;
  pointsRemaining?: string;
  attributes: Array<{
    categoryName: string;
    attributeName: string;
    value: string;
    maxValue: number;
    isCategorySummary: boolean;
  }>;
  replaceExistingAttributes: boolean;
}

interface BuildAiExtractorModalProps {
  open: boolean;
  onClose: () => void;
  onApply: (payload: ReviewedAiBuildApplyPayload) => void;
}

const SPEC_LABELS: Array<{
  key: keyof Pick<
    ExtractedBuildDraft,
    | "primaryPosition"
    | "archetype"
    | "height"
    | "weight"
    | "preferredFoot"
    | "level"
    | "pointsInvested"
    | "pointsRemaining"
  >;
  label: string;
}> = [
  { key: "primaryPosition", label: "Posição Principal" },
  { key: "archetype", label: "Arquétipo" },
  { key: "height", label: "Altura" },
  { key: "weight", label: "Peso" },
  { key: "preferredFoot", label: "Pé Dominante" },
  { key: "level", label: "Nível" },
  { key: "pointsInvested", label: "Pontos Investidos" },
  { key: "pointsRemaining", label: "Pontos Restantes" },
];

export function BuildAiExtractorModal({
  open,
  onClose,
  onApply,
}: BuildAiExtractorModalProps) {
  const [loading, setLoading] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [providerInfo, setProviderInfo] = React.useState<string | null>(null);
  const [draft, setDraft] = React.useState<ExtractedBuildDraft | null>(null);
  const [selectedSpecs, setSelectedSpecs] = React.useState<Record<string, boolean>>({});
  const [editedSpecs, setEditedSpecs] = React.useState<Record<string, string>>({});
  const [selectedAttrIndexes, setSelectedAttrIndexes] = React.useState<
    Record<number, boolean>
  >({});
  const [editedAttrs, setEditedAttrs] = React.useState<
    Array<{
      categoryName: string;
      attributeName: string;
      value: string;
      isCategorySummary: boolean;
    }>
  >([]);
  const [replaceExistingAttrs, setReplaceExistingAttrs] = React.useState(false);
  const [mediaPickerOpen, setMediaPickerOpen] = React.useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const hydrateDraft = React.useCallback((next: ExtractedBuildDraft) => {
    setDraft(next);
    const specSel: Record<string, boolean> = {};
    const specVals: Record<string, string> = {};
    for (const { key } of SPEC_LABELS) {
      const val = next[key];
      if (val !== null && val !== undefined && String(val).trim() !== "") {
        specSel[key] = true;
        specVals[key] = String(val);
      } else {
        specSel[key] = false;
        specVals[key] = "";
      }
    }
    setSelectedSpecs(specSel);
    setEditedSpecs(specVals);

    const attrSel: Record<number, boolean> = {};
    const attrRows = next.attributes.map((a, idx) => {
      attrSel[idx] = true;
      return {
        categoryName: a.categoryName,
        attributeName: a.attributeName || "",
        value: a.value !== null ? String(a.value) : "",
        isCategorySummary: Boolean(a.isCategorySummary),
      };
    });
    setSelectedAttrIndexes(attrSel);
    setEditedAttrs(attrRows);
  }, []);

  const analyzeFile = React.useCallback(
    async (file: File) => {
      setLoading(true);
      setErrorMsg(null);
      setDraft(null);
      try {
        const fd = new FormData();
        fd.append("file", file);
        const res = await fetch("/api/ai/extract-build", {
          method: "POST",
          body: fd,
        });
        const data = (await res.json()) as {
          ok?: boolean;
          error?: string;
          provider?: string;
          model?: string;
          draft?: ExtractedBuildDraft;
        };
        if (!res.ok || !data.draft) {
          setErrorMsg(data.error || "Não foi possível analisar o print.");
          return;
        }
        setProviderInfo(`${data.provider || "IA"} · ${data.model || ""}`);
        hydrateDraft(data.draft);
        toast.success("Print lido! Revise os campos antes de aplicar.");
      } catch {
        setErrorMsg("Falha de rede ao enviar print para análise.");
      } finally {
        setLoading(false);
      }
    },
    [hydrateDraft],
  );

  const analyzeMediaId = React.useCallback(
    async (mediaId: string) => {
      setLoading(true);
      setErrorMsg(null);
      setDraft(null);
      try {
        const res = await fetch("/api/ai/extract-build", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ mediaId }),
        });
        const data = (await res.json()) as {
          ok?: boolean;
          error?: string;
          provider?: string;
          model?: string;
          draft?: ExtractedBuildDraft;
        };
        if (!res.ok || !data.draft) {
          setErrorMsg(data.error || "Não foi possível analisar o print.");
          return;
        }
        setProviderInfo(`${data.provider || "IA"} · ${data.model || ""}`);
        hydrateDraft(data.draft);
        toast.success("Print lido! Revise os campos antes de aplicar.");
      } catch {
        setErrorMsg("Falha de rede ao analisar print da biblioteca.");
      } finally {
        setLoading(false);
      }
    },
    [hydrateDraft],
  );

  // Suporte a Ctrl + V enquanto o modal estiver aberto
  React.useEffect(() => {
    if (!open || mediaPickerOpen) return;
    function handlePaste(e: ClipboardEvent) {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.type.startsWith("image/")) {
          const file = item.getAsFile();
          if (file) {
            e.preventDefault();
            void analyzeFile(file);
            return;
          }
        }
      }
    }
    window.addEventListener("paste", handlePaste);
    return () => window.removeEventListener("paste", handlePaste);
  }, [open, mediaPickerOpen, analyzeFile]);

  if (!open) return null;

  function handleConfirmApply() {
    const payload: ReviewedAiBuildApplyPayload = {
      attributes: editedAttrs
        .filter((_, idx) => selectedAttrIndexes[idx])
        .map((a) => ({
          ...a,
          maxValue: 99,
        })),
      replaceExistingAttributes: replaceExistingAttrs,
    };

    for (const { key } of SPEC_LABELS) {
      if (selectedSpecs[key] && editedSpecs[key]?.trim()) {
        payload[key] = editedSpecs[key].trim();
      }
    }

    onApply(payload);
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--border-default)] px-5 py-4">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold">
              <ScanText className="h-4 w-4 text-[var(--accent-primary)]" />
              Leitura Assistida de Print com IA
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Extrai atributos e ficha técnica do print com revisão manual obrigatória antes de preencher o formulário.
            </p>
          </div>
          <Button type="button" size="icon" variant="ghost" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto p-5 text-xs">
          {/* Seleção da imagem */}
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-dashed border-[var(--border-default)] bg-[var(--bg-secondary)] p-4">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void analyzeFile(file);
                e.target.value = "";
              }}
            />
            <Button
              type="button"
              size="sm"
              disabled={loading}
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="h-3.5 w-3.5" />
              Enviar Print do Dispositivo
            </Button>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              disabled={loading}
              onClick={() => setMediaPickerOpen(true)}
            >
              <ImageIcon className="h-3.5 w-3.5" />
              Escolher da Biblioteca de Mídia
            </Button>
            <span className="text-[11px] text-[var(--text-secondary)]">
              Ou pressione <strong>Ctrl + V</strong> para colar um print agora.
            </span>
          </div>

          {loading ? (
            <div className="flex items-center justify-center gap-2 py-10 text-sm text-[var(--text-secondary)]">
              <Loader2 className="h-5 w-5 animate-spin text-[var(--accent-primary)]" />
              Analisando print da build...
            </div>
          ) : null}

          {errorMsg ? (
            <div className="flex items-start gap-2.5 rounded-xl border border-[#F59E0B]/40 bg-[#F59E0B]/10 p-4 text-xs text-[#F59E0B]">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <div className="space-y-1">
                <p className="font-semibold">Não foi possível ler o print</p>
                <p className="text-[var(--text-primary)]">{errorMsg}</p>
              </div>
            </div>
          ) : null}

          {/* Área de Revisão Manual */}
          {draft ? (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Badge className="border-[var(--accent-primary)]/40 bg-[var(--accent-primary)]/15 text-[var(--accent-primary)]">
                  Revisão Manual Obrigatória
                </Badge>
                {providerInfo ? (
                  <span className="text-[11px] text-[var(--text-secondary)]">
                    Provedor: {providerInfo}
                  </span>
                ) : null}
              </div>

              {draft.warnings.length > 0 ? (
                <div className="rounded-lg border border-[#F59E0B]/40 bg-[#F59E0B]/10 p-3 text-xs text-[#F59E0B]">
                  <p className="font-semibold">Avisos da leitura:</p>
                  <ul className="mt-1 list-disc pl-4">
                    {draft.warnings.map((w, i) => (
                      <li key={i}>{w}</li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {/* Campos da Ficha Técnica */}
              <div className="space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  Ficha Técnica Reconhecida
                </h3>
                <div className="grid gap-2 sm:grid-cols-2">
                  {SPEC_LABELS.map(({ key, label }) => {
                    const checked = Boolean(selectedSpecs[key]);
                    const val = editedSpecs[key] ?? "";
                    return (
                      <div
                        key={key}
                        className="flex items-center gap-2 rounded-lg border border-[var(--border-default)] bg-[var(--bg-secondary)] p-2"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) =>
                            setSelectedSpecs((prev) => ({
                              ...prev,
                              [key]: e.target.checked,
                            }))
                          }
                          className="h-4 w-4 accent-[var(--accent-primary)]"
                        />
                        <div className="min-w-0 flex-1 space-y-1">
                          <span className="block text-[11px] text-[var(--text-secondary)]">
                            {label}
                          </span>
                          <Input
                            value={val}
                            onChange={(e) => {
                              setEditedSpecs((prev) => ({
                                ...prev,
                                [key]: e.target.value,
                              }));
                              setSelectedSpecs((prev) => ({
                                ...prev,
                                [key]: Boolean(e.target.value.trim()),
                              }));
                            }}
                            placeholder="Não informado"
                            className="h-8 text-xs"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Atributos Reconhecidos */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                    Atributos Reconhecidos ({editedAttrs.length})
                  </h3>
                  <label className="inline-flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={replaceExistingAttrs}
                      onChange={(e) => setReplaceExistingAttrs(e.target.checked)}
                      className="h-3.5 w-3.5 accent-[var(--accent-primary)]"
                    />
                    Substituir atributos já cadastrados na build
                  </label>
                </div>

                {editedAttrs.length === 0 ? (
                  <p className="text-xs text-[var(--text-secondary)]">
                    Nenhum atributo numérico legível foi detectado neste print.
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {editedAttrs.map((attr, idx) => (
                      <div
                        key={idx}
                        className="grid grid-cols-12 items-center gap-2 rounded-lg border border-[var(--border-default)] bg-[var(--bg-secondary)] p-2"
                      >
                        <div className="col-span-1 flex justify-center">
                          <input
                            type="checkbox"
                            checked={Boolean(selectedAttrIndexes[idx])}
                            onChange={(e) =>
                              setSelectedAttrIndexes((prev) => ({
                                ...prev,
                                [idx]: e.target.checked,
                              }))
                            }
                            className="h-4 w-4 accent-[var(--accent-primary)]"
                          />
                        </div>
                        <Input
                          value={attr.categoryName}
                          onChange={(e) =>
                            setEditedAttrs((prev) =>
                              prev.map((row, i) =>
                                i === idx
                                  ? { ...row, categoryName: e.target.value }
                                  : row,
                              ),
                            )
                          }
                          placeholder="Categoria"
                          className="col-span-4 h-8 text-xs"
                        />
                        <Input
                          value={attr.attributeName}
                          onChange={(e) =>
                            setEditedAttrs((prev) =>
                              prev.map((row, i) =>
                                i === idx
                                  ? { ...row, attributeName: e.target.value }
                                  : row,
                              ),
                            )
                          }
                          placeholder="Atributo"
                          className="col-span-5 h-8 text-xs"
                        />
                        <Input
                          type="number"
                          min={1}
                          max={99}
                          value={attr.value}
                          onChange={(e) =>
                            setEditedAttrs((prev) =>
                              prev.map((row, i) =>
                                i === idx ? { ...row, value: e.target.value } : row,
                              ),
                            )
                          }
                          placeholder="—"
                          className="col-span-2 h-8 text-center text-xs tabular-nums"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : null}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-2 border-t border-[var(--border-default)] px-5 py-3">
          <span className="text-[11px] text-[var(--text-secondary)]">
            Nada é salvo automaticamente no Neon até você salvar a build.
          </span>
          <div className="flex items-center gap-2">
            <Button type="button" size="sm" variant="secondary" onClick={onClose}>
              Cancelar
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={!draft}
              onClick={handleConfirmApply}
            >
              <Check className="h-3.5 w-3.5" />
              Aplicar campos revisados
            </Button>
          </div>
        </div>
      </div>

      <MediaPickerModal
        open={mediaPickerOpen}
        title="Escolher print da Biblioteca para leitura IA"
        onClose={() => setMediaPickerOpen(false)}
        onSelect={(item) => {
          setMediaPickerOpen(false);
          void analyzeMediaId(item.id);
        }}
      />
    </div>
  );
}
