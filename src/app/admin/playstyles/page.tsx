import { requireAdmin } from "@/lib/auth/guards";
import { listPlaystyles } from "@/modules/playstyles/queries";
import { getSiteSettings } from "@/modules/settings/queries";
import { AdminPlaystylesManager } from "@/components/playstyles/admin-playstyles-manager";

export const dynamic = "force-dynamic";

export default async function AdminPlaystylesPage() {
  await requireAdmin({ redirectOnFail: true });
  const [settings, items] = await Promise.all([
    getSiteSettings(),
    listPlaystyles({ includeInactive: true }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Gerenciamento de Playstyles
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Cadastre Playstyles normais e Plus, vincule pares para comparação lado a lado e associe às suas builds.
        </p>
      </div>

      <AdminPlaystylesManager
        initialHeader={settings.playstylesPageHeaderJson}
        initialPlaystyles={items}
      />
    </div>
  );
}
