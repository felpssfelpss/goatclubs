import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth/guards";
import { getAdminPostForEditor } from "@/modules/posts/queries";
import { getAdminTaxonomyData } from "@/modules/taxonomy/queries";
import { PostEditorForm } from "@/components/posts/post-editor-form";

export const dynamic = "force-dynamic";

export default async function EditarPublicacaoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin({ redirectOnFail: true });
  const { id } = await params;

  const [postData, taxonomy] = await Promise.all([
    getAdminPostForEditor(id),
    getAdminTaxonomyData(),
  ]);

  if (!postData) notFound();

  return (
    <PostEditorForm
      initialPost={postData.post}
      initialTagIds={postData.tagIds}
      initialVersions={postData.versions}
      categories={taxonomy.categories}
      tags={taxonomy.tags}
      gameVersions={taxonomy.gameVersions}
    />
  );
}
