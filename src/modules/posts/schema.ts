import { z } from "zod";

export const savePostSchema = z.object({
  id: z.string().uuid().optional(),
  postType: z
    .enum(["article", "build", "tactic", "guide", "update", "setting_page"])
    .default("article"),
  title: z.string().trim().min(1, "Informe o título da publicação.").max(180),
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
});

export type SavePostInput = z.infer<typeof savePostSchema>;
