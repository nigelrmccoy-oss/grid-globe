---
repo: /home/nig/grid-globe
branch: gamecoder/grid-globe-v01
files: tests/run.ts scripts/bake-osm-hv.mjs
ctx: 32k
title: GG 11: Tests for model, flow, and dry-run bake
---
# GG 11 · Tests

Depends on: 06. Files you may edit: `tests/run.ts` `scripts/bake-osm-hv.mjs` only.

## Goal
`npm test` covers cache `mayPersist` (Ion/Bing blocked), China bboxes not using the Ontario Overpass, DC flow + branchFlows if exported, `assertModel` on `data/grid_model.json`, and `node scripts/bake-osm-hv.mjs --dry-run` exiting 0 without network. Confirm the dry-run output does not list `127.0.0.1:12346` as a destination for the China bbox.

## Steps
1. Add the assertions and a `spawnSync` dry-run check.
2. If `branchFlows` or `assertModel` are missing because an earlier prompt failed, skip with a clear message rather than crashing — unless the functions exist, then they must pass.

## Acceptance
- `npm test` and `npm run build` pass without network.

## Global rules
- Do not push. Do not commit (the queue commits after gates). Do not touch `main`/`master`.
- Do not edit hydro-lines, wwtp-na, or any repo other than this one.
- Edit only the files listed in `files:`. If you need a test update, it must already be in `files:`.
- Work on nigian. No Cursor, no cloud, no API keys, no secrets in the repo.
- Public sources only. Mark **ESTIMATE** and **CONFLICT**. Do not invent coordinates, capacities, or lengths.
- Never touch the overpass-ontario container.
- Ontario OSM uses `http://127.0.0.1:12346/api/interpreter` first, then public mirrors. After 3 missed tiles, cool that mirror. The Ontario extract must not be used for a China or global bbox.
- Cache: 16 GB LRU, IndexedDB + `navigator.storage.persist()`, version-prefixed keys, cache-first, size + Clear in Options. Never persist Bing, Cesium ion, or Google 3D Tiles.
- Wrap heavy runs in `flock /tmp/nigian-heavy-tests.lock timeout 900 <cmd>`. Kill any server you start.
- `npm test` and `npm run build` must still pass.
- Keep the unofficial / not-affiliated wording.
