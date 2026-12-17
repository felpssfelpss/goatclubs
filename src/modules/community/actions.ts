"use server";

import { revalidatePath } from "next/cache";
import { and, eq, ne } from "drizzle-orm";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { db } from "@/db";
import {
  accounts,
  postComments,
  postLikes,
  posts,
  profiles,
  sessions,
  users,
  verifications,
} from "@/db/schema";
import { getCurrentSession, requireAdmin } from "@/lib/auth/guards";
import {
  resolveAuthBaseUrl,
  resolveAuthSecret,
  resolveTrustedOrigins,
} from "@/lib/auth/config";
import { getSiteSettings } from "@/modules/settings/queries";
import {
  canDeleteComment,
  createCommentSchema,
  registerMemberSchema,
  updateProfileSchema,
  type CreateCommentInput,
  type RegisterMemberInput,
  type UpdateProfileInput,
} from "./schema";

function createRegistrationAuthInstance() {
  return betterAuth({
    database: drizzleAdapter(db, {
      provider: "pg",
      schema: {
        user: users,
        session: sessions,
        account: accounts,
        verification: verifications,
      },
    }),
    secret: resolveAuthSecret(),
    baseURL: resolveAuthBaseUrl(),
    trustedOrigins: resolveTrustedOrigins(),
    emailAndPassword: {
      enabled: true,
      disableSignUp: false,
    },
  });
}

export async function registerMemberAction(input: RegisterMemberInput) {
  try {
    const settings = await getSiteSettings();
    if (!settings.sectionVisibilityJson?.allowPublicRegistration) {
      return {
        ok: false as const,
        error: "O cadastro público de novos membros está desativado pelo administrador.",
      };
    }

    const parsed = registerMemberSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false as const,
        error: parsed.error.issues[0]?.message || "Dados de cadastro inválidos.",
      };
    }

    const data = parsed.data;

    const existingEmail = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, data.email))
      .limit(1);
    if (existingEmail.length > 0) {
      return {
        ok: false as const,
        error: "Já existe uma conta cadastrada com este e-mail.",
      };
    }

    if (data.username) {
      const existingUsername = await db
        .select({ id: profiles.id })
        .from(profiles)
        .where(eq(profiles.username, data.username))
        .limit(1);
      if (existingUsername.length > 0) {
        return {
          ok: false as const,
          error: "Este @usuário já está em uso. Escolha outro.",
        };
      }
    }

    const registrationAuth = createRegistrationAuthInstance();
    const created = await registrationAuth.api.signUpEmail({
      body: {
        email: data.email,
        password: data.password,
        name: data.displayName,
      },
    });

    if (!created?.user?.id) {
      return {
        ok: false as const,
        error: "Não foi possível criar a conta. Tente novamente.",
      };
    }

    // Sempre cria como "member" — nunca "admin"
    await db.insert(profiles).values({
      userId: created.user.id,
      displayName: data.displayName,
      username: data.username,
      role: "member",
    });

    revalidatePath("/admin/usuarios");
    return { ok: true as const };
  } catch (error) {
    console.error("[registerMemberAction]", error);
    return {
      ok: false as const,
      error:
        error instanceof Error ? error.message : "Erro ao criar conta.",
    };
  }
}

export async function updateMyProfileAction(input: UpdateProfileInput) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return {
        ok: false as const,
        error: "Faça login para editar seu perfil.",
      };
    }

    const parsed = updateProfileSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false as const,
        error: parsed.error.issues[0]?.message || "Dados de perfil inválidos.",
      };
    }

    const data = parsed.data;
    if (data.username) {
      const conflict = await db
        .select({ id: profiles.id })
        .from(profiles)
        .where(
          and(
            eq(profiles.username, data.username),
            ne(profiles.id, session.profile.id),
          ),
        )
        .limit(1);
      if (conflict.length > 0) {
        return {
          ok: false as const,
          error: "Este @usuário já está sendo utilizado por outra conta.",
        };
      }
    }

    await db
      .update(profiles)
      .set({
        displayName: data.displayName,
        username: data.username,
        bio: data.bio || null,
      })
      .where(eq(profiles.id, session.profile.id));

    await db
      .update(users)
      .set({ name: data.displayName })
      .where(eq(users.id, session.user.id));

    revalidatePath("/perfil");
    revalidatePath("/", "layout");
    return { ok: true as const };
  } catch (error) {
    return {
      ok: false as const,
      error:
        error instanceof Error ? error.message : "Erro ao atualizar perfil.",
    };
  }
}

export async function togglePostLikeAction(postId: string) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return {
        ok: false as const,
        error: "Faça login para curtir conteúdos.",
      };
    }

    const [post] = await db
      .select({ id: posts.id, slug: posts.slug, postType: posts.postType })
      .from(posts)
      .where(eq(posts.id, postId))
      .limit(1);

    if (!post) {
      return { ok: false as const, error: "Conteúdo não encontrado." };
    }

    const [existing] = await db
      .select({ id: postLikes.id })
      .from(postLikes)
      .where(
        and(
          eq(postLikes.postId, postId),
          eq(postLikes.profileId, session.profile.id),
        ),
      )
      .limit(1);

    let liked: boolean;
    if (existing) {
      await db.delete(postLikes).where(eq(postLikes.id, existing.id));
      liked = false;
    } else {
      await db.insert(postLikes).values({
        postId,
        profileId: session.profile.id,
      });
      liked = true;
    }

    revalidatePath(`/publicacoes/${post.slug}`);
    revalidatePath(`/builds/${post.slug}`);
    revalidatePath(`/taticas/${post.slug}`);
    return { ok: true as const, liked };
  } catch (error) {
    return {
      ok: false as const,
      error:
        error instanceof Error ? error.message : "Erro ao processar curtida.",
    };
  }
}

export async function createCommentAction(input: CreateCommentInput) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return {
        ok: false as const,
        error: "Faça login para comentar.",
      };
    }

    const settings = await getSiteSettings();
    if (settings.sectionVisibilityJson?.allowComments === false) {
      return {
        ok: false as const,
        error: "Os comentários estão desativados pelo administrador.",
      };
    }

    const parsed = createCommentSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false as const,
        error: parsed.error.issues[0]?.message || "Comentário inválido.",
      };
    }

    const [post] = await db
      .select({ id: posts.id, slug: posts.slug })
      .from(posts)
      .where(eq(posts.id, parsed.data.postId))
      .limit(1);

    if (!post) {
      return { ok: false as const, error: "Publicação não encontrada." };
    }

    const [created] = await db
      .insert(postComments)
      .values({
        postId: parsed.data.postId,
        profileId: session.profile.id,
        content: parsed.data.content,
      })
      .returning();

    revalidatePath(`/publicacoes/${post.slug}`);
    revalidatePath(`/builds/${post.slug}`);
    revalidatePath(`/taticas/${post.slug}`);

    return {
      ok: true as const,
      comment: {
        id: created.id,
        postId: created.postId,
        content: created.content,
        isHidden: created.isHidden,
        createdAt: created.createdAt.toISOString(),
        authorProfileId: session.profile.id,
        authorName: session.profile.displayName,
        authorUsername: session.profile.username,
        authorRole: session.profile.role,
      },
    };
  } catch (error) {
    return {
      ok: false as const,
      error:
        error instanceof Error ? error.message : "Erro ao publicar comentário.",
    };
  }
}

export async function deleteCommentAction(commentId: string) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return { ok: false as const, error: "Autenticação necessária." };
    }

    const [existing] = await db
      .select({
        id: postComments.id,
        profileId: postComments.profileId,
        slug: posts.slug,
      })
      .from(postComments)
      .innerJoin(posts, eq(postComments.postId, posts.id))
      .where(eq(postComments.id, commentId))
      .limit(1);

    if (!existing) {
      return { ok: false as const, error: "Comentário não encontrado." };
    }

    const allowed = canDeleteComment({
      authorProfileId: existing.profileId,
      actorProfileId: session.profile.id,
      actorRole: session.profile.role,
    });

    if (!allowed) {
      return {
        ok: false as const,
        error: "Você não tem permissão para excluir este comentário.",
      };
    }

    await db.delete(postComments).where(eq(postComments.id, commentId));

    revalidatePath(`/publicacoes/${existing.slug}`);
    revalidatePath(`/builds/${existing.slug}`);
    revalidatePath(`/taticas/${existing.slug}`);
    return { ok: true as const };
  } catch (error) {
    return {
      ok: false as const,
      error:
        error instanceof Error ? error.message : "Erro ao excluir comentário.",
    };
  }
}

export async function toggleHideCommentAction(
  commentId: string,
  isHidden: boolean,
) {
  try {
    await requireAdmin();
    const [existing] = await db
      .select({ id: postComments.id, slug: posts.slug })
      .from(postComments)
      .innerJoin(posts, eq(postComments.postId, posts.id))
      .where(eq(postComments.id, commentId))
      .limit(1);

    if (!existing) {
      return { ok: false as const, error: "Comentário não encontrado." };
    }

    await db
      .update(postComments)
      .set({ isHidden })
      .where(eq(postComments.id, commentId));

    revalidatePath(`/publicacoes/${existing.slug}`);
    revalidatePath(`/builds/${existing.slug}`);
    revalidatePath(`/taticas/${existing.slug}`);
    return { ok: true as const };
  } catch (error) {
    return {
      ok: false as const,
      error:
        error instanceof Error ? error.message : "Erro ao moderar comentário.",
    };
  }
}

export async function updateUserRoleAction(
  profileId: string,
  role: "admin" | "member",
) {
  try {
    const admin = await requireAdmin();
    if (admin.profile.id === profileId && role !== "admin") {
      return {
        ok: false as const,
        error: "Você não pode remover a própria permissão de administrador.",
      };
    }

    await db
      .update(profiles)
      .set({ role })
      .where(eq(profiles.id, profileId));

    revalidatePath("/admin/usuarios");
    return { ok: true as const };
  } catch (error) {
    return {
      ok: false as const,
      error:
        error instanceof Error ? error.message : "Erro ao atualizar permissão.",
    };
  }
}
