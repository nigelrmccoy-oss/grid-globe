---
repo: /home/nig/grid-globe
branch: gamecoder/grid-globe-v01
files: src/main.ts src/style.css index.html
ctx: 32k
title: GG 01: China framing and visible GCJ-02 warning
---
# GG 01 · China view and coordinate warning

Depends on: none. Files you may edit: `src/main.ts` `src/style.css` `index.html` only.

## Goal
The Cesium camera opens over China (roughly lon 104°, lat 35°, a few thousand km up) with OSM raster (ODbL), **no Cesium Ion token**, **no Bing default**. The GCJ-02 vs WGS-84 warning stays visible for the whole session. Terrain is the ellipsoid (no Cesium World Terrain / Google 3D Tiles).

## Current behaviour
- `src/main.ts` already constructs a Viewer with `baseLayer: ImageryLayer(OpenStreetMapImageryProvider)`, empty Ion token, `EllipsoidTerrainProvider`, camera at 104°E, 35°N, 4,800 km, and a `#gcjWarn` banner in `index.html`.
- Tighten: make sure the warning cannot be dismissed into a forgotten state (no “don’t show again” that hides it permanently). Keep `requestRenderMode` if already set.
- Do not persist OSM tiles in a way that violates mayPersist — OSM **may** be cached by MapCache later; Bing/Ion/Google 3D Tiles must not.

## Steps
1. Confirm `Cesium.Ion.defaultAccessToken` is an empty string and that no Ion imagery or terrain is requested. If the Viewer would try Ion without a token, keep OSM only.
2. In `src/style.css` / `index.html`, keep `#gcjWarn` on screen (bottom centre is fine) with the existing meaning: OSM and GEM are WGS-84; official PRC maps may use GCJ-02; this project does not apply a secret offset. Do not add a GCJ conversion table.
3. Optional: a slightly tighter heading in `#top` so the unofficial / not-affiliated sentence remains visible. Do not add new npm dependencies.

## Acceptance
- `npm test` and `npm run build` pass.
- Warning text is still in the built `index.html` or is created at runtime and not removable.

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
