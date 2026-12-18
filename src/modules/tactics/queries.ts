import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  builds,
  formationPlayers,
  formations,
  posts,
  postTags,
  tactics,
} from "@/db/schema";
import { canViewContent } from "@/lib/auth/visibility";
import { extractFirstImageMediaId } from "@/modules/posts/service";
import type { PitchPlayer } from "./presets";

export interface TacticListItem {
  tacticId: string;
  postId: string;
  title: string;
  slug: string;
  summary: string | null;
  coverMediaId: string | null;
  status: "draft" | "published" | "archived";
  visibility: "public" | "private" | "unlisted";
  isStartingLineup: boolean;
  playStyle: string | null;
  formationCode: string | null;
  formationName: string | null;
  playerCount: number;
  updatedAt: Date;
}

export async function listTactics(options: {
  includeAllForAdmin?: boolean;
}): Promise<TacticListItem[]> {
  const conditions = [eq(posts.postType, "tactic")];
  if (!options.includeAllForAdmin) {
    conditions.push(eq(posts.status, "published"));
    conditions.push(eq(posts.visibility, "public"));
  }

  const rows = await db
    .select({
      tactic: tactics,
      post: posts,
      formation: formations,
    })
    .from(tactics)
    .innerJoin(posts, eq(tactics.postId, posts.id))
    .leftJoin(formations, eq(tactics.formationId, formations.id))
    .where(and(...conditions))
    .orderBy(
      desc(tactics.isStartingLineup),
      desc(posts.isPinned),
      sql`COALESCE(${posts.publishedAt}, ${posts.createdAt}) DESC`,
    )
    .limit(100);

  const formationIds = rows
    .map((r) => r.formation?.id)
    .filter((v): v is string => Boolean(v));

  const playerRows =
    formationIds.length > 0
      ? await db
          .select({ formationId: formationPlayers.formationId })
          .from(formationPlayers)
          .where(inArray(formationPlayers.formationId, formationIds))
      : [];

  const countMap = new Map<string, number>();
  for (const p of playerRows) {
    countMap.set(p.formationId, (countMap.get(p.formationId) ?? 0) + 1);
  }

  return rows.map(({ tactic, post, formation }) => ({
    tacticId: tactic.id,
    postId: post.id,
    title: post.title,
    slug: post.slug,
    summary: post.summary,
    coverMediaId:
      post.coverMediaId || extractFirstImageMediaId(post.contentJson),
    status: post.status,
    visibility: post.visibility,
    isStartingLineup: tactic.isStartingLineup,
    playStyle: tactic.playStyle,
    formationCode: formation?.code ?? null,
    formationName: formation?.name ?? null,
    playerCount: formation ? (countMap.get(formation.id) ?? 0) : 0,
    updatedAt: post.updatedAt,
  }));
}

export async function getTacticBySlug(options: {
  slug: string;
  isAdmin: boolean;
}) {
  const [row] = await db
    .select({
      tactic: tactics,
      post: posts,
      formation: formations,
    })
    .from(tactics)
    .innerJoin(posts, eq(tactics.postId, posts.id))
    .leftJoin(formations, eq(tactics.formationId, formations.id))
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

  const rawPlayers = row.formation
    ? await db
        .select()
        .from(formationPlayers)
        .where(eq(formationPlayers.formationId, row.formation.id))
        .orderBy(asc(formationPlayers.sortOrder))
    : [];

  const buildIds = [
    ...new Set(
      rawPlayers
        .map((p) => p.recommendedBuildId)
        .filter((v): v is string => Boolean(v)),
    ),
  ];

  const linkedBuilds =
    buildIds.length > 0
      ? await db
          .select({
            buildId: builds.id,
            title: posts.title,
            slug: posts.slug,
            primaryPosition: builds.primaryPosition,
          })
          .from(builds)
          .innerJoin(posts, eq(builds.postId, posts.id))
          .where(inArray(builds.id, buildIds))
      : [];

  const players: PitchPlayer[] = rawPlayers.map((p) => ({
    id: p.id,
    shirtNumber: p.shirtNumber ?? null,
    labelName: p.labelName || "",
    positionCode: p.positionCode,
    xPercent: Number(p.xPercent),
    yPercent: Number(p.yPercent),
    markerColor: p.markerColor,
    instructions: p.instructions || "",
    recommendedBuildId: p.recommendedBuildId,
  }));

  return {
    post: {
      ...row.post,
      coverMediaId:
        row.post.coverMediaId ||
        extractFirstImageMediaId(row.post.contentJson),
    },
    tactic: row.tactic,
    formation: row.formation,
    players,
    arrows: row.formation?.boardConfigJson?.arrows || [],
    linkedBuilds,
  };
}

export async function getStartingTactic(options?: {
  includeAllForAdmin?: boolean;
}) {
  const conditions = [
    eq(posts.postType, "tactic"),
    eq(tactics.isStartingLineup, true),
  ];
  if (!options?.includeAllForAdmin) {
    conditions.push(eq(posts.status, "published"));
    conditions.push(eq(posts.visibility, "public"));
  }

  const [row] = await db
    .select({
      slug: posts.slug,
    })
    .from(tactics)
    .innerJoin(posts, eq(tactics.postId, posts.id))
    .where(and(...conditions))
    .limit(1);

  if (!row) return null;

  return getTacticBySlug({
    slug: row.slug,
    isAdmin: Boolean(options?.includeAllForAdmin),
  });
}

export async function getAdminTacticForEditor(postId: string) {
  const [row] = await db
    .select({
      tactic: tactics,
      post: posts,
      formation: formations,
    })
    .from(tactics)
    .innerJoin(posts, eq(tactics.postId, posts.id))
    .leftJoin(formations, eq(tactics.formationId, formations.id))
    .where(eq(posts.id, postId))
    .limit(1);

  if (!row) return null;

  const [rawPlayers, linkedTags] = await Promise.all([
    row.formation
      ? db
          .select()
          .from(formationPlayers)
          .where(eq(formationPlayers.formationId, row.formation.id))
          .orderBy(asc(formationPlayers.sortOrder))
      : Promise.resolve([]),
    db
      .select({ tagId: postTags.tagId })
      .from(postTags)
      .where(eq(postTags.postId, row.post.id)),
  ]);

  const players: PitchPlayer[] = rawPlayers.map((p) => ({
    id: p.id,
    shirtNumber: p.shirtNumber ?? null,
    labelName: p.labelName || "",
    positionCode: p.positionCode,
    xPercent: Number(p.xPercent),
    yPercent: Number(p.yPercent),
    markerColor: p.markerColor,
    instructions: p.instructions || "",
    recommendedBuildId: p.recommendedBuildId,
  }));

  return {
    post: {
      ...row.post,
      coverMediaId:
        row.post.coverMediaId ||
        extractFirstImageMediaId(row.post.contentJson),
    },
    tactic: row.tactic,
    formation: row.formation,
    players,
    arrows: row.formation?.boardConfigJson?.arrows || [],
    tagIds: linkedTags.map((t) => t.tagId),
  };
}
