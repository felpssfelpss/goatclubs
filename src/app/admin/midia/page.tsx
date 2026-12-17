import { requireAdmin } from "@/lib/auth/guards";
import { listMediaLibrary } from "@/modules/media/queries";
import { getSiteSettings } from "@/modules/settings/queries";
import { MediaLibraryClient } from "@/components/media/media-library-client";

export const dynamic = "force-dynamic";

export default async function AdminMidiaPage() {
  await requireAdmin({ redirectOnFail: true });
  const [{ items, folders }, settings] = await Promise.all([
    listMediaLibrary(),
    getSiteSettings(),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Biblioteca de Mídia e Prints
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Envie prints do jogo por seletor, arrastar e soltar ou Ctrl + V. Todos os arquivos originais são preservados em alta resolução no Vercel Blob.
        </p>
      </div>

      <MediaLibraryClient
        initialItems={items}
        initialFolders={folders}
        maxUploadMb={settings.maxUploadSizeMb}
        storageConfigured={Boolean(process.env.BLOB_READ_WRITE_TOKEN)}
      />
    </div>
  );
}
