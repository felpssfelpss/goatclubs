import { extractPlainTextFromTipTap } from "./service";

export interface VersionSnapshotData {
  versionLabel: string;
  title: string;
  summary: string | null;
  contentJson: Record<string, unknown>;
  buildSnapshotJson?: Record<string, unknown> | null;
}

export interface VersionFieldDiff {
  field: string;
  before: string;
  after: string;
  changed: boolean;
}

export function computeVersionDiff(
  older: VersionSnapshotData,
  newer: VersionSnapshotData,
): VersionFieldDiff[] {
  const diffs: VersionFieldDiff[] = [];

  const fields: Array<[string, string, string]> = [
    ["Título", older.title, newer.title],
    ["Resumo", older.summary || "(vazio)", newer.summary || "(vazio)"],
    [
      "Texto do conteúdo",
      extractPlainTextFromTipTap(older.contentJson) || "(vazio)",
      extractPlainTextFromTipTap(newer.contentJson) || "(vazio)",
    ],
  ];

  for (const [field, before, after] of fields) {
    diffs.push({
      field,
      before,
      after,
      changed: before !== after,
    });
  }

  // Compara metadados/atributos de build se presentes no snapshot
  if (older.buildSnapshotJson || newer.buildSnapshotJson) {
    const oldSnap = older.buildSnapshotJson || {};
    const newSnap = newer.buildSnapshotJson || {};

    const buildKeys: Array<[string, string]> = [
      ["primaryPosition", "Posição principal"],
      ["archetype", "Arquétipo"],
      ["height", "Altura"],
      ["weight", "Peso"],
    ];

    for (const [key, label] of buildKeys) {
      const before = oldSnap[key] ? String(oldSnap[key]) : "Não informado";
      const after = newSnap[key] ? String(newSnap[key]) : "Não informado";
      if (before !== after) {
        diffs.push({ field: label, before, after, changed: true });
      }
    }

    const oldAttrs = Array.isArray(oldSnap.attributes) ? oldSnap.attributes : [];
    const newAttrs = Array.isArray(newSnap.attributes) ? newSnap.attributes : [];
    const oldAttrStr = JSON.stringify(oldAttrs);
    const newAttrStr = JSON.stringify(newAttrs);
    if (oldAttrStr !== newAttrStr) {
      diffs.push({
        field: "Atributos da Build",
        before: `${oldAttrs.length} atributo(s)`,
        after: `${newAttrs.length} atributo(s)`,
        changed: true,
      });
    }
  }

  return diffs;
}
