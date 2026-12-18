import Link from "next/link";
import { ArrowRight, LayoutGrid, Pencil, Plus, Star } from "lucide-react";
import { getCurrentSession } from "@/lib/auth/guards";
import { formatDatePtBr } from "@/lib/utils/format";
import { getStartingTactic, listTactics } from "@/modules/tactics/queries";
import { Badge } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { EmptyState } from "@/components/shared/empty-state";
import { TacticalBoard } from "@/components/tactics/tactical-board";

export const dynamic = "force-dynamic";

export default async function TaticasPage() {
  const [session, startingTactic, list] = await Promise.all([
    getCurrentSession(),
    getStartingTactic({ includeAllForAdmin: false }),
    listTactics({ includeAllForAdmin: false }),
  ]);

  const isAdmin = session?.profile.role === "admin";
  const otherTactics = startingTactic
    ? list.filter((item) => item.postId !== startingTactic.post.id)
    : list;

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Táticas e Formações
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Formação titular, prancheta tática interativa, escalação com número e nome dos jogadores, instruções por posição e builds recomendadas.
          </p>
        </div>

        {isAdmin ? (
          <Link
            href="/admin/taticas/nova"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3.5 text-xs font-semibold text-[var(--accent-foreground)] hover:opacity-90"
          >
            <Plus className="h-4 w-4" />
            Nova Tática
          </Link>
        ) : null}
      </div>

      {/* Formação Titular em destaque diretamente na página */}
      {startingTactic ? (
        <section className="space-y-4 rounded-2xl border border-[var(--accent-primary)]/40 bg-[var(--bg-secondary)]/60 p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <Badge className="inline-flex items-center gap-1 border-[var(--accent-primary)]/50 bg-[var(--accent-primary)]/15 text-[var(--accent-primary)] font-semibold">
                  <Star className="h-3 w-3 fill-current" />
                  Formação Titular
                </Badge>
                {startingTactic.formation ? (
                  <Badge className="border-[var(--accent-primary)]/40 text-[var(--accent-primary)] font-bold">
                    {startingTactic.formation.code}
                  </Badge>
                ) : null}
                {startingTactic.tactic.playStyle ? (
                  <Badge>{startingTactic.tactic.playStyle}</Badge>
                ) : null}
              </div>
              <h2 className="text-xl font-bold tracking-tight">
                {startingTactic.post.title}
              </h2>
              {startingTactic.post.summary ? (
                <p className="text-sm text-[var(--text-secondary)]">
                  {startingTactic.post.summary}
                </p>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {isAdmin ? (
                <Link
                  href={`/admin/taticas/${startingTactic.post.id}`}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] px-3 text-xs font-medium hover:border-[var(--accent-primary)]/50"
                >
                  <Pencil className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                  Editar Titular
                </Link>
              ) : null}
              <Link
                href={`/taticas/${startingTactic.post.slug}`}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3.5 text-xs font-semibold text-[var(--accent-foreground)] hover:opacity-90"
              >
                Ver detalhes completos
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          <TacticalBoard
            editable={false}
            isStartingLineup
            formationCode={startingTactic.formation?.code || "Custom"}
            formationName={
              startingTactic.formation?.name || startingTactic.post.title
            }
            players={startingTactic.players}
            arrows={startingTactic.arrows}
            buildOptions={startingTactic.linkedBuilds}
          />
        </section>
      ) : null}

      {list.length === 0 ? (
        <EmptyState
          icon={LayoutGrid}
          title="Nenhuma tática publicada ainda"
          description="Crie formações e pranchetas táticas no painel administrativo para exibi-las aqui."
          action={
            isAdmin ? (
              <Link
                href="/admin/taticas/nova"
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-[var(--accent-primary)] px-4 text-sm font-semibold text-[var(--accent-foreground)]"
              >
                <Plus className="h-4 w-4" />
                Criar Prancheta Tática
              </Link>
            ) : undefined
          }
        />
      ) : otherTactics.length > 0 ? (
        <section className="space-y-4">
          {startingTactic ? (
            <h2 className="text-lg font-semibold tracking-tight">
              Outras Táticas e Formações
            </h2>
          ) : null}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {otherTactics.map((item) => (
              <Link
                key={item.tacticId}
                href={`/taticas/${item.slug}`}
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
                  <CardHeader className="flex-1 space-y-2">
                    <div className="flex flex-wrap gap-1.5">
                      {item.isStartingLineup ? (
                        <Badge className="inline-flex items-center gap-1 border-[var(--accent-primary)]/50 bg-[var(--accent-primary)]/15 text-[var(--accent-primary)] font-semibold">
                          <Star className="h-3 w-3 fill-current" />
                          Titular
                        </Badge>
                      ) : null}
                      {item.formationCode ? (
                        <Badge className="border-[var(--accent-primary)]/40 bg-[var(--accent-primary)]/15 text-[var(--accent-primary)] font-bold">
                          {item.formationCode}
                        </Badge>
                      ) : null}
                      {item.playStyle ? <Badge>{item.playStyle}</Badge> : null}
                    </div>
                    <CardTitle className="group-hover:text-[var(--accent-primary)]">
                      {item.title}
                    </CardTitle>
                    {item.summary ? (
                      <CardDescription className="line-clamp-2">
                        {item.summary}
                      </CardDescription>
                    ) : null}
                  </CardHeader>
                  <CardContent className="flex items-center justify-between border-t border-[var(--border-default)] pt-3 text-xs text-[var(--text-secondary)] tabular-nums">
                    <span>{item.playerCount} jogador(es) no campo</span>
                    <span>{formatDatePtBr(item.updatedAt)}</span>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
