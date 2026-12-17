import { z } from "zod";

const hexColorSchema = z
  .string()
  .regex(/^#[0-9A-Fa-f]{6}$/, "Cor hexadecimal inválida (ex: #C4F82A).");

export const categoryInputSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(1, "Informe o nome da categoria.").max(80),
  description: z.string().trim().max(300).optional().nullable(),
  color: hexColorSchema.default("#C4F82A"),
  icon: z.string().trim().max(40).optional().nullable(),
  isVisible: z.boolean().default(true),
});

export const tagInputSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(1, "Informe o nome da tag.").max(60),
  color: hexColorSchema.default("#2A3038"),
  icon: z.string().trim().max(40).optional().nullable(),
});

export const gameVersionInputSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(1, "Informe o nome da versão/patch.").max(80),
  code: z.string().trim().min(1, "Informe o código (ex: TU-1.0).").max(40),
  releaseDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida (AAAA-MM-DD).")
    .optional()
    .nullable()
    .or(z.literal("")),
  notes: z
    .string()
    .trim()
    .max(2000, "As observações devem ter no máximo 2000 caracteres.")
    .optional()
    .nullable(),
  isCurrent: z.boolean().default(false),
});

export const buildStatusInputSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(1, "Informe o nome do status.").max(60),
  color: hexColorSchema.default("#C4F82A"),
  isDefault: z.boolean().default(false),
});

export const reorderIdsSchema = z.array(z.string().uuid()).min(1);
