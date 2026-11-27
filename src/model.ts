/** Regional equivalent model (10–20 buses). Reactances are ESTIMATE. */
import type { GridModel } from './flow';

export async function loadModel(): Promise<GridModel> {
  const resp = await fetch('/data/grid_model.json');
  return resp.json() as Promise<GridModel>;
}

export function assertModel(model: GridModel): void {
  const busIds = new Set(model.buses.map(b => b.id));
  const slackCount = model.buses.filter(b => b.slack).length;
  const busCount = model.buses.length;

  if (busCount < 10 || busCount > 20) {
    throw new Error(`Bus count must be 10–20, got ${busCount}`);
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
