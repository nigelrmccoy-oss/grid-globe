# Sources — Grid Globe

Public sources only. No API keys. No Electricity Maps (paid licence). Mark reactances, lumped corridors and conflicting published lengths as **ESTIMATE** or **CONFLICT**.

## Official / news figures (China)

- NEA / people.cn, Oct 2025, 45 UHV in service: http://www.people.cn/n3/2025/1030/c90000-20383967.html
- NEA statistical releases (capacity and generation, 2025–26): https://www.nea.gov.cn/ (pages 20260129, 20260212, 20260306 as cited in the research brief)
- GEM UHV tracker (CC BY 4.0): see https://www.gem.wiki and the Global Integrated Power Tracker, https://globalenergymonitor.org/projects/global-integrated-power-tracker
- Drop any TransitionZero row marked non-commercial. Do not relicense GEM data as MIT.

## Conflicts to keep visible

- Changji–Guquan ±1100 kV, 12 GW: 3,304.7 km (CRI) vs 3,324 km (NS Energy) — **CONFLICT**.
- Baihetan–Jiangsu ±800 kV, 8 GW (2022): 2,087 vs 2,080 km — **CONFLICT**.
- Three Gorges ±500 kV HVDC ~3 GW is **not** UHV and must not be counted in the 45.

## OSM and grid geometry

- OpenStreetMap / OpenInfraMap China stats: https://openinframap.org/stats/area/China (~1.24M km lines, many untagged). ODbL. © OpenStreetMap contributors.
- Official 50 kV+ length is much larger (~2.48M km, MapYourGrid): https://mapyourgrid.org/global-grid-data
- OSM tagging notes: https://wiki.openstreetmap.org/wiki/Power_networks/China
- For v0.1 use OSM 500 kV+ plus the 45 UHV corridors, not the full untagged mid-voltage graph.
- Public Overpass mirrors only for China bboxes. The nigian Ontario Overpass is Ontario-only.

## Dispatch and plants

- Ember yearly electricity data, CC BY: https://ember-energy.org/data/yearly-electricity-data
- WRI Global Power Plant Database is stale — prefer GEM GIPT.
- ENTSO-E and EIA-930 are out of scope for China v0.1 (useful later for a global layer).
- PyPSA-Earth / GridKit are ODbL options later; not required for v0.1.
- **Do not use Electricity Maps.**

## Coordinates

OSM and GEM are WGS-84. Official PRC web maps often use GCJ-02. Offsets can be tens to hundreds of metres. This is a grey area of China map law; the sim shows a warning and does not ship a hidden correction table.

## Not used

Electricity Maps; any key-gated API; copying Hydro-Lines data files (start from public sources in this repo).

## China power plants on the map

- `data/plants-cn.json` is every OpenStreetMap `power=plant` inside the OSM China boundary (relation 270056), retrieved 2026-12-26 from a public Overpass mirror. ODbL. © OpenStreetMap contributors.
- Types follow `plant:source`. Pumped storage is hydro with `plant:method=water-pumped-storage` or 抽水蓄能 in the name. Capacity is `plant:output:electricity` when OSM stores a number; otherwise the detail panel says the capacity is not tagged. No capacities were filled in from memory.
- Unnamed solar and wind sites are kept so mapped desert bases that lack a name still show. They are drawn as smaller dots.
- Province / region is Natural Earth 1:10m admin-1 (public domain). A point outside those polygons, often offshore, is labelled with the nearest province.
- GEM GIPT remains the preferred plant source in the notes above, but it is not bundled here. WRI GPPD was not used for this layer.
