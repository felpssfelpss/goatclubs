import { requireAdmin } from "@/lib/auth/guards";
import { listAdminPosts } from "@/modules/posts/queries";
import { AdminPostsTable } from "@/components/posts/admin-posts-table";

export const dynamic = "force-dynamic";

export default async function AdminPublicacoesPage() {
  await requireAdmin({ redirectOnFail: true });
  const posts = await listAdminPosts();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Publicações</h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Gerencie rascunhos, publicações, destaques, fixados e visibilidade.
        </p>
      </div>

      <AdminPostsTable initialPosts={posts} />
    </div>
  );
}
