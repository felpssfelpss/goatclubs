import { requireAdmin } from "@/lib/auth/guards";
import { listAdminBuilds } from "@/modules/builds/queries";
import { AdminBuildsTable } from "@/components/builds/admin-builds-table";

export const dynamic = "force-dynamic";

export default async function AdminBuildsPage() {
  await requireAdmin({ redirectOnFail: true });
  const builds = await listAdminBuilds();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Builds</h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Gerencie suas builds do modo Clubs com atributos opcionais, maestrias e prints em alta resolução.
        </p>
      </div>

      <AdminBuildsTable initialBuilds={builds} />
    </div>
  );
}
