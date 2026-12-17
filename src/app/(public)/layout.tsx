import * as React from "react";
import { AppShell } from "@/components/layout/app-shell";
import { getCurrentSession } from "@/lib/auth/guards";
import {
  getActiveNavigationItems,
  getSiteSettings,
} from "@/modules/settings/queries";

export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [settings, session] = await Promise.all([
    getSiteSettings(),
    getCurrentSession(),
  ]);

  const isAdmin = session?.profile.role === "admin";
  const navigation = await getActiveNavigationItems({ isAdmin });

  return (
    <AppShell
      settings={settings}
      navigation={navigation}
      user={
        session
          ? {
              name: session.profile.displayName,
              email: session.user.email,
              role: session.profile.role,
            }
          : null
      }
    >
      {children}
    </AppShell>
  );
}
