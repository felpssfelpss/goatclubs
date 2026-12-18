"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Award, Building2, FileText, LayoutGrid, Search, Tag, X } from "lucide-react";

interface SearchResultPayload {
  posts: Array<{
    id: string;
    title: string;
    slug: string;
    summary: string | null;
    postType: string;
  }>;
  masteries: Array<{
    id: string;
    name: string;
    slug: string;
    pointsCost: number;
    category: string | null;
  }>;
  playstyles?: Array<{
    id: string;
    name: string;
    slug: string;
    variant: string;
    category: string | null;
  }>;
  formations?: Array<{
    id: string;
    name: string;
    code: string;
  }>;
  categories: Array<{
    id: string;
    name: string;
    slug: string;
    color: string | null;
  }>;
  tags: Array<{
    id: string;
    name: string;
    slug: string;
  }>;
}

export function GlobalSearchCommand() {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [results, setResults] = React.useState<SearchResultPayload | null>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((v) => !v);
      }
      if (e.key === "Escape") {
        setOpen(false);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  React.useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  React.useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setResults(null);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(
          `/api/search?q=${encodeURIComponent(trimmed)}`,
          { signal: controller.signal },
        );
        if (res.ok) {
          setResults(await res.json());
        }
      } catch {
        // Ignora abort
      } finally {
        setLoading(false);
      }
    }, 200);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  function handleFullSearch(e: React.FormEvent) {
    e.preventDefault();
    const q = query.trim();
    setOpen(false);
    router.push(q ? `/buscar?q=${encodeURIComponent(q)}` : "/buscar");
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex h-9 w-full items-center justify-between gap-2 rounded-lg border border-[var(--border-default)] bg-[var(--bg-primary)] px-3 text-sm text-[var(--text-secondary)] hover:border-[var(--accent-primary)]/50 hover:text-[var(--text-primary)] cursor-pointer"
      >
        <span className="flex items-center gap-2 truncate">
          <Search className="h-4 w-4 shrink-0" />
          <span className="truncate">Pesquisar publicações, builds, maestrias...</span>
        </span>
        <kbd className="hidden rounded border border-[var(--border-default)] bg-[var(--bg-secondary)] px-1.5 py-0.5 text-[10px] font-semibold sm:inline">
          Ctrl K
        </kbd>
      </button>

      {open ? (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/70 p-4 pt-20"
          role="dialog"
          aria-modal="true"
          onClick={() => setOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl overflow-hidden rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-2xl"
          >
            <form
              onSubmit={handleFullSearch}
              className="flex items-center gap-2 border-b border-[var(--border-default)] px-4 py-3"
            >
              <Search className="h-4 w-4 text-[var(--accent-primary)]" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Digite para pesquisar em toda a plataforma..."
                className="flex-1 bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-md p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </form>

            <div className="max-h-[60vh] overflow-y-auto p-3 text-sm">
              {!query.trim() ? (
                <p className="py-8 text-center text-xs text-[var(--text-secondary)]">
                  Busque por título, conteúdo, categoria, tag ou maestria. Pressione{" "}
                  <strong>Enter</strong> para abrir os filtros completos em /buscar.
                </p>
              ) : loading ? (
                <p className="py-6 text-center text-xs text-[var(--text-secondary)]">
                  Pesquisando no Neon...
                </p>
              ) : results &&
                results.posts.length === 0 &&
                results.masteries.length === 0 &&
                (results.playstyles?.length ?? 0) === 0 &&
                (results.formations?.length ?? 0) === 0 &&
                results.categories.length === 0 &&
                results.tags.length === 0 ? (
                <p className="py-6 text-center text-xs text-[var(--text-secondary)]">
                  Nenhum resultado encontrado para &ldquo;{query}&rdquo;.
                </p>
              ) : results ? (
                <div className="space-y-4">
                  {results.posts.length > 0 ? (
                    <div className="space-y-1">
                      <p className="px-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                        Publicações, Builds e Táticas
                      </p>
                      {results.posts.map((post) => (
                        <Link
                          key={post.id}
                          href={
                            post.postType === "build"
                              ? `/builds/${post.slug}`
                              : post.postType === "tactic"
                                ? `/taticas/${post.slug}`
                                : `/publicacoes/${post.slug}`
                          }
                          onClick={() => setOpen(false)}
                          className="flex items-start gap-2.5 rounded-lg px-2.5 py-2 hover:bg-[var(--bg-secondary)]"
                        >
                          <FileText className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-primary)]" />
                          <div className="min-w-0">
                            <p className="truncate font-medium">{post.title}</p>
                            {post.summary ? (
                              <p className="truncate text-xs text-[var(--text-secondary)]">
                                {post.summary}
                              </p>
                            ) : null}
                          </div>
                        </Link>
                      ))}
                    </div>
                  ) : null}

                  {results.masteries.length > 0 ? (
                    <div className="space-y-1">
                      <p className="px-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                        Maestrias
                      </p>
                      {results.masteries.map((m) => (
                        <Link
                          key={m.id}
                          href="/maestrias"
                          onClick={() => setOpen(false)}
                          className="flex items-center justify-between rounded-lg px-2.5 py-2 hover:bg-[var(--bg-secondary)]"
                        >
                          <span className="flex items-center gap-2">
                            <Award className="h-4 w-4 text-[var(--accent-primary)]" />
                            <span>{m.name}</span>
                          </span>
                          <span className="text-xs text-[var(--text-secondary)] tabular-nums">
                            {m.pointsCost} pts
                          </span>
                        </Link>
                      ))}
                    </div>
                  ) : null}

                  {results.playstyles && results.playstyles.length > 0 ? (
                    <div className="space-y-1">
                      <p className="px-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                        Instalações
                      </p>
                      {results.playstyles.map((ps) => (
                        <Link
                          key={ps.id}
                          href="/playstyles"
                          onClick={() => setOpen(false)}
                          className="flex items-center justify-between rounded-lg px-2.5 py-2 hover:bg-[var(--bg-secondary)]"
                        >
                          <span className="flex items-center gap-2">
                            <Building2 className="h-4 w-4 text-[var(--accent-primary)]" />
                            <span>{ps.name}</span>
                          </span>
                          <span className="text-xs text-[var(--text-secondary)]">
                            {ps.variant === "plus" ? "Plus+" : "Normal"}
                          </span>
                        </Link>
                      ))}
                    </div>
                  ) : null}

                  {results.formations && results.formations.length > 0 ? (
                    <div className="space-y-1">
                      <p className="px-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                        Formações
                      </p>
                      {results.formations.map((f) => (
                        <Link
                          key={f.id}
                          href={`/taticas?formacao=${encodeURIComponent(f.code)}`}
                          onClick={() => setOpen(false)}
                          className="flex items-center justify-between rounded-lg px-2.5 py-2 hover:bg-[var(--bg-secondary)]"
                        >
                          <span className="flex items-center gap-2">
                            <LayoutGrid className="h-4 w-4 text-[var(--accent-primary)]" />
                            <span>{f.name}</span>
                          </span>
                          <span className="text-xs text-[var(--text-secondary)]">
                            {f.code}
                          </span>
                        </Link>
                      ))}
                    </div>
                  ) : null}

                  {results.categories.length > 0 || results.tags.length > 0 ? (
                    <div className="space-y-1.5">
                      <p className="px-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                        Categorias e Tags
                      </p>
                      <div className="flex flex-wrap gap-1.5 px-2">
                        {results.categories.map((cat) => (
                          <Link
                            key={cat.id}
                            href={`/publicacoes?categoria=${encodeURIComponent(cat.slug)}`}
                            onClick={() => setOpen(false)}
                            className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-default)] bg-[var(--bg-secondary)] px-2.5 py-1 text-xs hover:border-[var(--accent-primary)]/50"
                          >
                            <span
                              className="h-2 w-2 rounded-full"
                              style={{ backgroundColor: cat.color || "#C4F82A" }}
                            />
                            {cat.name}
                          </Link>
                        ))}
                        {results.tags.map((tag) => (
                          <Link
                            key={tag.id}
                            href={`/publicacoes?tag=${encodeURIComponent(tag.slug)}`}
                            onClick={() => setOpen(false)}
                            className="inline-flex items-center gap-1 rounded-md border border-[var(--border-default)] bg-[var(--bg-secondary)] px-2.5 py-1 text-xs hover:border-[var(--accent-primary)]/50"
                          >
                            <Tag className="h-3 w-3 text-[var(--text-secondary)]" />
                            #{tag.name}
                          </Link>
                        ))}
                      </div>
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
