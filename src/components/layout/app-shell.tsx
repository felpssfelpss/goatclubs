"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Award,
  BookOpen,
  Building2,
  ChevronLeft,
  ChevronRight,
  FileText,
  FolderKanban,
  GitCompare,
  Home,
  Images,
  LayoutDashboard,
  LayoutGrid,
  LogIn,
  LogOut,
  Menu,
  RefreshCw,
  Search,
  Settings,
  Shield,
  Sliders,
  SlidersHorizontal,
  Sparkles,
  Star,
  X,
  type LucideIcon,
} from "lucide-react";
import type { NavigationItem, SiteSettings } from "@/db/schema";
import { authClient } from "@/lib/auth/auth-client";
import { cn } from "@/lib/utils/cn";
import { Button } from "@/components/ui/button";
import { GlobalSearchCommand } from "@/components/search/global-search-command";
import { SiteBrandLogo } from "@/components/shared/site-brand-logo";
import { ThemeToggle } from "./theme-toggle";

const ICON_MAP: Record<string, LucideIcon> = {
  Home,
  FileText,
  SlidersHorizontal,
  Award,
  Images,
  LayoutDashboard,
  LayoutGrid,
  RefreshCw,
  Settings,
  Shield,
  Sliders,
  BookOpen,
  Building2,
  Search,
  Sparkles,
  GitCompare,
  Star,
  FolderKanban,
};

function getNavIcon(name: string | null): LucideIcon {
  if (!name) return FileText;
  return ICON_MAP[name] ?? FileText;
}

interface AppShellProps {
  settings: SiteSettings;
  navigation: NavigationItem[];
  user: {
    name: string;
    email: string;
    role: "admin" | "member";
  } | null;
  children: React.ReactNode;
}

export function AppShell({
  settings,
  navigation,
  user,
  children,
}: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);

  const mainItems = navigation.filter((item) => item.groupKey === "main");
  const personalItems = navigation.filter((item) => item.groupKey === "personal");

  async function handleSignOut() {
    await authClient.signOut();
    router.push("/");
    router.refresh();
  }

  function renderNavGroup(title: string, items: NavigationItem[]) {
    if (items.length === 0) return null;

    return (
      <div className="space-y-1">
        {!collapsed ? (
          <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            {title}
          </p>
        ) : null}
        {items.map((item) => {
          const Icon = getNavIcon(item.icon);
          const active =
            item.href === "/"
              ? pathname === "/"
              : pathname === item.href || pathname.startsWith(`${item.href}/`);

          return (
            <Link
              key={item.id}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              title={collapsed ? item.label : undefined}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                active
                  ? "bg-[var(--accent-primary)]/15 text-[var(--accent-primary)]"
                  : "text-[var(--text-secondary)] hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)]",
                collapsed && "justify-center px-2",
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {!collapsed ? <span className="truncate">{item.label}</span> : null}
            </Link>
          );
        })}
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)]">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          "hidden shrink-0 flex-col border-r border-[var(--border-default)] bg-[var(--bg-secondary)] transition-all duration-200 lg:sticky lg:top-0 lg:flex lg:h-screen",
          collapsed ? "w-[72px]" : "w-64",
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-[var(--border-default)] px-4">
          <Link href="/" className="flex items-center gap-2.5 overflow-hidden">
            <SiteBrandLogo
              siteName={settings.siteName}
              logoMediaId={settings.logoMediaId}
            />
            {!collapsed ? (
              <div className="min-w-0">
                <p className="truncate text-sm font-bold tracking-tight">
                  {settings.siteName}
                </p>
                <p className="truncate text-[11px] text-[var(--text-secondary)]">
                  {settings.siteTagline}
                </p>
              </div>
            ) : null}
          </Link>
          <button
            type="button"
            onClick={() => setCollapsed((prev) => !prev)}
            aria-label={collapsed ? "Expandir barra lateral" : "Recolher barra lateral"}
            className="flex h-7 w-7 items-center justify-center rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        </div>

        <nav className="flex-1 space-y-6 overflow-y-auto p-3">
          {renderNavGroup("Navegação", mainItems)}
          {renderNavGroup("Gestão", personalItems)}
        </nav>

        <div className="border-t border-[var(--border-default)] p-3">
          {user ? (
            <div className="space-y-2">
              {!collapsed ? (
                <Link
                  href="/perfil"
                  className="block rounded-lg bg-[var(--bg-card)] px-3 py-2 transition-colors hover:border hover:border-[var(--accent-primary)]/40"
                >
                  <p className="truncate text-xs font-semibold">{user.name}</p>
                  <p className="truncate text-[11px] text-[var(--text-secondary)]">
                    {user.role === "admin" ? "Administrador" : "Membro"} · Meu Perfil
                  </p>
                </Link>
              ) : null}
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleSignOut}
                className={cn("w-full justify-start", collapsed && "justify-center px-0")}
                title="Sair"
              >
                <LogOut className="h-4 w-4" />
                {!collapsed ? <span>Sair</span> : null}
              </Button>
            </div>
          ) : (
            <Link
              href="/login"
              className={cn(
                "flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-[var(--text-secondary)] hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)]",
                collapsed && "justify-center px-2",
              )}
              title="Entrar (Admin)"
            >
              <LogIn className="h-4 w-4 shrink-0" />
              {!collapsed ? <span>Acesso Admin</span> : null}
            </Link>
          )}
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-black/60"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="fixed inset-y-0 left-0 flex w-72 flex-col border-r border-[var(--border-default)] bg-[var(--bg-secondary)]">
            <div className="flex h-16 items-center justify-between border-b border-[var(--border-default)] px-4">
              <div className="flex items-center gap-2.5">
                <SiteBrandLogo
                  siteName={settings.siteName}
                  logoMediaId={settings.logoMediaId}
                />
                <div>
                  <p className="text-sm font-bold">{settings.siteName}</p>
                  <p className="text-[11px] text-[var(--text-secondary)]">
                    {settings.siteTagline}
                  </p>
                </div>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setMobileOpen(false)}
                aria-label="Fechar menu"
              >
                <X className="h-5 w-5" />
              </Button>
            </div>

            <nav className="flex-1 space-y-6 overflow-y-auto p-3">
              {renderNavGroup("Navegação", mainItems)}
              {renderNavGroup("Gestão", personalItems)}
            </nav>

            <div className="border-t border-[var(--border-default)] p-3">
              {user ? (
                <Button
                  type="button"
                  variant="secondary"
                  className="w-full"
                  onClick={handleSignOut}
                >
                  <LogOut className="h-4 w-4" />
                  Sair ({user.name})
                </Button>
              ) : (
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center justify-center gap-2 rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] px-3 py-2 text-sm font-medium"
                >
                  <LogIn className="h-4 w-4" />
                  Acesso Admin
                </Link>
              )}
            </div>
          </aside>
        </div>
      ) : null}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-[var(--border-default)] bg-[var(--bg-secondary)]/90 px-4 backdrop-blur lg:px-6">
          <div className="flex items-center gap-3">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label="Abrir menu"
            >
              <Menu className="h-5 w-5" />
            </Button>

            <div className="hidden w-72 sm:block md:w-96">
              <GlobalSearchCommand />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/buscar"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)] sm:hidden"
              aria-label="Pesquisar"
            >
              <Search className="h-4 w-4" />
            </Link>
            <ThemeToggle />
            {user?.role === "admin" ? (
              <Link
                href="/admin"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3 text-xs font-semibold text-[var(--accent-foreground)] hover:opacity-90"
              >
                <LayoutDashboard className="h-3.5 w-3.5" />
                <span>Painel</span>
              </Link>
            ) : null}
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 lg:px-8 lg:py-8">
          {children}
        </main>

        <footer className="border-t border-[var(--border-default)] bg-[var(--bg-secondary)] px-4 py-4 text-xs text-[var(--text-secondary)] lg:px-8">
          <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-2 sm:flex-row sm:items-center">
            <p>{settings.footerText}</p>
            <p className="tabular-nums">
              Powered by Neon PostgreSQL · Fase 3
            </p>
          </div>
        </footer>
      </div>
    </div>
  );
}
