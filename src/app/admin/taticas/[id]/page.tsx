import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth/guards";
import { listBuildOptionsForCalculator } from "@/modules/masteries/queries";
import { getAdminTacticForEditor } from "@/modules/tactics/queries";
import { getAdminTaxonomyData } from "@/modules/taxonomy/queries";
import { TacticEditorForm } from "@/components/tactics/tactic-editor-form";

export const dynamic = "force-dynamic";

export default async function EditarTaticaPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin({ redirectOnFail: true });
  const { id } = await params;

  const [tacticData, taxonomy, buildOptions] = await Promise.all([
    getAdminTacticForEditor(id),
    getAdminTaxonomyData(),
    listBuildOptionsForCalculator(),
  ]);

  if (!tacticData) notFound();

  return (
    <TacticEditorForm
      initialPost={tacticData.post}
      initialTactic={tacticData.tactic}
      initialFormation={tacticData.formation}
      initialPlayers={tacticData.players}
      initialArrows={tacticData.arrows}
      initialTagIds={tacticData.tagIds}
      categories={taxonomy.categories}
      tags={taxonomy.tags}
      gameVersions={taxonomy.gameVersions}
      buildOptions={buildOptions}
    />
  );
}
