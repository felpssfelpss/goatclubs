"use client";

import * as React from "react";
import { Check, Copy, Share2 } from "lucide-react";
import { toast } from "sonner";

interface ShareButtonProps {
  title: string;
  summaryText?: string;
}

export function ShareButton({ title, summaryText }: ShareButtonProps) {
  const [open, setOpen] = React.useState(false);
  const [copiedKey, setCopiedKey] = React.useState<"link" | "summary" | null>(
    null,
  );
  const containerRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    }
    if (open) {
      document.addEventListener("mousedown", handleOutside);
    }
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [open]);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedKey("link");
      toast.success("Link copiado para a área de transferência!");
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      toast.error("Não foi possível copiar o link.");
    }
  }

  async function copyRichSummary() {
    const url = window.location.href;
    const text = summaryText
      ? `${summaryText}\n🔗 ${url}`
      : `${title}\n🔗 ${url}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey("summary");
      toast.success("Resumo pronto para Discord/WhatsApp copiado!");
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      toast.error("Não foi possível copiar o resumo.");
    }
  }

  async function handleNativeShare() {
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title,
          text: summaryText || title,
          url: window.location.href,
        });
        setOpen(false);
        return;
      } catch {
        // Usuário cancelou
      }
    }
    await copyLink();
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] px-3 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--accent-primary)]/50 hover:text-[var(--text-primary)] cursor-pointer"
      >
        <Share2 className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
        Compartilhar
      </button>

      {open ? (
        <div className="absolute right-0 z-30 mt-2 w-64 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-2 shadow-xl">
          <button
            type="button"
            onClick={() => void copyLink()}
            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs hover:bg-[var(--bg-secondary)] cursor-pointer"
          >
            {copiedKey === "link" ? (
              <Check className="h-3.5 w-3.5 text-[#22C55E]" />
            ) : (
              <Copy className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
            )}
            Copiar link direto
          </button>

          {summaryText ? (
            <button
              type="button"
              onClick={() => void copyRichSummary()}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs hover:bg-[var(--bg-secondary)] cursor-pointer"
            >
              {copiedKey === "summary" ? (
                <Check className="h-3.5 w-3.5 text-[#22C55E]" />
              ) : (
                <Copy className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
              )}
              Copiar resumo (Discord / WhatsApp)
            </button>
          ) : null}

          <button
            type="button"
            onClick={() => void handleNativeShare()}
            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs hover:bg-[var(--bg-secondary)] cursor-pointer"
          >
            <Share2 className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
            Compartilhar pelo dispositivo
          </button>
        </div>
      ) : null}
    </div>
  );
}
