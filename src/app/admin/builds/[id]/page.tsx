import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth/guards";
import { getAdminBuildForEditor } from "@/modules/builds/queries";
import { listMasteriesWithDeps } from "@/modules/masteries/queries";
import { listPlaystyles } from "@/modules/playstyles/queries";
import { getAdminTaxonomyData } from "@/modules/taxonomy/queries";
import { BuildEditorForm } from "@/components/builds/build-editor-form";

export const dynamic = "force-dynamic";

export default async function EditarBuildPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin({ redirectOnFail: true });
  const { id } = await params;

  const [buildData, taxonomy, masteries, playstyles] = await Promise.all([
    getAdminBuildForEditor(id),
    getAdminTaxonomyData(),
    listMasteriesWithDeps({ includeInactive: false }),
    listPlaystyles({ includeInactive: false }),
  ]);

  if (!buildData) notFound();

  return (
    <BuildEditorForm
      initialPost={buildData.post}
      initialBuild={buildData.build}
      initialAttributes={buildData.attributes}
      initialMasteryIds={buildData.masteryIds}
      initialPlaystyleIds={buildData.playstyleIds}
      initialTagIds={buildData.tagIds}
      initialVersions={buildData.versions}
      buildStatuses={taxonomy.buildStatuses}
      categories={taxonomy.categories}
      tags={taxonomy.tags}
      gameVersions={taxonomy.gameVersions}
      masteries={masteries}
      playstyles={playstyles}
    />
  );
}
