"use server";

import { revalidatePath } from "next/cache";
import { and, count, eq, inArray, ne } from "drizzle-orm";
import { db } from "@/db";
import {
  buildAttributes,
  buildMasteries,
  buildPlaystyles,
  builds,
  media,
  playstyles,
  postMedia,
  posts,
  postTags,
  postVersions,
} from "@/db/schema";
import { requireAdmin } from "@/lib/auth/guards";
import { slugify } from "@/lib/utils/slugify";
import {
  extractFirstImageMediaId,
  extractMediaRefsFromPost,
  extractPlainTextFromTipTap,
} from "@/modules/posts/service";
import {
  formatHeightForSave,
  formatWeightForSave,
} from "@/lib/utils/build-format";
import { saveBuildSchema, type SaveBuildInput } from "./schema";

async function generateUniqueBuildSlug(
  base: string,
  excludePostId?: string,
): Promise<string> {
  const clean = slugify(base) || "build";
  let candidate = clean;
  let suffix = 2;

  while (true) {
    const existing = await db
      .select({ id: posts.id })
      .from(posts)
      .where(
        excludePostId
          ? and(eq(posts.slug, candidate), ne(posts.id, excludePostId))
          : eq(posts.slug, candidate),
      )
      .limit(1);

    if (existing.length === 0) return candidate;
    candidate = `${clean}-${suffix}`;
    suffix += 1;
  }
}

function revalidateBuildPaths(slug?: string) {
  revalidatePath("/");
  revalidatePath("/publicacoes");
  revalidatePath("/builds");
  if (slug) revalidatePath(`/builds/${slug}`);
  revalidatePath("/buscar");
  revalidatePath("/admin");
  revalidatePath("/admin/builds");
  revalidatePath("/admin/publicacoes");
  revalidatePath("/admin/midia");
  revalidatePath("/maestrias");
}

export async function saveBuildAction(input: SaveBuildInput) {
  try {
    const admin = await requireAdmin();
    const parsed = saveBuildSchema.safeParse(input);

    if (!parsed.success) {
      return {
        ok: false as const,
        error: parsed.error.issues[0]?.message || "Dados da build inválidos.",
      };
    }

    const data = parsed.data;
    const extraSearchTerms = [
      data.primaryPosition,
      data.archetype,
      data.mode,
      data.playstyleSummary,
      ...(data.secondaryPositions || []),
    ]
      .filter(Boolean)
      .join(" ");

    const contentText = `${extractPlainTextFromTipTap(data.contentJson)} ${extraSearchTerms}`.trim();
    const resolvedCoverMediaId =
      data.coverMediaId || extractFirstImageMediaId(data.contentJson);
    const normalizedHeight = formatHeightForSave(data.height);
    const normalizedWeight = formatWeightForSave(data.weight);
    const slug = await generateUniqueBuildSlug(
      data.slug?.trim() || data.title,
      data.postId,
    );

    let savedPost: typeof posts.$inferSelect;

    if (data.postId) {
      const [existing] = await db
        .select()
        .from(posts)
        .where(eq(posts.id, data.postId))
        .limit(1);
      if (!existing) {
        return { ok: false as const, error: "Build não encontrada." };
      }

      const [updated] = await db
        .update(posts)
        .set({
          postType: "build",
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
          publishedAt:
            data.status === "published"
              ? existing.publishedAt ?? new Date()
              : existing.publishedAt,
        })
        .where(eq(posts.id, data.postId))
        .returning();

      savedPost = updated;
    } else {
      const [created] = await db
        .insert(posts)
        .values({
          postType: "build",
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

    // Upsert na tabela builds (todos os campos específicos opcionais)
    const [savedBuild] = await db
      .insert(builds)
      .values({
        postId: savedPost.id,
        buildStatusId: data.buildStatusId || null,
        primaryPosition: data.primaryPosition || null,
        secondaryPositions: data.secondaryPositions,
        archetype: data.archetype || null,
        height: normalizedHeight,
        weight: normalizedWeight,
        preferredFoot: data.preferredFoot || null,
        level: data.level || null,
        playstyleSummary: data.playstyleSummary || null,
        mode: data.mode || null,
        pointsInvested: data.pointsInvested,
        pointsRemaining: data.pointsRemaining,
        requirements: data.requirements || null,
        strengths: data.strengths,
        weaknesses: data.weaknesses,
        positioningInstructions: data.positioningInstructions || null,
        gameplayRecommendations: data.gameplayRecommendations || null,
      })
      .onConflictDoUpdate({
        target: builds.postId,
        set: {
          buildStatusId: data.buildStatusId || null,
          primaryPosition: data.primaryPosition || null,
          secondaryPositions: data.secondaryPositions,
          archetype: data.archetype || null,
          height: normalizedHeight,
          weight: normalizedWeight,
          preferredFoot: data.preferredFoot || null,
          level: data.level || null,
          playstyleSummary: data.playstyleSummary || null,
          mode: data.mode || null,
          pointsInvested: data.pointsInvested,
          pointsRemaining: data.pointsRemaining,
          requirements: data.requirements || null,
          strengths: data.strengths,
          weaknesses: data.weaknesses,
          positioningInstructions: data.positioningInstructions || null,
          gameplayRecommendations: data.gameplayRecommendations || null,
        },
      })
      .returning();

    // Sincroniza atributos (preservando null para não informados)
    await db
      .delete(buildAttributes)
      .where(eq(buildAttributes.buildId, savedBuild.id));
    if (data.attributes.length > 0) {
      await db.insert(buildAttributes).values(
        data.attributes.map((attr, idx) => ({
          buildId: savedBuild.id,
          categoryName: attr.categoryName,
          attributeName: attr.attributeName || null,
          value: attr.value,
          maxValue: attr.maxValue,
          isCategorySummary: attr.isCategorySummary,
          sortOrder: idx * 10,
        })),
      );
    }

    // Sincroniza maestrias vinculadas
    await db
      .delete(buildMasteries)
      .where(eq(buildMasteries.buildId, savedBuild.id));
    const uniqueMasteryIds = [...new Set(data.masteryIds)];
    if (uniqueMasteryIds.length > 0) {
      await db.insert(buildMasteries).values(
        uniqueMasteryIds.map((masteryId, idx) => ({
          buildId: savedBuild.id,
          masteryId,
          sortOrder: idx * 10,
        })),
      );
    }

    // Sincroniza playstyles vinculados
    await db
      .delete(buildPlaystyles)
      .where(eq(buildPlaystyles.buildId, savedBuild.id));
    const uniquePlaystyleIds = [...new Set(data.playstyleIds)];
    if (uniquePlaystyleIds.length > 0) {
      const psRows = await db
        .select({ id: playstyles.id, variant: playstyles.variant })
        .from(playstyles)
        .where(inArray(playstyles.id, uniquePlaystyleIds));
      const variantMap = new Map(psRows.map((p) => [p.id, p.variant]));

      await db.insert(buildPlaystyles).values(
        uniquePlaystyleIds
          .filter((id) => variantMap.has(id))
          .map((playstyleId, idx) => ({
            buildId: savedBuild.id,
            playstyleId,
            tier: variantMap.get(playstyleId) || "normal",
            sortOrder: idx * 10,
          })),
      );
    }

    // Sincroniza tags
    await db.delete(postTags).where(eq(postTags.postId, savedPost.id));
    const uniqueTagIds = [...new Set(data.tagIds)];
    if (uniqueTagIds.length > 0) {
      await db.insert(postTags).values(
        uniqueTagIds.map((tagId) => ({ postId: savedPost.id, tagId })),
      );
    }

    // Sincroniza rastreamento de mídia (somente IDs ainda existentes em media)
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

    // Snapshot de histórico da build
    if (data.createVersionSnapshot || data.changeNotes?.trim()) {
      const [verCount] = await db
        .select({ value: count() })
        .from(postVersions)
        .where(eq(postVersions.postId, savedPost.id));

      await db.insert(postVersions).values({
        postId: savedPost.id,
        versionLabel: `v${(verCount?.value ?? 0) + 1}.0`,
        title: savedPost.title,
        summary: savedPost.summary,
        contentJson: savedPost.contentJson,
        buildSnapshotJson: {
          primaryPosition: savedBuild.primaryPosition,
          archetype: savedBuild.archetype,
          height: savedBuild.height,
          weight: savedBuild.weight,
          attributes: data.attributes,
          masteryIds: uniqueMasteryIds,
        },
        gameVersionId: savedPost.gameVersionId,
        changeNotes: data.changeNotes?.trim() || "Atualização da build",
        createdBy: admin.profile.id,
      });
    }

    revalidateBuildPaths(savedPost.slug);
    return { ok: true as const, post: savedPost, build: savedBuild };
  } catch (error) {
    console.error("[saveBuildAction] Erro ao salvar build:", error);
    return {
      ok: false as const,
      error:
        error instanceof Error
          ? error.message
          : "Erro interno ao salvar build no Neon.",
    };
  }
}

export async function duplicateBuildAction(postId: string) {
  const admin = await requireAdmin();

  const [row] = await db
    .select({ build: builds, post: posts })
    .from(builds)
    .innerJoin(posts, eq(builds.postId, posts.id))
    .where(eq(posts.id, postId))
    .limit(1);

  if (!row) {
    return { ok: false as const, error: "Build não encontrada." };
  }

  const copyTitle = `${row.post.title} (Cópia)`;
  const copySlug = await generateUniqueBuildSlug(copyTitle);

  const [newPost] = await db
    .insert(posts)
    .values({
      postType: "build",
      title: copyTitle,
      slug: copySlug,
      summary: row.post.summary,
      contentJson: row.post.contentJson,
      contentText: row.post.contentText,
      coverMediaId: row.post.coverMediaId,
      categoryId: row.post.categoryId,
      authorId: admin.profile.id,
      gameVersionId: row.post.gameVersionId,
      status: "draft",
      visibility: row.post.visibility,
      isPinned: false,
      isFeatured: false,
      publishedAt: null,
    })
    .returning();

  const [newBuild] = await db
    .insert(builds)
    .values({
      postId: newPost.id,
      buildStatusId: row.build.buildStatusId,
      primaryPosition: row.build.primaryPosition,
      secondaryPositions: row.build.secondaryPositions,
      archetype: row.build.archetype,
      height: row.build.height,
      weight: row.build.weight,
      preferredFoot: row.build.preferredFoot,
      level: row.build.level,
      playstyleSummary: row.build.playstyleSummary,
      mode: row.build.mode,
      pointsInvested: row.build.pointsInvested,
      pointsRemaining: row.build.pointsRemaining,
      requirements: row.build.requirements,
      strengths: row.build.strengths,
      weaknesses: row.build.weaknesses,
      positioningInstructions: row.build.positioningInstructions,
      gameplayRecommendations: row.build.gameplayRecommendations,
    })
    .returning();

  const [attrs, linkedMasteries, linkedTags] = await Promise.all([
    db.select().from(buildAttributes).where(eq(buildAttributes.buildId, row.build.id)),
    db.select().from(buildMasteries).where(eq(buildMasteries.buildId, row.build.id)),
    db.select().from(postTags).where(eq(postTags.postId, row.post.id)),
  ]);

  if (attrs.length > 0) {
    await db.insert(buildAttributes).values(
      attrs.map((a) => ({
        buildId: newBuild.id,
        categoryName: a.categoryName,
        attributeName: a.attributeName,
        value: a.value,
        maxValue: a.maxValue,
        isCategorySummary: a.isCategorySummary,
        sortOrder: a.sortOrder,
      })),
    );
  }
  if (linkedMasteries.length > 0) {
    await db.insert(buildMasteries).values(
      linkedMasteries.map((m) => ({
        buildId: newBuild.id,
        masteryId: m.masteryId,
        notes: m.notes,
        sortOrder: m.sortOrder,
      })),
    );
  }
  if (linkedTags.length > 0) {
    await db.insert(postTags).values(
      linkedTags.map((t) => ({ postId: newPost.id, tagId: t.tagId })),
    );
  }

  revalidateBuildPaths(newPost.slug);
  return { ok: true as const, post: newPost };
}

export async function deleteBuildAction(postId: string) {
  await requireAdmin();
  const [deleted] = await db.delete(posts).where(eq(posts.id, postId)).returning();
  revalidateBuildPaths(deleted?.slug);
  return { ok: true as const };
}
