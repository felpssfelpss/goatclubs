"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { categories, masteries, playstyles, tags } from "@/db/schema";
import { requireAdmin } from "@/lib/auth/guards";
import { slugify } from "@/lib/utils/slugify";
import { validateImportJsonText } from "./schema";

export async function executeValidatedImportAction(input: {
  rawJson: string;
  authorized: boolean;
  overwriteExisting: boolean;
}) {
  try {
    await requireAdmin();

    if (!input.authorized) {
      return {
        ok: false as const,
        error:
          "Autorização explícita obrigatória: marque a caixa de confirmação após revisar os dados.",
      };
    }

    const validated = validateImportJsonText(input.rawJson);
    if (!validated.ok) {
      return { ok: false as const, error: validated.error };
    }

    const bundle = validated.data;
    const summary = {
      categories: 0,
      tags: 0,
      masteries: 0,
      playstyles: 0,
    };

    for (const cat of bundle.categories) {
      const slug = slugify(cat.slug || cat.name) || "categoria";
      const query = db.insert(categories).values({
        name: cat.name,
        slug,
        description: cat.description || null,
        color: cat.color || "#C4F82A",
        icon: cat.icon || null,
      });

      if (input.overwriteExisting) {
        await query.onConflictDoUpdate({
          target: categories.slug,
          set: {
            name: cat.name,
            description: cat.description || null,
            color: cat.color || "#C4F82A",
            icon: cat.icon || null,
          },
        });
      } else {
        await query.onConflictDoNothing({ target: categories.slug });
      }
      summary.categories += 1;
    }

    for (const tag of bundle.tags) {
      const slug = slugify(tag.slug || tag.name) || "tag";
      const query = db.insert(tags).values({
        name: tag.name,
        slug,
        color: tag.color || "#2A3038",
      });

      if (input.overwriteExisting) {
        await query.onConflictDoUpdate({
          target: tags.slug,
          set: {
            name: tag.name,
            color: tag.color || "#2A3038",
          },
        });
      } else {
        await query.onConflictDoNothing({ target: tags.slug });
      }
      summary.tags += 1;
    }

    for (const m of bundle.masteries) {
      const slug = slugify(m.slug || m.name) || "maestria";
      const query = db.insert(masteries).values({
        name: m.name,
        slug,
        description: m.description || null,
        pointsCost: m.pointsCost,
        category: m.category || null,
        stageLevel: m.stageLevel || null,
        requirements: m.requirements || null,
        benefits: m.benefits || null,
        relatedPositions: m.relatedPositions,
        relatedArchetypes: m.relatedArchetypes,
        notes: m.notes || null,
      });

      if (input.overwriteExisting) {
        await query.onConflictDoUpdate({
          target: masteries.slug,
          set: {
            name: m.name,
            description: m.description || null,
            pointsCost: m.pointsCost,
            category: m.category || null,
            stageLevel: m.stageLevel || null,
            requirements: m.requirements || null,
            benefits: m.benefits || null,
            relatedPositions: m.relatedPositions,
            relatedArchetypes: m.relatedArchetypes,
            notes: m.notes || null,
          },
        });
      } else {
        await query.onConflictDoNothing({ target: masteries.slug });
      }
      summary.masteries += 1;
    }

    for (const ps of bundle.playstyles) {
      const slug = slugify(ps.slug || `${ps.name}-${ps.variant}`) || "playstyle";
      const query = db.insert(playstyles).values({
        name: ps.name,
        slug,
        description: ps.description || null,
        category: ps.category || null,
        variant: ps.variant,
        benefits: ps.benefits || null,
        requirements: ps.requirements || null,
        recommendedPositions: ps.recommendedPositions,
        relatedArchetypes: ps.relatedArchetypes,
        notes: ps.notes || null,
      });

      if (input.overwriteExisting) {
        await query.onConflictDoUpdate({
          target: playstyles.slug,
          set: {
            name: ps.name,
            description: ps.description || null,
            category: ps.category || null,
            variant: ps.variant,
            benefits: ps.benefits || null,
            requirements: ps.requirements || null,
            recommendedPositions: ps.recommendedPositions,
            relatedArchetypes: ps.relatedArchetypes,
            notes: ps.notes || null,
          },
        });
      } else {
        await query.onConflictDoNothing({ target: playstyles.slug });
      }
      summary.playstyles += 1;
    }

    revalidatePath("/");
    revalidatePath("/maestrias");
    revalidatePath("/playstyles");
    revalidatePath("/admin");
    revalidatePath("/admin/categorias");
    revalidatePath("/admin/maestrias");
    revalidatePath("/admin/playstyles");

    return { ok: true as const, summary };
  } catch (error) {
    console.error("[executeValidatedImportAction]", error);
    return {
      ok: false as const,
      error:
        error instanceof Error
          ? error.message
          : "Erro ao executar importação.",
    };
  }
}
