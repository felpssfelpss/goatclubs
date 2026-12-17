import { z } from "zod";

const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(
    /^[a-z0-9_-]{3,30}$/,
    "O @usuário deve ter de 3 a 30 caracteres (letras minúsculas, números, _ ou -).",
  );

export const registerMemberSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(2, "Informe seu nome de exibição (mínimo 2 caracteres).")
    .max(60, "O nome pode ter no máximo 60 caracteres."),
  username: z
    .string()
    .trim()
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v.toLowerCase() : null))
    .pipe(usernameSchema.nullable()),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Informe um e-mail válido."),
  password: z
    .string()
    .min(8, "A senha deve ter pelo menos 8 caracteres.")
    .max(128),
});

export const updateProfileSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(2, "Informe seu nome de exibição (mínimo 2 caracteres).")
    .max(60),
  username: z
    .string()
    .trim()
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v.toLowerCase() : null))
    .pipe(usernameSchema.nullable()),
  bio: z
    .string()
    .trim()
    .max(500, "A bio pode ter no máximo 500 caracteres.")
    .optional()
    .nullable(),
});

export const createCommentSchema = z.object({
  postId: z.string().uuid("Publicação inválida."),
  content: z
    .string()
    .trim()
    .min(1, "Escreva um comentário antes de enviar.")
    .max(2000, "O comentário pode ter no máximo 2000 caracteres."),
});

export type RegisterMemberInput = z.infer<typeof registerMemberSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type CreateCommentInput = z.infer<typeof createCommentSchema>;

export function canDeleteComment(options: {
  authorProfileId: string;
  actorProfileId: string;
  actorRole: "admin" | "member";
}): boolean {
  if (options.actorRole === "admin") return true;
  return options.authorProfileId === options.actorProfileId;
}
