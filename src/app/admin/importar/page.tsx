import { requireAdmin } from "@/lib/auth/guards";
import { ImportExportClient } from "@/components/admin/import-export-client";

export const dynamic = "force-dynamic";

export default async function AdminImportarPage() {
  await requireAdmin({ redirectOnFail: true });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Importação & Exportação Estruturada
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Exporte backups ou importe categorias, tags, maestrias e playstyles com validação Zod e confirmação explícita.
        </p>
      </div>

      <ImportExportClient />
    </div>
  );
}
