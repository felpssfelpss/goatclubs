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

export function PostCard({ post, viewMode = "cards" }: PostCardProps) {
  const href =
    post.postType === "build"
      ? `/builds/${post.slug}`
      : `/publicacoes/${post.slug}`;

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
                  Atualizado em {formatDatePtBr(post.updatedAt)}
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
            <span>{formatDatePtBr(post.updatedAt)}</span>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
