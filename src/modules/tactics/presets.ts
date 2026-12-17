export interface PitchPlayer {
  id: string;
  shirtNumber: number | null;
  labelName: string;
  positionCode: string;
  xPercent: number;
  yPercent: number;
  markerColor: string;
  instructions: string;
  recommendedBuildId: string | null;
}

export interface FormationTemplate {
  code: string;
  name: string;
  players: Array<{
    shirtNumber: number;
    positionCode: string;
    x: number;
    y: number;
  }>;
}

export const FORMATION_TEMPLATES: FormationTemplate[] = [
  {
    code: "4-3-3",
    name: "4-3-3 Ofensivo",
    players: [
      { shirtNumber: 1, positionCode: "GOL", x: 50, y: 90 },
      { shirtNumber: 6, positionCode: "LE", x: 16, y: 74 },
      { shirtNumber: 4, positionCode: "ZAG", x: 38, y: 77 },
      { shirtNumber: 3, positionCode: "ZAG", x: 62, y: 77 },
      { shirtNumber: 2, positionCode: "LD", x: 84, y: 74 },
      { shirtNumber: 5, positionCode: "VOL", x: 50, y: 58 },
      { shirtNumber: 8, positionCode: "MC", x: 30, y: 48 },
      { shirtNumber: 10, positionCode: "MC", x: 70, y: 48 },
      { shirtNumber: 11, positionCode: "PE", x: 20, y: 24 },
      { shirtNumber: 9, positionCode: "ATA", x: 50, y: 16 },
      { shirtNumber: 7, positionCode: "PD", x: 80, y: 24 },
    ],
  },
  {
    code: "4-2-3-1",
    name: "4-2-3-1 Equilibrado",
    players: [
      { shirtNumber: 1, positionCode: "GOL", x: 50, y: 90 },
      { shirtNumber: 6, positionCode: "LE", x: 16, y: 75 },
      { shirtNumber: 4, positionCode: "ZAG", x: 38, y: 78 },
      { shirtNumber: 3, positionCode: "ZAG", x: 62, y: 78 },
      { shirtNumber: 2, positionCode: "LD", x: 84, y: 75 },
      { shirtNumber: 5, positionCode: "VOL", x: 38, y: 60 },
      { shirtNumber: 8, positionCode: "VOL", x: 62, y: 60 },
      { shirtNumber: 11, positionCode: "ME", x: 20, y: 38 },
      { shirtNumber: 10, positionCode: "MEI", x: 50, y: 36 },
      { shirtNumber: 7, positionCode: "MD", x: 80, y: 38 },
      { shirtNumber: 9, positionCode: "ATA", x: 50, y: 16 },
    ],
  },
  {
    code: "3-5-2",
    name: "3-5-2 Competitivo 11v11",
    players: [
      { shirtNumber: 1, positionCode: "GOL", x: 50, y: 90 },
      { shirtNumber: 4, positionCode: "ZAG", x: 28, y: 76 },
      { shirtNumber: 3, positionCode: "ZAG", x: 50, y: 79 },
      { shirtNumber: 2, positionCode: "ZAG", x: 72, y: 76 },
      { shirtNumber: 6, positionCode: "ME", x: 14, y: 50 },
      { shirtNumber: 5, positionCode: "VOL", x: 38, y: 58 },
      { shirtNumber: 8, positionCode: "VOL", x: 62, y: 58 },
      { shirtNumber: 7, positionCode: "MD", x: 86, y: 50 },
      { shirtNumber: 10, positionCode: "MEI", x: 50, y: 36 },
      { shirtNumber: 9, positionCode: "ATA", x: 38, y: 17 },
      { shirtNumber: 11, positionCode: "ATA", x: 62, y: 17 },
    ],
  },
  {
    code: "4-4-2",
    name: "4-4-2 Clássico",
    players: [
      { shirtNumber: 1, positionCode: "GOL", x: 50, y: 90 },
      { shirtNumber: 6, positionCode: "LE", x: 16, y: 75 },
      { shirtNumber: 4, positionCode: "ZAG", x: 38, y: 78 },
      { shirtNumber: 3, positionCode: "ZAG", x: 62, y: 78 },
      { shirtNumber: 2, positionCode: "LD", x: 84, y: 75 },
      { shirtNumber: 11, positionCode: "ME", x: 16, y: 48 },
      { shirtNumber: 5, positionCode: "MC", x: 39, y: 52 },
      { shirtNumber: 8, positionCode: "MC", x: 61, y: 52 },
      { shirtNumber: 7, positionCode: "MD", x: 84, y: 48 },
      { shirtNumber: 9, positionCode: "ATA", x: 38, y: 18 },
      { shirtNumber: 10, positionCode: "ATA", x: 62, y: 18 },
    ],
  },
  {
    code: "5-3-2",
    name: "5-3-2 Defensivo",
    players: [
      { shirtNumber: 1, positionCode: "GOL", x: 50, y: 90 },
      { shirtNumber: 6, positionCode: "LE", x: 12, y: 66 },
      { shirtNumber: 4, positionCode: "ZAG", x: 31, y: 77 },
      { shirtNumber: 3, positionCode: "ZAG", x: 50, y: 80 },
      { shirtNumber: 5, positionCode: "ZAG", x: 69, y: 77 },
      { shirtNumber: 2, positionCode: "LD", x: 88, y: 66 },
      { shirtNumber: 8, positionCode: "MC", x: 30, y: 48 },
      { shirtNumber: 10, positionCode: "VOL", x: 50, y: 56 },
      { shirtNumber: 7, positionCode: "MC", x: 70, y: 48 },
      { shirtNumber: 9, positionCode: "ATA", x: 38, y: 18 },
      { shirtNumber: 11, positionCode: "ATA", x: 62, y: 18 },
    ],
  },
];

export function createPlayersFromTemplate(code: string): PitchPlayer[] {
  const tpl =
    FORMATION_TEMPLATES.find((f) => f.code === code) || FORMATION_TEMPLATES[0];
  return tpl.players.map((p, idx) => ({
    id: `p-${idx + 1}`,
    shirtNumber: p.shirtNumber,
    labelName: "",
    positionCode: p.positionCode,
    xPercent: p.x,
    yPercent: p.y,
    markerColor: p.positionCode === "GOL" ? "#38BDF8" : "#C4F82A",
    instructions: "",
    recommendedBuildId: null,
  }));
}
