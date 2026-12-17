import { describe, expect, it } from "vitest";
import { createPlayersFromTemplate, FORMATION_TEMPLATES } from "./presets";
import { saveTacticSchema } from "./schema";

describe("tactics presets & schema", () => {
  it("gera 11 jogadores com coordenadas válidas (0-100) e camisas 1..11 para cada formação predefinida", () => {
    for (const tpl of FORMATION_TEMPLATES) {
      const players = createPlayersFromTemplate(tpl.code);
      expect(players).toHaveLength(11);
      for (const p of players) {
        expect(p.xPercent).toBeGreaterThanOrEqual(0);
        expect(p.xPercent).toBeLessThanOrEqual(100);
        expect(p.yPercent).toBeGreaterThanOrEqual(0);
        expect(p.yPercent).toBeLessThanOrEqual(100);
        expect(p.positionCode.length).toBeGreaterThan(0);
        expect(p.shirtNumber).toBeGreaterThanOrEqual(1);
        expect(p.shirtNumber).toBeLessThanOrEqual(99);
      }
    }
  });

  it("permite salvar uma tática mínima (apenas título, campos estratégicos opcionais)", () => {
    const parsed = saveTacticSchema.parse({
      title: "4-3-3 Pressão Pós-Perda",
    });

    expect(parsed.title).toBe("4-3-3 Pressão Pós-Perda");
    expect(parsed.formationCode).toBe("4-3-3");
    expect(parsed.isStartingLineup).toBe(false);
    expect(parsed.players).toEqual([]);
    expect(parsed.arrows).toEqual([]);
    expect(parsed.offensiveStrategy).toBeUndefined();
  });

  it("valida formação titular, jogadores com número da camisa e setas", () => {
    const parsed = saveTacticSchema.parse({
      title: "3-5-2 Competitivo",
      isStartingLineup: true,
      formationName: "3-5-2 Competitivo",
      formationCode: "3-5-2",
      players: [
        {
          shirtNumber: 9,
          labelName: "Felps",
          positionCode: "ATA",
          xPercent: 50,
          yPercent: 18,
          markerColor: "#C4F82A",
          instructions: "Atacar espaço nas costas",
          recommendedBuildId: null,
        },
        {
          shirtNumber: null,
          labelName: "Sem número",
          positionCode: "MEI",
          xPercent: 50,
          yPercent: 38,
          markerColor: "#C4F82A",
        },
      ],
      arrows: [
        {
          id: "a-1",
          fromX: 50,
          fromY: 18,
          toX: 60,
          toY: 8,
          color: "#38BDF8",
        },
      ],
    });

    expect(parsed.isStartingLineup).toBe(true);
    expect(parsed.players).toHaveLength(2);
    expect(parsed.players[0].shirtNumber).toBe(9);
    expect(parsed.players[1].shirtNumber).toBeNull();
    expect(parsed.arrows).toHaveLength(1);
  });

  it("rejeita número de camisa inválido (0 ou > 99) e coordenadas fora de 0..100", () => {
    const badShirtZero = saveTacticSchema.safeParse({
      title: "Camisa 0",
      players: [
        {
          shirtNumber: 0,
          positionCode: "ATA",
          xPercent: 50,
          yPercent: 50,
          markerColor: "#C4F82A",
        },
      ],
    });
    expect(badShirtZero.success).toBe(false);

    const badShirtHigh = saveTacticSchema.safeParse({
      title: "Camisa 100",
      players: [
        {
          shirtNumber: 100,
          positionCode: "ATA",
          xPercent: 50,
          yPercent: 50,
          markerColor: "#C4F82A",
        },
      ],
    });
    expect(badShirtHigh.success).toBe(false);

    const badArrow = saveTacticSchema.safeParse({
      title: "Inválida",
      arrows: [
        {
          id: "a-bad",
          fromX: -5,
          fromY: 50,
          toX: 120,
          toY: 50,
          color: "red",
        },
      ],
    });
    expect(badArrow.success).toBe(false);
  });
});
