import { desc } from "drizzle-orm";
import { db } from "@/db";
import { media } from "@/db/schema";
import { requireAdmin } from "@/lib/auth/guards";
import { PublicGalleryClient } from "@/components/media/public-gallery-client";

export const dynamic = "force-dynamic";

export default async function GaleriaPage() {
  await requireAdmin({ redirectOnFail: true });

  const items = await db
    .select()
    .from(media)
    .orderBy(desc(media.createdAt))
    .limit(120);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Galeria de Imagens</h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Clique em qualquer print para abrir em tela cheia com zoom e acesso à resolução original.
        </p>
      </div>

      <PublicGalleryClient
        items={items.map((item) => ({
          id: item.id,
          displayName: item.displayName,
          title: item.title,
          caption: item.caption,
          altText: item.altText,
          creditSource: item.creditSource,
          tags: item.tags,
          width: item.width,
          height: item.height,
          sizeBytes: item.sizeBytes,
          createdAt: item.createdAt.toISOString(),
        }))}
      />
    </div>
  );
}
