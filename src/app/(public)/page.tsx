import Link from "next/link";
import {
  Award,
  FileText,
  LayoutGrid,
  List,
  Plus,
  Search,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import { getCurrentSession } from "@/lib/auth/guards";
import { listPublicPosts } from "@/modules/posts/queries";
import {
  getPublicTaxonomySummary,
  getSiteSettings,
} from "@/modules/settings/queries";
import { Badge } from "@/components/ui/input";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PostCard } from "@/components/posts/post-card";
import { EmptyState } from "@/components/shared/empty-state";

export const dynamic = "force-dynamic";

interface HomePageProps {
  searchParams: Promise<{
    categoria?: string;
    tag?: string;
    view?: string;
    ordem?: string;
  }>;
}

export default async function HomePage({ searchParams }: HomePageProps) {
  const params = await searchParams;
  const viewMode = params.view === "list" ? "list" : "cards";
  const sortOrder =
    params.ordem === "updated" ||
    params.ordem === "created" ||
    params.ordem === "title"
      ? params.ordem
      : "published";

  const [settings, taxonomy, session, recentPosts] = await Promise.all([
    getSiteSettings(),
    getPublicTaxonomySummary(),
    getCurrentSession(),
    listPublicPosts({
      categorySlug: params.categoria,
      tagSlug: params.tag,
      includeFacilities: true,
      order: sortOrder,
      limit: 24,
    }),
  ]);

  const isAdmin = session?.profile.role === "admin";
  const featuredPosts = recentPosts.filter((p) => p.isFeatured);
  const recentBuilds = recentPosts.filter((p) => p.postType === "build");

  return (
    <div className="space-y-8">
      {/* Hero Editorial */}
      <section className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-secondary)] p-6 lg:p-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl space-y-3">
            <Badge className="border-[var(--accent-primary)]/40 bg-[var(--accent-primary)]/10 text-[var(--accent-primary)]">
              <Sparkles className="h-3 w-3" />
              {settings.siteTagline}
            </Badge>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              {settings.homeTitle}
            </h1>
            <p className="text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
              {settings.homeDescription}
            </p>
          </div>

          <form
            action="/buscar"
            method="GET"
            className="flex w-full max-w-md items-center gap-2"
          >
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
              <input
                name="q"
                type="search"
                placeholder="Buscar builds, maestrias, guias..."
                className="h-10 w-full rounded-lg border border-[var(--border-default)] bg-[var(--bg-primary)] pl-9 pr-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
              />
            </div>
            <button
              type="submit"
              className="inline-flex h-10 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-primary)] px-4 text-sm font-semibold text-[var(--accent-foreground)] hover:opacity-90 cursor-pointer"
            >
              Buscar
            </button>
          </form>
        </div>

        {/* Filtros rápidos dinâmicos de Categorias */}
        {taxonomy.categories.length > 0 ? (
          <div className="mt-6 space-y-2 border-t border-[var(--border-default)] pt-5">
            <p className="text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)]">
              Filtros rápidos por categoria
            </p>
            <div className="flex flex-wrap gap-2">
              <Link
                href={`/?ordem=${sortOrder}&view=${viewMode}`}
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                  !params.categoria
                    ? "border-[var(--accent-primary)] bg-[var(--accent-primary)]/15 text-[var(--accent-primary)]"
                    : "border-[var(--border-default)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                Todas
              </Link>
              {taxonomy.categories.map((cat) => (
                <Link
                  key={cat.id}
                  href={`/?categoria=${encodeURIComponent(cat.slug)}&ordem=${sortOrder}&view=${viewMode}`}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                    params.categoria === cat.slug
                      ? "border-[var(--accent-primary)] bg-[var(--accent-primary)]/15 text-[var(--accent-primary)]"
                      : "border-[var(--border-default)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:border-[var(--accent-primary)]/50 hover:text-[var(--text-primary)]"
                  }`}
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: cat.color || "#C4F82A" }}
                  />
                  {cat.name}
                </Link>
              ))}
            </div>
          </div>
        ) : null}
      </section>

      {/* Publicações em Destaque */}
      {featuredPosts.length > 0 && !params.categoria && !params.tag ? (
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#F59E0B]" />
            <h2 className="text-lg font-semibold tracking-tight">
              Em Destaque
            </h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {featuredPosts.slice(0, 3).map((post) => (
              <PostCard key={post.id} post={post} viewMode="cards" />
            ))}
          </div>
        </section>
      ) : null}

      {/* Feed Principal */}
      <section className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold tracking-tight">
              Publicações Recentes
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Conteúdos fixados aparecem sempre no topo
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
                  href={`/?ordem=${val}&view=${viewMode}${
                    params.categoria ? `&categoria=${params.categoria}` : ""
                  }`}
                  className={`rounded-md px-2.5 py-1 font-medium ${
                    sortOrder === val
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
                href={`/?ordem=${sortOrder}&view=cards${
                  params.categoria ? `&categoria=${params.categoria}` : ""
                }`}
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
                href={`/?ordem=${sortOrder}&view=list${
                  params.categoria ? `&categoria=${params.categoria}` : ""
                }`}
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

        {recentPosts.length === 0 ? (
          <EmptyState
            icon={FileText}
            title="Nenhuma publicação publicada ainda"
            description="Crie sua primeira publicação no editor em blocos estilo Notion para vê-la aparecer aqui no feed."
            action={
              isAdmin ? (
                <Link
                  href="/admin/publicacoes/nova"
                  className="inline-flex h-10 items-center gap-2 rounded-lg bg-[var(--accent-primary)] px-4 text-sm font-semibold text-[var(--accent-foreground)] hover:opacity-90"
                >
                  <Plus className="h-4 w-4" />
                  Nova Publicação
                </Link>
              ) : (
                <Link
                  href="/login"
                  className="inline-flex h-10 items-center gap-2 rounded-lg border border-[var(--border-default)] bg-[var(--bg-secondary)] px-4 text-sm font-medium hover:bg-[var(--bg-card)]"
                >
                  Entrar como Administrador
                </Link>
              )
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
            {recentPosts.map((post) => (
              <PostCard key={post.id} post={post} viewMode={viewMode} />
            ))}
          </div>
        )}
      </section>

      {/* Atalhos das seções ativas */}
      <section className="grid gap-4 md:grid-cols-3">
        <Link href="/builds" className="group">
          <Card className="h-full transition-colors group-hover:border-[var(--accent-primary)]/50">
            <CardHeader>
              <div className="flex items-center justify-between">
                <SlidersHorizontal className="h-5 w-5 text-[var(--accent-primary)]" />
                <span className="text-xs font-medium tabular-nums text-[var(--text-secondary)]">
                  {recentBuilds.length} publicadas
                </span>
              </div>
              <CardTitle>Builds</CardTitle>
              <CardDescription>
                Fichas opcionais, atributos sem zeros falsos, prints em alta resolução e status editáveis.
              </CardDescription>
            </CardHeader>
          </Card>
        </Link>

        <Link href="/maestrias" className="group">
          <Card className="h-full transition-colors group-hover:border-[var(--accent-primary)]/50">
            <CardHeader>
              <div className="flex items-center justify-between">
                <Award className="h-5 w-5 text-[var(--accent-primary)]" />
                <span className="text-xs font-medium text-[var(--text-secondary)]">
                  Dinâmico
                </span>
              </div>
              <CardTitle>Maestrias</CardTitle>
              <CardDescription>
                Catálogo 100% gerenciável e calculadora de pontos alimentada diretamente pelo banco.
              </CardDescription>
            </CardHeader>
          </Card>
        </Link>

        <Link href="/taticas" className="group">
          <Card className="h-full transition-colors group-hover:border-[var(--accent-primary)]/50">
            <CardHeader>
              <div className="flex items-center justify-between">
                <LayoutGrid className="h-5 w-5 text-[var(--accent-primary)]" />
                <span className="text-xs font-medium text-[var(--text-secondary)]">
                  Prancheta
                </span>
              </div>
              <CardTitle>Táticas e Formações</CardTitle>
              <CardDescription>
                Formação titular, prancheta tática interativa com escalação, setas e builds vinculadas.
              </CardDescription>
            </CardHeader>
          </Card>
        </Link>
      </section>
    </div>
  );
}
