import { z } from "zod";

export const saveMasterySchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(1, "Informe o nome da maestria.").max(120),
  iconMediaId: z.string().uuid().optional().nullable(),
  extraMediaId: z.string().uuid().optional().nullable(),
  description: z.string().trim().max(2000).optional().nullable(),
  pointsCost: z.coerce.number().int().min(0, "Custo não pode ser negativo.").max(9999),
  requirements: z.string().trim().max(1000).optional().nullable(),
  benefits: z.string().trim().max(2000).optional().nullable(),
  relatedArchetypes: z.array(z.string().trim().min(1).max(60)).default([]),
  relatedPositions: z.array(z.string().trim().min(1).max(30)).default([]),
  category: z.string().trim().max(80).optional().nullable(),
  stageLevel: z.string().trim().max(60).optional().nullable(),
  notes: z.string().trim().max(2000).optional().nullable(),
  galleryMediaIds: z.array(z.string().uuid()).default([]),
  dependencyIds: z.array(z.string().uuid()).default([]),
  isActive: z.boolean().default(true),
});

export const saveMasteriesHeaderSchema = z.object({
  title: z.string().trim().min(1, "Informe o título da página.").max(120),
  subtitle: z.string().trim().max(300),
  heroMediaId: z.string().uuid().optional().nullable(),
  contentJson: z.record(z.string(), z.unknown()).default({
    type: "doc",
    content: [],
  }),
});

export const saveMasteryCombinationSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(1, "Informe um nome para a combinação.").max(120),
  description: z
    .string()
    .trim()
    .max(2000, "A descrição deve ter no máximo 2000 caracteres.")
    .optional()
    .nullable(),
  availablePoints: z.coerce.number().int().min(0).max(9999),
  selectedMasteryIds: z.array(z.string().uuid()),
  buildId: z.string().uuid().optional().nullable(),
  visibility: z.enum(["public", "private"]).default("public"),
});

export type SaveMasteryInput = z.infer<typeof saveMasterySchema>;
export type SaveMasteriesHeaderInput = z.infer<typeof saveMasteriesHeaderSchema>;
export type SaveMasteryCombinationInput = z.infer<typeof saveMasteryCombinationSchema>;
