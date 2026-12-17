import Link from "next/link";
import { Settings } from "lucide-react";
import { requireAdmin } from "@/lib/auth/guards";
import { listAdminUsers } from "@/modules/community/queries";
import { getSiteSettings } from "@/modules/settings/queries";
import { AdminUsersTable } from "@/components/admin/admin-users-table";
import { Badge } from "@/components/ui/input";

export const dynamic = "force-dynamic";

export default async function AdminUsuariosPage() {
  const [admin, users, settings] = await Promise.all([
    requireAdmin({ redirectOnFail: true }),
    listAdminUsers(),
    getSiteSettings(),
  ]);

  const registrationOpen = Boolean(
    settings.sectionVisibilityJson?.allowPublicRegistration,
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight">Usuários</h1>
            <Badge
              className={
                registrationOpen
                  ? "border-[#22C55E]/40 bg-[#22C55E]/15 text-[#22C55E]"
                  : "border-[#F59E0B]/40 bg-[#F59E0B]/15 text-[#F59E0B]"
              }
            >
              {registrationOpen
                ? "Cadastro público aberto"
                : "Cadastro público fechado"}
            </Badge>
          </div>
          <p className="text-sm text-[var(--text-secondary)]">
            Gerencie contas cadastradas e permissões de acesso (Administrador / Membro).
          </p>
        </div>

        <Link
          href="/admin/configuracoes"
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] px-3 text-xs font-medium hover:border-[var(--accent-primary)]/50"
        >
          <Settings className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
          Alterar política de cadastro
        </Link>
      </div>

      <AdminUsersTable
        initialUsers={users}
        currentProfileId={admin.profile.id}
      />
    </div>
  );
}
