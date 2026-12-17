import { describe, expect, it } from "vitest";
import { buildAttributeComparisonMatrix } from "./comparator";

describe("buildAttributeComparisonMatrix", () => {
  it("highlights best/worst values and ignores null attributes instead of treating them as zero", () => {
    const matrix = buildAttributeComparisonMatrix([
      {
        buildId: "b1",
        attributes: [
          { categoryName: "Ritmo", attributeName: "Aceleração", value: 92 },
          { categoryName: "Passe", attributeName: "Passe Curto", value: null },
        ],
      },
      {
        buildId: "b2",
        attributes: [
          { categoryName: "Ritmo", attributeName: "Aceleração", value: 87 },
          { categoryName: "Passe", attributeName: "Passe Curto", value: 84 },
        ],
      },
    ]);

    const paceRow = matrix.find((r) => r.label === "Aceleração")!;
    expect(paceRow.hasDifference).toBe(true);
    expect(paceRow.cells[0]).toMatchObject({ value: 92, status: "best" });
    expect(paceRow.cells[1]).toMatchObject({
      value: 87,
      status: "worst",
      deltaFromFirst: -5,
    });

    const passRow = matrix.find((r) => r.label === "Passe Curto")!;
    // Apenas 1 build tem valor numérico; null NÃO conta como 0 nem como pior
    expect(passRow.hasDifference).toBe(false);
    expect(passRow.cells[0]).toMatchObject({
      value: null,
      status: "missing",
      deltaFromFirst: null,
    });
    expect(passRow.cells[1]).toMatchObject({
      value: 84,
      status: "neutral",
      deltaFromFirst: null,
    });
  });

  it("supports comparing 3 builds simultaneously", () => {
    const matrix = buildAttributeComparisonMatrix([
      {
        buildId: "b1",
        attributes: [{ categoryName: "Finalização", attributeName: null, value: 88 }],
      },
      {
        buildId: "b2",
        attributes: [{ categoryName: "Finalização", attributeName: null, value: 94 }],
      },
      {
        buildId: "b3",
        attributes: [{ categoryName: "Finalização", attributeName: null, value: 90 }],
      },
    ]);

    expect(matrix[0].cells[0].status).toBe("worst");
    expect(matrix[0].cells[1].status).toBe("best");
    expect(matrix[0].cells[1].deltaFromFirst).toBe(6);
    expect(matrix[0].cells[2].status).toBe("neutral");
    expect(matrix[0].cells[2].deltaFromFirst).toBe(2);
  });
});
