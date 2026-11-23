# Grid Globe

Unofficial globe of China’s interconnected power grid (State Grid + China Southern Grid), as a **new repo** inspired by [Hydro-Lines](https://github.com/nigelrmccoy-oss/hydro-lines). **This project does not modify hydro-lines.** Not affiliated with State Grid, China Southern Power Grid, or the National Energy Administration.

Version **v0.1.0** — scaffold. v0.1 playable scope (45 UHV corridors, 10–20 bus DC flow, GEM plants, static NEA/Ember dispatch, GCJ-02 warning) is implemented on `gamecoder/grid-globe-v01` via [`queue/v01/`](queue/v01/).

## Why CesiumJS

Hydro-Lines already solved a transmission-map globe with CesiumJS. Grid Globe is the same class of problem (continent-scale corridors, imagery, vector overlays, a coordinate-system warning), so the scaffold uses the official `cesium` npm package and Vite — **not** a copy of the hydro-lines tree or its vendored Cesium.

## Run

```bash
npm install
npm test
npm run dev    # http://127.0.0.1:5188/
```

Work on **nigian**. Kill servers you start. Heavy checks: `flock /tmp/nigian-heavy-tests.lock timeout 900 …`.

## Map cache and OSM

Same cache rules as the other sims: 16 GB LRU, IndexedDB + `navigator.storage.persist()`, version-prefixed keys, cache-first, size + Clear in Options. **No disk/IDB caching of Bing, Cesium ion, or Google 3D Tiles.**

The Ontario Overpass (`http://127.0.0.1:12346/api/interpreter`) covers **Ontario only**. China 500 kV+ OSM queries must use public mirrors. Never touch the overpass-ontario container. ODbL attribution required. After 3 missed tiles a mirror cools down.

## v0.1 model

- 45 UHV corridors in service (NEA Oct 2025: 1× ±1100 kV, 23× ±800 kV, 21× 1000 kV AC). Conflicts in published lengths are flagged, not silently picked.
- 10–20 bus regional equivalent, DC power flow. Branch reactances are **ESTIMATE**.
- Plants from GEM Global Integrated Power Tracker (CC BY 4.0). **Drop TransitionZero NC rows.**
- Static dispatch from NEA / Ember public figures, not a live market.
- Always show the GCJ-02 vs WGS-84 warning. Do not invent a secret offset.

## Licence

MIT for the code. Data keeps ODbL / CC BY 4.0 / source terms. See [SOURCES.md](SOURCES.md).
