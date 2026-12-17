import { describe, expect, it } from "vitest";
import {
  canDeleteComment,
  createCommentSchema,
  registerMemberSchema,
  updateProfileSchema,
} from "./schema";

describe("community schemas & permissions", () => {
  it("valida cadastro de membro com normalização de e-mail e username", () => {
    const parsed = registerMemberSchema.parse({
      displayName: "Felps Clubs",
      username: "Felps_10",
      email: "FELPS@Example.com",
      password: "Password123!",
    });

    expect(parsed.displayName).toBe("Felps Clubs");
    expect(parsed.username).toBe("felps_10");
    expect(parsed.email).toBe("felps@example.com");
  });

  it("rejeita username inválido ou senha menor que 8 caracteres", () => {
    const badUsername = registerMemberSchema.safeParse({
      displayName: "Teste",
      username: "a b!",
      email: "teste@example.com",
      password: "Password123!",
    });
    expect(badUsername.success).toBe(false);

    const shortPass = registerMemberSchema.safeParse({
      displayName: "Teste",
      email: "teste@example.com",
      password: "123",
    });
    expect(shortPass.success).toBe(false);
  });

  it("valida comentários e perfil com limites seguros", () => {
    const comment = createCommentSchema.parse({
      postId: "11111111-1111-4111-8111-111111111111",
      content: "Excelente build para 11v11!",
    });
    expect(comment.content).toBe("Excelente build para 11v11!");

    const profile = updateProfileSchema.parse({
      displayName: "Capitão",
      username: "",
      bio: "Atacante no modo Clubs",
    });
    expect(profile.username).toBeNull();
  });

  it("permite exclusão de comentário apenas pelo autor ou administrador", () => {
    expect(
      canDeleteComment({
        authorProfileId: "p1",
        actorProfileId: "p1",
        actorRole: "member",
      }),
    ).toBe(true);
    expect(
      canDeleteComment({
        authorProfileId: "p1",
        actorProfileId: "p2",
        actorRole: "member",
      }),
    ).toBe(false);
    expect(
      canDeleteComment({
        authorProfileId: "p1",
        actorProfileId: "admin-1",
        actorRole: "admin",
      }),
    ).toBe(true);
  });
});
