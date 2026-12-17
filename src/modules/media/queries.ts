import { and, asc, desc, eq, ilike, or, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  masteries,
  media,
  mediaFolders,
  playstyles,
  postMedia,
  posts,
  siteSettings,
} from "@/db/schema";

export interface MediaUsageItem {
  entityType: "post" | "mastery" | "playstyle" | "site_settings";
  entityId: string;
  title: string;
  usageLabel: string;
}

export async function getMediaUsage(mediaId: string): Promise<MediaUsageItem[]> {
  const usages: MediaUsageItem[] = [];

  const [linkedPosts, coverPosts, linkedMasteries, linkedPlaystyles, [settings]] =
    await Promise.all([
      db
        .select({
          postId: posts.id,
          title: posts.title,
          postType: posts.postType,
          usageType: postMedia.usageType,
        })
        .from(postMedia)
        .innerJoin(posts, eq(postMedia.postId, posts.id))
        .where(eq(postMedia.mediaId, mediaId)),
      db
        .select({
          id: posts.id,
          title: posts.title,
          postType: posts.postType,
        })
        .from(posts)
        .where(eq(posts.coverMediaId, mediaId)),
      db
        .select({
          id: masteries.id,
          name: masteries.name,
        })
        .from(masteries)
        .where(
          or(
            eq(masteries.iconMediaId, mediaId),
            eq(masteries.extraMediaId, mediaId),
            sql`${mediaId}::uuid = ANY(${masteries.galleryMediaIds})`,
          ),
        ),
      db
        .select({
          id: playstyles.id,
          name: playstyles.name,
        })
        .from(playstyles)
        .where(
          or(
            eq(playstyles.iconMediaId, mediaId),
            eq(playstyles.imageMediaId, mediaId),
            sql`${mediaId}::uuid = ANY(${playstyles.galleryMediaIds})`,
          ),
        ),
      db.select().from(siteSettings).where(eq(siteSettings.id, 1)).limit(1),
    ]);

  const seenPostKeys = new Set<string>();

  for (const row of linkedPosts) {
    const key = `${row.postId}:${row.usageType}`;
    seenPostKeys.add(key);
    usages.push({
      entityType: "post",
      entityId: row.postId,
      title: row.title,
      usageLabel: `${row.postType === "build" ? "Build" : "Publicação"} (${row.usageType})`,
    });
  }

  for (const row of coverPosts) {
    if (!seenPostKeys.has(`${row.id}:cover`)) {
      usages.push({
        entityType: "post",
        entityId: row.id,
        title: row.title,
        usageLabel: `${row.postType === "build" ? "Build" : "Publicação"} (capa)`,
      });
    }
  }

  for (const m of linkedMasteries) {
    usages.push({
      entityType: "mastery",
      entityId: m.id,
      title: m.name,
      usageLabel: "Maestria",
    });
  }

  for (const ps of linkedPlaystyles) {
    usages.push({
      entityType: "playstyle",
      entityId: ps.id,
      title: ps.name,
      usageLabel: "Playstyle",
    });
  }

  if (settings) {
    if (settings.logoMediaId === mediaId) {
      usages.push({
        entityType: "site_settings",
        entityId: "1",
        title: "Logo do site",
        usageLabel: "Configurações Gerais",
      });
    }
    if (settings.faviconMediaId === mediaId) {
      usages.push({
        entityType: "site_settings",
        entityId: "1",
        title: "Favicon do site",
        usageLabel: "Configurações Gerais",
      });
    }
    if (settings.heroMediaId === mediaId) {
      usages.push({
        entityType: "site_settings",
        entityId: "1",
        title: "Imagem de apresentação da Home",
        usageLabel: "Configurações Gerais",
      });
    }
  }

  return usages;
}

export async function listMediaLibrary(filters?: {
  q?: string;
  folderId?: string | null;
  visibility?: "public" | "private" | "all";
  unusedOnly?: boolean;
}) {
  const conditions = [];

  if (filters?.visibility && filters.visibility !== "all") {
    conditions.push(eq(media.visibility, filters.visibility));
  }

  if (filters?.folderId) {
    conditions.push(eq(media.folderId, filters.folderId));
  }

  if (filters?.q?.trim()) {
    const pattern = `%${filters.q.trim()}%`;
    conditions.push(
      or(
        ilike(media.displayName, pattern),
        ilike(media.originalFilename, pattern),
        ilike(media.title, pattern),
        ilike(media.caption, pattern),
        sql`EXISTS (SELECT 1 FROM unnest(${media.tags}) t WHERE t ILIKE ${pattern})`,
      ),
    );
  }

  const [items, folders, usageCounts] = await Promise.all([
    db
      .select()
      .from(media)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(media.createdAt))
      .limit(120),
    db
      .select()
      .from(mediaFolders)
      .orderBy(asc(mediaFolders.sortOrder), asc(mediaFolders.name)),
    db
      .select({
        mediaId: postMedia.mediaId,
        count: sql<number>`count(*)::int`,
      })
      .from(postMedia)
      .groupBy(postMedia.mediaId),
  ]);

  const usageMap = new Map<string, number>();
  for (const row of usageCounts) {
    usageMap.set(row.mediaId, row.count);
  }

  const enriched = items.map((item) => ({
    ...item,
    usageCount: usageMap.get(item.id) ?? 0,
  }));

  const finalItems = filters?.unusedOnly
    ? enriched.filter((item) => item.usageCount === 0)
    : enriched;

  return {
    items: finalItems,
    folders,
  };
}
