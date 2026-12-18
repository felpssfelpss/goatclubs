import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CheckCircle2, Pencil, Star, XCircle } from "lucide-react";
import { getCurrentSession } from "@/lib/auth/guards";
import { formatDatePtBr } from "@/lib/utils/format";
import {
  getEntityCollectionState,
  isItemFavorited,
} from "@/modules/collections/queries";
import { getTacticBySlug } from "@/modules/tactics/queries";
import { getPostEngagement } from "@/modules/community/queries";
import { getSiteSettings } from "@/modules/settings/queries";
import { Badge } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ContentRenderer } from "@/components/editor/content-renderer";
import { TacticalBoard } from "@/components/tactics/tactical-board";
import { FavoriteButton } from "@/components/shared/favorite-button";
import { CollectionPickerButton } from "@/components/shared/collection-picker-button";
import { LikeButton } from "@/components/shared/like-button";
import { ShareButton } from "@/components/shared/share-button";
import { CommentsSection } from "@/components/shared/comments-section";

export const dynamic = "force-dynamic";

export default async function TaticaDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const session = await getCurrentSession();
  const isAdmin = session?.profile.role === "admin";

  const data = await getTacticBySlug({ slug, isAdmin });
  if (!data) notFound();

  const [favorited, collectionOptions, engagement, settings] = await Promise.all([
    session
      ? isItemFavorited({
          profileId: session.profile.id,
          entityType: "tactic",
          entityId: data.post.id,
        })
      : Promise.resolve(false),
    session
      ? getEntityCollectionState({
          profileId: session.profile.id,
          entityType: "tactic",
          entityId: data.post.id,
        })
      : Promise.resolve([]),
    getPostEngagement({
      postId: data.post.id,
      currentProfileId: session?.profile.id,
      isAdmin,
    }),
    getSiteSettings(),
  ]);

  const tacticShareSummary = [
    `📋 Tática: ${data.post.title}${data.tactic.isStartingLineup ? " ⭐ (Formação Titular)" : ""}`,
    data.formation ? `Formação: ${data.formation.code}` : null,
    data.tactic.playStyle ? `Estilo: ${data.tactic.playStyle}` : null,
  ]
    .filter(Boolean)
    .join("\n");

  return (
    <article className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/taticas"
          className="inline-flex items-center gap-1.5 text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <ArrowLeft className="h-4 w-4" />
          Voltar para Táticas
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <LikeButton
            postId={data.post.id}
            initialCount={engagement.likeCount}
            initialLiked={engagement.likedByMe}
            isAuthenticated={Boolean(session)}
          />
          <FavoriteButton
            entityType="tactic"
            entityId={data.post.id}
            initialFavorited={favorited}
            isAuthenticated={Boolean(session)}
          />
          <CollectionPickerButton
            entityType="tactic"
            entityId={data.post.id}
            initialCollections={collectionOptions}
            isAuthenticated={Boolean(session)}
          />
          <ShareButton title={data.post.title} summaryText={tacticShareSummary} />
          {isAdmin ? (
            <Link
              href={`/admin/taticas/${data.post.id}`}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] px-3 text-xs font-medium hover:border-[var(--accent-primary)]/50"
            >
              <Pencil className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
              Editar Prancheta
            </Link>
          ) : null}
        </div>
      </div>

      {data.post.coverMediaId ? (
        <div className="overflow-hidden rounded-2xl border border-[var(--border-default)] bg-[var(--bg-secondary)]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`/api/media/${data.post.coverMediaId}/file`}
            alt={data.post.title}
            className="max-h-[420px] w-full object-cover"
          />
        </div>
      ) : null}

      <header className="space-y-3 border-b border-[var(--border-default)] pb-5">
        <div className="flex flex-wrap gap-2">
          {data.tactic.isStartingLineup ? (
            <Badge className="inline-flex items-center gap-1 border-[var(--accent-primary)]/50 bg-[var(--accent-primary)]/15 text-[var(--accent-primary)] font-semibold">
              <Star className="h-3 w-3 fill-current" />
              Formação Titular
            </Badge>
          ) : null}
          {data.formation ? (
            <Badge className="border-[var(--accent-primary)]/40 bg-[var(--accent-primary)]/15 text-[var(--accent-primary)] font-bold">
              {data.formation.code}
            </Badge>
          ) : null}
          {data.tactic.playStyle ? <Badge>{data.tactic.playStyle}</Badge> : null}
        </div>
        <h1 className="text-3xl font-bold tracking-tight">{data.post.title}</h1>
        {data.post.summary ? (
          <p className="text-base text-[var(--text-secondary)]">
            {data.post.summary}
          </p>
        ) : null}
        <p className="text-xs text-[var(--text-secondary)] tabular-nums">
          Atualizada em {formatDatePtBr(data.post.updatedAt)}
        </p>
      </header>

      {/* Prancheta Interativa (clique nos jogadores para ver instruções/builds + Export PNG) */}
      <TacticalBoard
        editable={false}
        isStartingLineup={data.tactic.isStartingLineup}
        formationCode={data.formation?.code || "Custom"}
        formationName={data.formation?.name || data.post.title}
        players={data.players}
        arrows={data.arrows}
        buildOptions={data.linkedBuilds}
      />

      {/* Estratégias e Pontos Fortes / Fracos */}
      {data.tactic.offensiveStrategy ||
      data.tactic.defensiveStrategy ||
      data.tactic.strengths.length > 0 ||
      data.tactic.weaknesses.length > 0 ? (
        <section className="grid gap-4 md:grid-cols-2">
          {data.tactic.offensiveStrategy ? (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-[var(--accent-primary)]">
                  Estratégia Ofensiva
                </CardTitle>
              </CardHeader>
              <CardContent className="whitespace-pre-line text-sm text-[var(--text-secondary)]">
                {data.tactic.offensiveStrategy}
              </CardContent>
            </Card>
          ) : null}

          {data.tactic.defensiveStrategy ? (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-[#38BDF8]">
                  Estratégia Defensiva
                </CardTitle>
              </CardHeader>
              <CardContent className="whitespace-pre-line text-sm text-[var(--text-secondary)]">
                {data.tactic.defensiveStrategy}
              </CardContent>
            </Card>
          ) : null}

          {data.tactic.strengths.length > 0 ? (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-sm text-[#22C55E]">
                  <CheckCircle2 className="h-4 w-4" /> Pontos Fortes
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="list-disc space-y-1 pl-4 text-sm text-[var(--text-secondary)]">
                  {data.tactic.strengths.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ) : null}

          {data.tactic.weaknesses.length > 0 ? (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-sm text-[#EF4444]">
                  <XCircle className="h-4 w-4" /> Pontos Fracos
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="list-disc space-y-1 pl-4 text-sm text-[var(--text-secondary)]">
                  {data.tactic.weaknesses.map((w, i) => (
                    <li key={i}>{w}</li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ) : null}
        </section>
      ) : null}

      <section className="border-t border-[var(--border-default)] pt-6">
        <ContentRenderer content={data.post.contentJson} />
      </section>

      <CommentsSection
        postId={data.post.id}
        initialComments={engagement.comments}
        allowComments={settings.sectionVisibilityJson?.allowComments !== false}
        allowPublicRegistration={Boolean(
          settings.sectionVisibilityJson?.allowPublicRegistration,
        )}
        currentUser={
          session
            ? { profileId: session.profile.id, role: session.profile.role }
            : null
        }
      />
    </article>
  );
}
