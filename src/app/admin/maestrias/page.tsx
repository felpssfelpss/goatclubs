import { requireAdmin } from "@/lib/auth/guards";
import { listMasteriesWithDeps } from "@/modules/masteries/queries";
import { getSiteSettings } from "@/modules/settings/queries";
import { AdminMasteriesManager } from "@/components/masteries/admin-masteries-manager";

export const dynamic = "force-dynamic";

export default async function AdminMaestriasPage() {
  await requireAdmin({ redirectOnFail: true });
  const [settings, masteries] = await Promise.all([
    getSiteSettings(),
    listMasteriesWithDeps({ includeInactive: true }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Gerenciamento de Maestrias
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Cadastre maestrias, custos em pontos, pré-requisitos e edite o cabeçalho explicativo da página pública. Todos os dados alimentam a Calculadora em tempo real.
        </p>
      </div>

      <AdminMasteriesManager
        initialHeader={settings.masteriesPageHeaderJson}
        initialMasteries={masteries}
      />
    </div>
  );
}
