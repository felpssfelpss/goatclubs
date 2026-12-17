import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Calendar, Clock, Pencil, Pin, Sparkles, User } from "lucide-react";
import { getCurrentSession } from "@/lib/auth/guards";
import { formatDatePtBr } from "@/lib/utils/format";
import {
  getEntityCollectionState,
  isItemFavorited,
} from "@/modules/collections/queries";
import { getPostBySlug } from "@/modules/posts/queries";
import { getPostEngagement } from "@/modules/community/queries";
import { getSiteSettings } from "@/modules/settings/queries";
import { Badge } from "@/components/ui/input";
import { ContentRenderer } from "@/components/editor/content-renderer";
import { FavoriteButton } from "@/components/shared/favorite-button";
import { CollectionPickerButton } from "@/components/shared/collection-picker-button";
import { LikeButton } from "@/components/shared/like-button";
import { ShareButton } from "@/components/shared/share-button";
import { CommentsSection } from "@/components/shared/comments-section";

export const dynamic = "force-dynamic";

export default async function PublicacaoDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const session = await getCurrentSession();
  const isAdmin = session?.profile.role === "admin";

  const post = await getPostBySlug({ slug, isAdmin });
  if (!post) notFound();

  const [favorited, collectionOptions, engagement, settings] = await Promise.all([
    session
      ? isItemFavorited({
          profileId: session.profile.id,
          entityType: "post",
          entityId: post.id,
        })
      : Promise.resolve(false),
    session
      ? getEntityCollectionState({
          profileId: session.profile.id,
          entityType: "post",
          entityId: post.id,
        })
      : Promise.resolve([]),
    getPostEngagement({
      postId: post.id,
      currentProfileId: session?.profile.id,
      isAdmin,
    }),
    getSiteSettings(),
  ]);

  return (
    <article className="mx-auto max-w-4xl space-y-6">
      {/* Breadcrumb + Ações */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/publicacoes"
          className="inline-flex items-center gap-1.5 text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <ArrowLeft className="h-4 w-4" />
          Voltar para Publicações
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <LikeButton
            postId={post.id}
            initialCount={engagement.likeCount}
            initialLiked={engagement.likedByMe}
            isAuthenticated={Boolean(session)}
          />
          <FavoriteButton
            entityType="post"
            entityId={post.id}
            initialFavorited={favorited}
            isAuthenticated={Boolean(session)}
          />
          <CollectionPickerButton
            entityType="post"
            entityId={post.id}
            initialCollections={collectionOptions}
            isAuthenticated={Boolean(session)}
          />
          <ShareButton
            title={post.title}
            summaryText={`${post.title}${post.summary ? `\n${post.summary}` : ""}`}
          />
          {isAdmin ? (
            <Link
              href={`/admin/publicacoes/${post.id}`}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] px-3 text-xs font-medium hover:border-[var(--accent-primary)]/50"
            >
              <Pencil className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
              Editar no Admin
            </Link>
          ) : null}
        </div>
      </div>

      {/* Aviso para Admin quando visualizando rascunho/privado/não listado */}
      {isAdmin && (post.status !== "published" || post.visibility !== "public") ? (
        <div className="rounded-xl border border-[#F59E0B]/40 bg-[#F59E0B]/10 px-4 py-2.5 text-xs text-[#F59E0B]">
          Visualização administrativa: status <strong>{post.status}</strong> · visibilidade{" "}
          <strong>{post.visibility}</strong>.
        </div>
      ) : null}

      {/* Capa */}
      {post.coverMediaId ? (
        <div className="overflow-hidden rounded-2xl border border-[var(--border-default)] bg-[var(--bg-secondary)]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`/api/media/${post.coverMediaId}/file`}
            alt={post.title}
            className="max-h-[460px] w-full object-cover"
          />
        </div>
      ) : null}

      {/* Cabeçalho Editorial */}
      <header className="space-y-4 border-b border-[var(--border-default)] pb-6">
        <div className="flex flex-wrap items-center gap-2">
          {post.category ? (
            <Link href={`/publicacoes?categoria=${encodeURIComponent(post.category.slug)}`}>
              <Badge>
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: post.category.color || "#C4F82A" }}
                />
                {post.category.name}
              </Badge>
            </Link>
          ) : null}
          {post.gameVersion ? (
            <Badge>
              Patch {post.gameVersion.name} ({post.gameVersion.code})
            </Badge>
          ) : null}
          {post.isPinned ? (
            <Badge className="border-[var(--accent-primary)]/40 text-[var(--accent-primary)]">
              <Pin className="h-3 w-3" /> Fixado
            </Badge>
          ) : null}
          {post.isFeatured ? (
            <Badge className="border-[#F59E0B]/40 text-[#F59E0B]">
              <Sparkles className="h-3 w-3" /> Destaque
            </Badge>
          ) : null}
        </div>

        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          {post.title}
        </h1>

        {post.summary ? (
          <p className="text-base leading-relaxed text-[var(--text-secondary)]">
            {post.summary}
          </p>
        ) : null}

        <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--text-secondary)] tabular-nums">
          {post.authorName ? (
            <span className="inline-flex items-center gap-1.5">
              <User className="h-3.5 w-3.5" />
              {post.authorName}
            </span>
          ) : null}
          <span className="inline-flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5" />
            Criado em {formatDatePtBr(post.createdAt)}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5" />
            Atualizado em {formatDatePtBr(post.updatedAt)}
          </span>
        </div>

        {post.tags.length > 0 ? (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {post.tags.map((tag) => (
              <Link
                key={tag.id}
                href={`/publicacoes?tag=${encodeURIComponent(tag.slug)}`}
              >
                <Badge className="hover:border-[var(--accent-primary)]/50">
                  #{tag.name}
                </Badge>
              </Link>
            ))}
          </div>
        ) : null}
      </header>

      {/* Conteúdo TipTap Renderizado com Lightbox nos Prints */}
      <div className="py-2">
        <ContentRenderer content={post.contentJson} />
      </div>

      <CommentsSection
        postId={post.id}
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
