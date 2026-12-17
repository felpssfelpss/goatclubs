import { z } from "zod";

export const boardArrowSchema = z.object({
  id: z.string().min(1),
  fromX: z.number().min(0).max(100),
  fromY: z.number().min(0).max(100),
  toX: z.number().min(0).max(100),
  toY: z.number().min(0).max(100),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).default("#C4F82A"),
});

export const pitchPlayerInputSchema = z.object({
  shirtNumber: z
    .number()
    .int("O número da camisa deve ser inteiro.")
    .min(1, "O número da camisa deve ser entre 1 e 99.")
    .max(99, "O número da camisa deve ser entre 1 e 99.")
    .optional()
    .nullable(),
  labelName: z.string().trim().max(60).optional().nullable(),
  positionCode: z.string().trim().min(1).max(12),
  xPercent: z.number().min(0).max(100),
  yPercent: z.number().min(0).max(100),
  markerColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/).default("#C4F82A"),
  instructions: z.string().trim().max(500).optional().nullable(),
  recommendedBuildId: z.string().uuid().optional().nullable(),
});

export const saveTacticSchema = z.object({
  postId: z.string().uuid().optional(),
  title: z.string().trim().min(1, "Informe o nome da tática.").max(180),
  slug: z.string().trim().max(180).optional(),
  summary: z.string().trim().max(2000).optional().nullable(),
  contentJson: z.record(z.string(), z.unknown()).default({
    type: "doc",
    content: [],
  }),
  coverMediaId: z.string().uuid().optional().nullable(),
  categoryId: z.string().uuid().optional().nullable(),
  gameVersionId: z.string().uuid().optional().nullable(),
  tagIds: z.array(z.string().uuid()).default([]),
  status: z.enum(["draft", "published", "archived"]).default("draft"),
  visibility: z.enum(["public", "private", "unlisted"]).default("public"),
  isPinned: z.boolean().default(false),
  isFeatured: z.boolean().default(false),

  // Formação e Prancheta
  isStartingLineup: z.boolean().default(false),
  formationName: z.string().trim().min(1).max(100).default("4-3-3"),
  formationCode: z.string().trim().min(1).max(30).default("4-3-3"),
  players: z.array(pitchPlayerInputSchema).default([]),
  arrows: z.array(boardArrowSchema).default([]),

  // Detalhes táticos (opcionais)
  playStyle: z.string().trim().max(160).optional().nullable(),
  offensiveStrategy: z.string().trim().max(5000).optional().nullable(),
  defensiveStrategy: z.string().trim().max(5000).optional().nullable(),
  strengths: z.array(z.string().trim().min(1).max(300)).default([]),
  weaknesses: z.array(z.string().trim().min(1).max(300)).default([]),
});

export type SaveTacticInput = z.infer<typeof saveTacticSchema>;
