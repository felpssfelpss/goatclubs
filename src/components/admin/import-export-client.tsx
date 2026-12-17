"use client";

import * as React from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileJson,
  ShieldCheck,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import {
  IMPORT_TEMPLATE_JSON,
  validateImportJsonText,
  type ImportBundle,
} from "@/modules/import/schema";
import { executeValidatedImportAction } from "@/modules/import/actions";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge, Textarea } from "@/components/ui/input";

export function ImportExportClient() {
  const [rawJson, setRawJson] = React.useState("");
  const [preview, setPreview] = React.useState<{
    data: ImportBundle;
    totalItems: number;
  } | null>(null);
  const [validationError, setValidationError] = React.useState<string | null>(
    null,
  );
  const [authorized, setAuthorized] = React.useState(false);
  const [overwriteExisting, setOverwriteExisting] = React.useState(false);
  const [importing, setImporting] = React.useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  function handleValidate() {
    setAuthorized(false);
    const res = validateImportJsonText(rawJson);
    if (!res.ok) {
      setPreview(null);
      setValidationError(res.error);
      toast.error(res.error);
      return;
    }
    setValidationError(null);
    setPreview({ data: res.data, totalItems: res.totalItems });
    toast.success(
      `Validação aprovada! ${res.totalItems} item(ns) pronto(s) para revisão.`,
    );
  }

  async function handleExecuteImport() {
    if (!preview || !authorized) return;
    setImporting(true);
    try {
      const res = await executeValidatedImportAction({
        rawJson,
        authorized,
        overwriteExisting,
      });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success(
        `Importação concluída! ${res.summary.categories} categorias, ${res.summary.tags} tags, ${res.summary.masteries} maestrias e ${res.summary.playstyles} playstyles processados.`,
      );
      setPreview(null);
      setAuthorized(false);
      setRawJson("");
    } finally {
      setImporting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Exportação */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Download className="h-4 w-4 text-[var(--accent-primary)]" />
            Exportar Backup Estruturado (Neon → JSON)
          </CardTitle>
          <CardDescription>
            Baixe todas as categorias, tags, status de build, maestrias e playstyles cadastrados no seu banco Neon.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          <a
            href="/api/admin/export"
            download
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-4 text-xs font-semibold text-[var(--accent-foreground)] hover:opacity-90"
          >
            <Download className="h-3.5 w-3.5" />
            Baixar Backup JSON
          </a>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            onClick={() => {
              setRawJson(IMPORT_TEMPLATE_JSON);
              setPreview(null);
              setValidationError(null);
              setAuthorized(false);
            }}
          >
            <FileJson className="h-3.5 w-3.5" />
            Carregar Modelo de Exemplo
          </Button>
        </CardContent>
      </Card>

      {/* Importação com Validação e Autorização Explícita */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Upload className="h-4 w-4 text-[var(--accent-primary)]" />
            Importação Validada (JSON → Neon)
          </CardTitle>
          <CardDescription>
            Cole ou envie um JSON estruturado. Todos os itens passam por validação Zod e exigem revisão + autorização explícita antes de gravar no banco.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const text = await file.text();
                setRawJson(text);
                setPreview(null);
                setValidationError(null);
                setAuthorized(false);
                e.target.value = "";
              }}
            />
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="h-3.5 w-3.5" />
              Carregar arquivo .json
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={!rawJson.trim()}
              onClick={handleValidate}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              1. Validar e Pré-visualizar
            </Button>
          </div>

          <Textarea
            value={rawJson}
            onChange={(e) => {
              setRawJson(e.target.value);
              setPreview(null);
              setAuthorized(false);
            }}
            placeholder='{"categories": [...], "tags": [...], "masteries": [...], "playstyles": [...]}'
            className="min-h-56 font-mono text-xs"
          />

          {validationError ? (
            <div className="flex items-start gap-2 rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/10 p-3 text-[#EF4444]">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{validationError}</span>
            </div>
          ) : null}

          {preview ? (
            <div className="space-y-4 rounded-xl border border-[var(--accent-primary)]/40 bg-[var(--bg-secondary)] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="flex items-center gap-1.5 font-semibold text-[var(--accent-primary)]">
                  <CheckCircle2 className="h-4 w-4" />
                  Pré-visualização Validada ({preview.totalItems} item(ns))
                </p>
                <div className="flex flex-wrap gap-1.5 tabular-nums">
                  <Badge>{preview.data.categories.length} categorias</Badge>
                  <Badge>{preview.data.tags.length} tags</Badge>
                  <Badge>{preview.data.masteries.length} maestrias</Badge>
                  <Badge>{preview.data.playstyles.length} playstyles</Badge>
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs text-[var(--text-secondary)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={overwriteExisting}
                  onChange={(e) => setOverwriteExisting(e.target.checked)}
                  className="h-4 w-4 accent-[var(--accent-primary)]"
                />
                Atualizar registros existentes com o mesmo slug (se desmarcado, ignora duplicados)
              </label>

              <label className="flex items-start gap-2 rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] p-3 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={authorized}
                  onChange={(e) => setAuthorized(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[var(--accent-primary)]"
                />
                <span>
                  <strong>Autorização explícita:</strong> revisei os dados validados acima e autorizo a gravação no banco de dados Neon PostgreSQL.
                </span>
              </label>

              <Button
                type="button"
                disabled={!authorized || importing}
                onClick={() => void handleExecuteImport()}
              >
                <Upload className="h-4 w-4" />
                {importing
                  ? "Importando no Neon..."
                  : "2. Confirmar e Importar Dados"}
              </Button>
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
