import * as React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Award,
  Building2,
  FileText,
  Images,
  LayoutDashboard,
  LayoutGrid,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Tag,
  Users,
} from "lucide-react";
import { requireAdmin } from "@/lib/auth/guards";
import { getSiteSettings } from "@/modules/settings/queries";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { SiteBrandLogo } from "@/components/shared/site-brand-logo";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [admin, settings] = await Promise.all([
    requireAdmin({ redirectOnFail: true }),
    getSiteSettings(),
  ]);

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)]">
      <header className="sticky top-0 z-30 border-b border-[var(--border-default)] bg-[var(--bg-secondary)]">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 lg:px-8">
          <div className="flex items-center gap-4">
            <Link href="/admin" className="flex items-center gap-2.5">
              <SiteBrandLogo
                siteName={settings.siteName}
                logoMediaId={settings.logoMediaId}
              />
              <div className="hidden sm:block">
                <p className="text-sm font-bold leading-tight">
                  {settings.siteName}
                </p>
                <p className="flex items-center gap-1 text-[11px] text-[var(--accent-primary)]">
                  <ShieldCheck className="h-3 w-3" />
                  Painel Administrativo
                </p>
              </div>
            </Link>

            <nav className="flex flex-wrap items-center gap-1">
              <Link
                href="/admin"
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)]"
              >
                <LayoutDashboard className="h-4 w-4" />
                Dashboard
              </Link>
              <Link
                href="/admin/publicacoes"
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)]"
              >
                <FileText className="h-4 w-4" />
                Publicações
              </Link>
              <Link
                href="/admin/builds"
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)]"
              >
                <SlidersHorizontal className="h-4 w-4" />
                Builds
              </Link>
              <Link
                href="/admin/maestrias"
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)]"
              >
                <Award className="h-4 w-4" />
                Maestrias
              </Link>
              <Link
                href="/admin/playstyles"
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)]"
              >
                <Building2 className="h-4 w-4" />
                Instalações
              </Link>
              <Link
                href="/admin/taticas"
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)]"
              >
                <LayoutGrid className="h-4 w-4" />
                Táticas
              </Link>
              <Link
                href="/admin/midia"
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)]"
              >
                <Images className="h-4 w-4" />
                Mídia
              </Link>
              <Link
                href="/admin/categorias"
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)]"
              >
                <Tag className="h-4 w-4" />
                Categorias
              </Link>
              <Link
                href="/admin/usuarios"
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)]"
              >
                <Users className="h-4 w-4" />
                Usuários
              </Link>
              <Link
                href="/admin/configuracoes"
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)]"
              >
                <Settings className="h-4 w-4" />
                Configurações
              </Link>
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden text-xs text-[var(--text-secondary)] md:inline">
              {admin.profile.displayName} ({admin.user.email})
            </span>
            <ThemeToggle />
            <Link
              href="/"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] px-3 text-xs font-medium hover:bg-[var(--bg-primary)]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Ver site
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 lg:px-8">{children}</main>
    </div>
  );
}
