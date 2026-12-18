import Link from "next/link";
import { asc } from "drizzle-orm";
import { Plus, SlidersHorizontal, X } from "lucide-react";
import { db } from "@/db";
import { buildStatuses } from "@/db/schema";
import { getCurrentSession } from "@/lib/auth/guards";
import { formatDatePtBr } from "@/lib/utils/format";
import { listPublicBuilds } from "@/modules/builds/queries";
import { Badge } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { EmptyState } from "@/components/shared/empty-state";

export const dynamic = "force-dynamic";

interface BuildsPageProps {
  searchParams: Promise<{
    status?: string;
    posicao?: string;
    ordem?: string;
  }>;
}

export default async function BuildsPage({ searchParams }: BuildsPageProps) {
  const params = await searchParams;
  const order =
    params.ordem === "updated" ||
    params.ordem === "created" ||
    params.ordem === "title"
      ? params.ordem
      : "published";

  const [session, statuses, rows] = await Promise.all([
    getCurrentSession(),
    db.select().from(buildStatuses).orderBy(asc(buildStatuses.sortOrder)),
    listPublicBuilds({
      statusSlug: params.status,
      position: params.posicao,
      order,
    }),
  ]);

  const isAdmin = session?.profile.role === "admin";
  const hasFilters = Boolean(params.status || params.posicao);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Builds</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Builds do modo Clubs com atributos opcionais, maestrias, prints em resolução original e status personalizáveis.
          </p>
        </div>

        {isAdmin ? (
          <Link
            href="/admin/builds/nova"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3.5 text-xs font-semibold text-[var(--accent-foreground)] hover:opacity-90"
          >
            <Plus className="h-4 w-4" />
            Nova Build
          </Link>
        ) : null}
      </div>

      {/* Filtros por status personalizado */}
      {statuses.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/builds"
            className={`rounded-lg border px-3 py-1.5 text-xs font-medium ${
              !params.status
                ? "border-[var(--accent-primary)] bg-[var(--accent-primary)]/15 text-[var(--accent-primary)]"
                : "border-[var(--border-default)] bg-[var(--bg-secondary)] text-[var(--text-secondary)]"
            }`}
          >
            Todos os status
          </Link>
          {statuses.map((st) => (
            <Link
              key={st.id}
              href={`/builds?status=${encodeURIComponent(st.slug)}`}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium ${
                params.status === st.slug
                  ? "border-[var(--accent-primary)] bg-[var(--accent-primary)]/15 text-[var(--accent-primary)]"
                  : "border-[var(--border-default)] bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: st.color }}
              />
              {st.name}
            </Link>
          ))}
          {hasFilters ? (
            <Link
              href="/builds"
              className="inline-flex items-center gap-1 px-2 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <X className="h-3.5 w-3.5" /> Limpar
            </Link>
          ) : null}
        </div>
      ) : null}

      {rows.length === 0 ? (
        <EmptyState
          icon={SlidersHorizontal}
          title="Nenhuma build publicada ainda"
          description={
            hasFilters
              ? "Nenhuma build corresponde aos filtros selecionados."
              : "Crie sua primeira build no painel administrativo (apenas título, descrição e prints já são suficientes)."
          }
          action={
            isAdmin ? (
              <Link
                href="/admin/builds/nova"
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-[var(--accent-primary)] px-4 text-sm font-semibold text-[var(--accent-foreground)]"
              >
                <Plus className="h-4 w-4" />
                Criar Build
              </Link>
            ) : undefined
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {rows.map((item) => (
            <Link
              key={item.buildId}
              href={`/builds/${item.slug}`}
              className="block group h-full"
            >
              <Card className="flex h-full flex-col overflow-hidden transition-colors group-hover:border-[var(--accent-primary)]/50">
                {item.coverMediaId ? (
                  <div className="aspect-video w-full overflow-hidden bg-[var(--bg-secondary)]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={`/api/media/${item.coverMediaId}/file?variant=thumb`}
                      alt={item.title}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                    />
                  </div>
                ) : null}
                <CardHeader className="flex-1">
                  <div className="flex flex-wrap gap-1.5">
                    {item.primaryPosition ? (
                      <Badge className="border-[var(--accent-primary)]/40 bg-[var(--accent-primary)]/15 text-[var(--accent-primary)] font-bold">
                        {item.primaryPosition}
                      </Badge>
                    ) : null}
                    {item.buildStatus ? (
                      <Badge>
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: item.buildStatus.color }}
                        />
                        {item.buildStatus.name}
                      </Badge>
                    ) : null}
                    {item.archetype ? <Badge>{item.archetype}</Badge> : null}
                    {item.mode ? <Badge>{item.mode}</Badge> : null}
                    {item.gameVersion ? (
                      <Badge>{item.gameVersion.code}</Badge>
                    ) : null}
                  </div>
                  <CardTitle className="pt-1 group-hover:text-[var(--accent-primary)]">
                    {item.title}
                  </CardTitle>
                  {item.summary ? (
                    <CardDescription className="line-clamp-2">
                      {item.summary}
                    </CardDescription>
                  ) : null}
                </CardHeader>
                <CardContent className="flex items-center justify-between border-t border-[var(--border-default)] pt-3 text-xs text-[var(--text-secondary)] tabular-nums">
                  <span>
                    {[item.height, item.weight, item.preferredFoot]
                      .filter(Boolean)
                      .join(" · ") || "Ficha livre"}
                  </span>
                  <span>{formatDatePtBr(item.updatedAt)}</span>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
