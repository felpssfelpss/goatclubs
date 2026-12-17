import { requireAdmin } from "@/lib/auth/guards";
import { listMasteriesWithDeps } from "@/modules/masteries/queries";
import { listPlaystyles } from "@/modules/playstyles/queries";
import { getAdminTaxonomyData } from "@/modules/taxonomy/queries";
import { BuildEditorForm } from "@/components/builds/build-editor-form";

export const dynamic = "force-dynamic";

export default async function NovaBuildPage() {
  await requireAdmin({ redirectOnFail: true });
  const [taxonomy, masteries, playstyles] = await Promise.all([
    getAdminTaxonomyData(),
    listMasteriesWithDeps({ includeInactive: false }),
    listPlaystyles({ includeInactive: false }),
  ]);

  return (
    <BuildEditorForm
      buildStatuses={taxonomy.buildStatuses}
      categories={taxonomy.categories}
      tags={taxonomy.tags}
      gameVersions={taxonomy.gameVersions}
      masteries={masteries}
      playstyles={playstyles}
    />
  );
}
