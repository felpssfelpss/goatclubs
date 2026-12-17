import { z } from "zod";

const hexColorSchema = z
  .string()
  .regex(/^#[0-9A-Fa-f]{6}$/, "Cor deve estar no formato hexadecimal (#RRGGBB).")
  .optional()
  .nullable();

export const importCategorySchema = z.object({
  name: z.string().trim().min(1).max(80),
  slug: z.string().trim().max(100).optional(),
  description: z.string().trim().max(500).optional().nullable(),
  color: hexColorSchema,
  icon: z.string().trim().max(40).optional().nullable(),
});

export const importTagSchema = z.object({
  name: z.string().trim().min(1).max(60),
  slug: z.string().trim().max(80).optional(),
  color: hexColorSchema,
});

export const importMasterySchema = z.object({
  name: z.string().trim().min(1).max(120),
  slug: z.string().trim().max(140).optional(),
  description: z.string().trim().max(3000).optional().nullable(),
  pointsCost: z.number().int().min(0).max(5000).default(0),
  category: z.string().trim().max(80).optional().nullable(),
  stageLevel: z.string().trim().max(60).optional().nullable(),
  requirements: z.string().trim().max(2000).optional().nullable(),
  benefits: z.string().trim().max(2000).optional().nullable(),
  relatedPositions: z.array(z.string().trim().min(1).max(24)).default([]),
  relatedArchetypes: z.array(z.string().trim().min(1).max(60)).default([]),
  notes: z.string().trim().max(3000).optional().nullable(),
});

export const importPlaystyleSchema = z.object({
  name: z.string().trim().min(1).max(120),
  slug: z.string().trim().max(140).optional(),
  description: z.string().trim().max(3000).optional().nullable(),
  category: z.string().trim().max(80).optional().nullable(),
  variant: z.enum(["normal", "plus"]).default("normal"),
  benefits: z.string().trim().max(2000).optional().nullable(),
  requirements: z.string().trim().max(2000).optional().nullable(),
  recommendedPositions: z.array(z.string().trim().min(1).max(24)).default([]),
  relatedArchetypes: z.array(z.string().trim().min(1).max(60)).default([]),
  notes: z.string().trim().max(3000).optional().nullable(),
});

export const importBundleSchema = z.object({
  categories: z.array(importCategorySchema).max(200).default([]),
  tags: z.array(importTagSchema).max(300).default([]),
  masteries: z.array(importMasterySchema).max(500).default([]),
  playstyles: z.array(importPlaystyleSchema).max(500).default([]),
});

export type ImportBundle = z.infer<typeof importBundleSchema>;

export function validateImportJsonText(rawText: string):
  | { ok: true; data: ImportBundle; totalItems: number }
  | { ok: false; error: string } {
  try {
    const parsedJson = JSON.parse(rawText);
    const parsed = importBundleSchema.safeParse(parsedJson);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      const path = issue?.path?.join(".") || "raiz";
      return {
        ok: false,
        error: `Erro de validação em "${path}": ${issue?.message || "estrutura inválida."}`,
      };
    }

    const totalItems =
      parsed.data.categories.length +
      parsed.data.tags.length +
      parsed.data.masteries.length +
      parsed.data.playstyles.length;

    if (totalItems === 0) {
      return {
        ok: false,
        error:
          "O JSON é válido, mas não contém nenhum item em categories, tags, masteries ou playstyles.",
      };
    }

    return { ok: true, data: parsed.data, totalItems };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? `JSON inválido: ${err.message}`
          : "Não foi possível interpretar o arquivo JSON.",
    };
  }
}

export const IMPORT_TEMPLATE_JSON = JSON.stringify(
  {
    categories: [
      {
        name: "Exemplo Categoria",
        color: "#C4F82A",
        description: "Descrição opcional editável no painel.",
      },
    ],
    tags: [{ name: "Competitivo", color: "#C4F82A" }],
    masteries: [
      {
        name: "Exemplo de Maestria",
        pointsCost: 2,
        category: "Ofensiva",
        description: "Substitua pelos dados reais cadastrados por você.",
        relatedPositions: ["ATA"],
      },
    ],
    playstyles: [
      {
        name: "Exemplo de PlayStyle",
        variant: "normal",
        category: "Finalização",
        description: "Substitua pelos dados reais cadastrados por você.",
        recommendedPositions: ["ATA"],
      },
    ],
  },
  null,
  2,
);
