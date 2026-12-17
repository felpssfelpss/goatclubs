import Link from "next/link";
import { Lock } from "lucide-react";
import { getSiteSettings } from "@/modules/settings/queries";
import { RegisterForm } from "@/components/auth/register-form";
import { EmptyState } from "@/components/shared/empty-state";

export const dynamic = "force-dynamic";

export default async function CadastroPage() {
  const settings = await getSiteSettings();
  const allowPublicRegistration = Boolean(
    settings.sectionVisibilityJson?.allowPublicRegistration,
  );

  if (!allowPublicRegistration) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--bg-primary)] px-4 py-12">
        <div className="w-full max-w-md">
          <EmptyState
            icon={Lock}
            title="Cadastro público desativado"
            description="O administrador desativou temporariamente novos cadastros públicos nesta plataforma."
            action={
              <Link
                href="/login"
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-[var(--accent-primary)] px-4 text-sm font-semibold text-[var(--accent-foreground)]"
              >
                Ir para o Login
              </Link>
            }
          />
        </div>
      </div>
    );
  }

  return (
    <RegisterForm
      siteName={settings.siteName}
      logoMediaId={settings.logoMediaId}
    />
  );
}
