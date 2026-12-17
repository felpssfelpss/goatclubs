import { describe, expect, it } from "vitest";
import { parseExtractedBuildDraft } from "./build-extractor";

describe("AI build screenshot extractor parser", () => {
  it("faz parse de JSON limpo ou cercado por bloco markdown preservando null", () => {
    const raw = `\`\`\`json
    {
      "primaryPosition": "ATA",
      "archetype": "Finalizador",
      "height": "1,78m",
      "weight": null,
      "pointsInvested": 120,
      "pointsRemaining": null,
      "attributes": [
        { "categoryName": "Ritmo", "attributeName": "Aceleração", "value": 92, "isCategorySummary": false },
        { "categoryName": "Passe", "attributeName": "Visão", "value": null, "isCategorySummary": false }
      ],
      "warnings": ["Peso não estava visível na captura."]
    }
    \`\`\``;

    const draft = parseExtractedBuildDraft(raw);
    expect(draft.primaryPosition).toBe("ATA");
    expect(draft.weight).toBeNull();
    expect(draft.pointsRemaining).toBeNull();
    expect(draft.attributes).toHaveLength(2);
    expect(draft.attributes[0].value).toBe(92);
    expect(draft.attributes[1].value).toBeNull();
  });

  it("rejeita atributo com valor 0 ou acima de 99", () => {
    const raw = JSON.stringify({
      attributes: [
        { categoryName: "Ritmo", attributeName: "Pique", value: 0 },
      ],
    });
    expect(() => parseExtractedBuildDraft(raw)).toThrow();
  });
});
