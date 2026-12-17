import { z } from "zod";

const hexColorSchema = z
  .string()
  .regex(/^#[0-9A-Fa-f]{6}$/, "Cor inválida. Use formato hexadecimal (ex: #C4F82A).");

export const updateSiteSettingsSchema = z.object({
  siteName: z.string().trim().min(2, "Informe o nome da plataforma.").max(80),
  siteTagline: z.string().trim().max(120),
  logoMediaId: z
    .string()
    .trim()
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null))
    .pipe(z.string().uuid("Logo inválida.").nullable()),
  homeTitle: z.string().trim().min(2, "Informe o título da página inicial.").max(140),
  homeDescription: z
    .string()
    .trim()
    .max(1500, "A descrição da página inicial deve ter no máximo 1500 caracteres."),
  footerText: z.string().trim().max(240),
  maxUploadSizeMb: z.coerce.number().int().min(1).max(100),
  darkAccent: hexColorSchema,
  lightAccent: hexColorSchema,
  allowPublicRegistration: z.boolean().default(false),
  allowComments: z.boolean().default(true),
});

export type UpdateSiteSettingsInput = z.infer<typeof updateSiteSettingsSchema>;
