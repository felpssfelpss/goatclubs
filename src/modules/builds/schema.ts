import { z } from "zod";

const optionalNullableInt = z
  .union([z.number().int(), z.string(), z.null(), z.undefined()])
  .transform((val) => {
    if (val === null || val === undefined) return null;
    if (typeof val === "string") {
      const trimmed = val.trim();
      if (!trimmed) return null;
      const parsed = Number(trimmed);
      return Number.isInteger(parsed) ? parsed : NaN;
    }
    return val;
  })
  .refine((val) => val === null || !Number.isNaN(val), {
    message: "Valor numérico inválido.",
  });

export const buildAttributeInputSchema = z.object({
  categoryName: z.string().trim().min(1, "Informe a categoria do atributo.").max(60),
  attributeName: z.string().trim().max(80).optional().nullable(),
  value: optionalNullableInt,
  maxValue: z.coerce.number().int().min(1).max(999).default(99),
  isCategorySummary: z.boolean().default(false),
});

export const saveBuildSchema = z.object({
  postId: z.string().uuid().optional(),
  title: z.string().trim().min(1, "Informe o nome da build.").max(180),
  slug: z.string().trim().max(180).optional(),
  summary: z
    .string()
    .trim()
    .max(2000, "A descrição resumida deve ter no máximo 2000 caracteres.")
    .optional()
    .nullable(),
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
  changeNotes: z.string().trim().max(300).optional().nullable(),
  createVersionSnapshot: z.boolean().default(false),

  // Todos os campos específicos da build são 100% opcionais
  buildStatusId: z.string().uuid().optional().nullable(),
  primaryPosition: z.string().trim().max(30).optional().nullable(),
  secondaryPositions: z.array(z.string().trim().min(1).max(30)).default([]),
  archetype: z.string().trim().max(80).optional().nullable(),
  height: z.string().trim().max(30).optional().nullable(),
  weight: z.string().trim().max(30).optional().nullable(),
  preferredFoot: z.string().trim().max(30).optional().nullable(),
  level: z.string().trim().max(30).optional().nullable(),
  playstyleSummary: z.string().trim().max(160).optional().nullable(),
  mode: z.string().trim().max(60).optional().nullable(),
  pointsInvested: optionalNullableInt.refine(
    (val) => val === null || val >= 0,
    { message: "Pontos investidos não podem ser negativos." },
  ),
  pointsRemaining: optionalNullableInt,
  requirements: z.string().trim().max(3000).optional().nullable(),
  strengths: z.array(z.string().trim().min(1).max(300)).default([]),
  weaknesses: z.array(z.string().trim().min(1).max(300)).default([]),
  positioningInstructions: z.string().trim().max(5000).optional().nullable(),
  gameplayRecommendations: z.string().trim().max(5000).optional().nullable(),

  attributes: z.array(buildAttributeInputSchema).default([]),
  masteryIds: z.array(z.string().uuid()).default([]),
  playstyleIds: z.array(z.string().uuid()).default([]),
});

export type SaveBuildInput = z.infer<typeof saveBuildSchema>;
