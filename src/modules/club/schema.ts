import { z } from "zod";

export const clubStrategiesSchema = z.object({
  linkedTacticIds: z.array(z.string().uuid()).default([]),
  offensivePlan: z.string().trim().max(5000).optional().default(""),
  defensivePlan: z.string().trim().max(5000).optional().default(""),
  setPieces: z.string().trim().max(5000).optional().default(""),
  matchdayRules: z.string().trim().max(5000).optional().default(""),
});

export const saveClubSchema = z.object({
  clubId: z.string().uuid().optional(),
  name: z
    .string()
    .trim()
    .min(1, "Informe o nome do clube.")
    .max(120, "O nome do clube pode ter no máximo 120 caracteres."),
  crestMediaId: z.string().uuid().optional().nullable(),
  description: z
    .string()
    .trim()
    .max(3000, "A descrição pode ter no máximo 3000 caracteres.")
    .optional()
    .nullable(),
  notes: z
    .string()
    .trim()
    .max(10000, "As anotações podem ter no máximo 10000 caracteres.")
    .optional()
    .nullable(),
  visibility: z.enum(["public", "private"]).default("private"),
  strategies: clubStrategiesSchema.default({
    linkedTacticIds: [],
    offensivePlan: "",
    defensivePlan: "",
    setPieces: "",
    matchdayRules: "",
  }),
});

export const saveClubPlayerSchema = z.object({
  playerId: z.string().uuid().optional(),
  clubId: z.string().uuid("Clube inválido."),
  playerName: z
    .string()
    .trim()
    .min(1, "Informe o nome ou nick do jogador.")
    .max(80, "O nome pode ter no máximo 80 caracteres."),
  primaryPosition: z.string().trim().max(24).optional().nullable(),
  secondaryPositions: z.array(z.string().trim().min(1).max(24)).default([]),
  roleNotes: z.string().trim().max(300).optional().nullable(),
  assignedBuildId: z.string().uuid().optional().nullable(),
  tacticalInstructions: z.string().trim().max(3000).optional().nullable(),
});

export const reorderClubPlayersSchema = z.object({
  clubId: z.string().uuid(),
  orderedIds: z.array(z.string().uuid()).min(1),
});

export type SaveClubInput = z.infer<typeof saveClubSchema>;
export type SaveClubPlayerInput = z.infer<typeof saveClubPlayerSchema>;

export function canAccessClub(options: {
  visibility: "public" | "private";
  isAdmin: boolean;
}): boolean {
  if (options.isAdmin) return true;
  return options.visibility === "public";
}
