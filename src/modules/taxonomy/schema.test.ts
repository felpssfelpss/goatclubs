import { describe, expect, it } from "vitest";
import {
  buildStatusInputSchema,
  categoryInputSchema,
  gameVersionInputSchema,
  tagInputSchema,
} from "./schema";

describe("taxonomy validation schemas", () => {
  it("validates categories and hex colors", () => {
    expect(
      categoryInputSchema.safeParse({
        name: "Builds 11v11",
        color: "#C4F82A",
        isVisible: true,
      }).success,
    ).toBe(true);

    expect(
      categoryInputSchema.safeParse({
        name: "Builds",
        color: "not-a-color",
        isVisible: true,
      }).success,
    ).toBe(false);
  });

  it("validates custom tags, game versions, and build statuses", () => {
    expect(tagInputSchema.safeParse({ name: "ATA", color: "#2A3038" }).success).toBe(
      true,
    );
    expect(
      gameVersionInputSchema.safeParse({
        name: "Title Update 1",
        code: "TU-1.0",
        releaseDate: "2026-10-01",
        isCurrent: true,
      }).success,
    ).toBe(true);
    expect(
      buildStatusInputSchema.safeParse({
        name: "Meta Competitiva",
        color: "#22C55E",
        isDefault: false,
      }).success,
    ).toBe(true);
  });
});
