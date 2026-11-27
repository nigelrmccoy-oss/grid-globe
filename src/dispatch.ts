import type { GridModel } from './flow';

export type Dispatch = {
  year: number;
  notes: string;
  sources: Array<{
    url: string;
    description: string;
    license: string;
  }>;
  totals: {
    capacityGw: {
      total: number;
      solar: number;
      wind: number;
      hydro: number;
      thermal: number;
    };
    generationTwh: {
      total: number;
      solar: number;
      wind: number;
      hydro: number;
      thermal: number;
    };
  };
  regions: Array<{
    id: string;
    pMw: number | null;
    capacityGw?: {
      solar?: number;
      wind?: number;
      hydro?: number;
      thermal?: number;
    };
    estimate: string;
  }>;
};

export async function loadDispatch(): Promise<Dispatch> {
  const resp = await fetch('/data/dispatch.json');
  return resp.json() as Promise<Dispatch>;
}

export function applyDispatch(model: GridModel, dispatch: Dispatch): GridModel {
  // Create a copy of the model
  const buses = model.buses.map(b => ({
    ...b,
    pMw: b.pMw // Keep original pMw values
  }));

  // Apply dispatch values if available
  for (const region of dispatch.regions) {
    const bus = buses.find(b => b.id === region.id);
    if (bus && region.pMw !== null && region.pMw !== undefined) {
      bus.pMw = region.pMw;
    }
  }

  return {
    buses,
    branches: model.branches
  };
}
