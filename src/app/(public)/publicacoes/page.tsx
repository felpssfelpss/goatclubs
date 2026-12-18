import Link from "next/link";
import { FileText, LayoutGrid, List, X } from "lucide-react";
import { listPublicPosts } from "@/modules/posts/queries";
import { getPublicTaxonomySummary } from "@/modules/settings/queries";
import { PostCard } from "@/components/posts/post-card";
import { EmptyState } from "@/components/shared/empty-state";

export const dynamic = "force-dynamic";

interface PublicacoesPageProps {
  searchParams: Promise<{
    categoria?: string;
    tag?: string;
    view?: string;
    ordem?: string;
  }>;
}

export default async function PublicacoesPage({
  searchParams,
}: PublicacoesPageProps) {
  const params = await searchParams;
  const viewMode = params.view === "list" ? "list" : "cards";
  const order =
    params.ordem === "updated" ||
    params.ordem === "created" ||
    params.ordem === "title"
      ? params.ordem
      : "published";

  const [posts, taxonomy] = await Promise.all([
    listPublicPosts({
      categorySlug: params.categoria,
      tagSlug: params.tag,
      includeFacilities: true,
      order,
      limit: 60,
    }),
    getPublicTaxonomySummary(),
  ]);

  const hasFilters = Boolean(params.categoria || params.tag);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Publicações</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Todas as publicações, builds, táticas, instalações, configurações do jogo, guias e atualizações em um só lugar.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-[var(--border-default)] bg-[var(--bg-secondary)] p-1 text-xs">
            {(
              [
                ["published", "Publicação"],
                ["updated", "Atualização"],
                ["title", "Título"],
              ] as const
            ).map(([val, label]) => (
              <Link
                key={val}
                href={`/publicacoes?ordem=${val}&view=${viewMode}${
                  params.categoria ? `&categoria=${params.categoria}` : ""
                }${params.tag ? `&tag=${params.tag}` : ""}`}
                className={`rounded-md px-2.5 py-1 font-medium ${
                  order === val
                    ? "bg-[var(--bg-card)] text-[var(--text-primary)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                {label}
              </Link>
            ))}
          </div>

          <div className="inline-flex rounded-lg border border-[var(--border-default)] bg-[var(--bg-secondary)] p-1">
            <Link
              href={`/publicacoes?ordem=${order}&view=cards${
                params.categoria ? `&categoria=${params.categoria}` : ""
              }${params.tag ? `&tag=${params.tag}` : ""}`}
              aria-label="Visualizar em cards"
              className={`rounded-md p-1.5 ${
                viewMode === "cards"
                  ? "bg-[var(--bg-card)] text-[var(--accent-primary)]"
                  : "text-[var(--text-secondary)]"
              }`}
            >
              <LayoutGrid className="h-4 w-4" />
            </Link>
            <Link
              href={`/publicacoes?ordem=${order}&view=list${
                params.categoria ? `&categoria=${params.categoria}` : ""
              }${params.tag ? `&tag=${params.tag}` : ""}`}
              aria-label="Visualizar em lista"
              className={`rounded-md p-1.5 ${
                viewMode === "list"
                  ? "bg-[var(--bg-card)] text-[var(--accent-primary)]"
                  : "text-[var(--text-secondary)]"
              }`}
            >
              <List className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>

      {/* Filtros rápidos de Categorias */}
      {taxonomy.categories.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/publicacoes?ordem=${order}&view=${viewMode}`}
            className={`rounded-lg border px-3 py-1.5 text-xs font-medium ${
              !params.categoria
                ? "border-[var(--accent-primary)] bg-[var(--accent-primary)]/15 text-[var(--accent-primary)]"
                : "border-[var(--border-default)] bg-[var(--bg-secondary)] text-[var(--text-secondary)]"
            }`}
          >
            Todas
          </Link>
          {taxonomy.categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/publicacoes?categoria=${encodeURIComponent(cat.slug)}&ordem=${order}&view=${viewMode}`}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium ${
                params.categoria === cat.slug
                  ? "border-[var(--accent-primary)] bg-[var(--accent-primary)]/15 text-[var(--accent-primary)]"
                  : "border-[var(--border-default)] bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: cat.color || "#C4F82A" }}
              />
              {cat.name}
            </Link>
          ))}
          {hasFilters ? (
            <Link
              href="/publicacoes"
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <X className="h-3.5 w-3.5" /> Limpar filtros
            </Link>
          ) : null}
        </div>
      ) : null}

      {posts.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="Nenhuma publicação disponível"
          description={
            hasFilters
              ? "Nenhuma publicação publicada corresponde aos filtros selecionados."
              : "As publicações criadas no painel administrativo aparecerão aqui assim que forem publicadas."
          }
        />
      ) : (
        <div
          className={
            viewMode === "cards"
              ? "grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
              : "space-y-3"
          }
        >
          {posts.map((post) => (
            <PostCard key={post.id} post={post} viewMode={viewMode} />
          ))}
        </div>
      )}
    </div>
  );
}
