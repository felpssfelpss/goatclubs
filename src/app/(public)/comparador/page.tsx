import { and, asc, desc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import {
  buildAttributes,
  buildMasteries,
  buildPlaystyles,
  builds,
  buildStatuses,
  masteries,
  playstyles,
  posts,
} from "@/db/schema";
import { extractMediaRefsFromPost } from "@/modules/posts/service";
import type { ComparableBuildData } from "@/modules/builds/comparator";
import { BuildComparatorClient } from "@/components/builds/build-comparator-client";

export const dynamic = "force-dynamic";

export default async function ComparadorPage({
  searchParams,
}: {
  searchParams: Promise<{ builds?: string }>;
}) {
  const params = await searchParams;
  const initialSelectedSlugs = (params.builds || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const rows = await db
    .select({ build: builds, post: posts })
    .from(builds)
    .innerJoin(posts, eq(builds.postId, posts.id))
    .where(and(eq(posts.status, "published"), eq(posts.visibility, "public")))
    .orderBy(desc(posts.updatedAt))
    .limit(50);

  const buildIds = rows.map((r) => r.build.id);

  const [allAttrs, allMasteryLinks, allPlaystyleLinks, allStatuses] =
    buildIds.length > 0
      ? await Promise.all([
          db
            .select()
            .from(buildAttributes)
            .where(inArray(buildAttributes.buildId, buildIds))
            .orderBy(asc(buildAttributes.sortOrder)),
          db
            .select({
              buildId: buildMasteries.buildId,
              id: masteries.id,
              name: masteries.name,
              pointsCost: masteries.pointsCost,
            })
            .from(buildMasteries)
            .innerJoin(masteries, eq(buildMasteries.masteryId, masteries.id))
            .where(inArray(buildMasteries.buildId, buildIds)),
          db
            .select({
              buildId: buildPlaystyles.buildId,
              id: playstyles.id,
              name: playstyles.name,
              variant: playstyles.variant,
            })
            .from(buildPlaystyles)
            .innerJoin(playstyles, eq(buildPlaystyles.playstyleId, playstyles.id))
            .where(inArray(buildPlaystyles.buildId, buildIds)),
          db.select().from(buildStatuses),
        ])
      : [[], [], [], []];

  const statusMap = new Map(allStatuses.map((s) => [s.id, s]));

  const comparableBuilds: ComparableBuildData[] = rows.map(({ build, post }) => {
    const st = build.buildStatusId ? statusMap.get(build.buildStatusId) : null;
    const refs = extractMediaRefsFromPost({
      coverMediaId: post.coverMediaId,
      contentJson: post.contentJson,
    });
    const printMediaIds = [...new Set(refs.map((r) => r.mediaId))];

    return {
      buildId: build.id,
      postId: post.id,
      title: post.title,
      slug: post.slug,
      coverMediaId: post.coverMediaId,
      primaryPosition: build.primaryPosition,
      archetype: build.archetype,
      height: build.height,
      weight: build.weight,
      preferredFoot: build.preferredFoot,
      mode: build.mode,
      pointsInvested: build.pointsInvested,
      pointsRemaining: build.pointsRemaining,
      buildStatusName: st?.name ?? null,
      buildStatusColor: st?.color ?? null,
      strengths: build.strengths,
      weaknesses: build.weaknesses,
      updatedAt: post.updatedAt.toISOString(),
      attributes: allAttrs
        .filter((a) => a.buildId === build.id)
        .map((a) => ({
          categoryName: a.categoryName,
          attributeName: a.attributeName,
          value: a.value,
        })),
      playstyles: allPlaystyleLinks
        .filter((p) => p.buildId === build.id)
        .map((p) => ({ id: p.id, name: p.name, variant: p.variant })),
      masteries: allMasteryLinks
        .filter((m) => m.buildId === build.id)
        .map((m) => ({ id: m.id, name: m.name, pointsCost: m.pointsCost })),
      printMediaIds,
    };
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Comparador de Builds
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Compare duas ou mais builds lado a lado com destaque visual de diferenças. Atributos não preenchidos aparecem como &ldquo;Não informado&rdquo;.
        </p>
      </div>

      <BuildComparatorClient
        allBuilds={comparableBuilds}
        initialSelectedSlugs={initialSelectedSlugs}
      />
    </div>
  );
}
