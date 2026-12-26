/** Operator SCADA panels (UHV corridors + bus faceplates) */
import * as Cesium from 'cesium';
import type { GridModel } from '../flow';
import type { Dispatch } from '../dispatch';
import type { UhvFc } from '../uhv';

type Faceplate = {
  type: 'corridor' | 'bus';
  element: HTMLElement;
  close: () => void;
};

export function bindDesk(
  viewer: Cesium.Viewer,
  model: GridModel,
  dispatch: Dispatch,
  corridors: UhvFc
): {
  updateKpi: () => void;
  pickCorridor: (id: string) => void;
  pickBus: (id: string) => void;
} {
  // KPI elements
  const kpiUhv = document.querySelector<HTMLSpanElement>('#kpiUhv')!;
  const kpiBuses = document.querySelector<HTMLSpanElement>('#kpiBuses')!;
  const kpiDispatch = document.querySelector<HTMLSpanElement>('#kpiDispatch')!;

  // Update KPIs
  function updateKpi(): void {
    kpiUhv.textContent = `${corridors.features.length} / 45`;
    kpiBuses.textContent = String(model.buses.length);
    kpiDispatch.textContent = dispatch.year > 0 ? String(dispatch.year) : 'static';
  }

  // Draw corridors with real geometry
  const corridorEntities = new Map<string, Cesium.Entity>();
  for (const f of corridors.features) {
    if (!f.geometry || !f.geometry.coordinates) continue;

    // LineString coordinates are [lon, lat][]; MultiLineString is [lon, lat][][].
    const geom = f.geometry as { type?: string; coordinates: unknown };
    const raw = geom.coordinates as number[][] | number[][][];
    const lineParts: number[][][] = geom.type === 'MultiLineString'
      ? (raw as number[][][])
      : [raw as number[][]];

    for (const part of lineParts) {
      if (!Array.isArray(part) || part.length < 2) continue;
      const flat: number[] = [];
      for (const pt of part) {
        if (Array.isArray(pt) && typeof pt[0] === 'number' && typeof pt[1] === 'number') flat.push(pt[0], pt[1]);
      }
      if (flat.length < 4) continue;
      const positions = Cesium.Cartesian3.fromDegreesArray(flat);
      const e = viewer.entities.add({
        name: f.properties.name,
        polyline: {
          positions: positions,
          width: 4,
          material: Cesium.Color.YELLOW,
          clampToGround: true,
        },
      });
      // Store the first entity per corridor name
      if (!corridorEntities.has(f.properties.name)) {
        corridorEntities.set(f.properties.name, e);
      }
    }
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
      <div>Voltage: ${f.properties.voltage_kv} kV</div>
      <div>Polarity: ${f.properties.polarity}</div>
      ${f.properties.rating_gw ? `<div>Rating: ${f.properties.rating_gw} GW</div>` : ''}
      ${f.properties.length_km ? `<div>Length: ${f.properties.length_km} km</div>` : ''}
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

    faceplate.innerHTML = `
      <h3>Bus ${bus.id}</h3>
      <div>P: ${bus.pMw} MW</div>
      <div>Angle: ${angles[bus.id]?.toFixed(2) || '0'}°</div>
      ${flows.find(f => f.from === bus.id || f.to === bus.id)?.overLimit ? '<div><strong>OVERLOAD</strong></div>' : ''}
      <button id="closeFaceplate">Close</button>
    `;

    faceplate.hidden = false;
    document.querySelector('#closeFaceplate')!.addEventListener('click', () => {
      faceplate.hidden = true;
    });
  }

  return { updateKpi, pickCorridor, pickBus };
}
