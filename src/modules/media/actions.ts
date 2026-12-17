"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { media, mediaFolders, postMedia } from "@/db/schema";
import { requireAdmin } from "@/lib/auth/guards";
import { getStorageProvider } from "@/lib/storage";
import { slugify } from "@/lib/utils/slugify";
import { getMediaUsage } from "./queries";
import { createMediaFolderSchema, updateMediaSchema } from "./schema";

export async function updateMediaAction(input: {
  id: string;
  displayName: string;
  title?: string | null;
  caption?: string | null;
  description?: string | null;
  altText?: string | null;
  creditSource?: string | null;
  tags: string[];
  folderId?: string | null;
  visibility: "public" | "private";
}) {
  await requireAdmin();

  const parsed = updateMediaSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false as const,
      error: parsed.error.issues[0]?.message || "Dados de mídia inválidos.",
    };
  }

  const [updated] = await db
    .update(media)
    .set({
      displayName: parsed.data.displayName,
      title: parsed.data.title || null,
      caption: parsed.data.caption || null,
      description: parsed.data.description || null,
      altText: parsed.data.altText || null,
      creditSource: parsed.data.creditSource || null,
      tags: parsed.data.tags,
      folderId: parsed.data.folderId || null,
      visibility: parsed.data.visibility,
    })
    .where(eq(media.id, parsed.data.id))
    .returning();

  if (!updated) {
    return { ok: false as const, error: "Imagem não encontrada." };
  }

  revalidatePath("/admin/midia");
  revalidatePath("/galeria");

  return { ok: true as const, media: updated };
}

export async function deleteMediaAction(input: {
  id: string;
  force?: boolean;
}) {
  await requireAdmin();

  const [item] = await db
    .select()
    .from(media)
    .where(eq(media.id, input.id))
    .limit(1);

  if (!item) {
    return { ok: false as const, error: "Imagem não encontrada." };
  }

  const usages = await getMediaUsage(item.id);
  if (usages.length > 0 && !input.force) {
    return {
      ok: false as const,
      requiresForce: true as const,
      usages,
      error: "Esta imagem está em uso. Confirme a exclusão forçada para continuar.",
    };
  }

  // Remove vínculos explícitos em post_media (FK ON DELETE RESTRICT)
  if (usages.length > 0) {
    await db.delete(postMedia).where(eq(postMedia.mediaId, item.id));
  }

  await db.delete(media).where(eq(media.id, item.id));

  // Tenta limpar no Vercel Blob sem falhar a exclusão do banco caso o objeto já não exista
  try {
    const storage = getStorageProvider();
    await storage.delete(item.publicUrl);
    if (item.thumbnailUrl && item.thumbnailUrl !== item.publicUrl) {
      await storage.delete(item.thumbnailUrl);
    }
  } catch (err) {
    console.warn("Aviso ao remover objeto do storage:", err);
  }

  revalidatePath("/admin/midia");
  revalidatePath("/galeria");
  revalidatePath("/admin");

  return { ok: true as const };
}

export async function createMediaFolderAction(name: string) {
  await requireAdmin();

  const parsed = createMediaFolderSchema.safeParse({ name });
  if (!parsed.success) {
    return {
      ok: false as const,
      error: parsed.error.issues[0]?.message || "Nome de pasta inválido.",
    };
  }

  const baseSlug = slugify(parsed.data.name) || "pasta";
  const slug = `${baseSlug}-${Date.now().toString(36).slice(-4)}`;

  const [folder] = await db
    .insert(mediaFolders)
    .values({
      name: parsed.data.name,
      slug,
    })
    .returning();

  revalidatePath("/admin/midia");
  return { ok: true as const, folder };
}

export async function deleteMediaFolderAction(folderId: string) {
  await requireAdmin();

  await db.delete(mediaFolders).where(eq(mediaFolders.id, folderId));
  revalidatePath("/admin/midia");
  return { ok: true as const };
}
