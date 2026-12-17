export interface CalculableMastery {
  id: string;
  name: string;
  pointsCost: number;
  requiresIds: string[];
}

export interface MasteryCalculationResult {
  availablePoints: number;
  usedPoints: number;
  remainingPoints: number;
  isOverLimit: boolean;
  overLimitBy: number;
  missingDependencies: Array<{
    masteryId: string;
    masteryName: string;
    missingRequiredIds: string[];
    missingRequiredNames: string[];
  }>;
}

export function calculateMasterySelection(input: {
  masteries: CalculableMastery[];
  availablePoints: number;
  selectedIds: string[];
}): MasteryCalculationResult {
  const byId = new Map(input.masteries.map((m) => [m.id, m]));
  const selectedSet = new Set(input.selectedIds.filter((id) => byId.has(id)));

  let usedPoints = 0;
  const missingDependencies: MasteryCalculationResult["missingDependencies"] = [];

  for (const id of selectedSet) {
    const mastery = byId.get(id);
    if (!mastery) continue;
    usedPoints += mastery.pointsCost;

    const missingIds = mastery.requiresIds.filter(
      (reqId) => byId.has(reqId) && !selectedSet.has(reqId),
    );
    if (missingIds.length > 0) {
      missingDependencies.push({
        masteryId: mastery.id,
        masteryName: mastery.name,
        missingRequiredIds: missingIds,
        missingRequiredNames: missingIds.map((reqId) => byId.get(reqId)?.name || reqId),
      });
    }
  }

  const safeAvailable = Math.max(0, Math.floor(input.availablePoints || 0));
  const remainingPoints = safeAvailable - usedPoints;
  const isOverLimit = remainingPoints < 0;

  return {
    availablePoints: safeAvailable,
    usedPoints,
    remainingPoints,
    isOverLimit,
    overLimitBy: isOverLimit ? Math.abs(remainingPoints) : 0,
    missingDependencies,
  };
}

/**
 * Seleciona uma maestria e todos os seus pré-requisitos recursivamente (com proteção contra ciclos).
 */
export function selectMasteryWithDependencies(input: {
  masteryId: string;
  selectedIds: string[];
  masteries: CalculableMastery[];
}): string[] {
  const byId = new Map(input.masteries.map((m) => [m.id, m]));
  const next = new Set(input.selectedIds);
  const visited = new Set<string>();

  function visit(id: string) {
    if (visited.has(id)) return;
    visited.add(id);
    const mastery = byId.get(id);
    if (!mastery) return;
    next.add(id);
    for (const reqId of mastery.requiresIds) {
      visit(reqId);
    }
  }

  visit(input.masteryId);
  return [...next];
}

/**
 * Remove uma maestria e qualquer outra maestria que dependa dela.
 */
export function deselectMasteryWithDependents(input: {
  masteryId: string;
  selectedIds: string[];
  masteries: CalculableMastery[];
}): { nextSelectedIds: string[]; removedDependentNames: string[] } {
  const next = new Set(input.selectedIds);
  const removedDependentNames: string[] = [];
  const queue = [input.masteryId];
  const visited = new Set<string>();

  while (queue.length > 0) {
    const current = queue.shift()!;
    if (visited.has(current)) continue;
    visited.add(current);
    next.delete(current);

    for (const m of input.masteries) {
      if (next.has(m.id) && m.requiresIds.includes(current)) {
        removedDependentNames.push(m.name);
        queue.push(m.id);
      }
    }
  }

  return {
    nextSelectedIds: [...next],
    removedDependentNames,
  };
}
