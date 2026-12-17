import { z } from "zod";

export const extractedAttributeSchema = z.object({
  categoryName: z.string().trim().min(1).max(80),
  attributeName: z.string().trim().max(80).nullable().optional(),
  value: z.number().int().min(1).max(99).nullable(),
  isCategorySummary: z.boolean().optional().default(false),
});

export const extractedBuildDraftSchema = z.object({
  primaryPosition: z.string().trim().max(30).nullable().optional(),
  archetype: z.string().trim().max(80).nullable().optional(),
  height: z.string().trim().max(40).nullable().optional(),
  weight: z.string().trim().max(40).nullable().optional(),
  preferredFoot: z.string().trim().max(30).nullable().optional(),
  level: z.string().trim().max(30).nullable().optional(),
  pointsInvested: z.number().int().min(0).max(5000).nullable().optional(),
  pointsRemaining: z.number().int().min(0).max(5000).nullable().optional(),
  attributes: z.array(extractedAttributeSchema).default([]),
  warnings: z.array(z.string()).default([]),
});

export type ExtractedBuildDraft = z.infer<typeof extractedBuildDraftSchema>;

export function extractJsonObjectFromText(raw: string): unknown {
  const trimmed = raw.trim();
  const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fencedMatch ? fencedMatch[1].trim() : trimmed;
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) {
    throw new Error("A resposta da IA não conteve um JSON válido.");
  }
  return JSON.parse(candidate.slice(start, end + 1));
}

export function parseExtractedBuildDraft(rawText: string): ExtractedBuildDraft {
  const json = extractJsonObjectFromText(rawText);
  return extractedBuildDraftSchema.parse(json);
}

const EXTRACTION_PROMPT = `Você é um extrator rigoroso de dados visuais de prints do modo Clubs (EA Sports FC).
Analise a imagem enviada e extraia SOMENTE valores claramente legíveis na tela.
Regras obrigatórias:
1. NUNCA invente, estime ou preencha atributos que não estejam visíveis. Se um campo não aparecer ou estiver ilegível, retorne null.
2. NUNCA converta valores ausentes em 0.
3. Mantenha os nomes de categorias e atributos em Português (ex.: Ritmo, Finalização, Passe, Drible, Defesa, Físico, Goleiro; Aceleração, Pique, Finalização, etc.).
4. Retorne APENAS um objeto JSON válido com o formato:
{
  "primaryPosition": string | null,
  "archetype": string | null,
  "height": string | null,
  "weight": string | null,
  "preferredFoot": string | null,
  "level": string | null,
  "pointsInvested": number | null,
  "pointsRemaining": number | null,
  "attributes": [
    {
      "categoryName": string,
      "attributeName": string | null,
      "value": number | null,
      "isCategorySummary": boolean
    }
  ],
  "warnings": string[]
}`;

export function getConfiguredAiProvider():
  | { provider: "gemini"; apiKey: string; model: string }
  | { provider: "openai"; apiKey: string; baseUrl: string; model: string }
  | null {
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  if (geminiKey) {
    return {
      provider: "gemini",
      apiKey: geminiKey,
      model: process.env.GEMINI_VISION_MODEL?.trim() || "gemini-3.5-flash-lite",
    };
  }

  const openaiKey = process.env.OPENAI_API_KEY?.trim();
  if (openaiKey) {
    return {
      provider: "openai",
      apiKey: openaiKey,
      baseUrl: (
        process.env.OPENAI_BASE_URL?.trim() || "https://api.openai.com/v1"
      ).replace(/\/+$/, ""),
      model: process.env.OPENAI_VISION_MODEL?.trim() || "gpt-4o-mini",
    };
  }

  return null;
}

export async function extractBuildFromImageBuffer(options: {
  buffer: Buffer;
  mimeType: string;
}): Promise<{ draft: ExtractedBuildDraft; provider: string; model: string }> {
  const config = getConfiguredAiProvider();
  if (!config) {
    throw new Error(
      "Nenhum provedor de IA configurado. Defina GEMINI_API_KEY ou OPENAI_API_KEY nas variáveis de ambiente (.env.local / Vercel) para usar a leitura assistida de prints.",
    );
  }

  const base64 = options.buffer.toString("base64");

  if (config.provider === "gemini") {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(config.model)}:generateContent?key=${encodeURIComponent(config.apiKey)}`;
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: EXTRACTION_PROMPT },
              {
                inlineData: {
                  mimeType: options.mimeType,
                  data: base64,
                },
              },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.1,
          responseMimeType: "application/json",
        },
      }),
    });

    if (!response.ok) {
      const detail = await response.text().catch(() => "");
      throw new Error(
        `Erro na API Gemini (${response.status}): ${detail.slice(0, 200) || "falha ao processar imagem."}`,
      );
    }

    const payload = (await response.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };
    const rawText = payload.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      throw new Error("A IA não retornou texto legível para o print.");
    }

    return {
      draft: parseExtractedBuildDraft(rawText),
      provider: "Gemini",
      model: config.model,
    };
  }

  // OpenAI-compatible Vision API (OpenAI ou Neon AI Gateway)
  const response = await fetch(`${config.baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${config.apiKey}`,
    },
    body: JSON.stringify({
      model: config.model,
      temperature: 0.1,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: EXTRACTION_PROMPT },
            {
              type: "image_url",
              image_url: {
                url: `data:${options.mimeType};base64,${base64}`,
              },
            },
          ],
        },
      ],
    }),
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(
      `Erro na API Vision (${response.status}): ${detail.slice(0, 200) || "falha ao processar imagem."}`,
    );
  }

  const payload = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const rawText = payload.choices?.[0]?.message?.content;
  if (!rawText) {
    throw new Error("A IA não retornou resposta válida para o print.");
  }

  return {
    draft: parseExtractedBuildDraft(rawText),
    provider: "OpenAI-Compatible",
    model: config.model,
  };
}
