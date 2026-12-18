"use server";

import { revalidatePath } from "next/cache";
import { and, eq, inArray, ne } from "drizzle-orm";
import { db } from "@/db";
import {
  formationPlayers,
  formations,
  media,
  postMedia,
  posts,
  postTags,
  tactics,
} from "@/db/schema";
import { requireAdmin } from "@/lib/auth/guards";
import { slugify } from "@/lib/utils/slugify";
import {
  extractFirstImageMediaId,
  extractMediaRefsFromPost,
  extractPlainTextFromTipTap,
} from "@/modules/posts/service";
import { saveTacticSchema, type SaveTacticInput } from "./schema";

async function generateUniqueTacticSlug(
  base: string,
  excludePostId?: string,
): Promise<string> {
  const clean = slugify(base) || "tatica";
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

function revalidateTacticPaths(slug?: string) {
  revalidatePath("/");
  revalidatePath("/publicacoes");
  revalidatePath("/taticas");
  if (slug) revalidatePath(`/taticas/${slug}`);
  revalidatePath("/admin");
  revalidatePath("/admin/taticas");
  revalidatePath("/buscar");
}

export async function saveTacticAction(input: SaveTacticInput) {
  try {
    const admin = await requireAdmin();
    const parsed = saveTacticSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false as const,
        error: parsed.error.issues[0]?.message || "Dados da tática inválidos.",
      };
    }

    const data = parsed.data;
    const contentText = [
      extractPlainTextFromTipTap(data.contentJson),
      data.formationCode,
      data.formationName,
      data.playStyle,
      data.offensiveStrategy,
      data.defensiveStrategy,
    ]
      .filter(Boolean)
      .join(" ")
      .trim();

    const resolvedCoverMediaId =
      data.coverMediaId || extractFirstImageMediaId(data.contentJson);
    const slug = await generateUniqueTacticSlug(
      data.slug?.trim() || data.title,
      data.postId,
    );

    let savedPost: typeof posts.$inferSelect;
    let existingFormationId: string | null = null;

    if (data.postId) {
      const [existing] = await db
        .select()
        .from(posts)
        .where(eq(posts.id, data.postId))
        .limit(1);
      if (!existing) {
        return { ok: false as const, error: "Tática não encontrada." };
      }

      const [existingTactic] = await db
        .select()
        .from(tactics)
        .where(eq(tactics.postId, data.postId))
        .limit(1);
      existingFormationId = existingTactic?.formationId ?? null;

      const [updated] = await db
        .update(posts)
        .set({
          postType: "tactic",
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
          postType: "tactic",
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

    // Cria ou atualiza formação associada à prancheta
    let formationId: string;
    if (existingFormationId) {
      await db
        .update(formations)
        .set({
          name: data.formationName,
          code: data.formationCode,
          boardConfigJson: { arrows: data.arrows },
        })
        .where(eq(formations.id, existingFormationId));
      formationId = existingFormationId;
    } else {
      const [createdFormation] = await db
        .insert(formations)
        .values({
          name: data.formationName,
          code: data.formationCode,
          isPreset: false,
          boardConfigJson: { arrows: data.arrows },
          createdBy: admin.profile.id,
        })
        .returning();
      formationId = createdFormation.id;
    }

    // Sincroniza jogadores da prancheta
    await db
      .delete(formationPlayers)
      .where(eq(formationPlayers.formationId, formationId));

    if (data.players.length > 0) {
      await db.insert(formationPlayers).values(
        data.players.map((p, idx) => ({
          formationId,
          shirtNumber: p.shirtNumber ?? null,
          labelName: p.labelName || null,
          positionCode: p.positionCode,
          xPercent: p.xPercent.toFixed(2),
          yPercent: p.yPercent.toFixed(2),
          markerColor: p.markerColor,
          instructions: p.instructions || null,
          recommendedBuildId: p.recommendedBuildId || null,
          sortOrder: idx * 10,
        })),
      );
    }

    // Se marcada como Formação Titular, desmarca qualquer outra antes do upsert
    if (data.isStartingLineup) {
      await db
        .update(tactics)
        .set({ isStartingLineup: false })
        .where(
          and(
            eq(tactics.isStartingLineup, true),
            ne(tactics.postId, savedPost.id),
          ),
        );
    }

    // Upsert na tabela tactics
    await db
      .insert(tactics)
      .values({
        postId: savedPost.id,
        formationId,
        isStartingLineup: data.isStartingLineup,
        playStyle: data.playStyle || null,
        offensiveStrategy: data.offensiveStrategy || null,
        defensiveStrategy: data.defensiveStrategy || null,
        strengths: data.strengths,
        weaknesses: data.weaknesses,
      })
      .onConflictDoUpdate({
        target: tactics.postId,
        set: {
          formationId,
          isStartingLineup: data.isStartingLineup,
          playStyle: data.playStyle || null,
          offensiveStrategy: data.offensiveStrategy || null,
          defensiveStrategy: data.defensiveStrategy || null,
          strengths: data.strengths,
          weaknesses: data.weaknesses,
        },
      });

    // Sincroniza tags
    await db.delete(postTags).where(eq(postTags.postId, savedPost.id));
    if (data.tagIds.length > 0) {
      await db.insert(postTags).values(
        [...new Set(data.tagIds)].map((tagId) => ({
          postId: savedPost.id,
          tagId,
        })),
      );
    }

    // Sincroniza post_media
    await db.delete(postMedia).where(eq(postMedia.postId, savedPost.id));
    const mediaRefs = extractMediaRefsFromPost({
      coverMediaId: savedPost.coverMediaId,
      contentJson: savedPost.contentJson,
    });
    if (mediaRefs.length > 0) {
      const existingMedia = await db
        .select({ id: media.id })
        .from(media)
        .where(
          inArray(
            media.id,
            [...new Set(mediaRefs.map((r) => r.mediaId))],
          ),
        );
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

    revalidateTacticPaths(savedPost.slug);
    return { ok: true as const, post: savedPost };
  } catch (error) {
    console.error("[saveTacticAction]", error);
    return {
      ok: false as const,
      error:
        error instanceof Error ? error.message : "Erro ao salvar tática.",
    };
  }
}

export async function duplicateTacticAction(postId: string) {
  try {
    const admin = await requireAdmin();
    const [row] = await db
      .select({ tactic: tactics, post: posts, formation: formations })
      .from(tactics)
      .innerJoin(posts, eq(tactics.postId, posts.id))
      .leftJoin(formations, eq(tactics.formationId, formations.id))
      .where(eq(posts.id, postId))
      .limit(1);

    if (!row) return { ok: false as const, error: "Tática não encontrada." };

    const copyTitle = `${row.post.title} (Cópia)`;
    const copySlug = await generateUniqueTacticSlug(copyTitle);

    const [newPost] = await db
      .insert(posts)
      .values({
        postType: "tactic",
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
      })
      .returning();

    let newFormationId: string | null = null;
    if (row.formation) {
      const [clonedForm] = await db
        .insert(formations)
        .values({
          name: `${row.formation.name} (Cópia)`,
          code: row.formation.code,
          boardConfigJson: row.formation.boardConfigJson,
          createdBy: admin.profile.id,
        })
        .returning();
      newFormationId = clonedForm.id;

      const origPlayers = await db
        .select()
        .from(formationPlayers)
        .where(eq(formationPlayers.formationId, row.formation.id));

      if (origPlayers.length > 0) {
        await db.insert(formationPlayers).values(
          origPlayers.map((p) => ({
            formationId: clonedForm.id,
            shirtNumber: p.shirtNumber,
            labelName: p.labelName,
            positionCode: p.positionCode,
            xPercent: p.xPercent,
            yPercent: p.yPercent,
            markerColor: p.markerColor,
            instructions: p.instructions,
            recommendedBuildId: p.recommendedBuildId,
            sortOrder: p.sortOrder,
          })),
        );
      }
    }

    await db.insert(tactics).values({
      postId: newPost.id,
      formationId: newFormationId,
      isStartingLineup: false,
      playStyle: row.tactic.playStyle,
      offensiveStrategy: row.tactic.offensiveStrategy,
      defensiveStrategy: row.tactic.defensiveStrategy,
      strengths: row.tactic.strengths,
      weaknesses: row.tactic.weaknesses,
    });

    revalidateTacticPaths(newPost.slug);
    return { ok: true as const, post: newPost };
  } catch (error) {
    return {
      ok: false as const,
      error:
        error instanceof Error ? error.message : "Erro ao duplicar tática.",
    };
  }
}

export async function setStartingTacticAction(
  postId: string,
  isStarting: boolean,
) {
  try {
    await requireAdmin();
    const [existing] = await db
      .select({ id: tactics.id, slug: posts.slug })
      .from(tactics)
      .innerJoin(posts, eq(tactics.postId, posts.id))
      .where(eq(tactics.postId, postId))
      .limit(1);

    if (!existing) {
      return { ok: false as const, error: "Tática não encontrada." };
    }

    if (isStarting) {
      await db
        .update(tactics)
        .set({ isStartingLineup: false })
        .where(
          and(eq(tactics.isStartingLineup, true), ne(tactics.postId, postId)),
        );
    }

    await db
      .update(tactics)
      .set({ isStartingLineup: isStarting })
      .where(eq(tactics.postId, postId));

    revalidateTacticPaths(existing.slug);
    return { ok: true as const };
  } catch (error) {
    return {
      ok: false as const,
      error:
        error instanceof Error
          ? error.message
          : "Erro ao atualizar formação titular.",
    };
  }
}

export async function deleteTacticAction(postId: string) {
  await requireAdmin();
  const [tacticRow] = await db
    .select()
    .from(tactics)
    .where(eq(tactics.postId, postId))
    .limit(1);
  const [deleted] = await db.delete(posts).where(eq(posts.id, postId)).returning();
  if (tacticRow?.formationId) {
    await db
      .delete(formations)
      .where(eq(formations.id, tacticRow.formationId));
  }
  revalidateTacticPaths(deleted?.slug);
  return { ok: true as const };
}
