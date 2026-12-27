/** China power plants from OpenStreetMap power=plant (ODbL). See data/plants-cn.json. */
import * as Cesium from 'cesium';

export type PlantType =
  | 'hydro' | 'pumped' | 'nuclear' | 'coal' | 'gas' | 'wind'
  | 'solar' | 'biomass' | 'geothermal' | 'oil' | 'storage' | 'other';

export type PlantProps = {
  id: string;
  name: string;
  nameZh?: string;
  type: PlantType;
  typeLabel: string;
  capMw: number | null;
  province: string | null;
  provinceNote?: string;
  named: boolean;
  lon: number;
  lat: number;
  source: string;
  osmSource?: string;
  method?: string;
  solarKind?: string;
  status?: string;
};

export type PlantsFc = {
  type: 'FeatureCollection';
  source?: string;
  features: Array<{ type: 'Feature'; properties: PlantProps; geometry: { type: 'Point'; coordinates: [number, number] } }>;
};

export const PLANT_STYLE: Array<{ type: PlantType; label: string; color: string }> = [
  { type: 'hydro', label: 'Hydro', color: '#1e90ff' },
  { type: 'pumped', label: 'Pumped-storage hydro', color: '#9b7bff' },
  { type: 'nuclear', label: 'Nuclear', color: '#ff4fd8' },
  { type: 'coal', label: 'Coal', color: '#c4b5a0' },
  { type: 'gas', label: 'Natural gas', color: '#ff9f1a' },
  { type: 'wind', label: 'Wind', color: '#2ee6a6' },
  { type: 'solar', label: 'Solar PV / CSP', color: '#ffe14a' },
  { type: 'biomass', label: 'Biomass / waste', color: '#8fbf3f' },
  { type: 'geothermal', label: 'Geothermal', color: '#ff4d4d' },
  { type: 'oil', label: 'Oil', color: '#c47b4a' },
  { type: 'storage', label: 'Battery storage', color: '#7ad7ff' },
  { type: 'other', label: 'Other', color: '#f2f2f2' },
];

const COLOR = new Map(PLANT_STYLE.map(s => [s.type, Cesium.Color.fromCssColorString(s.color)]));

export async function loadPlants(): Promise<PlantsFc> {
  const res = await fetch('./data/plants-cn.json');
  if (!res.ok) throw new Error('plants-cn.json ' + res.status);
  return res.json() as Promise<PlantsFc>;
}

export type PlantLayer = {
  byId: Map<string, PlantProps>;
  counts: Record<string, number>;
  setMaster: (on: boolean) => void;
  setType: (type: string, on: boolean) => void;
  setMajorOnly: (on: boolean) => void;
  setHideUnnamed: (on: boolean) => void;
  shownCount: () => number;
  all: PlantProps[];
};

function esc(s: string): string {
  return s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
}

export function plantDetailHtml(p: PlantProps): string {
  const kind = p.solarKind === 'CSP' ? 'Solar CSP' : p.typeLabel;
  const mw = p.capMw == null ? 'capacity not tagged in OSM' : p.capMw.toLocaleString('en-US') + ' MW';
  const zh = p.nameZh ? ' <span>' + esc(p.nameZh) + '</span>' : '';
  const prov = p.province ? esc(p.province) : 'province n/a';
  const note = p.provinceNote ? ' <i>(nearest province)</i>' : '';
  const status = p.status ? '<br>Status: ' + esc(p.status) : '';
  return '<b>' + esc(p.name) + '</b>' + zh + '<br>' + esc(kind) + ' · ' + mw + '<br>' + prov + note + status + '<br><i>© OpenStreetMap contributors</i>';
}

export function drawPlants(viewer: Cesium.Viewer, fc: PlantsFc): PlantLayer {
  const points = viewer.scene.primitives.add(new Cesium.PointPrimitiveCollection());
  const byId = new Map<string, PlantProps>();
  const counts: Record<string, number> = {};
  const prims: Array<{ prim: Cesium.PointPrimitive; type: string; plant: PlantProps }> = [];
  const typeOn = new Map<string, boolean>();
  let master = true;
  let majorOnly = false;
  let hideUnnamed = false;

  for (const f of fc.features) {
    const p = f.properties;
    const [lon, lat] = f.geometry.coordinates;
    if (!Number.isFinite(lon) || !Number.isFinite(lat)) continue;
    byId.set(p.id, p);
    counts[p.type] = (counts[p.type] ?? 0) + 1;
    typeOn.set(p.type, true);
    const notable = p.named || p.capMw != null || p.type === 'nuclear' || p.type === 'geothermal' || p.type === 'pumped';
    const prim = points.add({
      position: Cesium.Cartesian3.fromDegrees(lon, lat),
      color: COLOR.get(p.type) ?? Cesium.Color.WHITE,
      pixelSize: notable ? 8 : 4,
      outlineColor: Cesium.Color.fromCssColorString('#101418'),
      outlineWidth: notable ? 1.5 : 0.6,
      disableDepthTestDistance: Number.POSITIVE_INFINITY,
      id: 'plant-' + p.id,
    });
    prims.push({ prim, type: p.type, plant: p });
  }

  const passesFilters = (plant: PlantProps) => {
    if (majorOnly && !(plant.capMw != null && plant.capMw >= 500)) return false;
    if (hideUnnamed && !plant.named) return false;
    return true;
  };

  const apply = () => {
    points.show = master;
    for (const row of prims) {
      row.prim.show = master && (typeOn.get(row.type) ?? true) && passesFilters(row.plant);
    }
    const shown = panel.querySelector('#plantShown');
    if (shown) shown.textContent = prims.filter(r => r.prim.show).length.toLocaleString('en-US');
    viewer.scene.requestRender();
  };

  const panel = document.createElement('aside');
  panel.id = 'plantLegend';
  const rows = PLANT_STYLE.filter(s => (counts[s.type] ?? 0) > 0).map(s =>
    '<label><input type="checkbox" data-plant-type="' + s.type + '" checked> <i class="pdot" style="background:' + s.color + '"></i>' +
    s.label + ' <b>' + (counts[s.type] ?? 0).toLocaleString('en-US') + '</b></label>'
  ).join('');
  panel.innerHTML = '<div class="ptitle">Power plants <b id="plantShown">' + fc.features.length.toLocaleString('en-US') + '</b></div>' + rows +
    '<label class="pfilter"><input type="checkbox" id="plantMajorOnly"> Major plants only (≥500 MW)</label>' +
    '<label class="pfilter"><input type="checkbox" id="plantHideUnnamed"> Hide unnamed sites</label>' +
    '<div class="sub">All ' + fc.features.length.toLocaleString('en-US') + ' sites stay in the dataset. These filters only change what is drawn. Small dots are unnamed OSM sites with no capacity tag. Hover or click a plant for name, type, MW and province.</div>';
  viewer.container.appendChild(panel);
  panel.querySelectorAll<HTMLInputElement>('input[data-plant-type]').forEach(box => {
    box.addEventListener('change', () => {
      typeOn.set(box.dataset.plantType!, box.checked);
      apply();
    });
  });
  panel.querySelector<HTMLInputElement>('#plantMajorOnly')!.addEventListener('change', (ev) => {
    majorOnly = (ev.target as HTMLInputElement).checked;
    apply();
  });
  panel.querySelector<HTMLInputElement>('#plantHideUnnamed')!.addEventListener('change', (ev) => {
    hideUnnamed = (ev.target as HTMLInputElement).checked;
    apply();
  });

  viewer.scene.requestRender();
  return {
    byId,
    counts,
    setMaster(on: boolean) { master = on; panel.hidden = !on; apply(); },
    setType(type: string, on: boolean) { typeOn.set(type, on); apply(); },
    setMajorOnly(on: boolean) {
      majorOnly = on;
      const box = panel.querySelector<HTMLInputElement>('#plantMajorOnly');
      if (box) box.checked = on;
      apply();
    },
    setHideUnnamed(on: boolean) {
      hideUnnamed = on;
      const box = panel.querySelector<HTMLInputElement>('#plantHideUnnamed');
      if (box) box.checked = on;
      apply();
    },
    shownCount() { return prims.filter(r => r.prim.show).length; },
    all: prims.map(r => r.plant),
  };
}
