import Link from "next/link";
import {
  Award,
  Building2,
  Database,
  FileJson,
  FilePenLine,
  FileText,
  HardDrive,
  Images,
  LayoutGrid,
  Settings,
  Shield,
  SlidersHorizontal,
  Tag,
} from "lucide-react";
import { requireAdmin } from "@/lib/auth/guards";
import { formatBytes, formatDatePtBr } from "@/lib/utils/format";
import { getAdminDashboardMetrics } from "@/modules/settings/dashboard";
import { Badge } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  await requireAdmin({ redirectOnFail: true });
  const metrics = await getAdminDashboardMetrics();

  const cards = [
    {
      label: "Publicações",
      value: metrics.totalPosts,
      sub: `${metrics.publishedPosts} publicadas · ${metrics.draftPosts} rascunhos`,
      icon: FileText,
    },
    {
      label: "Builds",
      value: metrics.totalBuilds,
      sub: "Estendendo publicações",
      icon: SlidersHorizontal,
    },
    {
      label: "Maestrias",
      value: metrics.totalMasteries,
      sub: "Cadastradas no Neon",
      icon: Award,
    },
    {
      label: "Instalações",
      value: metrics.totalPlaystyles,
      sub: "Cadastradas no Neon",
      icon: Building2,
    },
    {
      label: "Imagens",
      value: metrics.totalMedia,
      sub: "Storage: Vercel Blob",
      icon: Images,
    },
    {
      label: "Rascunhos",
      value: metrics.draftPosts,
      sub: "Invisíveis a visitantes",
      icon: FilePenLine,
    },
    {
      label: "Categorias & Tags",
      value: metrics.totalCategories + metrics.totalTags,
      sub: `${metrics.totalCategories} categorias · ${metrics.totalTags} tags`,
      icon: Tag,
    },
    {
      label: "Armazenamento",
      value: formatBytes(metrics.storageBytes),
      sub: "Soma real de media.size_bytes",
      icon: HardDrive,
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Dashboard Administrativo
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Métricas reais em tempo real diretamente do Neon PostgreSQL.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href="/admin/publicacoes/nova"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3 text-xs font-semibold text-[var(--accent-foreground)] hover:opacity-90"
          >
            <FileText className="h-3.5 w-3.5" />
            Nova Publicação
          </Link>
          <Link
            href="/admin/builds/nova"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] px-3 text-xs font-medium hover:bg-[var(--bg-secondary)]"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
            Nova Build
          </Link>
          <Link
            href="/admin/maestrias"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] px-3 text-xs font-medium hover:bg-[var(--bg-secondary)]"
          >
            <Award className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
            Maestrias
          </Link>
          <Link
            href="/admin/playstyles"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] px-3 text-xs font-medium hover:bg-[var(--bg-secondary)]"
          >
            <Building2 className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
            Instalações
          </Link>
          <Link
            href="/admin/taticas/nova"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] px-3 text-xs font-medium hover:bg-[var(--bg-secondary)]"
          >
            <LayoutGrid className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
            Nova Tática
          </Link>
          <Link
            href="/meu-clube"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] px-3 text-xs font-medium hover:bg-[var(--bg-secondary)]"
          >
            <Shield className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
            Meu Clube
          </Link>
          <Link
            href="/admin/importar"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] px-3 text-xs font-medium hover:bg-[var(--bg-secondary)]"
          >
            <FileJson className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
            Importar / Exportar
          </Link>
          <Link
            href="/admin/midia"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] px-3 text-xs font-medium hover:bg-[var(--bg-secondary)]"
          >
            <Images className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
            Enviar Prints
          </Link>
          <Link
            href="/admin/categorias"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] px-3 text-xs font-medium hover:bg-[var(--bg-secondary)]"
          >
            <Tag className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
            Categorias
          </Link>
          <Link
            href="/admin/configuracoes"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] px-3 text-xs font-medium hover:bg-[var(--bg-secondary)]"
          >
            <Settings className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
            Configurações
          </Link>
          <Link
            href="/api/health"
            target="_blank"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] px-3 text-xs font-medium hover:bg-[var(--bg-secondary)]"
          >
            <Database className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
            Healthcheck
          </Link>
        </div>
      </div>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((item) => {
          const Icon = item.icon;
          return (
            <Card key={item.label}>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardDescription>{item.label}</CardDescription>
                  <Icon className="h-4 w-4 text-[var(--accent-primary)]" />
                </div>
                <CardTitle className="text-2xl font-bold tabular-nums">
                  {item.value}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-[var(--text-secondary)]">
                  {item.sub}
                </p>
              </CardContent>
            </Card>
          );
        })}
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Atualizações Recentes</CardTitle>
          <CardDescription>
            Últimas publicações e builds modificadas no banco Neon.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {metrics.recentUpdated.length === 0 ? (
            <p className="text-sm text-[var(--text-secondary)]">
              Nenhuma publicação registrada ainda. Use os atalhos acima para criar publicações, builds ou táticas.
            </p>
          ) : (
            <div className="divide-y divide-[var(--border-default)]">
              {metrics.recentUpdated.map((item) => (
                <Link
                  key={item.id}
                  href={
                    item.postType === "build"
                      ? `/admin/builds/${item.id}`
                      : item.postType === "tactic"
                        ? `/admin/taticas/${item.id}`
                        : `/admin/publicacoes/${item.id}`
                  }
                  className="flex items-center justify-between gap-3 py-3 text-sm hover:text-[var(--accent-primary)]"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium">{item.title}</p>
                    <p className="text-xs text-[var(--text-secondary)]">
                      {formatDatePtBr(item.updatedAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge>{item.postType}</Badge>
                    <Badge>{item.status}</Badge>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
