---
repo: /home/nig/grid-globe
branch: gamecoder/grid-globe-v01
files: data/grid_model.json src/model.ts
read: src/flow.ts SOURCES.md
ctx: 32k
title: GG 05: 10–20 bus regional equivalent
---
# GG 05 · Regional equivalent (10–20 buses)

Depends on: 04. Files you may edit: `data/grid_model.json` `src/model.ts` only.

## Goal
A 10–20 bus DC-flow model represents State Grid’s regional planning grids plus China Southern Grid (Guangdong, Guangxi, Yunnan, Guizhou, Hainan). This is a **planning equivalent**, not a complete 26-province node-breaker model. Branch reactances are **ESTIMATE**. Tie lines should include a few UHV interfaces as branches with `limitMw` from public ratings when known, otherwise null + ESTIMATE.

## Current behaviour
- `data/grid_model.json` is `{ "buses": [], "branches": [] }`. `src/model.ts` is a stub. `src/flow.ts` already implements `dcFlowAngles` / `slackBus` (do not edit `flow.ts` here).

## Steps
1. Choose 10–20 bus names that a reader can map to regions (e.g. Northwest, North, Northeast, Central, East, Southwest, plus CSG, and a few province lumps if needed). Mark one slack bus.
2. `pMw` on buses is a placeholder until prompt 08 (can be 0). Document that in a `$comment`.
3. `src/model.ts`: `loadModel()`, `assertModel(model)` (unique ids, every branch end exists, exactly one slack, bus count in 10–20).

## Acceptance
- `assertModel` would throw on the empty file; the committed file must pass it.
- `npm run build` passes.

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
