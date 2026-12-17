"use server";

import { revalidatePath } from "next/cache";
import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { buildStatuses, categories, gameVersions, tags } from "@/db/schema";
import { requireAdmin } from "@/lib/auth/guards";
import { slugify } from "@/lib/utils/slugify";
import {
  buildStatusInputSchema,
  categoryInputSchema,
  gameVersionInputSchema,
  reorderIdsSchema,
  tagInputSchema,
} from "./schema";

function revalidateTaxonomyPaths() {
  revalidatePath("/admin/categorias");
  revalidatePath("/admin");
  revalidatePath("/");
  revalidatePath("/builds");
  revalidatePath("/buscar");
}

// =============================================================================
// CATEGORIAS
// =============================================================================

export async function saveCategoryAction(input: {
  id?: string;
  name: string;
  description?: string | null;
  color: string;
  icon?: string | null;
  isVisible: boolean;
}) {
  await requireAdmin();
  const parsed = categoryInputSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false as const,
      error: parsed.error.issues[0]?.message || "Categoria inválida.",
    };
  }

  const baseSlug = slugify(parsed.data.name) || "categoria";

  try {
    if (parsed.data.id) {
      const [updated] = await db
        .update(categories)
        .set({
          name: parsed.data.name,
          slug: baseSlug,
          description: parsed.data.description || null,
          color: parsed.data.color,
          icon: parsed.data.icon || null,
          isVisible: parsed.data.isVisible,
        })
        .where(eq(categories.id, parsed.data.id))
        .returning();

      revalidateTaxonomyPaths();
      return { ok: true as const, category: updated };
    }

    const [maxRow] = await db
      .select({ maxOrder: sql<number>`COALESCE(MAX(${categories.sortOrder}), 0)::int` })
      .from(categories);

    const [created] = await db
      .insert(categories)
      .values({
        name: parsed.data.name,
        slug: baseSlug,
        description: parsed.data.description || null,
        color: parsed.data.color,
        icon: parsed.data.icon || null,
        isVisible: parsed.data.isVisible,
        sortOrder: (maxRow?.maxOrder ?? 0) + 10,
      })
      .returning();

    revalidateTaxonomyPaths();
    return { ok: true as const, category: created };
  } catch (err) {
    return {
      ok: false as const,
      error:
        err instanceof Error && err.message.includes("unique")
          ? "Já existe uma categoria com este nome/slug."
          : "Erro ao salvar categoria.",
    };
  }
}

export async function reorderCategoriesAction(orderedIds: string[]) {
  await requireAdmin();
  const parsed = reorderIdsSchema.safeParse(orderedIds);
  if (!parsed.success) {
    return { ok: false as const, error: "Lista de ordenação inválida." };
  }

  await Promise.all(
    parsed.data.map((id, idx) =>
      db
        .update(categories)
        .set({ sortOrder: (idx + 1) * 10 })
        .where(eq(categories.id, id)),
    ),
  );

  revalidateTaxonomyPaths();
  return { ok: true as const };
}

export async function deleteCategoryAction(id: string) {
  await requireAdmin();
  await db.delete(categories).where(eq(categories.id, id));
  revalidateTaxonomyPaths();
  return { ok: true as const };
}

// =============================================================================
// TAGS
// =============================================================================

export async function saveTagAction(input: {
  id?: string;
  name: string;
  color: string;
  icon?: string | null;
}) {
  await requireAdmin();
  const parsed = tagInputSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false as const,
      error: parsed.error.issues[0]?.message || "Tag inválida.",
    };
  }

  const slug = slugify(parsed.data.name) || "tag";

  try {
    if (parsed.data.id) {
      const [updated] = await db
        .update(tags)
        .set({
          name: parsed.data.name,
          slug,
          color: parsed.data.color,
          icon: parsed.data.icon || null,
        })
        .where(eq(tags.id, parsed.data.id))
        .returning();

      revalidateTaxonomyPaths();
      return { ok: true as const, tag: updated };
    }

    const [created] = await db
      .insert(tags)
      .values({
        name: parsed.data.name,
        slug,
        color: parsed.data.color,
        icon: parsed.data.icon || null,
      })
      .returning();

    revalidateTaxonomyPaths();
    return { ok: true as const, tag: created };
  } catch (err) {
    return {
      ok: false as const,
      error:
        err instanceof Error && err.message.includes("unique")
          ? "Já existe uma tag com este nome."
          : "Erro ao salvar tag.",
    };
  }
}

export async function deleteTagAction(id: string) {
  await requireAdmin();
  await db.delete(tags).where(eq(tags.id, id));
  revalidateTaxonomyPaths();
  return { ok: true as const };
}

// =============================================================================
// VERSÕES / PATCHES DO JOGO
// =============================================================================

export async function saveGameVersionAction(input: {
  id?: string;
  name: string;
  code: string;
  releaseDate?: string | null;
  notes?: string | null;
  isCurrent: boolean;
}) {
  await requireAdmin();
  const parsed = gameVersionInputSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false as const,
      error: parsed.error.issues[0]?.message || "Versão do jogo inválida.",
    };
  }

  try {
    if (parsed.data.isCurrent) {
      await db.update(gameVersions).set({ isCurrent: false });
    }

    const releaseDate =
      parsed.data.releaseDate && parsed.data.releaseDate.length === 10
        ? parsed.data.releaseDate
        : null;

    if (parsed.data.id) {
      const [updated] = await db
        .update(gameVersions)
        .set({
          name: parsed.data.name,
          code: parsed.data.code,
          releaseDate,
          notes: parsed.data.notes || null,
          isCurrent: parsed.data.isCurrent,
        })
        .where(eq(gameVersions.id, parsed.data.id))
        .returning();

      revalidateTaxonomyPaths();
      return { ok: true as const, version: updated };
    }

    const [created] = await db
      .insert(gameVersions)
      .values({
        name: parsed.data.name,
        code: parsed.data.code,
        releaseDate,
        notes: parsed.data.notes || null,
        isCurrent: parsed.data.isCurrent,
      })
      .returning();

    revalidateTaxonomyPaths();
    return { ok: true as const, version: created };
  } catch (err) {
    return {
      ok: false as const,
      error:
        err instanceof Error && err.message.includes("unique")
          ? "Já existe um patch com este código."
          : "Erro ao salvar versão do jogo.",
    };
  }
}

export async function deleteGameVersionAction(id: string) {
  await requireAdmin();
  await db.delete(gameVersions).where(eq(gameVersions.id, id));
  revalidateTaxonomyPaths();
  return { ok: true as const };
}

// =============================================================================
// STATUS PERSONALIZADOS DE BUILD
// =============================================================================

export async function saveBuildStatusAction(input: {
  id?: string;
  name: string;
  color: string;
  isDefault: boolean;
}) {
  await requireAdmin();
  const parsed = buildStatusInputSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false as const,
      error: parsed.error.issues[0]?.message || "Status inválido.",
    };
  }

  const slug = slugify(parsed.data.name) || "status";

  try {
    if (parsed.data.isDefault) {
      await db.update(buildStatuses).set({ isDefault: false });
    }

    if (parsed.data.id) {
      const [updated] = await db
        .update(buildStatuses)
        .set({
          name: parsed.data.name,
          slug,
          color: parsed.data.color,
          isDefault: parsed.data.isDefault,
        })
        .where(eq(buildStatuses.id, parsed.data.id))
        .returning();

      revalidateTaxonomyPaths();
      return { ok: true as const, status: updated };
    }

    const [maxRow] = await db
      .select({
        maxOrder: sql<number>`COALESCE(MAX(${buildStatuses.sortOrder}), 0)::int`,
      })
      .from(buildStatuses);

    const [created] = await db
      .insert(buildStatuses)
      .values({
        name: parsed.data.name,
        slug,
        color: parsed.data.color,
        isDefault: parsed.data.isDefault,
        sortOrder: (maxRow?.maxOrder ?? 0) + 10,
      })
      .returning();

    revalidateTaxonomyPaths();
    return { ok: true as const, status: created };
  } catch (err) {
    return {
      ok: false as const,
      error:
        err instanceof Error && err.message.includes("unique")
          ? "Já existe um status com este nome."
          : "Erro ao salvar status de build.",
    };
  }
}

export async function reorderBuildStatusesAction(orderedIds: string[]) {
  await requireAdmin();
  const parsed = reorderIdsSchema.safeParse(orderedIds);
  if (!parsed.success) {
    return { ok: false as const, error: "Lista de ordenação inválida." };
  }

  await Promise.all(
    parsed.data.map((id, idx) =>
      db
        .update(buildStatuses)
        .set({ sortOrder: (idx + 1) * 10 })
        .where(eq(buildStatuses.id, id)),
    ),
  );

  revalidateTaxonomyPaths();
  return { ok: true as const };
}

export async function deleteBuildStatusAction(id: string) {
  await requireAdmin();
  await db.delete(buildStatuses).where(eq(buildStatuses.id, id));
  revalidateTaxonomyPaths();
  return { ok: true as const };
}
