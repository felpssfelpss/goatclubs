import { describe, expect, it } from "vitest";
import { computeVersionDiff } from "./versions";

describe("computeVersionDiff", () => {
  it("detects changes in title, summary, content, and build snapshots", () => {
    const diffs = computeVersionDiff(
      {
        versionLabel: "v1.0",
        title: "Build ATA v1",
        summary: "Resumo antigo",
        contentJson: {
          type: "doc",
          content: [{ type: "paragraph", content: [{ type: "text", text: "Texto antigo" }] }],
        },
        buildSnapshotJson: { primaryPosition: "ATA", height: "1,78m" },
      },
      {
        versionLabel: "v2.0",
        title: "Build ATA v2",
        summary: "Resumo antigo",
        contentJson: {
          type: "doc",
          content: [{ type: "paragraph", content: [{ type: "text", text: "Texto atualizado" }] }],
        },
        buildSnapshotJson: { primaryPosition: "ATA", height: "1,82m" },
      },
    );

    const byField = new Map(diffs.map((d) => [d.field, d]));
    expect(byField.get("Título")?.changed).toBe(true);
    expect(byField.get("Resumo")?.changed).toBe(false);
    expect(byField.get("Texto do conteúdo")?.changed).toBe(true);
    expect(byField.get("Altura")).toMatchObject({
      before: "1,78m",
      after: "1,82m",
      changed: true,
    });
  });
});
