/** Operator SCADA panels (UHV corridors + bus faceplates) */
import * as Cesium from 'cesium';
import type { GridModel } from '../flow';
import type { Dispatch } from '../dispatch';
import type { UhvFc } from '../uhv';
import { plantDetailHtml, type PlantLayer } from '../plant-layer.ts';
import { REGION_PROVINCES, mixHtml, provinceList } from '../mix.ts';

type Faceplate = {
  type: 'corridor' | 'bus';
  element: HTMLElement;
  close: () => void;
};

export function bindDesk(
  viewer: Cesium.Viewer,
  model: GridModel,
  dispatch: Dispatch,
  corridors: UhvFc,
  plants?: PlantLayer
): {
  updateKpi: () => void;
  pickCorridor: (id: string) => void;
  pickBus: (id: string) => void;
  pickPlant: (id: string) => void;
} {
  // KPI elements
  const kpiUhv = document.querySelector<HTMLSpanElement>('#kpiUhv')!;
  const kpiBuses = document.querySelector<HTMLSpanElement>('#kpiBuses')!;
  const kpiDispatch = document.querySelector<HTMLSpanElement>('#kpiDispatch')!;

  // Update KPIs
  function updateKpi(): void {
    kpiUhv.textContent = `${renderedCorridors.size} / 45`;
    kpiBuses.textContent = String(model.buses.length);
    kpiDispatch.textContent = dispatch.year > 0 ? String(dispatch.year) : 'static';
  }

  // Draw corridors. UHVDC (±800 / ±1100 kV) is gold, 1000 kV UHVAC is orange.
  // OSM traces are solid; schematic ESTIMATE links (gaps / no OSM trace) are dashed.
  const corridorEntities = new Map<string, Cesium.Entity>();
  const renderedCorridors = new Set<string>();
  const DC_COLOR = Cesium.Color.fromCssColorString('#ffd21f');
  const AC_COLOR = Cesium.Color.fromCssColorString('#00e5ff');
  type LineGeom = { type?: string; coordinates: unknown } | null | undefined;
  const partsOf = (g: LineGeom): number[][][] => {
    if (!g || !g.coordinates) return [];
    const raw = g.coordinates as number[][] | number[][][];
    if (g.type === 'MultiLineString') return raw as number[][][];
    if (g.type === 'LineString') return [raw as number[][]];
    return Array.isArray((raw as number[][][])[0]?.[0]) ? (raw as number[][][]) : [raw as number[][]];
  };
  const flatOf = (part: number[][]): number[] => {
    const flat: number[] = [];
    for (const pt of part) {
      if (Array.isArray(pt) && typeof pt[0] === 'number' && typeof pt[1] === 'number') flat.push(pt[0], pt[1]);
    }
    return flat;
  };
  for (const f of corridors.features) {
    const isDc = f.properties.polarity === 'DC';
    const color = isDc ? DC_COLOR : AC_COLOR;
    const est = f.properties.estimateGeometry as LineGeom;
    const osmParts = f.properties.geometryKind === 'estimate' ? [] : partsOf(f.geometry as LineGeom);
    const estParts = f.properties.geometryKind === 'estimate'
      ? partsOf(f.geometry as LineGeom).concat(partsOf(est))
      : partsOf(est);
    const draw = (part: number[][], dashed: boolean) => {
      const flat = flatOf(part);
      if (flat.length < 4) return;
      const e = viewer.entities.add({
        name: f.properties.name,
        polyline: {
          positions: Cesium.Cartesian3.fromDegreesArray(flat),
          width: dashed ? 3 : (f.properties.voltage_kv >= 1100 ? 5 : 3.5),
          material: dashed
            ? new Cesium.PolylineDashMaterialProperty({ color, dashLength: 14 })
            : color,
          clampToGround: true,
        },
      });
      renderedCorridors.add(f.properties.name);
      if (!corridorEntities.has(f.properties.name)) corridorEntities.set(f.properties.name, e);
    };
    for (const part of osmParts) if (Array.isArray(part) && part.length >= 2) draw(part, false);
    for (const part of estParts) if (Array.isArray(part) && part.length >= 2) draw(part, true);
  }
  viewer.scene.requestRender();

  // Faceplate container
  const faceplate = document.createElement('div');
  faceplate.id = 'faceplate';
  faceplate.hidden = true;
  document.body.appendChild(faceplate);

  // Pick corridor
  function pickCorridor(id: string): void {
    const f = corridors.features.find(f => f.properties.name === id);
    if (!f) return;

    faceplate.innerHTML = `
      <h3>${f.properties.name}</h3>
      <div>Voltage: ${f.properties.polarity === 'DC' ? '±' : ''}${f.properties.voltage_kv} kV ${f.properties.polarity}</div>
      <div>Polarity: ${f.properties.polarity}</div>
      ${f.properties.rating_gw ? `<div>Capacity: ${f.properties.rating_gw} GW (${Math.round(f.properties.rating_gw * 1000)} MW)</div>` : ''}
      ${f.properties.length_km ? `<div>Length: ${f.properties.length_km} km</div>` : ''}
      ${f.properties.length_note ? `<div>Length: ${f.properties.length_note} km</div>` : ''}
      ${f.properties.terminals?.length ? `<div>Terminals: ${f.properties.terminals.join(' → ')}</div>` : ''}
      <div>Route: ${f.properties.geometryKind === 'osm' ? 'OpenStreetMap trace' : f.properties.geometryKind === 'osm+estimate' ? 'OpenStreetMap trace + dashed ESTIMATE links' : 'dashed ESTIMATE schematic'}</div>
      ${f.properties.estimateNote ? `<div>${f.properties.estimateNote}</div>` : ''}
      ${f.properties.geometrySource ? `<div>Geometry: ${f.properties.geometrySource}</div>` : ''}
      ${f.properties.estimate ? '<div><strong>ESTIMATE</strong></div>' : ''}
      ${f.properties.length_conflict && f.properties.length_conflict.length > 0 ? `
        <div><strong>CONFLICT</strong>: ${f.properties.length_conflict.map(lc => `${lc.km} km (${lc.source})`).join(', ')}</div>
      ` : ''}
      ${f.properties.source ? `<div>Source: ${f.properties.source}</div>` : ''}
      ${f.properties.sourceUrl ? `<div><a href="${f.properties.sourceUrl}" target="_blank">Source URL</a></div>` : ''}
      <button id="closeFaceplate">Close</button>
    `;

    faceplate.hidden = false;
    document.querySelector('#closeFaceplate')!.addEventListener('click', () => {
      faceplate.hidden = true;
    });
  }

  // Draw regional representative bus points at load so the map is not empty.
  for (const bus of model.buses) {
    const b2 = bus as typeof bus & { lat?: number; lon?: number };
    if (typeof b2.lat !== 'number' || typeof b2.lon !== 'number') continue;
    viewer.entities.add({
      name: 'bus-' + bus.id,
      position: Cesium.Cartesian3.fromDegrees(b2.lon, b2.lat),
      point: {
        pixelSize: 12,
        color: Cesium.Color.CYAN,
        outlineColor: Cesium.Color.WHITE,
        outlineWidth: 2,
        disableDepthTestDistance: Number.POSITIVE_INFINITY,
      },
      label: {
        text: bus.id,
        font: '13px sans-serif',
        fillColor: Cesium.Color.WHITE,
        outlineColor: Cesium.Color.BLACK,
        outlineWidth: 3,
        style: Cesium.LabelStyle.FILL_AND_OUTLINE,
        pixelOffset: new Cesium.Cartesian2(0, -16),
        disableDepthTestDistance: Number.POSITIVE_INFINITY,
      },
    });
  }
  viewer.scene.requestRender();

  // Pick bus
  function pickBus(id: string): void {
    const bus = model.buses.find(b => b.id === id);
    if (!bus) return;

    const angles = { [bus.id]: 0 }; // Simplified for now
    const flows = [{ from: '', to: '', flowMw: 0, overLimit: false }]; // Simplified

    // Draw bus point if coordinates are available
    const b2 = bus as typeof bus & { lat?: number; lon?: number };
    if (typeof b2.lat === 'number' && typeof b2.lon === 'number' && !viewer.entities.values.some(e => e.name === 'bus-' + bus.id)) {
      viewer.entities.add({
        name: 'bus-' + bus.id,
        position: Cesium.Cartesian3.fromDegrees(b2.lon, b2.lat),
        point: {
          pixelSize: 10,
          color: Cesium.Color.WHITE,
          outlineColor: Cesium.Color.WHITE,
          outlineWidth: 2,
        },
        label: {
          text: bus.id,
          font: '12px monospace',
          fillColor: Cesium.Color.WHITE,
          outlineColor: Cesium.Color.BLACK,
          outlineWidth: 2,
          pixelOffset: new Cesium.Cartesian2(0, -15),
        },
      });
      viewer.scene.requestRender();
    }

    const provinces = REGION_PROVINCES[bus.id] ?? [];
    const city = (bus as typeof bus & { representativeCity?: string }).representativeCity ?? '';
    const mix = plants && provinces.length
      ? mixHtml(bus.id + ' regional generation mix', provinces, plants.all, 'ESTIMATE regional grouping of OSM plant sites and tagged capacity. Not metered generation, and not a substation measurement.')
      : '';
    faceplate.innerHTML = `
      <h3>Bus ${bus.id}</h3>
      <div>P: ${bus.pMw} MW</div>
      <div>Angle: ${angles[bus.id]?.toFixed(2) || '0'}°</div>
      ${flows.find(f => f.from === bus.id || f.to === bus.id)?.overLimit ? '<div><strong>OVERLOAD</strong></div>' : ''}
      ${city ? `<div>Representative city: ${city} · ESTIMATE regional point</div>` : ''}
      ${mix}
      <button id="closeFaceplate">Close</button>
    `;

    faceplate.hidden = false;
    document.querySelector('#closeFaceplate')!.addEventListener('click', () => {
      faceplate.hidden = true;
    });
  }


  function pickPlant(id: string): void {
    const p = plants?.byId.get(id);
    if (!p) return;
    faceplate.innerHTML = '<h3>Power plant</h3>' + plantDetailHtml(p) + '<button id="closeFaceplate">Close</button>';
    faceplate.hidden = false;
    document.querySelector('#closeFaceplate')!.addEventListener('click', () => {
      faceplate.hidden = true;
    });
  }

  // Hover tooltip and click faceplate for corridors, buses and plants.
  const tip = document.createElement('div');
  tip.id = 'corridorTip';
  tip.hidden = true;
  viewer.container.appendChild(tip);
  const corridorByName = new Map(corridors.features.map(f => [f.properties.name, f]));
  const tipHtml = (name: string): string | null => {
    const f = corridorByName.get(name);
    if (f) {
      const p = f.properties;
      const kv = (p.polarity === 'DC' ? '±' : '') + p.voltage_kv + ' kV ' + p.polarity;
      const mw = p.rating_gw ? Math.round(p.rating_gw * 1000) + ' MW' : 'capacity n/a';
      const kind = p.geometryKind === 'osm' ? 'OSM trace' : p.geometryKind === 'osm+estimate' ? 'OSM trace + ESTIMATE links' : 'ESTIMATE schematic';
      return '<b>' + p.name + '</b>' + (p.nameZh ? ' <span>' + p.nameZh + '</span>' : '') + '<br>' + kv + ' · ' + mw + '<br><i>' + kind + '</i>';
    }
    if (name.startsWith('bus-')) {
      const b = model.buses.find(x => 'bus-' + x.id === name) as (typeof model.buses[number] & { representativeCity?: string }) | undefined;
      return b ? '<b>' + b.id + '</b> regional bus<br>' + (b.representativeCity ?? '') + ' · ESTIMATE representative point' : null;
    }
    if (name.startsWith('plant-') && plants) {
      const p = plants.byId.get(name.slice(6));
      return p ? plantDetailHtml(p) : null;
    }
    return null;
  };
  const handler = new Cesium.ScreenSpaceEventHandler(viewer.scene.canvas);
  handler.setInputAction((mv: Cesium.ScreenSpaceEventHandler.MotionEvent) => {
    const picked = viewer.scene.pick(mv.endPosition);
    const raw = picked?.id;
    const name: string | undefined = typeof raw === 'string' ? raw : raw?.name;
    const html = name ? tipHtml(name) : null;
    if (!html) { tip.hidden = true; viewer.scene.canvas.style.cursor = ''; return; }
    tip.innerHTML = html;
    tip.hidden = false;
    tip.style.left = (mv.endPosition.x + 14) + 'px';
    tip.style.top = (mv.endPosition.y + 14) + 'px';
    viewer.scene.canvas.style.cursor = 'pointer';
  }, Cesium.ScreenSpaceEventType.MOUSE_MOVE);
  handler.setInputAction((cl: Cesium.ScreenSpaceEventHandler.PositionedEvent) => {
    const picked = viewer.scene.pick(cl.position);
    const raw = picked?.id;
    const name: string | undefined = typeof raw === 'string' ? raw : raw?.name;
    if (!name) return;
    if (corridorByName.has(name)) pickCorridor(name);
    else if (name.startsWith('bus-')) pickBus(name.slice(4));
    else if (name.startsWith('plant-') && plants) pickPlant(name.slice(6));
  }, Cesium.ScreenSpaceEventType.LEFT_CLICK);

  function showProvince(province: string): void {
    if (!plants) return;
    faceplate.innerHTML = mixHtml(province + ' generation mix', [province], plants.all, 'Province summary from OSM plant sites and tagged capacity. Not metered generation.') + '<button id="closeFaceplate">Close</button>';
    faceplate.hidden = false;
    document.querySelector('#closeFaceplate')!.addEventListener('click', () => {
      faceplate.hidden = true;
    });
  }

  if (plants && !document.getElementById('provinceSummary')) {
    const hud = document.querySelector('#hud');
    if (hud) {
      const box = document.createElement('label');
      box.id = 'provinceSummary';
      box.innerHTML = '<span>Province summary</span><select id="provinceSelect"><option value="">Choose a province</option>' +
        provinceList(plants.all).map(name => '<option value="' + name.replace(/"/g, '') + '">' + name + '</option>').join('') +
        '</select>';
      hud.appendChild(box);
      box.querySelector('select')!.addEventListener('change', (ev) => {
        const value = (ev.target as HTMLSelectElement).value;
        if (value) showProvince(value);
      });
    }
  }

  return { updateKpi, pickCorridor, pickBus, pickPlant };
}
