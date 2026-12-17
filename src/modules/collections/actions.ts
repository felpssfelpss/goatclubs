"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import {
  collectionItems,
  collections,
  favorites,
  type CollectEntityType,
} from "@/db/schema";
import { getCurrentSession } from "@/lib/auth/guards";
import { slugify } from "@/lib/utils/slugify";
import {
  saveCollectionSchema,
  toggleCollectionItemSchema,
  toggleFavoriteSchema,
} from "./schema";

function revalidateCollectionPaths() {
  revalidatePath("/favoritos");
  revalidatePath("/colecoes");
  revalidatePath("/");
  revalidatePath("/publicacoes");
  revalidatePath("/builds");
  revalidatePath("/maestrias");
  revalidatePath("/playstyles");
}

export async function toggleFavoriteAction(input: {
  entityType: CollectEntityType;
  entityId: string;
}) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return {
        ok: false as const,
        error: "Faça login para salvar favoritos na sua conta.",
      };
    }

    const parsed = toggleFavoriteSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false as const, error: "Item inválido para favoritar." };
    }

    const existing = await db
      .select({ id: favorites.id })
      .from(favorites)
      .where(
        and(
          eq(favorites.profileId, session.profile.id),
          eq(favorites.entityType, parsed.data.entityType),
          eq(favorites.entityId, parsed.data.entityId),
        ),
      )
      .limit(1);

    if (existing.length > 0) {
      await db.delete(favorites).where(eq(favorites.id, existing[0].id));
      revalidateCollectionPaths();
      return { ok: true as const, favorited: false };
    }

    await db.insert(favorites).values({
      profileId: session.profile.id,
      entityType: parsed.data.entityType,
      entityId: parsed.data.entityId,
    });
    revalidateCollectionPaths();
    return { ok: true as const, favorited: true };
  } catch (error) {
    console.error("[toggleFavoriteAction]", error);
    return {
      ok: false as const,
      error: "Erro ao atualizar favorito.",
    };
  }
}

export async function saveCollectionAction(input: {
  id?: string;
  name: string;
  description?: string | null;
  visibility: "public" | "private";
}) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return {
        ok: false as const,
        error: "Faça login para gerenciar coleções.",
      };
    }

    const parsed = saveCollectionSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false as const,
        error: parsed.error.issues[0]?.message || "Dados da coleção inválidos.",
      };
    }

    const slug = `${slugify(parsed.data.name) || "colecao"}-${Date.now().toString(36).slice(-4)}`;

    if (parsed.data.id) {
      const [updated] = await db
        .update(collections)
        .set({
          name: parsed.data.name,
          description: parsed.data.description || null,
          visibility: parsed.data.visibility,
        })
        .where(
          and(
            eq(collections.id, parsed.data.id),
            eq(collections.profileId, session.profile.id),
          ),
        )
        .returning();

      if (!updated) {
        return { ok: false as const, error: "Coleção não encontrada." };
      }
      revalidateCollectionPaths();
      return { ok: true as const, collection: updated };
    }

    const [created] = await db
      .insert(collections)
      .values({
        profileId: session.profile.id,
        name: parsed.data.name,
        slug,
        description: parsed.data.description || null,
        visibility: parsed.data.visibility,
      })
      .returning();

    revalidateCollectionPaths();
    return { ok: true as const, collection: created };
  } catch (error) {
    console.error("[saveCollectionAction]", error);
    return { ok: false as const, error: "Erro ao salvar coleção." };
  }
}

export async function deleteCollectionAction(collectionId: string) {
  const session = await getCurrentSession();
  if (!session) {
    return { ok: false as const, error: "Não autenticado." };
  }

  await db
    .delete(collections)
    .where(
      and(
        eq(collections.id, collectionId),
        eq(collections.profileId, session.profile.id),
      ),
    );
  revalidateCollectionPaths();
  return { ok: true as const };
}

export async function toggleCollectionItemAction(input: {
  collectionId: string;
  entityType: CollectEntityType;
  entityId: string;
}) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return { ok: false as const, error: "Faça login para organizar coleções." };
    }

    const parsed = toggleCollectionItemSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false as const, error: "Item inválido." };
    }

    // Garante que a coleção pertence ao usuário autenticado
    const [col] = await db
      .select({ id: collections.id })
      .from(collections)
      .where(
        and(
          eq(collections.id, parsed.data.collectionId),
          eq(collections.profileId, session.profile.id),
        ),
      )
      .limit(1);

    if (!col) {
      return { ok: false as const, error: "Coleção não encontrada." };
    }

    const existing = await db
      .select({ id: collectionItems.id })
      .from(collectionItems)
      .where(
        and(
          eq(collectionItems.collectionId, col.id),
          eq(collectionItems.entityType, parsed.data.entityType),
          eq(collectionItems.entityId, parsed.data.entityId),
        ),
      )
      .limit(1);

    if (existing.length > 0) {
      await db
        .delete(collectionItems)
        .where(eq(collectionItems.id, existing[0].id));
      revalidateCollectionPaths();
      return { ok: true as const, added: false };
    }

    await db.insert(collectionItems).values({
      collectionId: col.id,
      entityType: parsed.data.entityType,
      entityId: parsed.data.entityId,
    });
    revalidateCollectionPaths();
    return { ok: true as const, added: true };
  } catch (error) {
    console.error("[toggleCollectionItemAction]", error);
    return { ok: false as const, error: "Erro ao atualizar coleção." };
  }
}
