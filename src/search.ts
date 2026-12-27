/** Quick search for a UHV corridor or a named power plant. */
import * as Cesium from 'cesium';
import type { UhvFc } from './uhv.ts';
import type { PlantProps } from './plant-layer.ts';

type Hit = { kind: 'corridor' | 'plant'; label: string; id: string; lon: number; lat: number; height: number };

function partsOf(g: { type?: string; coordinates?: unknown } | null | undefined): number[][][] {
  if (!g || !g.coordinates) return [];
  const raw = g.coordinates as number[][] | number[][][];
  if (g.type === 'MultiLineString') return raw as number[][][];
  if (g.type === 'LineString') return [raw as number[][]];
  return Array.isArray((raw as number[][][])[0]?.[0]) ? (raw as number[][][]) : [raw as number[][]];
}

function corridorCenter(f: UhvFc['features'][number]): { lon: number; lat: number } | null {
  const pts: number[][] = [];
  const geoms = [f.geometry, f.properties.estimateGeometry ?? null];
  for (const g of geoms) {
    for (const part of partsOf(g as { type?: string; coordinates?: unknown } | null)) {
      for (const pt of part) if (Array.isArray(pt) && typeof pt[0] === 'number') pts.push(pt);
    }
  }
  if (!pts.length) return null;
  const mid = pts[Math.floor(pts.length / 2)];
  return { lon: mid[0], lat: mid[1] };
}

export function bindSearch(
  viewer: Cesium.Viewer,
  corridors: UhvFc,
  plants: PlantProps[],
  onCorridor: (name: string) => void,
  onPlant: (id: string) => void,
): void {
  if (document.getElementById('searchBox')) return;
  const wrap = document.createElement('div');
  wrap.id = 'searchWrap';
  wrap.innerHTML = '<input id="searchBox" type="search" placeholder="Search corridor or named plant" autocomplete="off" aria-label="Search corridor or named plant"><div id="searchHits" hidden></div>';
  const top = document.querySelector('#top');
  if (top) top.appendChild(wrap);
  else document.body.appendChild(wrap);

  const input = wrap.querySelector<HTMLInputElement>('#searchBox')!;
  const hitsEl = wrap.querySelector<HTMLElement>('#searchHits')!;

  const index: Hit[] = [];
  for (const f of corridors.features) {
    const c = corridorCenter(f);
    if (!c) continue;
    const zh = f.properties.nameZh ? ' ' + f.properties.nameZh : '';
    const terms = (f.properties.terminals ?? []).join(' ');
    index.push({
      kind: 'corridor',
      label: f.properties.name + zh,
      id: f.properties.name,
      lon: c.lon,
      lat: c.lat,
      height: 1_400_000,
    });
    index[index.length - 1].label += terms ? '' : '';
    (index[index.length - 1] as Hit & { hay?: string }).hay = (f.properties.name + ' ' + zh + ' ' + terms).toLowerCase();
  }
  for (const p of plants) {
    if (!p.named) continue;
    index.push({
      kind: 'plant',
      label: p.name + (p.nameZh ? ' ' + p.nameZh : ''),
      id: p.id,
      lon: p.lon,
      lat: p.lat,
      height: 80_000,
    });
    (index[index.length - 1] as Hit & { hay?: string }).hay = (p.name + ' ' + (p.nameZh ?? '') + ' ' + (p.province ?? '')).toLowerCase();
  }

  function fly(hit: Hit): void {
    viewer.camera.flyTo({
      destination: Cesium.Cartesian3.fromDegrees(hit.lon, hit.lat, hit.height),
      duration: 1.2,
    });
    if (hit.kind === 'corridor') onCorridor(hit.id);
    else onPlant(hit.id);
    hitsEl.hidden = true;
  }

  function render(): void {
    const q = input.value.trim().toLowerCase();
    if (q.length < 1) { hitsEl.hidden = true; hitsEl.innerHTML = ''; return; }
    const hits = index.filter(h => ((h as Hit & { hay?: string }).hay ?? h.label.toLowerCase()).includes(q)).slice(0, 12);
    if (!hits.length) {
      hitsEl.innerHTML = '<div class="searchEmpty">No corridor or named plant matches</div>';
      hitsEl.hidden = false;
      return;
    }
    hitsEl.innerHTML = hits.map((h, i) =>
      '<button type="button" data-hit="' + i + '"><span>' + (h.kind === 'corridor' ? 'Corridor' : 'Plant') + '</span> ' +
      h.label.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!)) + '</button>'
    ).join('');
    hitsEl.hidden = false;
    hitsEl.querySelectorAll<HTMLButtonElement>('button[data-hit]').forEach(btn => {
      btn.addEventListener('click', () => fly(hits[Number(btn.dataset.hit)]));
    });
  }

  input.addEventListener('input', render);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      const first = hitsEl.querySelector<HTMLButtonElement>('button[data-hit]');
      first?.click();
    }
    if (e.key === 'Escape') { hitsEl.hidden = true; }
  });
}
