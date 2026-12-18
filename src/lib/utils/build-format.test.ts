import { describe, expect, it } from "vitest";
import {
  formatHeightForSave,
  formatHeightInput,
  formatWeightForSave,
  formatWeightInput,
} from "./build-format";

describe("build height & weight formatters", () => {
  it("insere vírgula automática na altura conforme o usuário digita", () => {
    expect(formatHeightInput("")).toBe("");
    expect(formatHeightInput("1")).toBe("1");
    expect(formatHeightInput("18")).toBe("1,8");
    expect(formatHeightInput("182")).toBe("1,82");
    expect(formatHeightInput("1829")).toBe("1,82");
    expect(formatHeightInput("1.75m")).toBe("1,75");
    expect(formatHeightInput("1,")).toBe("1");
  });

  it("salva altura normalizada em metros ou null quando vazia", () => {
    expect(formatHeightForSave("180")).toBe("1,80 m");
    expect(formatHeightForSave("1,78 m")).toBe("1,78 m");
    expect(formatHeightForSave("")).toBeNull();
  });

  it("mantém peso apenas numérico no input e salva sempre em kg", () => {
    expect(formatWeightInput("72")).toBe("72");
    expect(formatWeightInput("72 kg")).toBe("72");
    expect(formatWeightInput("1059")).toBe("105");
    expect(formatWeightForSave("72")).toBe("72 kg");
    expect(formatWeightForSave("68kg")).toBe("68 kg");
    expect(formatWeightForSave("")).toBeNull();
  });
});
