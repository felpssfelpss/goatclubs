import { NextResponse } from "next/server";
import { asc } from "drizzle-orm";
import { db } from "@/db";
import {
  buildStatuses,
  categories,
  masteries,
  playstyles,
  tags,
} from "@/db/schema";
import { requireAdmin } from "@/lib/auth/guards";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json(
      { error: "Acesso negado: apenas administradores podem exportar dados." },
      { status: 403 },
    );
  }

  const [cats, tagRows, statusRows, masteryRows, playstyleRows] =
    await Promise.all([
      db.select().from(categories).orderBy(asc(categories.sortOrder)),
      db.select().from(tags).orderBy(asc(tags.name)),
      db.select().from(buildStatuses).orderBy(asc(buildStatuses.sortOrder)),
      db.select().from(masteries).orderBy(asc(masteries.sortOrder)),
      db.select().from(playstyles).orderBy(asc(playstyles.sortOrder)),
    ]);

  const payload = {
    exportedAt: new Date().toISOString(),
    categories: cats.map((c) => ({
      name: c.name,
      slug: c.slug,
      description: c.description,
      color: c.color,
      icon: c.icon,
    })),
    tags: tagRows.map((t) => ({
      name: t.name,
      slug: t.slug,
      color: t.color,
    })),
    buildStatuses: statusRows.map((s) => ({
      name: s.name,
      slug: s.slug,
      color: s.color,
    })),
    masteries: masteryRows.map((m) => ({
      name: m.name,
      slug: m.slug,
      description: m.description,
      pointsCost: m.pointsCost,
      category: m.category,
      stageLevel: m.stageLevel,
      requirements: m.requirements,
      benefits: m.benefits,
      relatedPositions: m.relatedPositions,
      relatedArchetypes: m.relatedArchetypes,
      notes: m.notes,
    })),
    playstyles: playstyleRows.map((p) => ({
      name: p.name,
      slug: p.slug,
      description: p.description,
      category: p.category,
      variant: p.variant,
      benefits: p.benefits,
      requirements: p.requirements,
      recommendedPositions: p.recommendedPositions,
      relatedArchetypes: p.relatedArchetypes,
      notes: p.notes,
    })),
  };

  return new NextResponse(JSON.stringify(payload, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="clubs-lab-backup-${new Date().toISOString().slice(0, 10)}.json"`,
    },
  });
}
