---
repo: /home/nig/grid-globe
branch: gamecoder/grid-globe-v01
files: src/ui/options.ts index.html src/style.css
read: src/map/MapCache.ts
ctx: 32k
title: GG 02: Options panel cache size and Clear
---
# GG 02 · Options: 16 GB cache, persist, Clear

Depends on: none (MapCache already exists). Files you may edit: `src/ui/options.ts` `index.html` `src/style.css` only.

## Goal
Options shows map-cache size of **16 GB**, tile count, persistent-storage grant, a notice, and Clear. The panel states that Bing, Cesium ion and Google 3D Tiles are never written to IndexedDB or an exe disk folder. OSM and other persistable layers may be cached; Ion/Bing/Google 3D Tiles use HTTP headers only.

## Current behaviour
- The IDs `#optBtn`, `#options`, `#mcSize`, `#mcCount`, `#mcPersist`, `#mcNotice`, `#mcClear` and `bindOptions` already exist. Polish wording and number formatting (KB/MB one decimal, GB two; after Clear, `0 B of 16 GB` and count `0`).

## Steps
1. Tighten the cache note in `index.html` as above.
2. In `src/ui/options.ts`, refresh after Clear; show `cacheNotice`.
3. Keep `#gcjWarn` visible (do not cover it completely with `#options`).

## Acceptance
- `npm test` and `npm run build` pass. No new dependencies.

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
