"use server";

import { revalidatePath } from "next/cache";
import { and, eq, ne } from "drizzle-orm";
import { db } from "@/db";
import { clubPlayers, clubs } from "@/db/schema";
import { requireAdmin } from "@/lib/auth/guards";
import { slugify } from "@/lib/utils/slugify";
import {
  reorderClubPlayersSchema,
  saveClubPlayerSchema,
  saveClubSchema,
  type SaveClubInput,
  type SaveClubPlayerInput,
} from "./schema";

async function generateUniqueClubSlug(
  base: string,
  excludeClubId?: string,
): Promise<string> {
  const clean = slugify(base) || "meu-clube";
  let candidate = clean;
  let suffix = 2;

  while (true) {
    const existing = await db
      .select({ id: clubs.id })
      .from(clubs)
      .where(
        excludeClubId
          ? and(eq(clubs.slug, candidate), ne(clubs.id, excludeClubId))
          : eq(clubs.slug, candidate),
      )
      .limit(1);

    if (existing.length === 0) return candidate;
    candidate = `${clean}-${suffix}`;
    suffix += 1;
  }
}

export async function saveClubAction(input: SaveClubInput) {
  try {
    const admin = await requireAdmin();
    const parsed = saveClubSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false as const,
        error: parsed.error.issues[0]?.message || "Dados do clube inválidos.",
      };
    }

    const data = parsed.data;
    const slug = await generateUniqueClubSlug(data.name, data.clubId);

    const strategiesJson = {
      linkedTacticIds: [...new Set(data.strategies.linkedTacticIds)],
      offensivePlan: data.strategies.offensivePlan || "",
      defensivePlan: data.strategies.defensivePlan || "",
      setPieces: data.strategies.setPieces || "",
      matchdayRules: data.strategies.matchdayRules || "",
    };

    if (data.clubId) {
      const [updated] = await db
        .update(clubs)
        .set({
          name: data.name,
          slug,
          crestMediaId: data.crestMediaId || null,
          description: data.description || null,
          notes: data.notes || null,
          visibility: data.visibility,
          strategiesJson,
        })
        .where(eq(clubs.id, data.clubId))
        .returning();

      if (!updated) {
        return { ok: false as const, error: "Clube não encontrado." };
      }

      revalidatePath("/meu-clube");
      return { ok: true as const, club: updated };
    }

    const [created] = await db
      .insert(clubs)
      .values({
        name: data.name,
        slug,
        crestMediaId: data.crestMediaId || null,
        description: data.description || null,
        notes: data.notes || null,
        visibility: data.visibility,
        strategiesJson,
        ownerId: admin.profile.id,
      })
      .returning();

    revalidatePath("/meu-clube");
    return { ok: true as const, club: created };
  } catch (error) {
    console.error("[saveClubAction]", error);
    return {
      ok: false as const,
      error:
        error instanceof Error ? error.message : "Erro ao salvar clube.",
    };
  }
}

export async function saveClubPlayerAction(input: SaveClubPlayerInput) {
  try {
    await requireAdmin();
    const parsed = saveClubPlayerSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false as const,
        error: parsed.error.issues[0]?.message || "Dados do jogador inválidos.",
      };
    }

    const data = parsed.data;

    if (data.playerId) {
      const [updated] = await db
        .update(clubPlayers)
        .set({
          playerName: data.playerName,
          primaryPosition: data.primaryPosition || null,
          secondaryPositions: data.secondaryPositions,
          roleNotes: data.roleNotes || null,
          assignedBuildId: data.assignedBuildId || null,
          tacticalInstructions: data.tacticalInstructions || null,
        })
        .where(
          and(
            eq(clubPlayers.id, data.playerId),
            eq(clubPlayers.clubId, data.clubId),
          ),
        )
        .returning();

      if (!updated) {
        return { ok: false as const, error: "Jogador não encontrado." };
      }

      revalidatePath("/meu-clube");
      return { ok: true as const, player: updated };
    }

    const existing = await db
      .select({ id: clubPlayers.id })
      .from(clubPlayers)
      .where(eq(clubPlayers.clubId, data.clubId));

    const [created] = await db
      .insert(clubPlayers)
      .values({
        clubId: data.clubId,
        playerName: data.playerName,
        primaryPosition: data.primaryPosition || null,
        secondaryPositions: data.secondaryPositions,
        roleNotes: data.roleNotes || null,
        assignedBuildId: data.assignedBuildId || null,
        tacticalInstructions: data.tacticalInstructions || null,
        sortOrder: existing.length * 10,
      })
      .returning();

    revalidatePath("/meu-clube");
    return { ok: true as const, player: created };
  } catch (error) {
    console.error("[saveClubPlayerAction]", error);
    return {
      ok: false as const,
      error:
        error instanceof Error ? error.message : "Erro ao salvar jogador.",
    };
  }
}

export async function deleteClubPlayerAction(playerId: string) {
  try {
    await requireAdmin();
    await db.delete(clubPlayers).where(eq(clubPlayers.id, playerId));
    revalidatePath("/meu-clube");
    return { ok: true as const };
  } catch (error) {
    return {
      ok: false as const,
      error:
        error instanceof Error ? error.message : "Erro ao remover jogador.",
    };
  }
}

export async function reorderClubPlayersAction(input: {
  clubId: string;
  orderedIds: string[];
}) {
  try {
    await requireAdmin();
    const parsed = reorderClubPlayersSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false as const, error: "Ordem inválida." };
    }

    await Promise.all(
      parsed.data.orderedIds.map((id, idx) =>
        db
          .update(clubPlayers)
          .set({ sortOrder: idx * 10 })
          .where(
            and(eq(clubPlayers.id, id), eq(clubPlayers.clubId, parsed.data.clubId)),
          ),
      ),
    );

    revalidatePath("/meu-clube");
    return { ok: true as const };
  } catch (error) {
    return {
      ok: false as const,
      error:
        error instanceof Error ? error.message : "Erro ao reordenar elenco.",
    };
  }
}
