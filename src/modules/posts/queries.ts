import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  categories,
  gameVersions,
  media,
  playstyles,
  posts,
  postTags,
  postVersions,
  profiles,
  tags,
} from "@/db/schema";
import { canViewContent } from "@/lib/auth/visibility";
import { extractFirstImageMediaId } from "./service";

export interface PostSummaryItem {
  id: string;
  postType:
    | "article"
    | "build"
    | "tactic"
    | "guide"
    | "update"
    | "setting_page"
    | "facility";
  title: string;
  slug: string;
  summary: string | null;
  status: "draft" | "published" | "archived";
  visibility: "public" | "private" | "unlisted";
  isPinned: boolean;
  isFeatured: boolean;
  coverMediaId: string | null;
  category: { id: string; name: string; slug: string; color: string | null } | null;
  authorName: string | null;
  gameVersion: { id: string; name: string; code: string } | null;
  tags: Array<{ id: string; name: string; slug: string; color: string | null }>;
  publishedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

async function hydratePosts(
  rows: Array<typeof posts.$inferSelect>,
): Promise<PostSummaryItem[]> {
  if (rows.length === 0) return [];

  const postIds = rows.map((r) => r.id);
  const categoryIds = [
    ...new Set(rows.map((r) => r.categoryId).filter((v): v is string => Boolean(v))),
  ];
  const authorIds = [
    ...new Set(rows.map((r) => r.authorId).filter((v): v is string => Boolean(v))),
  ];
  const versionIds = [
    ...new Set(
      rows.map((r) => r.gameVersionId).filter((v): v is string => Boolean(v)),
    ),
  ];

  const [catRows, authorRows, versionRows, tagLinks] = await Promise.all([
    categoryIds.length > 0
      ? db.select().from(categories).where(inArray(categories.id, categoryIds))
      : Promise.resolve([]),
    authorIds.length > 0
      ? db.select().from(profiles).where(inArray(profiles.id, authorIds))
      : Promise.resolve([]),
    versionIds.length > 0
      ? db.select().from(gameVersions).where(inArray(gameVersions.id, versionIds))
      : Promise.resolve([]),
    db
      .select({
        postId: postTags.postId,
        id: tags.id,
        name: tags.name,
        slug: tags.slug,
        color: tags.color,
      })
      .from(postTags)
      .innerJoin(tags, eq(postTags.tagId, tags.id))
      .where(inArray(postTags.postId, postIds)),
  ]);

  const catMap = new Map(catRows.map((c) => [c.id, c]));
  const authorMap = new Map(authorRows.map((a) => [a.id, a.displayName]));
  const versionMap = new Map(versionRows.map((v) => [v.id, v]));
  const tagsByPost = new Map<
    string,
    Array<{ id: string; name: string; slug: string; color: string | null }>
  >();

  for (const link of tagLinks) {
    const list = tagsByPost.get(link.postId) || [];
    list.push({
      id: link.id,
      name: link.name,
      slug: link.slug,
      color: link.color,
    });
    tagsByPost.set(link.postId, list);
  }

  return rows.map((row) => {
    const cat = row.categoryId ? catMap.get(row.categoryId) : null;
    const ver = row.gameVersionId ? versionMap.get(row.gameVersionId) : null;
    return {
      id: row.id,
      postType: row.postType,
      title: row.title,
      slug: row.slug,
      summary: row.summary,
      status: row.status,
      visibility: row.visibility,
      isPinned: row.isPinned,
      isFeatured: row.isFeatured,
      coverMediaId:
        row.coverMediaId || extractFirstImageMediaId(row.contentJson),
      category: cat
        ? { id: cat.id, name: cat.name, slug: cat.slug, color: cat.color }
        : null,
      authorName: row.authorId ? (authorMap.get(row.authorId) ?? null) : null,
      gameVersion: ver ? { id: ver.id, name: ver.name, code: ver.code } : null,
      tags: tagsByPost.get(row.id) || [],
      publishedAt: row.publishedAt,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  });
}

export async function listPublicPosts(options?: {
  categorySlug?: string;
  tagSlug?: string;
  postType?: "article" | "build" | "tactic" | "guide" | "update" | "setting_page";
  includeFacilities?: boolean;
  order?: "published" | "updated" | "created" | "title";
  limit?: number;
}): Promise<PostSummaryItem[]> {
  const limit = options?.limit ?? 30;
  const shouldIncludeFacilities =
    Boolean(options?.includeFacilities) &&
    !options?.postType &&
    !options?.tagSlug &&
    (!options?.categorySlug ||
      options.categorySlug === "playstyles" ||
      options.categorySlug === "instalacoes");

  const conditions = [
    eq(posts.status, "published"),
    eq(posts.visibility, "public"),
  ];

  if (options?.postType) {
    conditions.push(eq(posts.postType, options.postType));
  }

  let skipPosts = false;
  if (options?.categorySlug) {
    const [cat] = await db
      .select({ id: categories.id })
      .from(categories)
      .where(eq(categories.slug, options.categorySlug))
      .limit(1);
    if (!cat) {
      if (!shouldIncludeFacilities) return [];
      skipPosts = true;
    } else {
      conditions.push(eq(posts.categoryId, cat.id));
    }
  }

  if (!skipPosts && options?.tagSlug) {
    const [tagRow] = await db
      .select({ id: tags.id })
      .from(tags)
      .where(eq(tags.slug, options.tagSlug))
      .limit(1);
    if (!tagRow) return [];
    const linked = await db
      .select({ postId: postTags.postId })
      .from(postTags)
      .where(eq(postTags.tagId, tagRow.id));
    if (linked.length === 0) return [];
    conditions.push(inArray(posts.id, linked.map((l) => l.postId)));
  }

  const orderByCol =
    options?.order === "title"
      ? asc(posts.title)
      : options?.order === "updated"
        ? desc(posts.updatedAt)
        : options?.order === "created"
          ? desc(posts.createdAt)
          : sql`COALESCE(${posts.publishedAt}, ${posts.createdAt}) DESC`;

  const [postRows, facilityRows] = await Promise.all([
    skipPosts
      ? Promise.resolve([])
      : db
          .select()
          .from(posts)
          .where(and(...conditions))
          .orderBy(desc(posts.isPinned), orderByCol)
          .limit(limit),
    shouldIncludeFacilities
      ? db
          .select()
          .from(playstyles)
          .where(eq(playstyles.isActive, true))
          .orderBy(
            options?.order === "updated"
              ? desc(playstyles.updatedAt)
              : desc(playstyles.createdAt),
          )
          .limit(limit)
      : Promise.resolve([]),
  ]);

  const hydratedPosts = await hydratePosts(postRows);

  if (facilityRows.length === 0) {
    return hydratedPosts;
  }

  const facilityItems: PostSummaryItem[] = facilityRows.map((f) => ({
    id: `facility-${f.id}`,
    postType: "facility",
    title: f.name,
    slug: f.slug,
    summary: f.description || f.benefits || null,
    status: "published",
    visibility: "public",
    isPinned: false,
    isFeatured: false,
    coverMediaId:
      f.imageMediaId || f.galleryMediaIds?.[0] || f.iconMediaId || null,
    category: f.category
      ? {
          id: `fac-cat-${f.id}`,
          name: f.category,
          slug: "playstyles",
          color: "#A855F7",
        }
      : null,
    authorName: "Administrador",
    gameVersion: null,
    tags: [],
    publishedAt: f.createdAt,
    createdAt: f.createdAt,
    updatedAt: f.updatedAt,
  }));

  const merged = [...hydratedPosts, ...facilityItems];
  merged.sort((a, b) => {
    if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
    if (options?.order === "title") {
      return a.title.localeCompare(b.title, "pt-BR");
    }
    if (options?.order === "updated") {
      return b.updatedAt.getTime() - a.updatedAt.getTime();
    }
    if (options?.order === "created") {
      return b.createdAt.getTime() - a.createdAt.getTime();
    }
    const aPub = (a.publishedAt ?? a.createdAt).getTime();
    const bPub = (b.publishedAt ?? b.createdAt).getTime();
    return bPub - aPub;
  });

  return merged.slice(0, limit);
}

export async function listAdminPosts(options?: {
  postType?: "article" | "build" | "tactic" | "guide" | "update" | "setting_page";
}): Promise<PostSummaryItem[]> {
  const rows = await db
    .select()
    .from(posts)
    .where(options?.postType ? eq(posts.postType, options.postType) : undefined)
    .orderBy(desc(posts.isPinned), desc(posts.updatedAt))
    .limit(200);

  return hydratePosts(rows);
}

export async function getPostBySlug(options: {
  slug: string;
  isAdmin: boolean;
}) {
  const [post] = await db
    .select()
    .from(posts)
    .where(eq(posts.slug, options.slug))
    .limit(1);

  if (!post) return null;

  const allowed = canViewContent({
    status: post.status,
    visibility: post.visibility,
    isAdmin: options.isAdmin,
    isDirectLink: true,
  });

  if (!allowed) return null;

  const [hydrated] = await hydratePosts([post]);
  const cover = post.coverMediaId
    ? (
        await db
          .select()
          .from(media)
          .where(eq(media.id, post.coverMediaId))
          .limit(1)
      )[0] ?? null
    : null;

  return {
    ...hydrated,
    contentJson: post.contentJson,
    cover,
  };
}

export async function getAdminPostForEditor(id: string) {
  const [post] = await db.select().from(posts).where(eq(posts.id, id)).limit(1);
  if (!post) return null;

  const [linkedTags, versions, cover] = await Promise.all([
    db.select({ tagId: postTags.tagId }).from(postTags).where(eq(postTags.postId, id)),
    db
      .select()
      .from(postVersions)
      .where(eq(postVersions.postId, id))
      .orderBy(desc(postVersions.createdAt))
      .limit(20),
    post.coverMediaId
      ? db.select().from(media).where(eq(media.id, post.coverMediaId)).limit(1)
      : Promise.resolve([]),
  ]);

  return {
    post,
    tagIds: linkedTags.map((t) => t.tagId),
    versions,
    cover: cover[0] ?? null,
  };
}
