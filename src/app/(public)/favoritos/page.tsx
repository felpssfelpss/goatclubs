import Link from "next/link";
import { LogIn, Star } from "lucide-react";
import { getCurrentSession } from "@/lib/auth/guards";
import { getUserFavorites } from "@/modules/collections/queries";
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
import { FavoriteButton } from "@/components/shared/favorite-button";

export const dynamic = "force-dynamic";

export default async function FavoritosPage() {
  const session = await getCurrentSession();

  if (!session) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Favoritos</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Salve publicações, builds, maestrias, playstyles e táticas para acesso rápido.
          </p>
        </div>

        <EmptyState
          icon={Star}
          title="Entre para acessar seus favoritos"
          description="Seus favoritos ficam sincronizados diretamente no banco Neon PostgreSQL."
          action={
            <Link
              href="/login?redirect=/favoritos"
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-[var(--accent-primary)] px-4 text-sm font-semibold text-[var(--accent-foreground)]"
            >
              <LogIn className="h-4 w-4" />
              Entrar
            </Link>
          }
        />
      </div>
    );
  }

  const items = await getUserFavorites(session.profile.id);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Favoritos ({items.length})
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Conteúdos marcados com estrela para consulta rápida.
        </p>
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={Star}
          title="Nenhum favorito salvo ainda"
          description="Clique no botão Favoritar dentro de qualquer publicação ou build para vê-la listada aqui."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <Card key={item.favoriteId} className="flex flex-col">
              <CardHeader className="flex-1 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <Badge>{item.badge}</Badge>
                  <FavoriteButton
                    entityType={item.entityType}
                    entityId={item.entityId}
                    initialFavorited
                    isAuthenticated
                  />
                </div>
                <Link href={item.href} className="group block">
                  <CardTitle className="group-hover:text-[var(--accent-primary)]">
                    {item.title}
                  </CardTitle>
                </Link>
                {item.subtitle ? (
                  <CardDescription className="line-clamp-2">
                    {item.subtitle}
                  </CardDescription>
                ) : null}
              </CardHeader>
              <CardContent className="text-xs text-[var(--text-secondary)] tabular-nums">
                Salvo em {formatDatePtBr(item.createdAt)}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
