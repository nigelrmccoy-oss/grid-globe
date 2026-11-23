---
repo: /home/nig/grid-globe
branch: gamecoder/grid-globe-v01
files: scripts/bake-uhv.mjs src/uhv.ts data/uhv-corridors.json
read: SOURCES.md docs/research-brief.md
ctx: 32k
title: GG 04: 45 UHV corridors with CONFLICT lengths
---
# GG 04 · The 45 UHV corridors

Depends on: none. Files you may edit: `scripts/bake-uhv.mjs` `src/uhv.ts` `data/uhv-corridors.json` only.

## Goal
A committed JSON list aims at **45 UHV corridors in service** as of the NEA Oct 2025 public figure: **1× ±1100 kV, 23× ±800 kV, 21× 1000 kV AC**. UHV DC length is cited as >40,000 km and W-E transfer >340 GW at the system level — do not invent a per-line share that sums back to those totals unless the source says so.

**CONFLICT (keep both, do not silently pick one):**
- Changji–Guquan ±1100 kV, 12 GW: 3,304.7 km (CRI) vs 3,324 km (NS Energy).
- Baihetan–Jiangsu ±800 kV, 8 GW (2022): 2,087 vs 2,080 km.

**Not UHV:** Three Gorges ±500 kV HVDC ~3 GW must not be counted in the 45.

If a corridor’s path or length is not in a public source you can cite in SOURCES (you cannot edit SOURCES.md here — put `source` and `sourceUrl` on each JSON feature), **leave geometry empty** rather than guessing a great-circle. Routes may be ESTIMATE when a source gives terminals only.

## Current behaviour
- `data/uhv-corridors.json` is an empty FeatureCollection. `scripts/bake-uhv.mjs` is a stub.

## Steps
1. Design the JSON: name, voltage_kv, polarity (AC/DC), rating_gw (nullable), length_km (nullable), length_conflict (array of {km, source}), in_service (bool or year), terminals[], geometry (LineString or null), `estimate`, `notes`.
2. Fill as many of the 45 as you can from well-known public GEM / NEA / people.cn names without inventing kilometres. It is acceptable for v0.1 if the file contains all **named** corridors you can support plus a `missing_count` field so the HUD can say `N / 45`. Do not pad with fake names.
3. `src/uhv.ts`: `loadCorridors()`, `countInService()`, `conflictNotes()`.
4. `scripts/bake-uhv.mjs --dry-run` exits 0. A live bake may only refresh from a cited public page if it can do so without a key and without scraping behind a login; otherwise dry-run is enough and the committed JSON is the source of truth.

## Acceptance
- Changji–Guquan and Baihetan–Jiangsu carry CONFLICT length arrays. Three Gorges ±500 is absent from the UHV count.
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
