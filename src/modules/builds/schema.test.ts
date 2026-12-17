import { describe, expect, it } from "vitest";
import { saveBuildSchema } from "./schema";

describe("saveBuildSchema optionality and null attributes", () => {
  it("allows creating a minimal build with only title, summary, and content", () => {
    const result = saveBuildSchema.safeParse({
      title: "Build ATA Rápido",
      summary: "Apenas prints iniciais",
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.primaryPosition).toBeUndefined();
      expect(result.data.pointsInvested).toBeNull();
      expect(result.data.attributes).toEqual([]);
    }
  });

  it("keeps empty attribute values as null and never converts them to zero", () => {
    const result = saveBuildSchema.safeParse({
      title: "Build MC Box-to-Box",
      attributes: [
        { categoryName: "Ritmo", attributeName: "Aceleração", value: "" },
        { categoryName: "Passe", attributeName: "Passe Curto", value: "91" },
        { categoryName: "Defesa", attributeName: null, value: null },
      ],
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.attributes[0].value).toBeNull();
      expect(result.data.attributes[1].value).toBe(91);
      expect(result.data.attributes[2].value).toBeNull();
    }
  });
});
