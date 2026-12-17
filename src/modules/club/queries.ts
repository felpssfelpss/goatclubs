import { and, asc, desc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import {
  builds,
  clubPlayers,
  clubs,
  formations,
  media,
  posts,
  tactics,
} from "@/db/schema";
import { canAccessClub } from "./schema";

export interface ClubPlayerView {
  id: string;
  clubId: string;
  playerName: string;
  primaryPosition: string | null;
  secondaryPositions: string[];
  roleNotes: string | null;
  assignedBuildId: string | null;
  assignedBuildTitle: string | null;
  assignedBuildSlug: string | null;
  assignedBuildPosition: string | null;
  tacticalInstructions: string | null;
  sortOrder: number;
}

export interface ClubLinkedTacticView {
  tacticId: string;
  postId: string;
  title: string;
  slug: string;
  formationCode: string | null;
  playStyle: string | null;
  isStartingLineup: boolean;
}

export interface ClubBuildOption {
  buildId: string;
  title: string;
  slug: string;
  primaryPosition: string | null;
}

export async function getClubDashboardData(options: { isAdmin: boolean }) {
  const [clubRow] = await db
    .select()
    .from(clubs)
    .orderBy(asc(clubs.createdAt))
    .limit(1);

  // Carrega opções para o admin gerenciar vínculos (mesmo antes de criar o clube)
  const [availableBuilds, availableTacticsRaw] = options.isAdmin
    ? await Promise.all([
        db
          .select({
            buildId: builds.id,
            title: posts.title,
            slug: posts.slug,
            primaryPosition: builds.primaryPosition,
          })
          .from(builds)
          .innerJoin(posts, eq(builds.postId, posts.id))
          .orderBy(desc(posts.updatedAt))
          .limit(200),
        db
          .select({
            tacticId: tactics.id,
            postId: posts.id,
            title: posts.title,
            slug: posts.slug,
            formationCode: formations.code,
            playStyle: tactics.playStyle,
            isStartingLineup: tactics.isStartingLineup,
          })
          .from(tactics)
          .innerJoin(posts, eq(tactics.postId, posts.id))
          .leftJoin(formations, eq(tactics.formationId, formations.id))
          .orderBy(desc(tactics.isStartingLineup), desc(posts.updatedAt))
          .limit(100),
      ])
    : [[], []];

  if (!clubRow) {
    return {
      club: null,
      crestUrl: null,
      isHiddenPrivate: false,
      players: [] as ClubPlayerView[],
      linkedTactics: [] as ClubLinkedTacticView[],
      availableBuilds,
      availableTactics: availableTacticsRaw,
    };
  }

  if (!canAccessClub({ visibility: clubRow.visibility, isAdmin: options.isAdmin })) {
    return {
      club: null,
      crestUrl: null,
      isHiddenPrivate: true,
      players: [] as ClubPlayerView[],
      linkedTactics: [] as ClubLinkedTacticView[],
      availableBuilds: [] as ClubBuildOption[],
      availableTactics: [] as ClubLinkedTacticView[],
    };
  }

  const [crestRow, rawPlayers] = await Promise.all([
    clubRow.crestMediaId
      ? db
          .select({ id: media.id })
          .from(media)
          .where(eq(media.id, clubRow.crestMediaId))
          .limit(1)
      : Promise.resolve([]),
    db
      .select()
      .from(clubPlayers)
      .where(eq(clubPlayers.clubId, clubRow.id))
      .orderBy(asc(clubPlayers.sortOrder), asc(clubPlayers.createdAt)),
  ]);

  const crestUrl = crestRow[0] ? `/api/media/${crestRow[0].id}/file` : null;

  // Resolve builds atribuídas aos jogadores
  const buildIds = [
    ...new Set(
      rawPlayers
        .map((p) => p.assignedBuildId)
        .filter((v): v is string => Boolean(v)),
    ),
  ];

  const assignedBuilds =
    buildIds.length > 0
      ? await db
          .select({
            buildId: builds.id,
            title: posts.title,
            slug: posts.slug,
            primaryPosition: builds.primaryPosition,
            status: posts.status,
            visibility: posts.visibility,
          })
          .from(builds)
          .innerJoin(posts, eq(builds.postId, posts.id))
          .where(inArray(builds.id, buildIds))
      : [];

  const buildMap = new Map(
    assignedBuilds
      .filter(
        (b) =>
          options.isAdmin ||
          (b.status === "published" && b.visibility === "public"),
      )
      .map((b) => [b.buildId, b]),
  );

  const players: ClubPlayerView[] = rawPlayers.map((p) => {
    const linked = p.assignedBuildId ? buildMap.get(p.assignedBuildId) : undefined;
    return {
      id: p.id,
      clubId: p.clubId,
      playerName: p.playerName,
      primaryPosition: p.primaryPosition,
      secondaryPositions: p.secondaryPositions || [],
      roleNotes: p.roleNotes,
      assignedBuildId: p.assignedBuildId,
      assignedBuildTitle: linked?.title ?? null,
      assignedBuildSlug: linked?.slug ?? null,
      assignedBuildPosition: linked?.primaryPosition ?? null,
      tacticalInstructions: p.tacticalInstructions,
      sortOrder: p.sortOrder,
    };
  });

  // Resolve formações/táticas vinculadas ao clube
  const linkedTacticIds = clubRow.strategiesJson?.linkedTacticIds || [];
  let linkedTactics: ClubLinkedTacticView[] = [];
  if (linkedTacticIds.length > 0) {
    const tacticConditions = [inArray(tactics.id, linkedTacticIds)];
    if (!options.isAdmin) {
      tacticConditions.push(eq(posts.status, "published"));
      tacticConditions.push(eq(posts.visibility, "public"));
    }

    linkedTactics = await db
      .select({
        tacticId: tactics.id,
        postId: posts.id,
        title: posts.title,
        slug: posts.slug,
        formationCode: formations.code,
        playStyle: tactics.playStyle,
        isStartingLineup: tactics.isStartingLineup,
      })
      .from(tactics)
      .innerJoin(posts, eq(tactics.postId, posts.id))
      .leftJoin(formations, eq(tactics.formationId, formations.id))
      .where(and(...tacticConditions))
      .orderBy(desc(tactics.isStartingLineup), desc(posts.updatedAt));
  }

  return {
    club: clubRow,
    crestUrl,
    isHiddenPrivate: false,
    players,
    linkedTactics,
    availableBuilds,
    availableTactics: availableTacticsRaw,
  };
}
