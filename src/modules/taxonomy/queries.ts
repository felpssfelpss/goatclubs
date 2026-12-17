import { asc, desc, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  buildStatuses,
  categories,
  gameVersions,
  posts,
  postTags,
  tags,
} from "@/db/schema";

export async function getAdminTaxonomyData() {
  const [
    allCategories,
    allTags,
    allGameVersions,
    allBuildStatuses,
    catCounts,
    tagCounts,
  ] = await Promise.all([
    db
      .select()
      .from(categories)
      .orderBy(asc(categories.sortOrder), asc(categories.name)),
    db.select().from(tags).orderBy(asc(tags.name)),
    db
      .select()
      .from(gameVersions)
      .orderBy(desc(gameVersions.isCurrent), desc(gameVersions.createdAt)),
    db
      .select()
      .from(buildStatuses)
      .orderBy(asc(buildStatuses.sortOrder), asc(buildStatuses.name)),
    db
      .select({
        categoryId: posts.categoryId,
        count: sql<number>`count(*)::int`,
      })
      .from(posts)
      .groupBy(posts.categoryId),
    db
      .select({
        tagId: postTags.tagId,
        count: sql<number>`count(*)::int`,
      })
      .from(postTags)
      .groupBy(postTags.tagId),
  ]);

  const catCountMap = new Map<string, number>();
  for (const row of catCounts) {
    if (row.categoryId) catCountMap.set(row.categoryId, row.count);
  }

  const tagCountMap = new Map<string, number>();
  for (const row of tagCounts) {
    tagCountMap.set(row.tagId, row.count);
  }

  return {
    categories: allCategories.map((c) => ({
      ...c,
      postCount: catCountMap.get(c.id) ?? 0,
    })),
    tags: allTags.map((t) => ({
      ...t,
      postCount: tagCountMap.get(t.id) ?? 0,
    })),
    gameVersions: allGameVersions,
    buildStatuses: allBuildStatuses,
  };
}
