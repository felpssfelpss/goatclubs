import { describe, expect, it } from "vitest";
import {
  calculateMasterySelection,
  deselectMasteryWithDependents,
  selectMasteryWithDependencies,
  type CalculableMastery,
} from "./service";

const SAMPLE_MASTERIES: CalculableMastery[] = [
  { id: "m1", name: "Base", pointsCost: 10, requiresIds: [] },
  { id: "m2", name: "Intermediária", pointsCost: 15, requiresIds: ["m1"] },
  { id: "m3", name: "Avançada", pointsCost: 20, requiresIds: ["m2"] },
  { id: "m4", name: "Independente", pointsCost: 8, requiresIds: [] },
];

describe("Mastery Calculator engine", () => {
  it("sums used points, calculates remaining, and detects over-limit accurately", () => {
    const ok = calculateMasterySelection({
      masteries: SAMPLE_MASTERIES,
      availablePoints: 30,
      selectedIds: ["m1", "m2"],
    });
    expect(ok.usedPoints).toBe(25);
    expect(ok.remainingPoints).toBe(5);
    expect(ok.isOverLimit).toBe(false);
    expect(ok.missingDependencies).toHaveLength(0);

    const over = calculateMasterySelection({
      masteries: SAMPLE_MASTERIES,
      availablePoints: 20,
      selectedIds: ["m1", "m2"],
    });
    expect(over.usedPoints).toBe(25);
    expect(over.remainingPoints).toBe(-5);
    expect(over.isOverLimit).toBe(true);
    expect(over.overLimitBy).toBe(5);
  });

  it("reports missing dependencies and auto-selects prerequisites recursively", () => {
    const missing = calculateMasterySelection({
      masteries: SAMPLE_MASTERIES,
      availablePoints: 50,
      selectedIds: ["m3"],
    });
    expect(missing.missingDependencies).toHaveLength(1);
    expect(missing.missingDependencies[0].missingRequiredIds).toEqual(["m2"]);

    const autoSelected = selectMasteryWithDependencies({
      masteryId: "m3",
      selectedIds: [],
      masteries: SAMPLE_MASTERIES,
    });
    expect(new Set(autoSelected)).toEqual(new Set(["m1", "m2", "m3"]));
  });

  it("deselects dependent masteries when a prerequisite is removed", () => {
    const result = deselectMasteryWithDependents({
      masteryId: "m1",
      selectedIds: ["m1", "m2", "m3", "m4"],
      masteries: SAMPLE_MASTERIES,
    });
    expect(result.nextSelectedIds).toEqual(["m4"]);
    expect(result.removedDependentNames).toEqual(["Intermediária", "Avançada"]);
  });
});
