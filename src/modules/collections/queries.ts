import { and, asc, desc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import {
  collectionItems,
  collections,
  favorites,
  masteries,
  playstyles,
  posts,
  type CollectEntityType,
} from "@/db/schema";

export interface ResolvedSavedEntity {
  entityType: CollectEntityType;
  entityId: string;
  title: string;
  subtitle: string | null;
  href: string;
  badge: string;
}

export async function resolveSavedEntities(
  refs: Array<{ entityType: CollectEntityType; entityId: string }>,
): Promise<Map<string, ResolvedSavedEntity>> {
  const map = new Map<string, ResolvedSavedEntity>();
  if (refs.length === 0) return map;

  const postIds = [
    ...new Set(
      refs
        .filter(
          (r) =>
            r.entityType === "post" ||
            r.entityType === "build" ||
            r.entityType === "tactic",
        )
        .map((r) => r.entityId),
    ),
  ];
  const masteryIds = [
    ...new Set(
      refs.filter((r) => r.entityType === "mastery").map((r) => r.entityId),
    ),
  ];
  const playstyleIds = [
    ...new Set(
      refs.filter((r) => r.entityType === "playstyle").map((r) => r.entityId),
    ),
  ];

  const [postRows, masteryRows, playstyleRows] = await Promise.all([
    postIds.length > 0
      ? db.select().from(posts).where(inArray(posts.id, postIds))
      : Promise.resolve([]),
    masteryIds.length > 0
      ? db.select().from(masteries).where(inArray(masteries.id, masteryIds))
      : Promise.resolve([]),
    playstyleIds.length > 0
      ? db.select().from(playstyles).where(inArray(playstyles.id, playstyleIds))
      : Promise.resolve([]),
  ]);

  for (const p of postRows) {
    const entityType: CollectEntityType =
      p.postType === "build"
        ? "build"
        : p.postType === "tactic"
          ? "tactic"
          : "post";
    const href =
      p.postType === "build"
        ? `/builds/${p.slug}`
        : p.postType === "tactic"
          ? `/taticas/${p.slug}`
          : `/publicacoes/${p.slug}`;
    const badge =
      p.postType === "build"
        ? "Build"
        : p.postType === "tactic"
          ? "Tática"
          : "Publicação";
    map.set(`${entityType}:${p.id}`, {
      entityType,
      entityId: p.id,
      title: p.title,
      subtitle: p.summary,
      href,
      badge,
    });
    // Também indexa como post genérico caso salvo com entityType = 'post'
    map.set(`post:${p.id}`, {
      entityType,
      entityId: p.id,
      title: p.title,
      subtitle: p.summary,
      href,
      badge,
    });
  }

  for (const m of masteryRows) {
    map.set(`mastery:${m.id}`, {
      entityType: "mastery",
      entityId: m.id,
      title: m.name,
      subtitle: `${m.pointsCost} pontos${m.category ? ` · ${m.category}` : ""}`,
      href: "/maestrias",
      badge: "Maestria",
    });
  }

  for (const ps of playstyleRows) {
    map.set(`playstyle:${ps.id}`, {
      entityType: "playstyle",
      entityId: ps.id,
      title: ps.name,
      subtitle: ps.variant === "plus" ? "PlayStyle+" : "PlayStyle Normal",
      href: "/playstyles",
      badge: ps.variant === "plus" ? "PlayStyle+" : "Playstyle",
    });
  }

  return map;
}

export async function isItemFavorited(input: {
  profileId: string;
  entityType: CollectEntityType;
  entityId: string;
}): Promise<boolean> {
  const rows = await db
    .select({ id: favorites.id })
    .from(favorites)
    .where(
      and(
        eq(favorites.profileId, input.profileId),
        eq(favorites.entityType, input.entityType),
        eq(favorites.entityId, input.entityId),
      ),
    )
    .limit(1);
  return rows.length > 0;
}

export async function getUserFavorites(profileId: string) {
  const rows = await db
    .select()
    .from(favorites)
    .where(eq(favorites.profileId, profileId))
    .orderBy(desc(favorites.createdAt));

  const resolvedMap = await resolveSavedEntities(
    rows.map((r) => ({ entityType: r.entityType, entityId: r.entityId })),
  );

  return rows
    .map((r) => {
      const entity = resolvedMap.get(`${r.entityType}:${r.entityId}`);
      if (!entity) return null;
      return {
        favoriteId: r.id,
        createdAt: r.createdAt,
        ...entity,
      };
    })
    .filter((v): v is NonNullable<typeof v> => Boolean(v));
}

export async function listCollectionsWithItems(options: {
  profileId: string | null;
  includePrivateForOwner: boolean;
}) {
  const whereClause =
    options.includePrivateForOwner && options.profileId
      ? eq(collections.profileId, options.profileId)
      : eq(collections.visibility, "public");

  const colRows = await db
    .select()
    .from(collections)
    .where(whereClause)
    .orderBy(asc(collections.sortOrder), desc(collections.updatedAt));

  if (colRows.length === 0) return [];

  const colIds = colRows.map((c) => c.id);
  const itemRows = await db
    .select()
    .from(collectionItems)
    .where(inArray(collectionItems.collectionId, colIds))
    .orderBy(asc(collectionItems.sortOrder), desc(collectionItems.addedAt));

  const resolvedMap = await resolveSavedEntities(
    itemRows.map((i) => ({ entityType: i.entityType, entityId: i.entityId })),
  );

  return colRows.map((col) => {
    const items = itemRows
      .filter((i) => i.collectionId === col.id)
      .map((i) => {
        const entity = resolvedMap.get(`${i.entityType}:${i.entityId}`);
        if (!entity) return null;
        return {
          itemId: i.id,
          addedAt: i.addedAt,
          ...entity,
        };
      })
      .filter((v): v is NonNullable<typeof v> => Boolean(v));

    return {
      ...col,
      items,
    };
  });
}

export async function getEntityCollectionState(input: {
  profileId: string;
  entityType: CollectEntityType;
  entityId: string;
}) {
  const [userCollections, memberships] = await Promise.all([
    db
      .select({
        id: collections.id,
        name: collections.name,
        visibility: collections.visibility,
      })
      .from(collections)
      .where(eq(collections.profileId, input.profileId))
      .orderBy(asc(collections.sortOrder), asc(collections.name)),
    db
      .select({ collectionId: collectionItems.collectionId })
      .from(collectionItems)
      .where(
        and(
          eq(collectionItems.entityType, input.entityType),
          eq(collectionItems.entityId, input.entityId),
        ),
      ),
  ]);

  const memberSet = new Set(memberships.map((m) => m.collectionId));
  return userCollections.map((c) => ({
    ...c,
    contains: memberSet.has(c.id),
  }));
}
