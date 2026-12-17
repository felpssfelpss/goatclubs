import { requireAdmin } from "@/lib/auth/guards";
import { listTactics } from "@/modules/tactics/queries";
import { AdminTacticsTable } from "@/components/tactics/admin-tactics-table";

export const dynamic = "force-dynamic";

export default async function AdminTaticasPage() {
  await requireAdmin({ redirectOnFail: true });
  const list = await listTactics({ includeAllForAdmin: true });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Táticas e Pranchetas
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Monte formações personalizadas, desenhe movimentações, vincule builds aos jogadores e exporte em PNG.
        </p>
      </div>

      <AdminTacticsTable initialTactics={list} />
    </div>
  );
}
