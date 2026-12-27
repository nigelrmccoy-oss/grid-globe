/** Provincial / regional plant-inventory mix from OSM China plants. Not metered generation. */
import { PLANT_STYLE, type PlantProps, type PlantType } from './plant-layer.ts';

export const REGION_PROVINCES: Record<string, string[]> = {
  Northwest: ['Shaanxi', 'Gansu', 'Qinghai', 'Ningxia', 'Xinjiang'],
  North: ['Beijing', 'Tianjin', 'Hebei', 'Shanxi', 'Shandong', 'Inner Mongolia'],
  Northeast: ['Liaoning', 'Jilin', 'Heilongjiang'],
  Central: ['Henan', 'Hubei', 'Jiangxi'],
  East: ['Shanghai', 'Jiangsu', 'Zhejiang', 'Anhui', 'Fujian'],
  Southwest: ['Sichuan', 'Chongqing', 'Tibet'],
  South: ['Hunan'],
  CSG: ['Guangdong', 'Guangxi', 'Yunnan', 'Guizhou', 'Hainan'],
};

export type MixRow = { type: PlantType; label: string; color: string; sites: number; taggedMw: number };

export function mixForProvinces(plants: PlantProps[], provinces: string[]): { rows: MixRow[]; sites: number; taggedMw: number } {
  const want = new Set(provinces);
  const rows: MixRow[] = PLANT_STYLE.map(s => ({ type: s.type, label: s.label, color: s.color, sites: 0, taggedMw: 0 }));
  const byType = new Map(rows.map(r => [r.type, r]));
  let sites = 0;
  let taggedMw = 0;
  for (const p of plants) {
    if (!p.province || !want.has(p.province)) continue;
    const row = byType.get(p.type);
    if (!row) continue;
    row.sites += 1;
    sites += 1;
    if (p.capMw != null && Number.isFinite(p.capMw)) {
      row.taggedMw += p.capMw;
      taggedMw += p.capMw;
    }
  }
  return { rows: rows.filter(r => r.sites > 0), sites, taggedMw };
}

function esc(s: string): string {
  return s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
}

export function mixHtml(title: string, provinces: string[], plants: PlantProps[], note: string): string {
  const mix = mixForProvinces(plants, provinces);
  const max = Math.max(1, ...mix.rows.map(r => r.sites));
  const bars = mix.rows.map(r => {
    const pct = Math.round((r.sites / max) * 100);
    const mw = r.taggedMw > 0 ? r.taggedMw.toLocaleString('en-US') + ' MW tagged' : 'capacity mostly untagged';
    return '<div class="mixrow"><span class="mixlab"><i class="pdot" style="background:' + r.color + '"></i>' + esc(r.label) +
      '</span><span class="mixbar"><i style="width:' + pct + '%;background:' + r.color + '"></i></span><b>' +
      r.sites.toLocaleString('en-US') + '</b><span class="mixmw">' + mw + '</span></div>';
  }).join('');
  return '<h3>' + esc(title) + '</h3>' +
    '<div>Provinces: ' + esc(provinces.join(', ')) + '</div>' +
    '<div>' + mix.sites.toLocaleString('en-US') + ' OSM plant sites · ' + Math.round(mix.taggedMw).toLocaleString('en-US') + ' MW tagged</div>' +
    '<div class="mix">' + bars + '</div>' +
    '<p class="sub">' + esc(note) + '</p>';
}

export function provinceList(plants: PlantProps[]): string[] {
  return [...new Set(plants.map(p => p.province).filter((p): p is string => !!p))].sort((a, b) => a.localeCompare(b));
}
