import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Award,
  Calendar,
  CheckCircle2,
  Clock,
  GitCompare,
  Pencil,
  Sparkles,
  User,
  XCircle,
} from "lucide-react";
import { getCurrentSession } from "@/lib/auth/guards";
import { formatAttributeValue, formatDatePtBr } from "@/lib/utils/format";
import {
  getEntityCollectionState,
  isItemFavorited,
} from "@/modules/collections/queries";
import { getBuildBySlug } from "@/modules/builds/queries";
import { getPostEngagement } from "@/modules/community/queries";
import { getSiteSettings } from "@/modules/settings/queries";
import { Badge } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ContentRenderer } from "@/components/editor/content-renderer";
import { FavoriteButton } from "@/components/shared/favorite-button";
import { CollectionPickerButton } from "@/components/shared/collection-picker-button";
import { LikeButton } from "@/components/shared/like-button";
import { ShareButton } from "@/components/shared/share-button";
import { CommentsSection } from "@/components/shared/comments-section";

export const dynamic = "force-dynamic";

export default async function BuildDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const session = await getCurrentSession();
  const isAdmin = session?.profile.role === "admin";

  const build = await getBuildBySlug({ slug, isAdmin });
  if (!build) notFound();

  const [favorited, collectionOptions, engagement, settings] = await Promise.all([
    session
      ? isItemFavorited({
          profileId: session.profile.id,
          entityType: "build",
          entityId: build.postId,
        })
      : Promise.resolve(false),
    session
      ? getEntityCollectionState({
          profileId: session.profile.id,
          entityType: "build",
          entityId: build.postId,
        })
      : Promise.resolve([]),
    getPostEngagement({
      postId: build.postId,
      currentProfileId: session?.profile.id,
      isAdmin,
    }),
    getSiteSettings(),
  ]);

  const buildShareSummary = [
    `⚽ Build: ${build.title}`,
    build.primaryPosition ? `Posição: ${build.primaryPosition}` : null,
    build.archetype ? `Arquétipo: ${build.archetype}` : null,
    build.height || build.weight
      ? `Físico: ${[build.height, build.weight].filter(Boolean).join(" / ")}`
      : null,
    build.playstyles.length > 0
      ? `Playstyles: ${build.playstyles.map((p) => (p.variant === "plus" ? `${p.name}+` : p.name)).join(", ")}`
      : null,
  ]
    .filter(Boolean)
    .join("\n");

  const specs = [
    ["Posição Principal", build.primaryPosition],
    [
      "Posições Secundárias",
      build.secondaryPositions.length > 0
        ? build.secondaryPositions.join(", ")
        : null,
    ],
    ["Arquétipo", build.archetype],
    ["Altura", build.height],
    ["Peso", build.weight],
    ["Pé Dominante", build.preferredFoot],
    ["Nível", build.level],
    ["Estilo de Jogo", build.playstyleSummary],
    ["Modalidade", build.mode],
    [
      "Pontos Investidos",
      build.pointsInvested !== null ? String(build.pointsInvested) : null,
    ],
    [
      "Pontos Restantes",
      build.pointsRemaining !== null ? String(build.pointsRemaining) : null,
    ],
  ].filter(([, value]) => Boolean(value)) as Array<[string, string]>;

  // Agrupa atributos por categoria preservando null = "Não informado"
  const groupedAttributes = new Map<string, typeof build.attributes>();
  for (const attr of build.attributes) {
    const list = groupedAttributes.get(attr.categoryName) || [];
    list.push(attr);
    groupedAttributes.set(attr.categoryName, list);
  }

  return (
    <article className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/builds"
          className="inline-flex items-center gap-1.5 text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <ArrowLeft className="h-4 w-4" />
          Voltar para Builds
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <LikeButton
            postId={build.postId}
            initialCount={engagement.likeCount}
            initialLiked={engagement.likedByMe}
            isAuthenticated={Boolean(session)}
          />
          <FavoriteButton
            entityType="build"
            entityId={build.postId}
            initialFavorited={favorited}
            isAuthenticated={Boolean(session)}
          />
          <CollectionPickerButton
            entityType="build"
            entityId={build.postId}
            initialCollections={collectionOptions}
            isAuthenticated={Boolean(session)}
          />
          <ShareButton title={build.title} summaryText={buildShareSummary} />
          <Link
            href={`/comparador?builds=${encodeURIComponent(build.slug)}`}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] px-3 text-xs font-medium hover:border-[var(--accent-primary)]/50"
          >
            <GitCompare className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
            Comparar Build
          </Link>
          {isAdmin ? (
            <Link
              href={`/admin/builds/${build.postId}`}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] px-3 text-xs font-medium hover:border-[var(--accent-primary)]/50"
            >
              <Pencil className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
              Editar Build
            </Link>
          ) : null}
        </div>
      </div>

      {build.coverMediaId ? (
        <div className="overflow-hidden rounded-2xl border border-[var(--border-default)] bg-[var(--bg-secondary)]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`/api/media/${build.coverMediaId}/file`}
            alt={build.title}
            className="max-h-[440px] w-full object-cover"
          />
        </div>
      ) : null}

      {/* Cabeçalho da Build */}
      <header className="space-y-4 border-b border-[var(--border-default)] pb-6">
        <div className="flex flex-wrap items-center gap-2">
          {build.primaryPosition ? (
            <Badge className="border-[var(--accent-primary)]/50 bg-[var(--accent-primary)]/15 text-[var(--accent-primary)] font-bold">
              {build.primaryPosition}
            </Badge>
          ) : null}
          {build.buildStatus ? (
            <Badge>
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: build.buildStatus.color }}
              />
              {build.buildStatus.name}
            </Badge>
          ) : null}
          {build.archetype ? <Badge>{build.archetype}</Badge> : null}
          {build.mode ? <Badge>{build.mode}</Badge> : null}
          {build.gameVersion ? (
            <Badge>
              Patch {build.gameVersion.name} ({build.gameVersion.code})
            </Badge>
          ) : null}
        </div>

        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          {build.title}
        </h1>

        {build.summary ? (
          <p className="text-base text-[var(--text-secondary)]">
            {build.summary}
          </p>
        ) : null}

        <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--text-secondary)] tabular-nums">
          {build.authorName ? (
            <span className="inline-flex items-center gap-1.5">
              <User className="h-3.5 w-3.5" />
              {build.authorName}
            </span>
          ) : null}
          <span className="inline-flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5" />
            Criada em {formatDatePtBr(build.createdAt)}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5" />
            Atualizada em {formatDatePtBr(build.updatedAt)}
          </span>
        </div>

        {build.tags.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {build.tags.map((tag) => (
              <Badge key={tag.id}>#{tag.name}</Badge>
            ))}
          </div>
        ) : null}
      </header>

      {/* Ficha Técnica (somente campos preenchidos) */}
      {specs.length > 0 ? (
        <section className="grid gap-3 sm:grid-cols-2 md:grid-cols-4">
          {specs.map(([label, value]) => (
            <div
              key={label}
              className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-3.5"
            >
              <p className="text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
                {label}
              </p>
              <p className="mt-1 text-sm font-semibold tabular-nums">{value}</p>
            </div>
          ))}
        </section>
      ) : null}

      {/* Atributos Manuais */}
      {groupedAttributes.size > 0 ? (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold tracking-tight">Atributos</h2>
          <div className="grid gap-4 md:grid-cols-2">
            {[...groupedAttributes.entries()].map(([category, attrs]) => (
              <Card key={category}>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm text-[var(--accent-primary)]">
                    {category}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2.5">
                  {attrs.map((attr) => {
                    const formatted = formatAttributeValue(attr.value);
                    const pct =
                      attr.value !== null
                        ? Math.min(
                            100,
                            Math.max(0, Math.round((attr.value / attr.maxValue) * 100)),
                          )
                        : 0;
                    return (
                      <div key={attr.id} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-[var(--text-secondary)]">
                            {attr.attributeName || `${category} (Geral)`}
                          </span>
                          <span
                            className={`font-semibold tabular-nums ${
                              attr.value === null
                                ? "text-[var(--text-secondary)] italic font-normal"
                                : "text-[var(--text-primary)]"
                            }`}
                          >
                            {formatted}
                          </span>
                        </div>
                        {attr.value !== null ? (
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-secondary)]">
                            <div
                              className="h-full bg-[var(--accent-primary)]"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        ) : null}
                      </div>
                    );
                  })}
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      ) : null}

      {/* Maestrias Vinculadas */}
      {build.masteries.length > 0 ? (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-lg font-semibold tracking-tight">
              <Award className="h-5 w-5 text-[var(--accent-primary)]" />
              Maestrias Utilizadas
            </h2>
            <Link
              href="/maestrias"
              className="text-xs font-medium text-[var(--accent-primary)] hover:underline"
            >
              Abrir Calculadora de Maestrias
            </Link>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {build.masteries.map((m) => (
              <Card key={m.id}>
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between gap-2">
                    <CardTitle className="text-sm">{m.name}</CardTitle>
                    <Badge className="tabular-nums">{m.pointsCost} pts</Badge>
                  </div>
                </CardHeader>
                {m.description ? (
                  <CardContent className="text-xs text-[var(--text-secondary)]">
                    {m.description}
                  </CardContent>
                ) : null}
              </Card>
            ))}
          </div>
        </section>
      ) : null}

      {/* Playstyles Vinculados */}
      {build.playstyles.length > 0 ? (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-lg font-semibold tracking-tight">
              <Sparkles className="h-5 w-5 text-[var(--accent-primary)]" />
              Playstyles Utilizados
            </h2>
            <Link
              href="/playstyles"
              className="text-xs font-medium text-[var(--accent-primary)] hover:underline"
            >
              Ver biblioteca de Playstyles
            </Link>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {build.playstyles.map((ps) => (
              <Card key={ps.id}>
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between gap-2">
                    <CardTitle className="text-sm">{ps.name}</CardTitle>
                    <Badge
                      className={
                        ps.variant === "plus"
                          ? "border-[var(--accent-primary)]/50 bg-[var(--accent-primary)]/15 text-[var(--accent-primary)] font-bold"
                          : ""
                      }
                    >
                      {ps.variant === "plus" ? "PlayStyle+" : "Normal"}
                    </Badge>
                  </div>
                </CardHeader>
                {ps.description ? (
                  <CardContent className="text-xs text-[var(--text-secondary)]">
                    {ps.description}
                  </CardContent>
                ) : null}
              </Card>
            ))}
          </div>
        </section>
      ) : null}

      {/* Pontos Fortes / Fracos / Instruções */}
      {build.strengths.length > 0 ||
      build.weaknesses.length > 0 ||
      build.positioningInstructions ||
      build.gameplayRecommendations ||
      build.requirements ? (
        <section className="grid gap-4 md:grid-cols-2">
          {build.strengths.length > 0 ? (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-sm text-[#22C55E]">
                  <CheckCircle2 className="h-4 w-4" /> Pontos Fortes
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="list-disc space-y-1 pl-4 text-sm text-[var(--text-secondary)]">
                  {build.strengths.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ) : null}

          {build.weaknesses.length > 0 ? (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-sm text-[#EF4444]">
                  <XCircle className="h-4 w-4" /> Pontos Fracos
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="list-disc space-y-1 pl-4 text-sm text-[var(--text-secondary)]">
                  {build.weaknesses.map((w, i) => (
                    <li key={i}>{w}</li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ) : null}

          {build.positioningInstructions ? (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">
                  Instruções de Posicionamento
                </CardTitle>
              </CardHeader>
              <CardContent className="whitespace-pre-line text-sm text-[var(--text-secondary)]">
                {build.positioningInstructions}
              </CardContent>
            </Card>
          ) : null}

          {build.gameplayRecommendations ? (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">
                  Recomendações de Gameplay
                </CardTitle>
              </CardHeader>
              <CardContent className="whitespace-pre-line text-sm text-[var(--text-secondary)]">
                {build.gameplayRecommendations}
              </CardContent>
            </Card>
          ) : null}

          {build.requirements ? (
            <Card className="md:col-span-2">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Requisitos</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-[var(--text-secondary)]">
                {build.requirements}
              </CardContent>
            </Card>
          ) : null}
        </section>
      ) : null}

      {/* Conteúdo Completo + Prints (TipTap + Lightbox) */}
      <section className="border-t border-[var(--border-default)] pt-6">
        <ContentRenderer content={build.contentJson} />
      </section>

      <CommentsSection
        postId={build.postId}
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
