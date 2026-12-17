import { z } from "zod";

export const savePlaystyleSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(1, "Informe o nome do Playstyle.").max(120),
  iconMediaId: z.string().uuid().optional().nullable(),
  imageMediaId: z.string().uuid().optional().nullable(),
  description: z.string().trim().max(5000).optional().nullable(),
  category: z.string().trim().max(80).optional().nullable(),
  variant: z.enum(["normal", "plus"]).default("normal"),
  pairedPlaystyleId: z.string().uuid().optional().nullable(),
  benefits: z.string().trim().max(5000).optional().nullable(),
  requirements: z.string().trim().max(2000).optional().nullable(),
  recommendedPositions: z.array(z.string().trim().min(1).max(30)).default([]),
  relatedArchetypes: z.array(z.string().trim().min(1).max(60)).default([]),
  notes: z.string().trim().max(5000).optional().nullable(),
  galleryMediaIds: z.array(z.string().uuid()).default([]),
  isActive: z.boolean().default(true),
});

export const savePlaystylesHeaderSchema = z.object({
  title: z.string().trim().min(1, "Informe o título da página.").max(120),
  subtitle: z.string().trim().max(300),
  heroMediaId: z.string().uuid().optional().nullable(),
  contentJson: z.record(z.string(), z.unknown()).default({
    type: "doc",
    content: [],
  }),
});

export type SavePlaystyleInput = z.infer<typeof savePlaystyleSchema>;
export type SavePlaystylesHeaderInput = z.infer<typeof savePlaystylesHeaderSchema>;
