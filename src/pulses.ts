/** Subtle animated pulses along UHV corridors. Visual cue, not live dispatch. */
import * as Cesium from 'cesium';
import type { UhvFc } from './uhv.ts';

type LineGeom = { type?: string; coordinates?: unknown } | null | undefined;

function partsOf(g: LineGeom): number[][][] {
  if (!g || !g.coordinates) return [];
  const raw = g.coordinates as number[][] | number[][][];
  if (g.type === 'MultiLineString') return raw as number[][][];
  if (g.type === 'LineString') return [raw as number[][]];
  return Array.isArray((raw as number[][][])[0]?.[0]) ? (raw as number[][][]) : [raw as number[][]];
}

function pathOf(f: UhvFc['features'][number]): Cesium.Cartesian3[] {
  const pts: Cesium.Cartesian3[] = [];
  const geoms: LineGeom[] = [];
  if (f.properties.geometryKind !== 'estimate') geoms.push(f.geometry as LineGeom);
  geoms.push(f.properties.estimateGeometry as LineGeom);
  if (f.properties.geometryKind === 'estimate') geoms.push(f.geometry as LineGeom);
  for (const g of geoms) {
    for (const part of partsOf(g)) {
      for (const pt of part) {
        if (!Array.isArray(pt) || typeof pt[0] !== 'number' || typeof pt[1] !== 'number') continue;
        pts.push(Cesium.Cartesian3.fromDegrees(pt[0], pt[1]));
      }
    }
  }
  return pts;
}

function pointAlong(path: Cesium.Cartesian3[], t: number): Cesium.Cartesian3 {
  if (path.length === 1) return path[0];
  const seg: number[] = [];
  let total = 0;
  for (let i = 1; i < path.length; i++) {
    const d = Cesium.Cartesian3.distance(path[i - 1], path[i]);
    seg.push(d);
    total += d;
  }
  if (total <= 0) return path[0];
  let remain = ((t % 1) + 1) % 1 * total;
  for (let i = 0; i < seg.length; i++) {
    if (remain <= seg[i] || i === seg.length - 1) {
      const u = seg[i] <= 0 ? 0 : remain / seg[i];
      return Cesium.Cartesian3.lerp(path[i], path[i + 1], Math.min(1, Math.max(0, u)), new Cesium.Cartesian3());
    }
    remain -= seg[i];
  }
  return path[path.length - 1];
}

export function bindPulses(viewer: Cesium.Viewer, corridors: UhvFc): { setEnabled: (on: boolean) => void; setCorridorsVisible: (on: boolean) => void } {
  const pulses: Array<{ entity: Cesium.Entity; path: Cesium.Cartesian3[]; phase: number }> = [];
  corridors.features.forEach((f, i) => {
    const path = pathOf(f);
    if (path.length < 2) return;
    const color = f.properties.polarity === 'DC'
      ? Cesium.Color.fromCssColorString('#fff6c2').withAlpha(0.9)
      : Cesium.Color.fromCssColorString('#d7fbff').withAlpha(0.9);
    const entity = viewer.entities.add({
      name: 'pulse-' + f.properties.name,
      position: path[0],
      point: {
        pixelSize: 6,
        color,
        outlineColor: Cesium.Color.fromCssColorString('#101418').withAlpha(0.6),
        outlineWidth: 1,
        disableDepthTestDistance: Number.POSITIVE_INFINITY,
      },
    });
    pulses.push({ entity, path, phase: (i % 7) / 7 });
  });

  let enabled = true;
  let corridorsVisible = true;
  const started = performance.now();

  const syncShow = () => {
    const show = enabled && corridorsVisible;
    for (const p of pulses) p.entity.show = show;
    viewer.scene.requestRender();
  };

  const tick = () => {
    if (!enabled || !corridorsVisible) return;
    const t = (performance.now() - started) / 14000;
    for (const p of pulses) {
      p.entity.position = new Cesium.ConstantPositionProperty(pointAlong(p.path, t + p.phase));
    }
    viewer.scene.requestRender();
  };
  window.setInterval(tick, 90);

  const legend = document.querySelector('#legend');
  if (legend && !document.getElementById('pulseToggle')) {
    const label = document.createElement('label');
    label.className = 'pulseToggle';
    label.innerHTML = '<input type="checkbox" id="pulseToggle" checked> Power-flow pulses';
    legend.appendChild(label);
    label.querySelector('input')!.addEventListener('change', (ev) => {
      enabled = (ev.target as HTMLInputElement).checked;
      syncShow();
    });
  }

  syncShow();
  return {
    setEnabled(on: boolean) { enabled = on; syncShow(); },
    setCorridorsVisible(on: boolean) { corridorsVisible = on; syncShow(); },
  };
}
