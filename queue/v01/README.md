# Grid Globe v0.1 — Game Coder prompt pack

Source of truth: `/home/nig/grid-globe/queue/v01/`. Desktop symlink: `~/Desktop/grid-globe-devstral-prompts`.
Branch: `gamecoder/grid-globe-v01`. Repo: `/home/nig/grid-globe`. **Do not modify `/home/nig/hydro-lines`.**

Enqueue **01–11 only** as `zzzz-grid-NN-<slug>.md` (after `zzzz-air-*` and after `zzz-swo-v06-*`). **Do not enqueue `99-v010-final-gate.md` or this README.**

## Why CesiumJS

Continent-scale UHV corridors, OSM raster, and a GCJ-02 vs WGS-84 warning are the same class of problem as Hydro-Lines. The scaffold uses the official `cesium` npm package. Do not copy hydro-lines sources or its vendored Cesium tree.

## Run order

| # | File | Depends | Task |
|---|---|---|---|
| 01 | `01-cesium-china-view.md` | none | China framing, GCJ-02 warning stays visible |
| 02 | `02-cache-options-ui.md` | none | Options: 16 GB cache size, persist, Clear |
| 03 | `03-osm-500kv.md` | 02 | Public Overpass 500 kV+ (no Ontario extract) |
| 04 | `04-uhv-corridors.md` | none | 45 UHV corridors + CONFLICT lengths |
| 05 | `05-regional-model.md` | 04 | 10–20 bus regional equivalent |
| 06 | `06-dc-flow.md` | 05 | DC flow on that model (reactances ESTIMATE) |
| 07 | `07-gem-plants.md` | none | GEM GIPT plants, drop TransitionZero NC |
| 08 | `08-static-dispatch.md` | 05, 07 | NEA / Ember static dispatch |
| 09 | `09-scada-ui.md` | 04, 06, 08 | Operator panels |
| 10 | `10-attribution-gcj.md` | all | Credits + warning always on |
| 11 | `11-tests-polish.md` | 06 | Tests |
| 99 | `99-v010-final-gate.md` | 01–11 | **Manual. Not for pending/.** |

## Data

See `SOURCES.md`. Do not use Electricity Maps. Do not invent missing UHV lengths; flag CONFLICT when sources disagree. Reactances are ESTIMATE.
