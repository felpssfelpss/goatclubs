import { requireAdmin } from "@/lib/auth/guards";
import { getAdminTaxonomyData } from "@/modules/taxonomy/queries";
import { PostEditorForm } from "@/components/posts/post-editor-form";

export const dynamic = "force-dynamic";

export default async function NovaPublicacaoPage() {
  await requireAdmin({ redirectOnFail: true });
  const taxonomy = await getAdminTaxonomyData();

  return (
    <PostEditorForm
      categories={taxonomy.categories}
      tags={taxonomy.tags}
      gameVersions={taxonomy.gameVersions}
    />
  );
}
