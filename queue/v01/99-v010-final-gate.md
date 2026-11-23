# GG 99 · v0.1.0 manual final gate

**Do not copy this file into pending/.** The daemon never pushes and never commits to `main`. Do not touch hydro-lines.

After 01–11 on `gamecoder/grid-globe-v01`:

1. `flock /tmp/nigian-heavy-tests.lock timeout 900 bash -lc 'cd /home/nig/grid-globe && npm test && npm run build'`
2. Dry-run all `scripts/bake-*.mjs`. China bakes must not target the Ontario Overpass.
3. Optional playtest on port 5188; then kill the server. Check GCJ warning, Options Clear, UHV CONFLICT text, ESTIMATE reactances, no Electricity Maps, no Ion token.
4. Human review of SOURCES.md. Nigel (or the owning bot, if asked) merges/pushes and may tag `v0.1.0`.
