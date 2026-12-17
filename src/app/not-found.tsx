import Link from "next/link";
import { ArrowLeft, SearchX } from "lucide-react";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--bg-primary)] px-4 text-center text-[var(--text-primary)]">
      <div className="max-w-md space-y-4">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] text-[var(--accent-primary)]">
          <SearchX className="h-7 w-7" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight">
          Página não encontrada
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          O conteúdo solicitado não existe, ainda está em rascunho ou é privado.
        </p>
        <div className="pt-2">
          <Link
            href="/"
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-[var(--accent-primary)] px-4 text-sm font-semibold text-[var(--accent-foreground)] hover:opacity-90"
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar ao Início
          </Link>
        </div>
      </div>
    </div>
  );
}
