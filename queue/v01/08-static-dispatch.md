---
repo: /home/nig/grid-globe
branch: gamecoder/grid-globe-v01
files: scripts/bake-dispatch.mjs src/dispatch.ts data/dispatch.json
read: SOURCES.md data/grid_model.json
ctx: 32k
title: GG 08: Static NEA / Ember dispatch
---
# GG 08 · Static dispatch from NEA / Ember

Depends on: 05, 07. Files you may edit: `scripts/bake-dispatch.mjs` `src/dispatch.ts` `data/dispatch.json` only.

## Goal
A **static** regional dispatch snapshot, not a live market. Public figures from the brief (treat as context; keep citations in JSON fields): 2025 capacity about 3,890 GW (solar 1,200, wind 640, hydro 450); renewables generation about 3,990 TWh (hydro 1,460, solar 1,170, wind 1,130); thermal generation about 6,300 TWh. Allocate to the 10–20 buses only with a documented ESTIMATE method (e.g. proportional to regional capacity if you have a public table; otherwise leave per-bus values null and store only national totals). **Do not use Electricity Maps.**

## Current behaviour
- `data/dispatch.json` has empty `regions`.

## Steps
1. Shape `data/dispatch.json` with national totals, units (GW / TWh), `source` URLs (NEA / Ember CC BY), `estimate` flags, and optional per-bus `pMw`.
2. `src/dispatch.ts`: `loadDispatch()`, `applyDispatch(model, dispatch)` that returns a copy of the grid model with `pMw` filled when possible.
3. `scripts/bake-dispatch.mjs --dry-run` exits 0, prints Ember https://ember-energy.org/data/yearly-electricity-data and NEA, no network required for tests.

## Acceptance
- JSON cites sources. Electricity Maps is not referenced as a used source.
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
