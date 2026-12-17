import { requireAdmin } from "@/lib/auth/guards";
import { getSiteSettings } from "@/modules/settings/queries";
import { SiteSettingsForm } from "@/components/admin/site-settings-form";

export const dynamic = "force-dynamic";

export default async function AdminConfiguracoesPage() {
  await requireAdmin({ redirectOnFail: true });
  const settings = await getSiteSettings();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Configurações Gerais do Site
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Alterações salvas aqui atualizam imediatamente o site público no Neon PostgreSQL.
        </p>
      </div>

      <SiteSettingsForm settings={settings} />
    </div>
  );
}
