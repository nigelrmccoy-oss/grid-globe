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
    const positions = Cesium.Cartesian3.fromDegreesArrayHeights((f.geometry.coordinates as number[][]).flat());
    const e = viewer.entities.add({
      name: f.properties.name,
      polyline: {
        positions: positions,
        width: 4,
        material: Cesium.Color.YELLOW,
        clampToGround: true,
      },
    });
    corridorEntities.set(f.properties.name, e);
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

  // Pick bus
  function pickBus(id: string): void {
    const bus = model.buses.find(b => b.id === id);
    if (!bus) return;

    const angles = { [bus.id]: 0 }; // Simplified for now
    const flows = [{ from: '', to: '', flowMw: 0, overLimit: false }]; // Simplified

    // Draw bus point if coordinates are available
    if ('lat' in bus && typeof (bus as { lat?: unknown }).lat === 'number' &&
        'lon' in bus && typeof (bus as { lon?: unknown }).lon === 'number') {
      const lat = (bus as { lat: number }).lat;
      const lon = (bus as { lon: number }).lon;
      viewer.entities.add({
        name: bus.id,
        position: Cesium.Cartesian3.fromDegrees(lon, lat),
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
