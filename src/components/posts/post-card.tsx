import Link from "next/link";
import { Pin, Sparkles } from "lucide-react";
import type { PostSummaryItem } from "@/modules/posts/queries";
import { formatDatePtBr } from "@/lib/utils/format";
import { Badge } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface PostCardProps {
  post: PostSummaryItem;
  viewMode?: "cards" | "list";
}

const POST_TYPE_BADGE: Record<
  PostSummaryItem["postType"],
  { label: string; className: string } | null
> = {
  article: null,
  build: {
    label: "Build",
    className:
      "border-[var(--accent-primary)]/40 bg-[var(--accent-primary)]/15 text-[var(--accent-primary)] font-semibold",
  },
  tactic: {
    label: "Tática",
    className: "border-[#22C55E]/40 bg-[#22C55E]/15 text-[#22C55E] font-semibold",
  },
  facility: {
    label: "Instalação",
    className: "border-[#A855F7]/40 bg-[#A855F7]/15 text-[#A855F7] font-semibold",
  },
  setting_page: {
    label: "Config. do Jogo",
    className: "border-[#38BDF8]/40 bg-[#38BDF8]/15 text-[#38BDF8] font-semibold",
  },
  guide: {
    label: "Guia",
    className: "border-[#F59E0B]/40 bg-[#F59E0B]/15 text-[#F59E0B] font-semibold",
  },
  update: {
    label: "Atualização",
    className: "border-[#EF4444]/40 bg-[#EF4444]/15 text-[#EF4444] font-semibold",
  },
};

export function PostCard({ post, viewMode = "cards" }: PostCardProps) {
  const href =
    post.postType === "build"
      ? `/builds/${post.slug}`
      : post.postType === "tactic"
        ? `/taticas/${post.slug}`
        : post.postType === "facility"
          ? "/playstyles"
          : `/publicacoes/${post.slug}`;

  const typeBadge = POST_TYPE_BADGE[post.postType];

  if (viewMode === "list") {
    return (
      <Link href={href} className="block group">
        <Card className="transition-colors group-hover:border-[var(--accent-primary)]/50">
          <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
            {post.coverMediaId ? (
              <div className="aspect-video w-full shrink-0 overflow-hidden rounded-lg bg-[var(--bg-secondary)] sm:w-44">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`/api/media/${post.coverMediaId}/file?variant=thumb`}
                  alt={post.title}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                />
              </div>
            ) : null}

            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {typeBadge ? (
                  <Badge className={typeBadge.className}>{typeBadge.label}</Badge>
                ) : null}
                {post.category ? (
                  <Badge>
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: post.category.color || "#C4F82A" }}
                    />
                    {post.category.name}
                  </Badge>
                ) : null}
                {post.gameVersion ? <Badge>{post.gameVersion.code}</Badge> : null}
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

              <div>
                <h3 className="text-base font-semibold tracking-tight group-hover:text-[var(--accent-primary)]">
                  {post.title}
                </h3>
                {post.summary ? (
                  <p className="mt-1 line-clamp-2 text-sm text-[var(--text-secondary)]">
                    {post.summary}
                  </p>
                ) : null}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
                <div className="flex flex-wrap gap-1">
                  {post.tags.slice(0, 5).map((tag) => (
                    <span
                      key={tag.id}
                      className="rounded bg-[var(--bg-secondary)] px-2 py-0.5 text-[11px]"
                    >
                      #{tag.name}
                    </span>
                  ))}
                </div>
                <span className="tabular-nums">
                  {post.authorName ? `${post.authorName} · ` : ""}
                  Publicado em {formatDatePtBr(post.publishedAt ?? post.createdAt)}
                </span>
              </div>
            </div>
          </div>
        </Card>
      </Link>
    );
  }

  return (
    <Link href={href} className="block group h-full">
      <Card className="flex h-full flex-col overflow-hidden transition-colors group-hover:border-[var(--accent-primary)]/50">
        {post.coverMediaId ? (
          <div className="aspect-video w-full overflow-hidden bg-[var(--bg-secondary)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`/api/media/${post.coverMediaId}/file?variant=thumb`}
              alt={post.title}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
            />
          </div>
        ) : null}

        <CardHeader className="flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            {typeBadge ? (
              <Badge className={typeBadge.className}>{typeBadge.label}</Badge>
            ) : null}
            {post.category ? (
              <Badge>
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: post.category.color || "#C4F82A" }}
                />
                {post.category.name}
              </Badge>
            ) : null}
            {post.gameVersion ? <Badge>{post.gameVersion.code}</Badge> : null}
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

          <CardTitle className="line-clamp-2 pt-1 group-hover:text-[var(--accent-primary)]">
            {post.title}
          </CardTitle>

          {post.summary ? (
            <CardDescription className="line-clamp-2">
              {post.summary}
            </CardDescription>
          ) : null}
        </CardHeader>

        <CardContent className="space-y-3">
          {post.tags.length > 0 ? (
            <div className="flex flex-wrap gap-1">
              {post.tags.slice(0, 4).map((tag) => (
                <span
                  key={tag.id}
                  className="rounded bg-[var(--bg-secondary)] px-2 py-0.5 text-[11px] text-[var(--text-secondary)]"
                >
                  #{tag.name}
                </span>
              ))}
            </div>
          ) : null}

          <div className="flex items-center justify-between border-t border-[var(--border-default)] pt-2.5 text-[11px] text-[var(--text-secondary)] tabular-nums">
            <span>{post.authorName || "Administrador"}</span>
            <span>{formatDatePtBr(post.publishedAt ?? post.createdAt)}</span>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
