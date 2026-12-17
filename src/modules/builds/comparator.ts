export interface ComparableAttribute {
  categoryName: string;
  attributeName: string | null;
  value: number | null;
}

export interface ComparableBuildData {
  buildId: string;
  postId: string;
  title: string;
  slug: string;
  coverMediaId: string | null;
  primaryPosition: string | null;
  archetype: string | null;
  height: string | null;
  weight: string | null;
  preferredFoot: string | null;
  mode: string | null;
  pointsInvested: number | null;
  pointsRemaining: number | null;
  buildStatusName: string | null;
  buildStatusColor: string | null;
  strengths: string[];
  weaknesses: string[];
  updatedAt: string;
  attributes: ComparableAttribute[];
  playstyles: Array<{ id: string; name: string; variant: "normal" | "plus" }>;
  masteries: Array<{ id: string; name: string; pointsCost: number }>;
  printMediaIds: string[];
}

export interface ComparedAttributeCell {
  buildId: string;
  value: number | null;
  status: "missing" | "best" | "worst" | "equal" | "neutral";
  deltaFromFirst: number | null;
}

export interface ComparedAttributeRow {
  key: string;
  categoryName: string;
  label: string;
  hasDifference: boolean;
  cells: ComparedAttributeCell[];
}

/**
 * Constrói a matriz comparativa de atributos entre 2 ou mais builds.
 * REGRA CRÍTICA: valores null permanecem "missing" ("Não informado") e NUNCA são
 * convertidos em 0 nem usados como menor/maior valor.
 */
export function buildAttributeComparisonMatrix(
  buildsList: Array<{ buildId: string; attributes: ComparableAttribute[] }>,
): ComparedAttributeRow[] {
  const rowKeys = new Map<
    string,
    { categoryName: string; label: string }
  >();
  const lookup = new Map<string, Map<string, number | null>>();

  for (const build of buildsList) {
    const buildMap = new Map<string, number | null>();
    for (const attr of build.attributes) {
      const label = attr.attributeName?.trim() || `${attr.categoryName} (Geral)`;
      const key = `${attr.categoryName.toLowerCase()}::${label.toLowerCase()}`;
      if (!rowKeys.has(key)) {
        rowKeys.set(key, { categoryName: attr.categoryName, label });
      }
      buildMap.set(key, attr.value);
    }
    lookup.set(build.buildId, buildMap);
  }

  const rows: ComparedAttributeRow[] = [];

  for (const [key, meta] of rowKeys.entries()) {
    const values = buildsList.map(
      (b) => lookup.get(b.buildId)?.get(key) ?? null,
    );
    const numericValues = values.filter((v): v is number => v !== null);
    const max = numericValues.length > 0 ? Math.max(...numericValues) : null;
    const min = numericValues.length > 0 ? Math.min(...numericValues) : null;
    const hasDifference =
      numericValues.length >= 2 && max !== null && min !== null && max !== min;
    const firstVal = values[0] ?? null;

    const cells: ComparedAttributeCell[] = buildsList.map((b, idx) => {
      const value = values[idx];
      if (value === null) {
        return {
          buildId: b.buildId,
          value: null,
          status: "missing",
          deltaFromFirst: null,
        };
      }

      const deltaFromFirst =
        idx > 0 && firstVal !== null ? value - firstVal : null;

      if (!hasDifference) {
        return {
          buildId: b.buildId,
          value,
          status: numericValues.length >= 2 ? "equal" : "neutral",
          deltaFromFirst,
        };
      }

      const status =
        value === max ? "best" : value === min ? "worst" : "neutral";
      return {
        buildId: b.buildId,
        value,
        status,
        deltaFromFirst,
      };
    });

    rows.push({
      key,
      categoryName: meta.categoryName,
      label: meta.label,
      hasDifference,
      cells,
    });
  }

  return rows;
}
