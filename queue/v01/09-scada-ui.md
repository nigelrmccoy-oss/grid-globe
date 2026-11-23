---
repo: /home/nig/grid-globe
branch: gamecoder/grid-globe-v01
files: src/ui/desk.ts src/main.ts src/style.css
read: src/uhv.ts src/model.ts src/flow.ts src/dispatch.ts
ctx: 32k
title: GG 09: UHV / bus / dispatch operator panels
---
# GG 09 · Operator SCADA panels

Depends on: 04, 06, 08. Files you may edit: `src/ui/desk.ts` `src/main.ts` `src/style.css` only.

## Goal
The HUD shows `N / 45` UHV corridors, bus count, and `static` dispatch. Picking a corridor or bus opens a faceplate with voltage, rating, length (and CONFLICT text when present), or P / angle / overload. Geometry that is null is listed but not drawn as a fake straight line across China unless tagged ESTIMATE and you already have terminals *and* a documented ESTIMATE policy (prompt 04 preferred empty geometry — honour that: no silent great-circle).

## Steps
1. Implement `bindDesk` and hook it from `src/main.ts`. Draw only corridors that have real or explicitly ESTIMATE geometry. Use Cesium polylines/entities already available; no new npm packages.
2. `#kpiUhv`, `#kpiBuses`, `#kpiDispatch` must update from loaded data (or stay `0 / 45` if the JSON is still short — but the denominator is 45).
3. Faceplate includes `Source:` and ESTIMATE / CONFLICT labels.

## Acceptance
- `npm test` and `npm run build` pass.
- GCJ warning remains visible.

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
