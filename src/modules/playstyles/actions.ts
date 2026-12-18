"use server";

import { revalidatePath } from "next/cache";
import { and, eq, ne, sql } from "drizzle-orm";
import { db } from "@/db";
import { playstyles, siteSettings } from "@/db/schema";
import { requireAdmin } from "@/lib/auth/guards";
import { slugify } from "@/lib/utils/slugify";
import { reorderIdsSchema } from "@/modules/taxonomy/schema";
import {
  savePlaystyleSchema,
  savePlaystylesHeaderSchema,
  type SavePlaystyleInput,
  type SavePlaystylesHeaderInput,
} from "./schema";

async function generateUniquePlaystyleSlug(
  name: string,
  variant: "normal" | "plus",
  excludeId?: string,
): Promise<string> {
  const base = slugify(variant === "plus" ? `${name}-plus` : name) || "playstyle";
  let candidate = base;
  let suffix = 2;

  while (true) {
    const existing = await db
      .select({ id: playstyles.id })
      .from(playstyles)
      .where(
        excludeId
          ? and(eq(playstyles.slug, candidate), ne(playstyles.id, excludeId))
          : eq(playstyles.slug, candidate),
      )
      .limit(1);

    if (existing.length === 0) return candidate;
    candidate = `${base}-${suffix}`;
    suffix += 1;
  }
}

function revalidatePlaystylePaths() {
  revalidatePath("/");
  revalidatePath("/publicacoes");
  revalidatePath("/playstyles");
  revalidatePath("/admin/playstyles");
  revalidatePath("/admin");
  revalidatePath("/builds");
  revalidatePath("/comparador");
  revalidatePath("/buscar");
}

export async function savePlaystyleAction(input: SavePlaystyleInput) {
  try {
    await requireAdmin();
    const parsed = savePlaystyleSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false as const,
        error: parsed.error.issues[0]?.message || "Playstyle inválido.",
      };
    }

    const data = parsed.data;
    const slug = await generateUniquePlaystyleSlug(
      data.name,
      data.variant,
      data.id,
    );
    const pairedId =
      data.pairedPlaystyleId && data.pairedPlaystyleId !== data.id
        ? data.pairedPlaystyleId
        : null;

    let saved: typeof playstyles.$inferSelect;

    if (data.id) {
      const [updated] = await db
        .update(playstyles)
        .set({
          name: data.name,
          slug,
          iconMediaId: data.iconMediaId || null,
          imageMediaId: data.imageMediaId || null,
          description: data.description || null,
          category: data.category || null,
          variant: data.variant,
          pairedPlaystyleId: pairedId,
          benefits: data.benefits || null,
          requirements: data.requirements || null,
          recommendedPositions: data.recommendedPositions,
          relatedArchetypes: data.relatedArchetypes,
          notes: data.notes || null,
          galleryMediaIds: data.galleryMediaIds,
          isActive: data.isActive,
        })
        .where(eq(playstyles.id, data.id))
        .returning();

      if (!updated) {
        return { ok: false as const, error: "Playstyle não encontrado." };
      }
      saved = updated;
    } else {
      const [maxRow] = await db
        .select({
          maxOrder: sql<number>`COALESCE(MAX(${playstyles.sortOrder}), 0)::int`,
        })
        .from(playstyles);

      const [created] = await db
        .insert(playstyles)
        .values({
          name: data.name,
          slug,
          iconMediaId: data.iconMediaId || null,
          imageMediaId: data.imageMediaId || null,
          description: data.description || null,
          category: data.category || null,
          variant: data.variant,
          pairedPlaystyleId: pairedId,
          benefits: data.benefits || null,
          requirements: data.requirements || null,
          recommendedPositions: data.recommendedPositions,
          relatedArchetypes: data.relatedArchetypes,
          notes: data.notes || null,
          galleryMediaIds: data.galleryMediaIds,
          isActive: data.isActive,
          sortOrder: (maxRow?.maxOrder ?? 0) + 10,
        })
        .returning();

      saved = created;
    }

    // Sincroniza par bidirecional Normal <-> Plus quando vinculado
    if (pairedId) {
      await db
        .update(playstyles)
        .set({ pairedPlaystyleId: saved.id })
        .where(eq(playstyles.id, pairedId));
    }

    revalidatePlaystylePaths();
    return { ok: true as const, playstyle: saved };
  } catch (error) {
    console.error("[savePlaystyleAction]", error);
    return {
      ok: false as const,
      error:
        error instanceof Error ? error.message : "Erro ao salvar Playstyle.",
    };
  }
}

export async function duplicatePlaystyleAction(id: string) {
  try {
    await requireAdmin();
    const [original] = await db
      .select()
      .from(playstyles)
      .where(eq(playstyles.id, id))
      .limit(1);

    if (!original) {
      return { ok: false as const, error: "Playstyle não encontrado." };
    }

    const copyName = `${original.name} (Cópia)`;
    const slug = await generateUniquePlaystyleSlug(copyName, original.variant);

    const [created] = await db
      .insert(playstyles)
      .values({
        name: copyName,
        slug,
        iconMediaId: original.iconMediaId,
        imageMediaId: original.imageMediaId,
        description: original.description,
        category: original.category,
        variant: original.variant,
        pairedPlaystyleId: null,
        benefits: original.benefits,
        requirements: original.requirements,
        recommendedPositions: original.recommendedPositions,
        relatedArchetypes: original.relatedArchetypes,
        notes: original.notes,
        galleryMediaIds: original.galleryMediaIds,
        sortOrder: original.sortOrder + 1,
        isActive: original.isActive,
      })
      .returning();

    revalidatePlaystylePaths();
    return { ok: true as const, playstyle: created };
  } catch (error) {
    return {
      ok: false as const,
      error:
        error instanceof Error ? error.message : "Erro ao duplicar Playstyle.",
    };
  }
}

export async function reorderPlaystylesAction(orderedIds: string[]) {
  await requireAdmin();
  const parsed = reorderIdsSchema.safeParse(orderedIds);
  if (!parsed.success) {
    return { ok: false as const, error: "Lista de ordenação inválida." };
  }

  await Promise.all(
    parsed.data.map((id, idx) =>
      db
        .update(playstyles)
        .set({ sortOrder: (idx + 1) * 10 })
        .where(eq(playstyles.id, id)),
    ),
  );

  revalidatePlaystylePaths();
  return { ok: true as const };
}

export async function deletePlaystyleAction(id: string) {
  await requireAdmin();
  await db
    .update(playstyles)
    .set({ pairedPlaystyleId: null })
    .where(eq(playstyles.pairedPlaystyleId, id));
  await db.delete(playstyles).where(eq(playstyles.id, id));
  revalidatePlaystylePaths();
  return { ok: true as const };
}

export async function savePlaystylesHeaderAction(
  input: SavePlaystylesHeaderInput,
) {
  try {
    await requireAdmin();
    const parsed = savePlaystylesHeaderSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false as const,
        error: parsed.error.issues[0]?.message || "Cabeçalho inválido.",
      };
    }

    await db
      .update(siteSettings)
      .set({
        playstylesPageHeaderJson: {
          title: parsed.data.title,
          subtitle: parsed.data.subtitle,
          heroMediaId: parsed.data.heroMediaId || null,
          contentJson: parsed.data.contentJson,
        },
      })
      .where(eq(siteSettings.id, 1));

    revalidatePlaystylePaths();
    return { ok: true as const };
  } catch (error) {
    return {
      ok: false as const,
      error:
        error instanceof Error ? error.message : "Erro ao salvar cabeçalho.",
    };
  }
}
