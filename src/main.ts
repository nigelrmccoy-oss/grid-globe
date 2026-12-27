import * as Cesium from 'cesium';
import { bindCache } from './map/MapCache.ts';
import { bindOptions, bindOverlayToggles } from './ui/options.ts';
import { bindDesk } from './ui/desk.ts';
import { ODBL_CREDIT } from './map/OverpassClient.ts';
import { loadModel } from './model.ts';
import { loadDispatch } from './dispatch.ts';
import { loadCorridors } from './uhv.ts';
import { drawPlants, loadPlants } from './plant-layer.ts';
import { mountHelp } from './help.ts';
import { bindSearch } from './search.ts';
import { bindPulses } from './pulses.ts';
import 'cesium/Build/Cesium/Widgets/widgets.css';

const cache = bindCache('grid-globe-map');
mountHelp();

// Why Cesium: this is a globe-scale transmission map (China UHV corridors,
// imagery, vector overlays, a GCJ-02 vs WGS-84 warning). That matches Hydro-Lines'
// problem domain. We use the official `cesium` npm package — we do not copy
// hydro-lines sources or vendor trees.
Cesium.Ion.defaultAccessToken = '';
// Do not use Ion/Bing default imagery (and never persist it). OSM raster is ODbL.
const osm = new Cesium.OpenStreetMapImageryProvider({
  url: 'https://tile.openstreetmap.org/',
  credit: ODBL_CREDIT,
});
const viewer = new Cesium.Viewer('cesiumContainer', {
  animation: false,
  timeline: false,
  geocoder: false,
  baseLayerPicker: false,
  baseLayer: new Cesium.ImageryLayer(osm),
  terrainProvider: new Cesium.EllipsoidTerrainProvider(),
  requestRenderMode: true,
  navigationHelpButton: false,
  selectionIndicator: false,
  infoBox: false,
});
viewer.camera.flyTo({
  destination: Cesium.Cartesian3.fromDegrees(104.0, 35.0, 4_800_000),
  duration: 0,
});

const opt = document.querySelector<HTMLElement>('#options')!;
document.querySelector('#optBtn')!.addEventListener('click', () => { opt.hidden = !opt.hidden; });
void bindOptions(opt, cache);

// Load data and bind desk
void (async () => {
  const model = await loadModel();
  const dispatch = await loadDispatch();
  const corridors = await loadCorridors();
  const plants = await loadPlants();
  const plantLayer = drawPlants(viewer, plants);
  const desk = bindDesk(viewer, model, dispatch, corridors, plantLayer);
  desk.updateKpi();
  const pulses = bindPulses(viewer, corridors);
  bindSearch(viewer, corridors, plantLayer.all, (name) => desk.pickCorridor(name), (id) => desk.pickPlant(id));

  // Bind overlay toggles
  bindOverlayToggles(opt, (id, on) => {
    const entities = viewer.entities.values;
    for (const entity of entities) {
      if (!entity.name) continue;

      let shouldShow = false;
      switch (id) {
        case 'corridors':
          shouldShow = corridors.features.some(f => f.properties.name === entity.name);
          pulses.setCorridorsVisible(on);
          break;
        case 'buses':
          shouldShow = entity.name.startsWith('bus-');
          break;
        case 'plants':
          plantLayer.setMaster(on);
          return;
        case 'dispatch':
          shouldShow = entity.name.startsWith('dispatch-');
          break;
      }

      if (shouldShow) {
        entity.show = on;
      }
    }
    viewer.scene.requestRender();
  });

  viewer.scene.requestRender();
})();

document.querySelector('#foot')!.textContent =
  `© OpenStreetMap contributors · China power plants: OSM power=plant (ODbL) · Provinces: Natural Earth (public domain) · GEM Global Integrated Power Tracker (CC BY 4.0) · Ember (CC BY) · NEA public releases. See SOURCES.md.`;
void cache; void viewer;
