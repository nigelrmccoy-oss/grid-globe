---
repo: /home/nig/grid-globe
branch: gamecoder/grid-globe-v01
files: SOURCES.md index.html src/main.ts
ctx: 32k
title: GG 10: Attribution and GCJ-02 warning
---
# GG 10 · Credits and coordinate warning

Depends on: prior data prompts. Files you may edit: `SOURCES.md` `index.html` `src/main.ts` only.

## Goal
Footer always has © OpenStreetMap contributors, GEM CC BY 4.0, Ember CC BY when used, NEA public releases, and a SOURCES.md pointer. `#gcjWarn` cannot be hidden for the session. SOURCES.md records CONFLICT pairs and “Electricity Maps: not used”.

## Steps
1. Reconcile footer strings in `index.html` and `src/main.ts`.
2. Update SOURCES.md “used in” notes for layers that landed. Keep the GCJ-02 legal grey-area wording factual; do not add an offset table.
3. Do not copy hydro-lines data files into this repo.

## Acceptance
- `npm run build` passes. Warning still present.

## Current behaviour
- `#gcjWarn` is a fixed banner in `index.html`. The footer string is set both in HTML and at the end of `src/main.ts` — they can drift.
- `SOURCES.md` already lists NEA / people.cn, GEM, Ember, OpenInfraMap, MapYourGrid, CONFLICT pairs, and “Do not use Electricity Maps.” After later prompts, some layers may be “used in” the HUD; others may still be unused. Be accurate.

## Exact footer requirements
The visible footer must include, in some order:
- © OpenStreetMap contributors (ODbL)
- GEM Global Integrated Power Tracker (CC BY 4.0)
- Ember (CC BY) if dispatch used Ember figures
- NEA public releases
- “See SOURCES.md.”
It must not mention Electricity Maps as a data source, must not mention a Cesium ion asset id, and must not claim official State Grid / CSG affiliation.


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
