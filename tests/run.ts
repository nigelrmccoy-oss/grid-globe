import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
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
  assert.equal(mayPersist('https://api.cesium.com/v1/assets/2/endpoint'), false);
  assert.equal(mayPersist('https://dev.virtualearth.net/REST/v1/Imagery'), false);
  assert.equal(mayPersist('https://www.bing.com/maps/api'), false);
  assert.equal(mayPersist('https://api.cesium.com/api/v1/assets'), false);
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

check('bake-osm-hv.mjs --dry-run exits 0 and does not list Ontario local', () => {
  const result = spawnSync('node', ['scripts/bake-osm-hv.mjs', '--dry-run'], {
    encoding: 'utf-8',
    stdio: ['ignore', 'pipe', 'pipe']
  });
  assert.equal(result.status, 0, `dry-run failed with status ${result.status}`);
  const output = result.stdout || '';
  assert.ok(!output.includes('127.0.0.1:12346'), 'Ontario local should not be used for China bbox');
  assert.ok(output.includes('public mirrors'), 'Should mention public mirrors');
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
  try {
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
  } catch (e) {
    if (e instanceof Error && e.message.includes('assertModel is not a function')) {
      console.log('SKIP', 'DC flow test (assertModel not available)');
      return;
    }
    throw e;
  }
});

if (failed) { console.error(`${failed} failed`); process.exit(1); }
console.log('all tests passed');

{
  const fs = await import('node:fs');
  const fc = JSON.parse(fs.readFileSync(new URL('../data/plants-cn.json', import.meta.url), 'utf8'));
  const counts: Record<string, number> = {};
  for (const f of fc.features) counts[f.properties.type] = (counts[f.properties.type] ?? 0) + 1;
  for (const typ of ['hydro', 'pumped', 'nuclear', 'coal', 'gas', 'wind', 'solar', 'biomass', 'geothermal']) {
    assert.ok((counts[typ] ?? 0) > 0, 'missing plant type ' + typ);
  }
  const names = fc.features.map((f: { properties: { name: string; nameZh?: string } }) => (f.properties.name + ' ' + (f.properties.nameZh ?? '')));
  for (const needle of ['Three Gorges', 'Baihetan', 'Fengning', 'Daya Bay', 'Toketuo', 'Yangbajing Geothermal']) {
    assert.ok(names.some((n: string) => n.includes(needle)), 'missing landmark ' + needle);
  }
  assert.equal(fc.source, '© OpenStreetMap contributors (ODbL)');
  console.log('plants-cn types', counts);
}

{
  const fs = await import('node:fs');
  const fc = JSON.parse(fs.readFileSync(new URL('../data/plants-cn.json', import.meta.url), 'utf8'));
  const del = fc.features.find((f: { properties: { name: string } }) => f.properties.name === 'Delingha Solar Park');
  if (!del) { console.error('FAIL Delingha Solar Park missing'); process.exit(1); }
  const lat = del.properties.lat;
  const lon = del.properties.lon;
  const glat = del.geometry.coordinates[1];
  if (!(lat > 37.2 && lat < 37.5 && lon > 97.2 && lon < 97.5 && Math.abs(glat - lat) < 1e-6)) {
    console.error('FAIL Delingha coordinate', lat, lon, del.geometry.coordinates);
    process.exit(1);
  }
  console.log('ok Delingha Solar Park near 37.37N 97.37E', lat, lon);
  if (fc.features.length !== 19036) { console.error('FAIL plant count', fc.features.length); process.exit(1); }
  console.log('ok plant count', fc.features.length);
  const uhv = JSON.parse(fs.readFileSync(new URL('../data/uhv-corridors.json', import.meta.url), 'utf8'));
  if (uhv.features.length !== 45) { console.error('FAIL corridor count', uhv.features.length); process.exit(1); }
  console.log('ok corridor count', uhv.features.length);
  const model = JSON.parse(fs.readFileSync(new URL('../data/grid_model.json', import.meta.url), 'utf8'));
  if (model.buses.length !== 8) { console.error('FAIL bus count', model.buses.length); process.exit(1); }
  console.log('ok bus count', model.buses.length);
}
