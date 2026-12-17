import Link from "next/link";
import { Plus, Sliders } from "lucide-react";
import { getCurrentSession } from "@/lib/auth/guards";
import { listPublicPosts } from "@/modules/posts/queries";
import { PostCard } from "@/components/posts/post-card";
import { EmptyState } from "@/components/shared/empty-state";

export const dynamic = "force-dynamic";

export default async function ConfiguracoesJogoPage() {
  const [session, byType, byCategory] = await Promise.all([
    getCurrentSession(),
    listPublicPosts({ postType: "setting_page", limit: 30 }),
    listPublicPosts({ categorySlug: "configuracoes", limit: 30 }),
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
            Configurações do Jogo
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Câmera, controles, áudio, vídeo, HUD e prints de ajustes recomendados para o EA Sports FC 27.
          </p>
        </div>
        {isAdmin ? (
          <Link
            href="/admin/publicacoes/nova"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3.5 text-xs font-semibold text-[var(--accent-foreground)]"
          >
            <Plus className="h-4 w-4" />
            Nova Configuração
          </Link>
        ) : null}
      </div>

      {combined.length === 0 ? (
        <EmptyState
          icon={Sliders}
          title="Nenhuma configuração publicada ainda"
          description='Publique suas configurações de câmera, controles e vídeo selecionando o tipo "Configuração do Jogo" ou a categoria "Configurações".'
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
