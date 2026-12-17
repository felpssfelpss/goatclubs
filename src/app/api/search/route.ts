import { NextRequest, NextResponse } from "next/server";
import { and, desc, eq, ilike, or } from "drizzle-orm";
import { db } from "@/db";
import {
  categories,
  formations,
  masteries,
  playstyles,
  posts,
  tags,
} from "@/db/schema";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") || "").trim();

  if (!q) {
    return NextResponse.json({
      posts: [],
      masteries: [],
      playstyles: [],
      formations: [],
      categories: [],
      tags: [],
    });
  }

  const pattern = `%${q}%`;

  const [
    foundPosts,
    foundMasteries,
    foundPlaystyles,
    foundFormations,
    foundCategories,
    foundTags,
  ] = await Promise.all([
    db
      .select({
        id: posts.id,
        title: posts.title,
        slug: posts.slug,
        summary: posts.summary,
        postType: posts.postType,
      })
      .from(posts)
      .where(
        and(
          eq(posts.status, "published"),
          eq(posts.visibility, "public"),
          or(
            ilike(posts.title, pattern),
            ilike(posts.summary, pattern),
            ilike(posts.contentText, pattern),
          ),
        ),
      )
      .orderBy(desc(posts.updatedAt))
      .limit(8),
    db
      .select({
        id: masteries.id,
        name: masteries.name,
        slug: masteries.slug,
        pointsCost: masteries.pointsCost,
        category: masteries.category,
      })
      .from(masteries)
      .where(
        and(
          eq(masteries.isActive, true),
          or(
            ilike(masteries.name, pattern),
            ilike(masteries.description, pattern),
          ),
        ),
      )
      .limit(6),
    db
      .select({
        id: playstyles.id,
        name: playstyles.name,
        slug: playstyles.slug,
        variant: playstyles.variant,
        category: playstyles.category,
      })
      .from(playstyles)
      .where(
        and(
          eq(playstyles.isActive, true),
          or(
            ilike(playstyles.name, pattern),
            ilike(playstyles.description, pattern),
          ),
        ),
      )
      .limit(6),
    db
      .select({
        id: formations.id,
        name: formations.name,
        code: formations.code,
      })
      .from(formations)
      .where(
        or(
          ilike(formations.name, pattern),
          ilike(formations.code, pattern),
        ),
      )
      .limit(5),
    db
      .select({
        id: categories.id,
        name: categories.name,
        slug: categories.slug,
        color: categories.color,
      })
      .from(categories)
      .where(
        and(eq(categories.isVisible, true), ilike(categories.name, pattern)),
      )
      .limit(5),
    db
      .select({
        id: tags.id,
        name: tags.name,
        slug: tags.slug,
      })
      .from(tags)
      .where(ilike(tags.name, pattern))
      .limit(8),
  ]);

  return NextResponse.json({
    posts: foundPosts,
    masteries: foundMasteries,
    playstyles: foundPlaystyles,
    formations: foundFormations,
    categories: foundCategories,
    tags: foundTags,
  });
}
