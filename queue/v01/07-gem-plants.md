---
repo: /home/nig/grid-globe
branch: gamecoder/grid-globe-v01
files: scripts/bake-gem-plants.mjs src/plants.ts
read: SOURCES.md
ctx: 32k
title: GG 07: GEM plants, drop TransitionZero NC rows
---
# GG 07 · GEM Global Integrated Power Tracker

Depends on: none. Files you may edit: `scripts/bake-gem-plants.mjs` `src/plants.ts` only.

## Goal
Plants in China can be loaded from GEM GIPT, **CC BY 4.0**: https://globalenergymonitor.org/projects/global-integrated-power-tracker . **Drop TransitionZero rows that are non-commercial / NC.** Do not relicense GEM data as MIT. A `--dry-run` path writes nothing and uses no network. A tiny committed demo list (if you must put data in `src/plants.ts`) should be clearly a demo, or omit coordinates you do not have.

## Steps
1. `src/plants.ts`: `Plant` type (name, lon, lat, fuel, capMw, status, `source: 'GEM'`, `dropped?: boolean`). `parseGipt(rows)` **filters out** TransitionZero NC. Export `credit()` → `GEM Global Integrated Power Tracker (CC BY 4.0)`.
2. `scripts/bake-gem-plants.mjs --dry-run` prints the GEM project URL and the NC drop rule, exits 0. A live run may download a public CSV/Excel if no key is required and write `data/plants-cn.json` via temp+rename, dropping NC rows. If the file is huge, filter to China and a capacity floor (e.g. ≥ 500 MW) so v0.1 stays light; document the floor as a v0.1 LOD choice, not as “China has no smaller plants”.

## Acceptance
- The parser drops a fixture row marked TransitionZero NC.
- `npm run build` passes. No Electricity Maps, no WRI-only path as the primary list (WRI GPPD is stale).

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
