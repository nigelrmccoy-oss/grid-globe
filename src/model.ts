/** Regional equivalent model (10–20 buses). Reactances are ESTIMATE. */
import type { GridModel } from './flow';

export async function loadModel(): Promise<GridModel> {
  const resp = await fetch('./data/grid_model.json');
  if (!resp.ok) throw new Error(`Failed to load grid_model.json (${resp.status})`);
  return resp.json() as Promise<GridModel>;
}

/** Attach pMw values to buses without mutating the original model. */
export function withPMw(model: GridModel, pMwById: Record<string, number>): GridModel {
  return {
    buses: model.buses.map(b => ({
      ...b,
      pMw: pMwById[b.id] ?? b.pMw
    })),
    branches: model.branches
  };
}

export function assertModel(model: GridModel): void {
  const busIds = new Set(model.buses.map(b => b.id));
  const slackCount = model.buses.filter(b => b.slack).length;
  const busCount = model.buses.length;

  if (busCount < 8 || busCount > 20) {
    throw new Error(`Bus count must be 8–20, got ${busCount}`);
  }

  if (slackCount !== 1) {
    throw new Error(`Exactly one slack bus required, got ${slackCount}`);
  }

  for (const br of model.branches) {
    if (!busIds.has(br.from)) {
      throw new Error(`Branch from bus ${br.from} not found`);
    }
    if (!busIds.has(br.to)) {
      throw new Error(`Branch to bus ${br.to} not found`);
    }
  }
}
