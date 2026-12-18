"use server";

import { revalidatePath } from "next/cache";
import { and, count, eq, inArray, ne } from "drizzle-orm";
import { db } from "@/db";
import {
  media,
  postMedia,
  posts,
  postTags,
  postVersions,
} from "@/db/schema";
import { requireAdmin } from "@/lib/auth/guards";
import { slugify } from "@/lib/utils/slugify";
import { savePostSchema, type SavePostInput } from "./schema";
import {
  extractFirstImageMediaId,
  extractMediaRefsFromPost,
  extractPlainTextFromTipTap,
} from "./service";

async function generateUniqueSlug(baseText: string, excludeId?: string): Promise<string> {
  const clean = slugify(baseText) || "publicacao";
  let candidate = clean;
  let suffix = 2;

  while (true) {
    const existing = await db
      .select({ id: posts.id })
      .from(posts)
      .where(
        excludeId
          ? and(eq(posts.slug, candidate), ne(posts.id, excludeId))
          : eq(posts.slug, candidate),
      )
      .limit(1);

    if (existing.length === 0) return candidate;
    candidate = `${clean}-${suffix}`;
    suffix += 1;
  }
}

function revalidatePostPaths(slug?: string) {
  revalidatePath("/");
  revalidatePath("/publicacoes");
  if (slug) revalidatePath(`/publicacoes/${slug}`);
  revalidatePath("/buscar");
  revalidatePath("/admin");
  revalidatePath("/admin/publicacoes");
  revalidatePath("/admin/midia");
}

export async function savePostAction(input: SavePostInput) {
  try {
    const admin = await requireAdmin();

    const parsed = savePostSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false as const,
        error: parsed.error.issues[0]?.message || "Dados da publicação inválidos.",
      };
    }

    const data = parsed.data;
    const contentText = extractPlainTextFromTipTap(data.contentJson);
    const resolvedCoverMediaId =
      data.coverMediaId || extractFirstImageMediaId(data.contentJson);
    const slug = await generateUniqueSlug(data.slug?.trim() || data.title, data.id);

    let savedPost: typeof posts.$inferSelect;

    if (data.id) {
      const [existing] = await db
        .select()
        .from(posts)
        .where(eq(posts.id, data.id))
        .limit(1);

      if (!existing) {
        return { ok: false as const, error: "Publicação não encontrada." };
      }

      const publishedAt =
        data.status === "published"
          ? existing.publishedAt ?? new Date()
          : existing.publishedAt;

      const [updated] = await db
        .update(posts)
        .set({
          postType: data.postType,
          title: data.title,
          slug,
          summary: data.summary || null,
          contentJson: data.contentJson,
          contentText,
          coverMediaId: resolvedCoverMediaId,
          categoryId: data.categoryId || null,
          gameVersionId: data.gameVersionId || null,
          status: data.status,
          visibility: data.visibility,
          isPinned: data.isPinned,
          isFeatured: data.isFeatured,
          publishedAt,
        })
        .where(eq(posts.id, data.id))
        .returning();

      savedPost = updated;
    } else {
      const [created] = await db
        .insert(posts)
        .values({
          postType: data.postType,
          title: data.title,
          slug,
          summary: data.summary || null,
          contentJson: data.contentJson,
          contentText,
          coverMediaId: resolvedCoverMediaId,
          categoryId: data.categoryId || null,
          authorId: admin.profile.id,
          gameVersionId: data.gameVersionId || null,
          status: data.status,
          visibility: data.visibility,
          isPinned: data.isPinned,
          isFeatured: data.isFeatured,
          publishedAt: data.status === "published" ? new Date() : null,
        })
        .returning();

      savedPost = created;
    }

    // Sincroniza tags
    await db.delete(postTags).where(eq(postTags.postId, savedPost.id));
    if (data.tagIds.length > 0) {
      const uniqueTagIds = [...new Set(data.tagIds)];
      await db.insert(postTags).values(
        uniqueTagIds.map((tagId) => ({
          postId: savedPost.id,
          tagId,
        })),
      );
    }

    // Sincroniza referências de mídia em post_media (somente IDs existentes em media)
    await db.delete(postMedia).where(eq(postMedia.postId, savedPost.id));
    const mediaRefs = extractMediaRefsFromPost({
      coverMediaId: savedPost.coverMediaId,
      contentJson: savedPost.contentJson,
    });
    if (mediaRefs.length > 0) {
      const refIds = [...new Set(mediaRefs.map((r) => r.mediaId))];
      const existingMedia = await db
        .select({ id: media.id })
        .from(media)
        .where(inArray(media.id, refIds));
      const validIds = new Set(existingMedia.map((m) => m.id));
      const validRefs = mediaRefs.filter((r) => validIds.has(r.mediaId));

      if (validRefs.length > 0) {
        await db
          .insert(postMedia)
          .values(
            validRefs.map((ref, idx) => ({
              postId: savedPost.id,
              mediaId: ref.mediaId,
              usageType: ref.usageType,
              sortOrder: idx,
            })),
          )
          .onConflictDoNothing();
      }
    }

    // Snapshot de histórico quando solicitado ou quando há nota de atualização
    if (data.createVersionSnapshot || data.changeNotes?.trim()) {
      const [verCount] = await db
        .select({ value: count() })
        .from(postVersions)
        .where(eq(postVersions.postId, savedPost.id));

      const nextNum = (verCount?.value ?? 0) + 1;
      await db.insert(postVersions).values({
        postId: savedPost.id,
        versionLabel: `v${nextNum}.0`,
        title: savedPost.title,
        summary: savedPost.summary,
        contentJson: savedPost.contentJson,
        gameVersionId: savedPost.gameVersionId,
        changeNotes:
          data.changeNotes?.trim() ||
          (savedPost.status === "published" ? "Publicação salva" : "Snapshot manual"),
        createdBy: admin.profile.id,
      });
    }

    revalidatePostPaths(savedPost.slug);
    return { ok: true as const, post: savedPost };
  } catch (error) {
    console.error("[savePostAction] Erro ao salvar publicação:", error);
    return {
      ok: false as const,
      error:
        error instanceof Error
          ? error.message
          : "Erro interno ao salvar publicação no Neon.",
    };
  }
}

export async function duplicatePostAction(postId: string) {
  const admin = await requireAdmin();

  const [original] = await db
    .select()
    .from(posts)
    .where(eq(posts.id, postId))
    .limit(1);

  if (!original) {
    return { ok: false as const, error: "Publicação não encontrada." };
  }

  const copyTitle = `${original.title} (Cópia)`;
  const copySlug = await generateUniqueSlug(copyTitle);

  const [duplicated] = await db
    .insert(posts)
    .values({
      postType: original.postType,
      title: copyTitle,
      slug: copySlug,
      summary: original.summary,
      contentJson: original.contentJson,
      contentText: original.contentText,
      coverMediaId: original.coverMediaId,
      categoryId: original.categoryId,
      authorId: admin.profile.id,
      gameVersionId: original.gameVersionId,
      status: "draft",
      visibility: original.visibility,
      isPinned: false,
      isFeatured: false,
      publishedAt: null,
    })
    .returning();

  const originalTags = await db
    .select({ tagId: postTags.tagId })
    .from(postTags)
    .where(eq(postTags.postId, original.id));

  if (originalTags.length > 0) {
    await db.insert(postTags).values(
      originalTags.map((t) => ({
        postId: duplicated.id,
        tagId: t.tagId,
      })),
    );
  }

  const mediaRefs = extractMediaRefsFromPost({
    coverMediaId: duplicated.coverMediaId,
    contentJson: duplicated.contentJson,
  });
  if (mediaRefs.length > 0) {
    await db
      .insert(postMedia)
      .values(
        mediaRefs.map((ref, idx) => ({
          postId: duplicated.id,
          mediaId: ref.mediaId,
          usageType: ref.usageType,
          sortOrder: idx,
        })),
      )
      .onConflictDoNothing();
  }

  revalidatePostPaths(duplicated.slug);
  return { ok: true as const, post: duplicated };
}

export async function updatePostQuickStateAction(input: {
  id: string;
  status?: "draft" | "published" | "archived";
  isPinned?: boolean;
  isFeatured?: boolean;
}) {
  await requireAdmin();

  const [existing] = await db
    .select()
    .from(posts)
    .where(eq(posts.id, input.id))
    .limit(1);

  if (!existing) {
    return { ok: false as const, error: "Publicação não encontrada." };
  }

  const nextStatus = input.status ?? existing.status;

  const [updated] = await db
    .update(posts)
    .set({
      status: nextStatus,
      isPinned: input.isPinned ?? existing.isPinned,
      isFeatured: input.isFeatured ?? existing.isFeatured,
      publishedAt:
        nextStatus === "published"
          ? existing.publishedAt ?? new Date()
          : existing.publishedAt,
    })
    .where(eq(posts.id, input.id))
    .returning();

  revalidatePostPaths(updated.slug);
  return { ok: true as const, post: updated };
}

export async function deletePostAction(id: string) {
  await requireAdmin();
  const [deleted] = await db.delete(posts).where(eq(posts.id, id)).returning();
  revalidatePostPaths(deleted?.slug);
  return { ok: true as const };
}
