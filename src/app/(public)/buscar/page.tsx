import Link from "next/link";
import { and, asc, desc, eq, gte, ilike, inArray, lte, or } from "drizzle-orm";
import { Search, X } from "lucide-react";
import { db } from "@/db";
import {
  builds,
  buildStatuses,
  categories,
  formations,
  gameVersions,
  masteries,
  playstyles,
  posts,
  postTags,
  profiles,
  tags,
} from "@/db/schema";
import { formatDatePtBr } from "@/lib/utils/format";
import { Badge } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { EmptyState } from "@/components/shared/empty-state";

export const dynamic = "force-dynamic";

interface BuscarPageProps {
  searchParams: Promise<{
    q?: string;
    categoria?: string;
    tag?: string;
    posicao?: string;
    arquetipo?: string;
    statusBuild?: string;
    patch?: string;
    autor?: string;
    de?: string;
    ate?: string;
  }>;
}

export default async function BuscarPage({ searchParams }: BuscarPageProps) {
  const params = await searchParams;
  const query = (params.q || "").trim();
  const categorySlug = (params.categoria || "").trim();
  const tagSlug = (params.tag || "").trim();
  const position = (params.posicao || "").trim();
  const archetype = (params.arquetipo || "").trim();
  const statusBuildSlug = (params.statusBuild || "").trim();
  const patchCode = (params.patch || "").trim();
  const authorId = (params.autor || "").trim();
  const dateFrom = (params.de || "").trim();
  const dateTo = (params.ate || "").trim();

  const [allCategories, allTags, allPatches, allBuildStatuses, allAuthors] =
    await Promise.all([
      db
        .select()
        .from(categories)
        .where(eq(categories.isVisible, true))
        .orderBy(asc(categories.sortOrder)),
      db.select().from(tags).orderBy(asc(tags.name)),
      db.select().from(gameVersions).orderBy(desc(gameVersions.createdAt)),
      db.select().from(buildStatuses).orderBy(asc(buildStatuses.sortOrder)),
      db.select().from(profiles).orderBy(asc(profiles.displayName)),
    ]);

  const postConditions = [
    eq(posts.status, "published"),
    eq(posts.visibility, "public"),
  ];

  const selectedCategory = allCategories.find((c) => c.slug === categorySlug);
  if (selectedCategory) {
    postConditions.push(eq(posts.categoryId, selectedCategory.id));
  }

  const selectedPatch = allPatches.find((v) => v.code === patchCode);
  if (selectedPatch) {
    postConditions.push(eq(posts.gameVersionId, selectedPatch.id));
  }

  if (authorId) {
    postConditions.push(eq(posts.authorId, authorId));
  }

  if (dateFrom && /^\d{4}-\d{2}-\d{2}$/.test(dateFrom)) {
    postConditions.push(gte(posts.updatedAt, new Date(`${dateFrom}T00:00:00Z`)));
  }

  if (dateTo && /^\d{4}-\d{2}-\d{2}$/.test(dateTo)) {
    postConditions.push(lte(posts.updatedAt, new Date(`${dateTo}T23:59:59Z`)));
  }

  // Filtro por Tag
  let impossibleTag = false;
  if (tagSlug) {
    const tagRow = allTags.find((t) => t.slug === tagSlug);
    if (!tagRow) {
      impossibleTag = true;
    } else {
      const linked = await db
        .select({ postId: postTags.postId })
        .from(postTags)
        .where(eq(postTags.tagId, tagRow.id));
      if (linked.length === 0) {
        impossibleTag = true;
      } else {
        postConditions.push(inArray(posts.id, linked.map((l) => l.postId)));
      }
    }
  }

  // Filtros específicos de Build (posição, arquétipo, status de build)
  let impossibleBuildFilter = false;
  if (position || archetype || statusBuildSlug) {
    const buildConds = [];
    if (position) buildConds.push(ilike(builds.primaryPosition, `%${position}%`));
    if (archetype) buildConds.push(ilike(builds.archetype, `%${archetype}%`));
    if (statusBuildSlug) {
      const st = allBuildStatuses.find((s) => s.slug === statusBuildSlug);
      if (!st) {
        impossibleBuildFilter = true;
      } else {
        buildConds.push(eq(builds.buildStatusId, st.id));
      }
    }

    if (!impossibleBuildFilter && buildConds.length > 0) {
      const matchingBuilds = await db
        .select({ postId: builds.postId })
        .from(builds)
        .where(and(...buildConds));
      if (matchingBuilds.length === 0) {
        impossibleBuildFilter = true;
      } else {
        postConditions.push(
          inArray(posts.id, matchingBuilds.map((b) => b.postId)),
        );
      }
    }
  }

  if (query) {
    const pattern = `%${query}%`;
    const textMatch = or(
      ilike(posts.title, pattern),
      ilike(posts.summary, pattern),
      ilike(posts.contentText, pattern),
    );
    if (textMatch) postConditions.push(textMatch);
  }

  const [foundPosts, foundMasteries, foundPlaystyles, foundFormations] =
    await Promise.all([
      impossibleTag || impossibleBuildFilter
        ? Promise.resolve([])
        : db
            .select()
            .from(posts)
            .where(and(...postConditions))
            .orderBy(desc(posts.updatedAt))
            .limit(40),
      query
        ? db
            .select()
            .from(masteries)
            .where(
              and(
                eq(masteries.isActive, true),
                or(
                  ilike(masteries.name, `%${query}%`),
                  ilike(masteries.description, `%${query}%`),
                ),
              ),
            )
            .limit(12)
        : Promise.resolve([]),
      query
        ? db
            .select()
            .from(playstyles)
            .where(
              and(
                eq(playstyles.isActive, true),
                or(
                  ilike(playstyles.name, `%${query}%`),
                  ilike(playstyles.description, `%${query}%`),
                ),
              ),
            )
            .limit(12)
        : Promise.resolve([]),
      query
        ? db
            .select()
            .from(formations)
            .where(
              or(
                ilike(formations.name, `%${query}%`),
                ilike(formations.code, `%${query}%`),
              ),
            )
            .limit(8)
        : Promise.resolve([]),
    ]);

  const matchingTags = query
    ? allTags.filter((t) => t.name.toLowerCase().includes(query.toLowerCase()))
    : [];

  const hasFilters = Boolean(
    query ||
      categorySlug ||
      tagSlug ||
      position ||
      archetype ||
      statusBuildSlug ||
      patchCode ||
      authorId ||
      dateFrom ||
      dateTo,
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Pesquisa Global Avançada
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Combine múltiplos filtros para localizar publicações, builds, táticas, maestrias, playstyles e formações.
        </p>
      </div>

      <form
        action="/buscar"
        method="GET"
        className="space-y-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)] p-4"
      >
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
            <input
              type="search"
              name="q"
              defaultValue={query}
              placeholder="Pesquisar por título, conteúdo, maestria, playstyle, formação..."
              className="h-10 w-full rounded-lg border border-[var(--border-default)] bg-[var(--bg-primary)] pl-9 pr-3 text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
            />
          </div>

          <button
            type="submit"
            className="inline-flex h-10 items-center justify-center rounded-lg bg-[var(--accent-primary)] px-5 text-sm font-semibold text-[var(--accent-foreground)] hover:opacity-90 cursor-pointer"
          >
            Pesquisar
          </button>

          {hasFilters ? (
            <Link
              href="/buscar"
              className="inline-flex h-10 items-center justify-center gap-1 rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] px-3 text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <X className="h-4 w-4" />
              Limpar filtros
            </Link>
          ) : null}
        </div>

        {/* Filtros Avançados Combináveis */}
        <div className="grid gap-2.5 text-xs sm:grid-cols-2 md:grid-cols-4">
          <select
            name="categoria"
            defaultValue={categorySlug}
            className="h-9 rounded-lg border border-[var(--border-default)] bg-[var(--bg-primary)] px-2.5"
          >
            <option value="">Categoria (todas)</option>
            {allCategories.map((cat) => (
              <option key={cat.id} value={cat.slug}>
                {cat.name}
              </option>
            ))}
          </select>

          <select
            name="tag"
            defaultValue={tagSlug}
            className="h-9 rounded-lg border border-[var(--border-default)] bg-[var(--bg-primary)] px-2.5"
          >
            <option value="">Tag (todas)</option>
            {allTags.map((t) => (
              <option key={t.id} value={t.slug}>
                #{t.name}
              </option>
            ))}
          </select>

          <input
            name="posicao"
            defaultValue={position}
            placeholder="Posição (ex.: ATA, MEI)"
            className="h-9 rounded-lg border border-[var(--border-default)] bg-[var(--bg-primary)] px-2.5"
          />

          <input
            name="arquetipo"
            defaultValue={archetype}
            placeholder="Arquétipo (ex.: Gatilho)"
            className="h-9 rounded-lg border border-[var(--border-default)] bg-[var(--bg-primary)] px-2.5"
          />

          <select
            name="statusBuild"
            defaultValue={statusBuildSlug}
            className="h-9 rounded-lg border border-[var(--border-default)] bg-[var(--bg-primary)] px-2.5"
          >
            <option value="">Status de Build (todos)</option>
            {allBuildStatuses.map((s) => (
              <option key={s.id} value={s.slug}>
                {s.name}
              </option>
            ))}
          </select>

          <select
            name="patch"
            defaultValue={patchCode}
            className="h-9 rounded-lg border border-[var(--border-default)] bg-[var(--bg-primary)] px-2.5"
          >
            <option value="">Versão / Patch (todos)</option>
            {allPatches.map((v) => (
              <option key={v.id} value={v.code}>
                {v.name} ({v.code})
              </option>
            ))}
          </select>

          <select
            name="autor"
            defaultValue={authorId}
            className="h-9 rounded-lg border border-[var(--border-default)] bg-[var(--bg-primary)] px-2.5"
          >
            <option value="">Autor (todos)</option>
            {allAuthors.map((a) => (
              <option key={a.id} value={a.id}>
                {a.displayName}
              </option>
            ))}
          </select>

          <div className="grid grid-cols-2 gap-1.5">
            <input
              type="date"
              name="de"
              defaultValue={dateFrom}
              title="Atualizado a partir de"
              className="h-9 rounded-lg border border-[var(--border-default)] bg-[var(--bg-primary)] px-2"
            />
            <input
              type="date"
              name="ate"
              defaultValue={dateTo}
              title="Atualizado até"
              className="h-9 rounded-lg border border-[var(--border-default)] bg-[var(--bg-primary)] px-2"
            />
          </div>
        </div>
      </form>

      {matchingTags.length > 0 ? (
        <div className="space-y-2">
          <h2 className="text-sm font-semibold text-[var(--text-secondary)]">
            Tags correspondentes ({matchingTags.length})
          </h2>
          <div className="flex flex-wrap gap-2">
            {matchingTags.map((tag) => (
              <Link
                key={tag.id}
                href={`/buscar?tag=${encodeURIComponent(tag.slug)}`}
              >
                <Badge className="hover:border-[var(--accent-primary)]/50">
                  #{tag.name}
                </Badge>
              </Link>
            ))}
          </div>
        </div>
      ) : null}

      {foundPlaystyles.length > 0 ? (
        <div className="space-y-3">
          <h2 className="text-base font-semibold">
            Playstyles ({foundPlaystyles.length})
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {foundPlaystyles.map((ps) => (
              <Link key={ps.id} href="/playstyles">
                <Card className="hover:border-[var(--accent-primary)]/50">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-sm">{ps.name}</CardTitle>
                      <Badge>
                        {ps.variant === "plus" ? "PlayStyle+" : "Normal"}
                      </Badge>
                    </div>
                    {ps.description ? (
                      <CardDescription className="line-clamp-2">
                        {ps.description}
                      </CardDescription>
                    ) : null}
                  </CardHeader>
                </Card>
              </Link>
            ))}
          </div>
        </div>
      ) : null}

      {foundMasteries.length > 0 ? (
        <div className="space-y-3">
          <h2 className="text-base font-semibold">
            Maestrias ({foundMasteries.length})
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {foundMasteries.map((m) => (
              <Link key={m.id} href="/maestrias">
                <Card className="hover:border-[var(--accent-primary)]/50">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-sm">{m.name}</CardTitle>
                      <Badge className="tabular-nums">{m.pointsCost} pts</Badge>
                    </div>
                    {m.description ? (
                      <CardDescription className="line-clamp-2">
                        {m.description}
                      </CardDescription>
                    ) : null}
                  </CardHeader>
                </Card>
              </Link>
            ))}
          </div>
        </div>
      ) : null}

      {foundFormations.length > 0 ? (
        <div className="space-y-2">
          <h2 className="text-sm font-semibold text-[var(--text-secondary)]">
            Formações ({foundFormations.length})
          </h2>
          <div className="flex flex-wrap gap-2">
            {foundFormations.map((f) => (
              <Link key={f.id} href="/taticas">
                <Badge>
                  {f.code} — {f.name}
                </Badge>
              </Link>
            ))}
          </div>
        </div>
      ) : null}

      <div className="space-y-3">
        <h2 className="text-base font-semibold">
          Publicações, Builds e Táticas ({foundPosts.length})
        </h2>
        {foundPosts.length === 0 ? (
          <EmptyState
            icon={Search}
            title="Nenhum resultado encontrado"
            description={
              hasFilters
                ? "Nenhum conteúdo publicado corresponde aos filtros combinados."
                : "Informe um termo ou combine filtros acima para pesquisar na base."
            }
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {foundPosts.map((post) => {
              const href =
                post.postType === "build"
                  ? `/builds/${post.slug}`
                  : post.postType === "tactic"
                    ? `/taticas/${post.slug}`
                    : `/publicacoes/${post.slug}`;
              return (
                <Link key={post.id} href={href} className="block group">
                  <Card className="flex h-full flex-col transition-colors group-hover:border-[var(--accent-primary)]/50">
                    <CardHeader className="flex-1">
                      <Badge>{post.postType}</Badge>
                      <CardTitle className="group-hover:text-[var(--accent-primary)]">
                        {post.title}
                      </CardTitle>
                      {post.summary ? (
                        <CardDescription className="line-clamp-2">
                          {post.summary}
                        </CardDescription>
                      ) : null}
                    </CardHeader>
                    <CardContent className="text-xs text-[var(--text-secondary)] tabular-nums">
                      Atualizado em {formatDatePtBr(post.updatedAt)}
                    </CardContent>
                  </Card>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
