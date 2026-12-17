import { z } from "zod";

export const updateMediaSchema = z.object({
  id: z.string().uuid(),
  displayName: z.string().trim().min(1, "Informe o nome do arquivo.").max(180),
  title: z.string().trim().max(180).optional().nullable(),
  caption: z.string().trim().max(400).optional().nullable(),
  description: z.string().trim().max(1000).optional().nullable(),
  altText: z.string().trim().max(240).optional().nullable(),
  creditSource: z.string().trim().max(240).optional().nullable(),
  tags: z.array(z.string().trim().min(1).max(40)).max(20).default([]),
  folderId: z.string().uuid().optional().nullable(),
  visibility: z.enum(["public", "private"]),
});

export const createMediaFolderSchema = z.object({
  name: z.string().trim().min(1, "Informe o nome da pasta.").max(80),
});

export type UpdateMediaInput = z.infer<typeof updateMediaSchema>;
