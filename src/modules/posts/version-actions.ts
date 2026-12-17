"use server";

import { revalidatePath } from "next/cache";
import { and, count, eq } from "drizzle-orm";
import { db } from "@/db";
import {
  buildAttributes,
  buildMasteries,
  builds,
  posts,
  postVersions,
} from "@/db/schema";
import { requireAdmin } from "@/lib/auth/guards";
import { extractPlainTextFromTipTap } from "./service";

export async function restorePostVersionAction(input: {
  postId: string;
  versionId: string;
}) {
  try {
    const admin = await requireAdmin();

    const [currentPost] = await db
      .select()
      .from(posts)
      .where(eq(posts.id, input.postId))
      .limit(1);

    if (!currentPost) {
      return { ok: false as const, error: "Conteúdo não encontrado." };
    }

    const [targetVersion] = await db
      .select()
      .from(postVersions)
      .where(
        and(
          eq(postVersions.id, input.versionId),
          eq(postVersions.postId, input.postId),
        ),
      )
      .limit(1);

    if (!targetVersion) {
      return { ok: false as const, error: "Versão não encontrada." };
    }

    // 1. Cria snapshot de segurança do estado atual ANTES de restaurar
    const [verCount] = await db
      .select({ value: count() })
      .from(postVersions)
      .where(eq(postVersions.postId, currentPost.id));

    await db.insert(postVersions).values({
      postId: currentPost.id,
      versionLabel: `v${(verCount?.value ?? 0) + 1}.0`,
      title: currentPost.title,
      summary: currentPost.summary,
      contentJson: currentPost.contentJson,
      gameVersionId: currentPost.gameVersionId,
      changeNotes: `Backup automático antes de restaurar ${targetVersion.versionLabel}`,
      createdBy: admin.profile.id,
    });

    // 2. Restaura os campos da publicação
    const restoredText = extractPlainTextFromTipTap(targetVersion.contentJson);
    await db
      .update(posts)
      .set({
        title: targetVersion.title,
        summary: targetVersion.summary,
        contentJson: targetVersion.contentJson,
        contentText: restoredText,
        gameVersionId: targetVersion.gameVersionId,
      })
      .where(eq(posts.id, currentPost.id));

    // 3. Se houver snapshot de build, restaura ficha/atributos/maestrias
    if (currentPost.postType === "build" && targetVersion.buildSnapshotJson) {
      const [buildRow] = await db
        .select()
        .from(builds)
        .where(eq(builds.postId, currentPost.id))
        .limit(1);

      if (buildRow) {
        const snap = targetVersion.buildSnapshotJson;
        await db
          .update(builds)
          .set({
            primaryPosition:
              typeof snap.primaryPosition === "string"
                ? snap.primaryPosition
                : null,
            archetype:
              typeof snap.archetype === "string" ? snap.archetype : null,
            height: typeof snap.height === "string" ? snap.height : null,
            weight: typeof snap.weight === "string" ? snap.weight : null,
          })
          .where(eq(builds.id, buildRow.id));

        if (Array.isArray(snap.attributes)) {
          await db
            .delete(buildAttributes)
            .where(eq(buildAttributes.buildId, buildRow.id));

          const attrList = snap.attributes as Array<{
            categoryName?: string;
            attributeName?: string | null;
            value?: number | null;
            maxValue?: number;
            isCategorySummary?: boolean;
          }>;
          const validAttrs = attrList.filter((a) => Boolean(a.categoryName));
          if (validAttrs.length > 0) {
            await db.insert(buildAttributes).values(
              validAttrs.map((a, idx) => ({
                buildId: buildRow.id,
                categoryName: String(a.categoryName),
                attributeName: a.attributeName ?? null,
                value: typeof a.value === "number" ? a.value : null,
                maxValue: typeof a.maxValue === "number" ? a.maxValue : 99,
                isCategorySummary: Boolean(a.isCategorySummary),
                sortOrder: idx * 10,
              })),
            );
          }
        }

        if (Array.isArray(snap.masteryIds)) {
          await db
            .delete(buildMasteries)
            .where(eq(buildMasteries.buildId, buildRow.id));
          const ids = (snap.masteryIds as unknown[]).filter(
            (v): v is string => typeof v === "string",
          );
          if (ids.length > 0) {
            await db
              .insert(buildMasteries)
              .values(
                ids.map((masteryId, idx) => ({
                  buildId: buildRow.id,
                  masteryId,
                  sortOrder: idx * 10,
                })),
              )
              .onConflictDoNothing();
          }
        }
      }
    }

    revalidatePath("/");
    revalidatePath("/publicacoes");
    revalidatePath(`/publicacoes/${currentPost.slug}`);
    revalidatePath("/builds");
    revalidatePath(`/builds/${currentPost.slug}`);
    revalidatePath(`/admin/publicacoes/${currentPost.id}`);
    revalidatePath(`/admin/builds/${currentPost.id}`);

    return { ok: true as const };
  } catch (error) {
    console.error("[restorePostVersionAction]", error);
    return {
      ok: false as const,
      error:
        error instanceof Error ? error.message : "Erro ao restaurar versão.",
    };
  }
}
