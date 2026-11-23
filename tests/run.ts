import assert from 'node:assert/strict';
import { CACHE_VERSION, CACHE_CAP_BYTES, cacheKey, mayPersist } from '../src/map/MapCache.ts';
import { LOCAL_ONTARIO, MISS_LIMIT, bboxIsOntario, defaultMirrors, pickMirrors, recordMiss } from '../src/map/OverpassClient.ts';
import { dcFlowAngles, slackBus } from '../src/flow.ts';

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

if (failed) { console.error(`${failed} failed`); process.exit(1); }
console.log('all tests passed');
