"use server";

import { revalidatePath } from "next/cache";
import { and, eq, ne, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  buildMasteries,
  builds,
  masteries,
  masteryCombinations,
  masteryDependencies,
  siteSettings,
} from "@/db/schema";
import { requireAdmin } from "@/lib/auth/guards";
import { slugify } from "@/lib/utils/slugify";
import { reorderIdsSchema } from "@/modules/taxonomy/schema";
import {
  saveMasteriesHeaderSchema,
  saveMasteryCombinationSchema,
  saveMasterySchema,
  type SaveMasteriesHeaderInput,
  type SaveMasteryCombinationInput,
  type SaveMasteryInput,
} from "./schema";
import { calculateMasterySelection } from "./service";
import { listMasteriesWithDeps } from "./queries";

async function generateUniqueMasterySlug(
  name: string,
  excludeId?: string,
): Promise<string> {
  const clean = slugify(name) || "maestria";
  let candidate = clean;
  let suffix = 2;

  while (true) {
    const existing = await db
      .select({ id: masteries.id })
      .from(masteries)
      .where(
        excludeId
          ? and(eq(masteries.slug, candidate), ne(masteries.id, excludeId))
          : eq(masteries.slug, candidate),
      )
      .limit(1);

    if (existing.length === 0) return candidate;
    candidate = `${clean}-${suffix}`;
    suffix += 1;
  }
}

function revalidateMasteryPaths() {
  revalidatePath("/maestrias");
  revalidatePath("/admin/maestrias");
  revalidatePath("/admin");
  revalidatePath("/builds");
  revalidatePath("/buscar");
}

export async function saveMasteryAction(input: SaveMasteryInput) {
  await requireAdmin();
  const parsed = saveMasterySchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false as const,
      error: parsed.error.issues[0]?.message || "Dados de maestria inválidos.",
    };
  }

  const data = parsed.data;
  const slug = await generateUniqueMasterySlug(data.name, data.id);

  let saved: typeof masteries.$inferSelect;

  if (data.id) {
    const [updated] = await db
      .update(masteries)
      .set({
        name: data.name,
        slug,
        iconMediaId: data.iconMediaId || null,
        extraMediaId: data.extraMediaId || null,
        description: data.description || null,
        pointsCost: data.pointsCost,
        requirements: data.requirements || null,
        benefits: data.benefits || null,
        relatedArchetypes: data.relatedArchetypes,
        relatedPositions: data.relatedPositions,
        category: data.category || null,
        stageLevel: data.stageLevel || null,
        notes: data.notes || null,
        galleryMediaIds: data.galleryMediaIds,
        isActive: data.isActive,
      })
      .where(eq(masteries.id, data.id))
      .returning();

    if (!updated) {
      return { ok: false as const, error: "Maestria não encontrada." };
    }
    saved = updated;
  } else {
    const [maxRow] = await db
      .select({
        maxOrder: sql<number>`COALESCE(MAX(${masteries.sortOrder}), 0)::int`,
      })
      .from(masteries);

    const [created] = await db
      .insert(masteries)
      .values({
        name: data.name,
        slug,
        iconMediaId: data.iconMediaId || null,
        extraMediaId: data.extraMediaId || null,
        description: data.description || null,
        pointsCost: data.pointsCost,
        requirements: data.requirements || null,
        benefits: data.benefits || null,
        relatedArchetypes: data.relatedArchetypes,
        relatedPositions: data.relatedPositions,
        category: data.category || null,
        stageLevel: data.stageLevel || null,
        notes: data.notes || null,
        galleryMediaIds: data.galleryMediaIds,
        isActive: data.isActive,
        sortOrder: (maxRow?.maxOrder ?? 0) + 10,
      })
      .returning();

    saved = created;
  }

  // Sincroniza pré-requisitos / dependências (impedindo autodependência)
  await db
    .delete(masteryDependencies)
    .where(eq(masteryDependencies.masteryId, saved.id));

  const validDeps = [...new Set(data.dependencyIds)].filter(
    (depId) => depId !== saved.id,
  );
  if (validDeps.length > 0) {
    await db
      .insert(masteryDependencies)
      .values(
        validDeps.map((requiresMasteryId) => ({
          masteryId: saved.id,
          requiresMasteryId,
        })),
      )
      .onConflictDoNothing();
  }

  revalidateMasteryPaths();
  return { ok: true as const, mastery: { ...saved, requiresIds: validDeps } };
}

export async function duplicateMasteryAction(id: string) {
  await requireAdmin();

  const [original] = await db
    .select()
    .from(masteries)
    .where(eq(masteries.id, id))
    .limit(1);

  if (!original) {
    return { ok: false as const, error: "Maestria não encontrada." };
  }

  const copyName = `${original.name} (Cópia)`;
  const slug = await generateUniqueMasterySlug(copyName);

  const [duplicated] = await db
    .insert(masteries)
    .values({
      name: copyName,
      slug,
      iconMediaId: original.iconMediaId,
      extraMediaId: original.extraMediaId,
      description: original.description,
      pointsCost: original.pointsCost,
      requirements: original.requirements,
      benefits: original.benefits,
      relatedArchetypes: original.relatedArchetypes,
      relatedPositions: original.relatedPositions,
      category: original.category,
      stageLevel: original.stageLevel,
      notes: original.notes,
      galleryMediaIds: original.galleryMediaIds,
      sortOrder: original.sortOrder + 1,
      isActive: original.isActive,
    })
    .returning();

  const deps = await db
    .select()
    .from(masteryDependencies)
    .where(eq(masteryDependencies.masteryId, original.id));

  if (deps.length > 0) {
    await db.insert(masteryDependencies).values(
      deps.map((d) => ({
        masteryId: duplicated.id,
        requiresMasteryId: d.requiresMasteryId,
      })),
    );
  }

  revalidateMasteryPaths();
  return {
    ok: true as const,
    mastery: { ...duplicated, requiresIds: deps.map((d) => d.requiresMasteryId) },
  };
}

export async function reorderMasteriesAction(orderedIds: string[]) {
  await requireAdmin();
  const parsed = reorderIdsSchema.safeParse(orderedIds);
  if (!parsed.success) {
    return { ok: false as const, error: "Lista de ordenação inválida." };
  }

  await Promise.all(
    parsed.data.map((id, idx) =>
      db
        .update(masteries)
        .set({ sortOrder: (idx + 1) * 10 })
        .where(eq(masteries.id, id)),
    ),
  );

  revalidateMasteryPaths();
  return { ok: true as const };
}

export async function deleteMasteryAction(id: string) {
  await requireAdmin();
  await db.delete(masteries).where(eq(masteries.id, id));
  revalidateMasteryPaths();
  return { ok: true as const };
}

export async function saveMasteriesHeaderAction(input: SaveMasteriesHeaderInput) {
  await requireAdmin();
  const parsed = saveMasteriesHeaderSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false as const,
      error: parsed.error.issues[0]?.message || "Cabeçalho inválido.",
    };
  }

  await db
    .update(siteSettings)
    .set({
      masteriesPageHeaderJson: {
        title: parsed.data.title,
        subtitle: parsed.data.subtitle,
        heroMediaId: parsed.data.heroMediaId || null,
        contentJson: parsed.data.contentJson,
      },
    })
    .where(eq(siteSettings.id, 1));

  revalidateMasteryPaths();
  return { ok: true as const };
}

export async function saveMasteryCombinationAction(
  input: SaveMasteryCombinationInput,
) {
  const admin = await requireAdmin();
  const parsed = saveMasteryCombinationSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false as const,
      error: parsed.error.issues[0]?.message || "Combinação inválida.",
    };
  }

  const allMasteries = await listMasteriesWithDeps({ includeInactive: true });
  const calc = calculateMasterySelection({
    masteries: allMasteries,
    availablePoints: parsed.data.availablePoints,
    selectedIds: parsed.data.selectedMasteryIds,
  });

  let saved: typeof masteryCombinations.$inferSelect;

  if (parsed.data.id) {
    const [updated] = await db
      .update(masteryCombinations)
      .set({
        name: parsed.data.name,
        description: parsed.data.description || null,
        availablePoints: calc.availablePoints,
        totalPointsUsed: calc.usedPoints,
        selectedMasteryIds: parsed.data.selectedMasteryIds,
        buildId: parsed.data.buildId || null,
        visibility: parsed.data.visibility,
      })
      .where(eq(masteryCombinations.id, parsed.data.id))
      .returning();
    saved = updated;
  } else {
    const [created] = await db
      .insert(masteryCombinations)
      .values({
        name: parsed.data.name,
        description: parsed.data.description || null,
        availablePoints: calc.availablePoints,
        totalPointsUsed: calc.usedPoints,
        selectedMasteryIds: parsed.data.selectedMasteryIds,
        buildId: parsed.data.buildId || null,
        createdBy: admin.profile.id,
        visibility: parsed.data.visibility,
      })
      .returning();
    saved = created;
  }

  // Se associada a uma build, sincroniza maestrias e pontos da build
  if (parsed.data.buildId) {
    await db
      .delete(buildMasteries)
      .where(eq(buildMasteries.buildId, parsed.data.buildId));

    if (parsed.data.selectedMasteryIds.length > 0) {
      await db
        .insert(buildMasteries)
        .values(
          parsed.data.selectedMasteryIds.map((masteryId, idx) => ({
            buildId: parsed.data.buildId!,
            masteryId,
            sortOrder: idx,
          })),
        )
        .onConflictDoNothing();
    }

    await db
      .update(builds)
      .set({
        pointsInvested: calc.usedPoints,
        pointsRemaining: calc.remainingPoints,
      })
      .where(eq(builds.id, parsed.data.buildId));
  }

  revalidateMasteryPaths();
  return { ok: true as const, combination: saved };
}

export async function deleteMasteryCombinationAction(id: string) {
  await requireAdmin();
  await db.delete(masteryCombinations).where(eq(masteryCombinations.id, id));
  revalidateMasteryPaths();
  return { ok: true as const };
}
