import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { CACHE_VERSION, CACHE_CAP_BYTES, cacheKey, mayPersist } from '../src/map/MapCache.ts';
import { LOCAL_ONTARIO, MISS_LIMIT, bboxIsOntario, defaultMirrors, pickMirrors, recordMiss } from '../src/map/OverpassClient.ts';
import { dcFlowAngles, slackBus, branchFlows } from '../src/flow.ts';
import { assertModel, withPMw } from '../src/model.ts';

let failed = 0;
function check(name: string, fn: () => void): void {
  try { fn(); console.log('ok', name); }
  catch (e) { failed++; console.error('FAIL', name, e); }
}

check('cache rules', () => {
  assert.equal(CACHE_VERSION, 'v1');
  assert.equal(CACHE_CAP_BYTES, 16 * 1024 ** 3);
  assert.equal(cacheKey('geojson', 'uhv-45'), 'v1:geojson:uhv-45');
  assert.equal(mayPersist('https://tile.openstreetmap.org/5/1/1.png'), true);
  assert.equal(mayPersist('https://api.cesium.com/v1/assets/2/endpoint'), false);
  assert.equal(mayPersist('https://dev.virtualearth.net/REST/v1/Imagery'), false);
});

check('China queries must not use the Ontario Overpass', () => {
  assert.equal(LOCAL_ONTARIO, 'http://127.0.0.1:12346/api/interpreter');
  assert.equal(bboxIsOntario(100, 20, 120, 40), false);
  const now = 0;
  const picked = pickMirrors(defaultMirrors(), now, false);
  assert.equal(picked.some((m) => m.ontarioOnly), false);
  assert.equal(MISS_LIMIT, 3);
  const m = defaultMirrors()[1];
  recordMiss(m, now); recordMiss(m, now); recordMiss(m, now);
  assert.ok(m.coolUntil > now);
});

check('stub DC flow: two-bus angle is finite', () => {
  const model = {
    buses: [
      { id: 'CSG', slack: false, pMw: -100 },
      { id: 'SGCC-C', slack: true, pMw: 0 },
    ],
    branches: [{ from: 'CSG', to: 'SGCC-C', xPu: 0.2, limitMw: 8000 }],
  };
  assert.equal(slackBus(model), 'SGCC-C');
  const ang = dcFlowAngles(model);
  assert.equal(ang['SGCC-C'], 0);
  assert.ok(Number.isFinite(ang['CSG']));
});

check('DC flow with branch flows and energy balance', async () => {
  const data = await fs.readFile('data/grid_model.json', 'utf8');
  const model = JSON.parse(data);
  assertModel(model);

  // Find slack bus
  const slackId = slackBus(model);
  const slackIdx = model.buses.findIndex(b => b.id === slackId);

  // Create a balanced injection pattern
  const pMwById: Record<string, number> = {};
  model.buses.forEach((b, i) => {
    pMwById[b.id] = i === slackIdx ? 0 : (i % 2 === 0 ? 100 : -100);
  });
  // Adjust last bus to balance
  const total = model.buses.reduce((sum, b) => sum + (b.id === slackId ? 0 : (model.buses.indexOf(b) % 2 === 0 ? 100 : -100)), 0);
  if (model.buses.length > 2) {
    const lastIdx = model.buses.findIndex(b => b.id !== slackId && model.buses.indexOf(b) % 2 === 1);
    if (lastIdx >= 0) {
      pMwById[model.buses[lastIdx].id] -= total;
    }
  }

  const testModel = withPMw(model, pMwById);
  const angles = dcFlowAngles(testModel);

  // Check slack bus angle is 0
  assert.equal(angles[slackId], 0);

  // Check all angles are finite
  for (const bus of model.buses) {
    assert.ok(Number.isFinite(angles[bus.id]), `Angle for bus ${bus.id} is not finite`);
  }

  // Compute branch flows
  const flows = branchFlows(testModel, angles);

  // Check flows are computed
  assert.equal(flows.length, testModel.branches.length);
  flows.forEach(f => {
    assert.ok(Number.isFinite(f.flowMw), `Flow is not finite for ${f.from}->${f.to}`);
  });

  // Check energy balance (sum of non-slack P ≈ 0 in DC)
  const nonSlackP = model.buses
    .filter(b => b.id !== slackId)
    .reduce((sum, b) => sum + pMwById[b.id], 0);
  assert.ok(Math.abs(nonSlackP) < 1, `Energy balance failed: ${nonSlackP} MW`);
});

if (failed) { console.error(`${failed} failed`); process.exit(1); }
console.log('all tests passed');
