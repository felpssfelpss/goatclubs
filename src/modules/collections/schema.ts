import { z } from "zod";

export const entityTypeSchema = z.enum([
  "post",
  "build",
  "mastery",
  "playstyle",
  "tactic",
]);

export const toggleFavoriteSchema = z.object({
  entityType: entityTypeSchema,
  entityId: z.string().uuid(),
});

export const saveCollectionSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(1, "Informe o nome da coleção.").max(120),
  description: z.string().trim().max(1000).optional().nullable(),
  visibility: z.enum(["public", "private"]).default("private"),
});

export const toggleCollectionItemSchema = z.object({
  collectionId: z.string().uuid(),
  entityType: entityTypeSchema,
  entityId: z.string().uuid(),
});
