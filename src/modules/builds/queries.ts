import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  buildAttributes,
  buildMasteries,
  buildPlaystyles,
  builds,
  buildStatuses,
  gameVersions,
  masteries,
  playstyles,
  posts,
  postTags,
  postVersions,
  profiles,
  tags,
} from "@/db/schema";
import { canViewContent } from "@/lib/auth/visibility";
import { extractFirstImageMediaId } from "@/modules/posts/service";

export interface BuildListItem {
  buildId: string;
  postId: string;
  title: string;
  slug: string;
  summary: string | null;
  status: "draft" | "published" | "archived";
  visibility: "public" | "private" | "unlisted";
  coverMediaId: string | null;
  primaryPosition: string | null;
  secondaryPositions: string[];
  archetype: string | null;
  height: string | null;
  weight: string | null;
  preferredFoot: string | null;
  mode: string | null;
  pointsInvested: number | null;
  pointsRemaining: number | null;
  buildStatus: { id: string; name: string; slug: string; color: string } | null;
  gameVersion: { id: string; name: string; code: string } | null;
  authorName: string | null;
  tags: Array<{ id: string; name: string; slug: string }>;
  createdAt: Date;
  updatedAt: Date;
}

async function hydrateBuildRows(
  rows: Array<{
    build: typeof builds.$inferSelect;
    post: typeof posts.$inferSelect;
  }>,
): Promise<BuildListItem[]> {
  if (rows.length === 0) return [];

  const postIds = rows.map((r) => r.post.id);
  const statusIds = [
    ...new Set(
      rows
        .map((r) => r.build.buildStatusId)
        .filter((v): v is string => Boolean(v)),
    ),
  ];
  const versionIds = [
    ...new Set(
      rows
        .map((r) => r.post.gameVersionId)
        .filter((v): v is string => Boolean(v)),
    ),
  ];
  const authorIds = [
    ...new Set(
      rows.map((r) => r.post.authorId).filter((v): v is string => Boolean(v)),
    ),
  ];

  const [statusRows, versionRows, authorRows, tagLinks] = await Promise.all([
    statusIds.length > 0
      ? db.select().from(buildStatuses).where(inArray(buildStatuses.id, statusIds))
      : Promise.resolve([]),
    versionIds.length > 0
      ? db.select().from(gameVersions).where(inArray(gameVersions.id, versionIds))
      : Promise.resolve([]),
    authorIds.length > 0
      ? db.select().from(profiles).where(inArray(profiles.id, authorIds))
      : Promise.resolve([]),
    db
      .select({
        postId: postTags.postId,
        id: tags.id,
        name: tags.name,
        slug: tags.slug,
      })
      .from(postTags)
      .innerJoin(tags, eq(postTags.tagId, tags.id))
      .where(inArray(postTags.postId, postIds)),
  ]);

  const statusMap = new Map(statusRows.map((s) => [s.id, s]));
  const versionMap = new Map(versionRows.map((v) => [v.id, v]));
  const authorMap = new Map(authorRows.map((a) => [a.id, a.displayName]));
  const tagsMap = new Map<
    string,
    Array<{ id: string; name: string; slug: string }>
  >();

  for (const link of tagLinks) {
    const list = tagsMap.get(link.postId) || [];
    list.push({ id: link.id, name: link.name, slug: link.slug });
    tagsMap.set(link.postId, list);
  }

  return rows.map(({ build, post }) => {
    const st = build.buildStatusId ? statusMap.get(build.buildStatusId) : null;
    const ver = post.gameVersionId ? versionMap.get(post.gameVersionId) : null;

    return {
      buildId: build.id,
      postId: post.id,
      title: post.title,
      slug: post.slug,
      summary: post.summary,
      status: post.status,
      visibility: post.visibility,
      coverMediaId:
        post.coverMediaId || extractFirstImageMediaId(post.contentJson),
      primaryPosition: build.primaryPosition,
      secondaryPositions: build.secondaryPositions,
      archetype: build.archetype,
      height: build.height,
      weight: build.weight,
      preferredFoot: build.preferredFoot,
      mode: build.mode,
      pointsInvested: build.pointsInvested,
      pointsRemaining: build.pointsRemaining,
      buildStatus: st
        ? { id: st.id, name: st.name, slug: st.slug, color: st.color }
        : null,
      gameVersion: ver ? { id: ver.id, name: ver.name, code: ver.code } : null,
      authorName: post.authorId ? (authorMap.get(post.authorId) ?? null) : null,
      tags: tagsMap.get(post.id) || [],
      createdAt: post.createdAt,
      updatedAt: post.updatedAt,
    };
  });
}

export async function listPublicBuilds(filters?: {
  position?: string;
  archetype?: string;
  mode?: string;
  statusSlug?: string;
  order?: "published" | "updated" | "created" | "title";
}): Promise<BuildListItem[]> {
  const conditions = [
    eq(posts.postType, "build"),
    eq(posts.status, "published"),
    eq(posts.visibility, "public"),
  ];

  if (filters?.position) {
    conditions.push(eq(builds.primaryPosition, filters.position));
  }
  if (filters?.archetype) {
    conditions.push(eq(builds.archetype, filters.archetype));
  }
  if (filters?.mode) {
    conditions.push(eq(builds.mode, filters.mode));
  }
  if (filters?.statusSlug) {
    const [st] = await db
      .select({ id: buildStatuses.id })
      .from(buildStatuses)
      .where(eq(buildStatuses.slug, filters.statusSlug))
      .limit(1);
    if (!st) return [];
    conditions.push(eq(builds.buildStatusId, st.id));
  }

  const orderCol =
    filters?.order === "title"
      ? asc(posts.title)
      : filters?.order === "updated"
        ? desc(posts.updatedAt)
        : filters?.order === "created"
          ? desc(posts.createdAt)
          : sql`COALESCE(${posts.publishedAt}, ${posts.createdAt}) DESC`;

  const rows = await db
    .select({ build: builds, post: posts })
    .from(builds)
    .innerJoin(posts, eq(builds.postId, posts.id))
    .where(and(...conditions))
    .orderBy(desc(posts.isPinned), orderCol)
    .limit(60);

  return hydrateBuildRows(rows);
}

export async function listAdminBuilds(): Promise<BuildListItem[]> {
  const rows = await db
    .select({ build: builds, post: posts })
    .from(builds)
    .innerJoin(posts, eq(builds.postId, posts.id))
    .orderBy(desc(posts.updatedAt))
    .limit(200);

  return hydrateBuildRows(rows);
}

export async function getBuildBySlug(options: {
  slug: string;
  isAdmin: boolean;
}) {
  const [row] = await db
    .select({ build: builds, post: posts })
    .from(builds)
    .innerJoin(posts, eq(builds.postId, posts.id))
    .where(eq(posts.slug, options.slug))
    .limit(1);

  if (!row) return null;

  const allowed = canViewContent({
    status: row.post.status,
    visibility: row.post.visibility,
    isAdmin: options.isAdmin,
    isDirectLink: true,
  });
  if (!allowed) return null;

  const [hydrated] = await hydrateBuildRows([row]);

  const [attrs, linkedMasteries, linkedPlaystyles] = await Promise.all([
    db
      .select()
      .from(buildAttributes)
      .where(eq(buildAttributes.buildId, row.build.id))
      .orderBy(asc(buildAttributes.sortOrder)),
    db
      .select({
        id: masteries.id,
        name: masteries.name,
        pointsCost: masteries.pointsCost,
        category: masteries.category,
        description: masteries.description,
      })
      .from(buildMasteries)
      .innerJoin(masteries, eq(buildMasteries.masteryId, masteries.id))
      .where(eq(buildMasteries.buildId, row.build.id))
      .orderBy(asc(buildMasteries.sortOrder)),
    db
      .select({
        id: playstyles.id,
        name: playstyles.name,
        variant: playstyles.variant,
        category: playstyles.category,
        description: playstyles.description,
      })
      .from(buildPlaystyles)
      .innerJoin(playstyles, eq(buildPlaystyles.playstyleId, playstyles.id))
      .where(eq(buildPlaystyles.buildId, row.build.id))
      .orderBy(asc(buildPlaystyles.sortOrder)),
  ]);

  return {
    ...hydrated,
    level: row.build.level,
    playstyleSummary: row.build.playstyleSummary,
    requirements: row.build.requirements,
    strengths: row.build.strengths,
    weaknesses: row.build.weaknesses,
    positioningInstructions: row.build.positioningInstructions,
    gameplayRecommendations: row.build.gameplayRecommendations,
    contentJson: row.post.contentJson,
    attributes: attrs,
    masteries: linkedMasteries,
    playstyles: linkedPlaystyles,
  };
}

export async function getAdminBuildForEditor(postId: string) {
  const [row] = await db
    .select({ build: builds, post: posts })
    .from(builds)
    .innerJoin(posts, eq(builds.postId, posts.id))
    .where(eq(posts.id, postId))
    .limit(1);

  if (!row) return null;

  const [attrs, linkedMasteries, linkedPlaystyles, linkedTags, versions] =
    await Promise.all([
      db
        .select()
        .from(buildAttributes)
        .where(eq(buildAttributes.buildId, row.build.id))
        .orderBy(asc(buildAttributes.sortOrder)),
      db
        .select({ masteryId: buildMasteries.masteryId })
        .from(buildMasteries)
        .where(eq(buildMasteries.buildId, row.build.id))
        .orderBy(asc(buildMasteries.sortOrder)),
      db
        .select({ playstyleId: buildPlaystyles.playstyleId })
        .from(buildPlaystyles)
        .where(eq(buildPlaystyles.buildId, row.build.id))
        .orderBy(asc(buildPlaystyles.sortOrder)),
      db
        .select({ tagId: postTags.tagId })
        .from(postTags)
        .where(eq(postTags.postId, row.post.id)),
      db
        .select()
        .from(postVersions)
        .where(eq(postVersions.postId, row.post.id))
        .orderBy(desc(postVersions.createdAt))
        .limit(15),
    ]);

  return {
    post: row.post,
    build: row.build,
    attributes: attrs,
    masteryIds: linkedMasteries.map((m) => m.masteryId),
    playstyleIds: linkedPlaystyles.map((p) => p.playstyleId),
    tagIds: linkedTags.map((t) => t.tagId),
    versions,
  };
}
