import { describe, expect, it } from "vitest";
import { formatAttributeValue, formatBytes } from "./format";
import { slugify } from "./slugify";

describe("format utilities", () => {
  it("never converts null or undefined attributes to zero", () => {
    expect(formatAttributeValue(null)).toBe("Não informado");
    expect(formatAttributeValue(undefined)).toBe("Não informado");
    expect(formatAttributeValue(0)).toBe("0");
    expect(formatAttributeValue(92)).toBe("92");
  });

  it("formats storage bytes cleanly", () => {
    expect(formatBytes(0)).toBe("0 B");
    expect(formatBytes(1024)).toBe("1.0 KB");
    expect(formatBytes(1024 * 1024 * 2.5)).toBe("2.5 MB");
  });

  it("generates clean URL slugs from PT-BR strings", () => {
    expect(slugify("Build Atacante 11v11 — Finalização")).toBe(
      "build-atacante-11v11-finalizacao",
    );
  });
});
