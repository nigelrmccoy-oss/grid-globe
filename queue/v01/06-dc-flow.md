---
repo: /home/nig/grid-globe
branch: gamecoder/grid-globe-v01
files: src/flow.ts tests/run.ts src/model.ts
ctx: 32k
title: GG 06: DC power flow on the regional model
---
# GG 06 · DC flow engine

Depends on: 05. Files you may edit: `src/flow.ts` `tests/run.ts` `src/model.ts` only.

## Goal
`dcFlowAngles` plus a new `branchFlows(model, angles)` returns MW on each branch (`(θi-θj)/x * base`) and a flag when `|flow|` exceeds `limitMw` (if a limit is present). Slack bus angle stays 0. Reactances remain ESTIMATE.

## Current behaviour
- `src/flow.ts` already solves Bθ = P with a 100 MW pu base and has a unit test on a two-bus stub. Keep that test.
- `src/model.ts` should load `data/grid_model.json` after prompt 05.

## Steps
1. Export `branchFlows`. Document the pu base. Do not invent a full AC Newton solver.
2. In `src/model.ts`, export a helper to attach `pMw` later (prompt 08) without breaking 05.
3. In `tests/run.ts`, load the committed 10–20 bus model (read `../data/grid_model.json` via `fs`), run `assertModel` if exported, run a flow with a simple injection (you may temporarily set two buses’ `pMw` in the test only). Assert the slack exists, angles are finite, and energy roughly balances (sum of non-slack P is absorbed by the slack / losses are zero in DC).

## Acceptance
- `npm test` and `npm run build` pass with the new cases.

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
