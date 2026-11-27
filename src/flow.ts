/** Very small DC power-flow helper (reactances are ESTIMATE until a bake fills them). */
export type Bus = { id: string; slack?: boolean; pMw: number };
export type Branch = { from: string; to: string; xPu: number; limitMw: number };
export type GridModel = { buses: Bus[]; branches: Branch[] };

export function slackBus(model: GridModel): string {
  const s = model.buses.find((b) => b.slack) ?? model.buses[0];
  if (!s) throw new Error('no buses');
  return s.id;
}

/** Solve B θ = P for non-slack buses. Returns voltage angles in radians. */
export function dcFlowAngles(model: GridModel): Record<string, number> {
  const slack = slackBus(model);
  const ids = model.buses.map((b) => b.id).filter((id) => id !== slack);
  const idx = new Map(ids.map((id, i) => [id, i] as const));
  const n = ids.length;
  const B = Array.from({ length: n }, () => Array(n).fill(0));
  for (const br of model.branches) {
    const b = 1 / Math.max(br.xPu, 1e-6);
    const i = idx.get(br.from);
    const j = idx.get(br.to);
    if (i !== undefined) { B[i][i] += b; if (j !== undefined) { B[i][j] -= b; B[j][i] -= b; } }
    if (j !== undefined) B[j][j] += b;
  }
  const pOf = new Map(model.buses.map((b) => [b.id, b.pMw] as const));
  const P = ids.map((id) => (pOf.get(id) ?? 0) / 100); // rough MW → pu on 100 MW
  const θ = solve(B, P);
  const out: Record<string, number> = { [slack]: 0 };
  ids.forEach((id, i) => { out[id] = θ[i]; });
  return out;
}

/** Compute branch flows from angles. Base is 100 MW (ESTIMATE). Returns MW and overlimit flag. */
export function branchFlows(model: GridModel, angles: Record<string, number>): Array<{ from: string; to: string; flowMw: number; overLimit: boolean }> {
  const baseMw = 100; // ESTIMATE base for DC flow calculations
  return model.branches.map((br) => {
    const θi = angles[br.from] ?? 0;
    const θj = angles[br.to] ?? 0;
    const flowPu = (θi - θj) / br.xPu;
    const flowMw = flowPu * baseMw;
    const overLimit = br.limitMw > 0 && Math.abs(flowMw) > br.limitMw;
    return { from: br.from, to: br.to, flowMw, overLimit };
  });
}

function solve(A: number[][], b: number[]): number[] {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]]);
  for (let i = 0; i < n; i++) {
    let piv = i;
    for (let r = i + 1; r < n; r++) if (Math.abs(M[r][i]) > Math.abs(M[piv][i])) piv = r;
    [M[i], M[piv]] = [M[piv], M[i]];
    const diag = M[i][i] || 1e-12;
    for (let c = i; c <= n; c++) M[i][c] /= diag;
    for (let r = 0; r < n; r++) {
      if (r === i) continue;
      const f = M[r][i];
      for (let c = i; c <= n; c++) M[r][c] -= f * M[i][c];
    }
  }
  return M.map((row) => row[n]);
}
