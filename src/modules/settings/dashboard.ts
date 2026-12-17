import { count, desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  builds,
  categories,
  masteries,
  media,
  playstyles,
  posts,
  tags,
} from "@/db/schema";

export async function getAdminDashboardMetrics() {
  const [
    [totalPosts],
    [publishedPosts],
    [draftPosts],
    [totalBuilds],
    [totalMasteries],
    [totalPlaystyles],
    [totalMedia],
    [totalCategories],
    [totalTags],
    [storageRow],
    recentUpdated,
  ] = await Promise.all([
    db.select({ value: count() }).from(posts),
    db.select({ value: count() }).from(posts).where(eq(posts.status, "published")),
    db.select({ value: count() }).from(posts).where(eq(posts.status, "draft")),
    db.select({ value: count() }).from(builds),
    db.select({ value: count() }).from(masteries),
    db.select({ value: count() }).from(playstyles),
    db.select({ value: count() }).from(media),
    db.select({ value: count() }).from(categories),
    db.select({ value: count() }).from(tags),
    db
      .select({
        totalBytes: sql<number>`COALESCE(SUM(${media.sizeBytes}), 0)::bigint`,
      })
      .from(media),
    db
      .select({
        id: posts.id,
        title: posts.title,
        slug: posts.slug,
        postType: posts.postType,
        status: posts.status,
        updatedAt: posts.updatedAt,
      })
      .from(posts)
      .orderBy(desc(posts.updatedAt))
      .limit(5),
  ]);

  return {
    totalPosts: totalPosts?.value ?? 0,
    publishedPosts: publishedPosts?.value ?? 0,
    draftPosts: draftPosts?.value ?? 0,
    totalBuilds: totalBuilds?.value ?? 0,
    totalMasteries: totalMasteries?.value ?? 0,
    totalPlaystyles: totalPlaystyles?.value ?? 0,
    totalMedia: totalMedia?.value ?? 0,
    totalCategories: totalCategories?.value ?? 0,
    totalTags: totalTags?.value ?? 0,
    storageBytes: Number(storageRow?.totalBytes ?? 0),
    recentUpdated,
  };
}
