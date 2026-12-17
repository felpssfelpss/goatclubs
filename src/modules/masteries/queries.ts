import { asc, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import {
  builds,
  masteries,
  masteryCombinations,
  masteryDependencies,
  posts,
} from "@/db/schema";

export type MasteryWithDeps = typeof masteries.$inferSelect & {
  requiresIds: string[];
};

export async function listMasteriesWithDeps(options?: {
  includeInactive?: boolean;
}): Promise<MasteryWithDeps[]> {
  const [rows, deps] = await Promise.all([
    db
      .select()
      .from(masteries)
      .where(options?.includeInactive ? undefined : eq(masteries.isActive, true))
      .orderBy(asc(masteries.sortOrder), asc(masteries.name)),
    db.select().from(masteryDependencies),
  ]);

  const depMap = new Map<string, string[]>();
  for (const d of deps) {
    const list = depMap.get(d.masteryId) || [];
    list.push(d.requiresMasteryId);
    depMap.set(d.masteryId, list);
  }

  return rows.map((row) => ({
    ...row,
    requiresIds: depMap.get(row.id) || [],
  }));
}

export async function listMasteryCombinations(options?: {
  isAdmin?: boolean;
}) {
  const rows = await db
    .select({
      id: masteryCombinations.id,
      name: masteryCombinations.name,
      description: masteryCombinations.description,
      availablePoints: masteryCombinations.availablePoints,
      totalPointsUsed: masteryCombinations.totalPointsUsed,
      selectedMasteryIds: masteryCombinations.selectedMasteryIds,
      buildId: masteryCombinations.buildId,
      visibility: masteryCombinations.visibility,
      updatedAt: masteryCombinations.updatedAt,
      buildTitle: posts.title,
      buildSlug: posts.slug,
    })
    .from(masteryCombinations)
    .leftJoin(builds, eq(masteryCombinations.buildId, builds.id))
    .leftJoin(posts, eq(builds.postId, posts.id))
    .where(options?.isAdmin ? undefined : eq(masteryCombinations.visibility, "public"))
    .orderBy(desc(masteryCombinations.updatedAt))
    .limit(50);

  return rows;
}

export async function listBuildOptionsForCalculator() {
  return db
    .select({
      buildId: builds.id,
      title: posts.title,
      primaryPosition: builds.primaryPosition,
    })
    .from(builds)
    .innerJoin(posts, eq(builds.postId, posts.id))
    .orderBy(desc(posts.updatedAt))
    .limit(100);
}
