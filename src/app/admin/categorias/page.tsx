import { requireAdmin } from "@/lib/auth/guards";
import { getAdminTaxonomyData } from "@/modules/taxonomy/queries";
import { TaxonomyManager } from "@/components/admin/taxonomy-manager";

export const dynamic = "force-dynamic";

export default async function AdminCategoriasPage() {
  await requireAdmin({ redirectOnFail: true });
  const data = await getAdminTaxonomyData();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Categorias, Tags, Patches e Status
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Personalize toda a taxonomia da plataforma sem limites fixos no código. Arraste para reordenar categorias e status de build.
        </p>
      </div>

      <TaxonomyManager
        initialCategories={data.categories}
        initialTags={data.tags}
        initialGameVersions={data.gameVersions}
        initialBuildStatuses={data.buildStatuses}
      />
    </div>
  );
}
