import * as React from "react";
import { getSiteSettings } from "@/modules/settings/queries";
import { LoginForm } from "@/components/auth/login-form";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const settings = await getSiteSettings();
  const allowPublicRegistration = Boolean(
    settings.sectionVisibilityJson?.allowPublicRegistration,
  );

  return (
    <React.Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[var(--bg-primary)] text-sm text-[var(--text-secondary)]">
          Carregando...
        </div>
      }
    >
      <LoginForm
        siteName={settings.siteName}
        logoMediaId={settings.logoMediaId}
        allowPublicRegistration={allowPublicRegistration}
      />
    </React.Suspense>
  );
}
