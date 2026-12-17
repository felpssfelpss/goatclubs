import { getCurrentSession } from "@/lib/auth/guards";
import { listCollectionsWithItems } from "@/modules/collections/queries";
import { CollectionsClient } from "@/components/shared/collections-client";

export const dynamic = "force-dynamic";

export default async function ColecoesPage() {
  const session = await getCurrentSession();
  const cols = await listCollectionsWithItems({
    profileId: session?.profile.id ?? null,
    includePrivateForOwner: Boolean(session),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Coleções</h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Agrupe builds, publicações, maestrias e playstyles em listas temáticas personalizadas.
        </p>
      </div>

      <CollectionsClient
        initialCollections={cols}
        canManage={Boolean(session)}
      />
    </div>
  );
}
