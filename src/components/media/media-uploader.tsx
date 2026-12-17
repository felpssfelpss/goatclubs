"use client";

import * as React from "react";
import { ClipboardPaste, CloudUpload, FileImage, CheckCircle2, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import type { media as mediaTable, mediaFolders as mediaFoldersTable } from "@/db/schema";

type MediaRecord = typeof mediaTable.$inferSelect;
type MediaFolderRecord = typeof mediaFoldersTable.$inferSelect;

interface UploadQueueItem {
  id: string;
  filename: string;
  progress: number;
  status: "uploading" | "done" | "error";
  error?: string;
}

interface MediaUploaderProps {
  folders: MediaFolderRecord[];
  defaultFolderId?: string | null;
  maxUploadMb: number;
  enableGlobalPaste?: boolean;
  onUploaded: (items: MediaRecord[]) => void;
}

export function MediaUploader({
  folders,
  defaultFolderId = null,
  maxUploadMb,
  enableGlobalPaste = true,
  onUploaded,
}: MediaUploaderProps) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = React.useState(false);
  const [folderId, setFolderId] = React.useState<string>(defaultFolderId || "");
  const [visibility, setVisibility] = React.useState<"public" | "private">("public");
  const [queue, setQueue] = React.useState<UploadQueueItem[]>([]);

  React.useEffect(() => {
    setFolderId(defaultFolderId || "");
  }, [defaultFolderId]);

  const uploadFiles = React.useCallback(
    async (fileList: File[]) => {
      const imageFiles = fileList.filter((f) => f.size > 0);
      if (imageFiles.length === 0) return;

      const uploadedResults: MediaRecord[] = [];

      for (const file of imageFiles) {
        const tempId = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        const label = file.name || "print-colado.png";

        setQueue((prev) => [
          { id: tempId, filename: label, progress: 5, status: "uploading" },
          ...prev,
        ]);

        try {
          const result = await new Promise<MediaRecord[]>((resolve, reject) => {
            const xhr = new XMLHttpRequest();
            xhr.open("POST", "/api/media/upload");

            xhr.upload.onprogress = (event) => {
              if (!event.lengthComputable) return;
              const pct = Math.min(95, Math.round((event.loaded / event.total) * 100));
              setQueue((prev) =>
                prev.map((q) => (q.id === tempId ? { ...q, progress: pct } : q)),
              );
            };

            xhr.onload = () => {
              try {
                const payload = JSON.parse(xhr.responseText);
                if (xhr.status >= 200 && xhr.status < 300) {
                  resolve(payload.items || []);
                } else {
                  reject(new Error(payload.error || "Falha ao enviar arquivo."));
                }
              } catch {
                reject(new Error("Resposta inválida do servidor de upload."));
              }
            };

            xhr.onerror = () => reject(new Error("Erro de rede durante o upload."));

            const formData = new FormData();
            formData.append("file", file, label);
            formData.append("visibility", visibility);
            if (folderId) formData.append("folderId", folderId);

            xhr.send(formData);
          });

          setQueue((prev) =>
            prev.map((q) =>
              q.id === tempId ? { ...q, progress: 100, status: "done" } : q,
            ),
          );
          uploadedResults.push(...result);
        } catch (err) {
          const message =
            err instanceof Error ? err.message : "Erro ao enviar imagem.";
          setQueue((prev) =>
            prev.map((q) =>
              q.id === tempId
                ? { ...q, progress: 100, status: "error", error: message }
                : q,
            ),
          );
          toast.error(`${label}: ${message}`);
        }
      }

      if (uploadedResults.length > 0) {
        toast.success(
          uploadedResults.length === 1
            ? "Imagem enviada em resolução original!"
            : `${uploadedResults.length} imagens enviadas com sucesso!`,
        );
        onUploaded(uploadedResults);
      }
    },
    [folderId, onUploaded, visibility],
  );

  // Suporte global a Ctrl + V para colar prints diretamente na biblioteca
  React.useEffect(() => {
    if (!enableGlobalPaste) return;

    function handlePaste(e: ClipboardEvent) {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }

      const items = e.clipboardData?.items;
      if (!items) return;

      const pastedFiles: File[] = [];
      for (const item of Array.from(items)) {
        if (item.kind === "file" && item.type.startsWith("image/")) {
          const file = item.getAsFile();
          if (file) {
            const ext = file.type.split("/")[1] || "png";
            const named = new File(
              [file],
              `print-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-")}.${ext}`,
              { type: file.type },
            );
            pastedFiles.push(named);
          }
        }
      }

      if (pastedFiles.length > 0) {
        e.preventDefault();
        void uploadFiles(pastedFiles);
      }
    }

    window.addEventListener("paste", handlePaste);
    return () => window.removeEventListener("paste", handlePaste);
  }, [enableGlobalPaste, uploadFiles]);

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <label
            htmlFor="upload-folder"
            className="text-xs font-medium text-[var(--text-secondary)]"
          >
            Pasta de destino (opcional)
          </label>
          <select
            id="upload-folder"
            value={folderId}
            onChange={(e) => setFolderId(e.target.value)}
            className="h-9 w-full rounded-lg border border-[var(--border-default)] bg-[var(--bg-secondary)] px-3 text-sm text-[var(--text-primary)]"
          >
            <option value="">Sem pasta (raiz)</option>
            {folders.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1">
          <label
            htmlFor="upload-visibility"
            className="text-xs font-medium text-[var(--text-secondary)]"
          >
            Visibilidade inicial
          </label>
          <select
            id="upload-visibility"
            value={visibility}
            onChange={(e) =>
              setVisibility(e.target.value === "private" ? "private" : "public")
            }
            className="h-9 w-full rounded-lg border border-[var(--border-default)] bg-[var(--bg-secondary)] px-3 text-sm text-[var(--text-primary)]"
          >
            <option value="public">Pública (aparece na galeria)</option>
            <option value="private">Privada (somente admin)</option>
          </select>
        </div>
      </div>

      {/* Dropzone + Ctrl + V */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          const dropped = Array.from(e.dataTransfer.files || []);
          void uploadFiles(dropped);
        }}
        onClick={() => inputRef.current?.click()}
        className={`flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed p-8 text-center transition-colors cursor-pointer ${
          dragging
            ? "border-[var(--accent-primary)] bg-[var(--accent-primary)]/10"
            : "border-[var(--border-default)] bg-[var(--bg-secondary)] hover:border-[var(--accent-primary)]/60"
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          accept="image/png,image/jpeg,image/webp,image/gif"
          className="hidden"
          onChange={(e) => {
            const selected = Array.from(e.target.files || []);
            void uploadFiles(selected);
            e.target.value = "";
          }}
        />
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--accent-primary)]/15 text-[var(--accent-primary)]">
          <CloudUpload className="h-5 w-5" />
        </div>
        <p className="text-sm font-semibold text-[var(--text-primary)]">
          Clique para selecionar, arraste imagens ou cole prints com Ctrl + V
        </p>
        <p className="flex flex-wrap items-center justify-center gap-2 text-xs text-[var(--text-secondary)]">
          <span className="inline-flex items-center gap-1">
            <ClipboardPaste className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
            Ctrl + V ativo
          </span>
          <span>·</span>
          <span>PNG, JPG, JPEG, WebP, GIF</span>
          <span>·</span>
          <span>Até {maxUploadMb} MB por imagem (original preservado)</span>
        </p>
      </div>

      {/* Fila de progresso */}
      {queue.length > 0 ? (
        <div className="space-y-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)] p-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-[var(--text-secondary)]">
              Transferências recentes
            </span>
            <button
              type="button"
              onClick={() => setQueue([])}
              className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              Limpar lista
            </button>
          </div>
          {queue.slice(0, 6).map((item) => (
            <div key={item.id} className="space-y-1 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 truncate">
                  {item.status === "done" ? (
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#22C55E]" />
                  ) : item.status === "error" ? (
                    <AlertCircle className="h-3.5 w-3.5 shrink-0 text-[#EF4444]" />
                  ) : (
                    <FileImage className="h-3.5 w-3.5 shrink-0 text-[var(--accent-primary)]" />
                  )}
                  <span className="truncate">{item.filename}</span>
                </span>
                <span className="shrink-0 tabular-nums text-[var(--text-secondary)]">
                  {item.status === "error" ? "Erro" : `${item.progress}%`}
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-card)]">
                <div
                  className={`h-full transition-all ${
                    item.status === "error"
                      ? "bg-[#EF4444]"
                      : item.status === "done"
                        ? "bg-[#22C55E]"
                        : "bg-[var(--accent-primary)]"
                  }`}
                  style={{ width: `${item.progress}%` }}
                />
              </div>
              {item.error ? (
                <p className="text-[11px] text-[#EF4444]">{item.error}</p>
              ) : null}
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
