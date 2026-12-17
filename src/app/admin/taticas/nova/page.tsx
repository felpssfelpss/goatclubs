import { requireAdmin } from "@/lib/auth/guards";
import { listBuildOptionsForCalculator } from "@/modules/masteries/queries";
import { getAdminTaxonomyData } from "@/modules/taxonomy/queries";
import { TacticEditorForm } from "@/components/tactics/tactic-editor-form";

export const dynamic = "force-dynamic";

export default async function NovaTaticaPage() {
  await requireAdmin({ redirectOnFail: true });
  const [taxonomy, buildOptions] = await Promise.all([
    getAdminTaxonomyData(),
    listBuildOptionsForCalculator(),
  ]);

  return (
    <TacticEditorForm
      categories={taxonomy.categories}
      tags={taxonomy.tags}
      gameVersions={taxonomy.gameVersions}
      buildOptions={buildOptions}
    />
  );
}
