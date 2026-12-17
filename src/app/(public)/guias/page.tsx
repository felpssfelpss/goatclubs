import Link from "next/link";
import { BookOpen, Plus } from "lucide-react";
import { getCurrentSession } from "@/lib/auth/guards";
import { listPublicPosts } from "@/modules/posts/queries";
import { PostCard } from "@/components/posts/post-card";
import { EmptyState } from "@/components/shared/empty-state";

export const dynamic = "force-dynamic";

export default async function GuiasPage() {
  const [session, byType, byCategory] = await Promise.all([
    getCurrentSession(),
    listPublicPosts({ postType: "guide", limit: 30 }),
    listPublicPosts({ categorySlug: "guias", limit: 30 }),
  ]);

  const seen = new Set<string>();
  const combined = [...byType, ...byCategory].filter((p) => {
    if (seen.has(p.id)) return false;
    seen.add(p.id);
    return true;
  });

  const isAdmin = session?.profile.role === "admin";

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Guias e Tutoriais
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Guias completos de posicionamento, mecânicas, evolução de pro e rotinas competitivas no modo Clubs.
          </p>
        </div>
        {isAdmin ? (
          <Link
            href="/admin/publicacoes/nova"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3.5 text-xs font-semibold text-[var(--accent-foreground)]"
          >
            <Plus className="h-4 w-4" />
            Novo Guia
          </Link>
        ) : null}
      </div>

      {combined.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="Nenhum guia publicado ainda"
          description='Crie uma publicação selecionando o tipo "Guia / Tutorial" ou a categoria "Guias" no painel administrativo.'
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {combined.map((post) => (
            <PostCard key={post.id} post={post} viewMode="cards" />
          ))}
        </div>
      )}
    </div>
  );
}
