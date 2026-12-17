import Link from "next/link";
import { desc } from "drizzle-orm";
import { Plus, RefreshCw, Star } from "lucide-react";
import { db } from "@/db";
import { gameVersions } from "@/db/schema";
import { getCurrentSession } from "@/lib/auth/guards";
import { formatDatePtBr } from "@/lib/utils/format";
import { listPublicPosts } from "@/modules/posts/queries";
import { Badge } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PostCard } from "@/components/posts/post-card";
import { EmptyState } from "@/components/shared/empty-state";

export const dynamic = "force-dynamic";

export default async function AtualizacoesPage() {
  const [session, patches, byType, byCategory] = await Promise.all([
    getCurrentSession(),
    db
      .select()
      .from(gameVersions)
      .orderBy(desc(gameVersions.isCurrent), desc(gameVersions.createdAt)),
    listPublicPosts({ postType: "update", limit: 30 }),
    listPublicPosts({ categorySlug: "atualizacoes", limit: 30 }),
  ]);

  const seen = new Set<string>();
  const combinedPosts = [...byType, ...byCategory].filter((p) => {
    if (seen.has(p.id)) return false;
    seen.add(p.id);
    return true;
  });

  const isAdmin = session?.profile.role === "admin";

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Atualizações e Patches
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Acompanhe Title Updates, notas de patch e impactos no meta do modo Clubs.
          </p>
        </div>
        {isAdmin ? (
          <div className="flex gap-2">
            <Link
              href="/admin/categorias"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] px-3 text-xs font-medium"
            >
              Gerenciar Patches
            </Link>
            <Link
              href="/admin/publicacoes/nova"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3.5 text-xs font-semibold text-[var(--accent-foreground)]"
            >
              <Plus className="h-4 w-4" />
              Nova Atualização
            </Link>
          </div>
        ) : null}
      </div>

      {/* Linha do Tempo de Patches */}
      {patches.length > 0 ? (
        <section className="space-y-3">
          <h2 className="text-base font-semibold">
            Versões / Patches Registrados ({patches.length})
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {patches.map((patch) => (
              <Card
                key={patch.id}
                className={
                  patch.isCurrent ? "border-[var(--accent-primary)]/50" : ""
                }
              >
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between gap-2">
                    <Badge>{patch.code}</Badge>
                    {patch.isCurrent ? (
                      <Badge className="border-[var(--accent-primary)]/40 bg-[var(--accent-primary)]/15 text-[var(--accent-primary)]">
                        <Star className="h-3 w-3" /> Atual
                      </Badge>
                    ) : null}
                  </div>
                  <CardTitle className="text-base">{patch.name}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-1 text-xs text-[var(--text-secondary)]">
                  {patch.releaseDate ? (
                    <p className="tabular-nums">
                      Lançamento: {formatDatePtBr(patch.releaseDate)}
                    </p>
                  ) : null}
                  {patch.notes ? <p>{patch.notes}</p> : null}
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      ) : null}

      {/* Publicações de Atualizações */}
      <section className="space-y-4">
        <h2 className="text-base font-semibold">
          Publicações sobre Atualizações ({combinedPosts.length})
        </h2>
        {combinedPosts.length === 0 ? (
          <EmptyState
            icon={RefreshCw}
            title="Nenhuma análise de atualização publicada ainda"
            description='Publique análises de patch selecionando o tipo "Atualização / Patch" ou a categoria "Atualizações".'
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {combinedPosts.map((post) => (
              <PostCard key={post.id} post={post} viewMode="cards" />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
