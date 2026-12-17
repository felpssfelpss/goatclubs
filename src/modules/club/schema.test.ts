import { describe, expect, it } from "vitest";
import {
  canAccessClub,
  saveClubPlayerSchema,
  saveClubSchema,
} from "./schema";

describe("club module schemas & visibility", () => {
  it("valida cadastro mínimo do clube mantendo visibilidade privada por padrão", () => {
    const parsed = saveClubSchema.parse({
      name: "GOAT Clubs FC",
    });

    expect(parsed.name).toBe("GOAT Clubs FC");
    expect(parsed.visibility).toBe("private");
    expect(parsed.strategies.linkedTacticIds).toEqual([]);
  });

  it("valida cadastro de jogador do elenco com posições secundárias e build opcional", () => {
    const parsed = saveClubPlayerSchema.parse({
      clubId: "11111111-1111-4111-8111-111111111111",
      playerName: "Felps",
      primaryPosition: "ATA",
      secondaryPositions: ["PE", "MEI"],
      roleNotes: "Capitão / Referência",
      assignedBuildId: null,
      tacticalInstructions: "Atacar profundidade no espaço entre zagueiros.",
    });

    expect(parsed.playerName).toBe("Felps");
    expect(parsed.secondaryPositions).toEqual(["PE", "MEI"]);
  });

  it("protege visibilidade do clube: privado visível apenas para admin", () => {
    expect(canAccessClub({ visibility: "private", isAdmin: false })).toBe(false);
    expect(canAccessClub({ visibility: "private", isAdmin: true })).toBe(true);
    expect(canAccessClub({ visibility: "public", isAdmin: false })).toBe(true);
    expect(canAccessClub({ visibility: "public", isAdmin: true })).toBe(true);
  });
});
