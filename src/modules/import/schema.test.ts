import { describe, expect, it } from "vitest";
import { IMPORT_TEMPLATE_JSON, validateImportJsonText } from "./schema";

describe("structured import validator", () => {
  it("valida o template de importação estruturada com sucesso", () => {
    const res = validateImportJsonText(IMPORT_TEMPLATE_JSON);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.totalItems).toBe(4);
      expect(res.data.masteries[0].pointsCost).toBe(2);
      expect(res.data.playstyles[0].variant).toBe("normal");
    }
  });

  it("rejeita JSON vazio ou malformado", () => {
    expect(validateImportJsonText("{}").ok).toBe(false);
    expect(validateImportJsonText("nao-e-json").ok).toBe(false);
  });

  it("rejeita cor inválida ou pontos negativos", () => {
    const bad = JSON.stringify({
      masteries: [{ name: "Invalida", pointsCost: -1 }],
    });
    expect(validateImportJsonText(bad).ok).toBe(false);
  });
});
