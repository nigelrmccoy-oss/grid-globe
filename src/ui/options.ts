import { askPersist, cacheNotice, storagePersisted } from '../map/MapCache.ts';

export type CacheApi = {
  cacheStats: () => Promise<{ count: number; bytes: number; notice: string; persisted: boolean | null }>;
  clearMapCache: () => Promise<void>;
};

export type OverlayId = 'corridors' | 'buses' | 'plants' | 'dispatch';

function fmtBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 ** 2) return `${(n / 1024).toFixed(1)} KB`;
  if (n < 1024 ** 3) return `${(n / 1024 ** 2).toFixed(1)} MB`;
  return `${(n / 1024 ** 3).toFixed(2)} GB`;
}

export function bindOptions(root: HTMLElement, api: CacheApi): () => Promise<void> {
  const sizeEl = root.querySelector('#mcSize')!;
  const countEl = root.querySelector('#mcCount')!;
  const persistEl = root.querySelector('#mcPersist')!;
  const noticeEl = root.querySelector('#mcNotice')!;
  const clearBtn = root.querySelector<HTMLButtonElement>('#mcClear')!;

  async function refresh(): Promise<void> {
    await askPersist();
    const s = await api.cacheStats();
    sizeEl.textContent = `${fmtBytes(s.bytes)} of 16 GB`;
    countEl.textContent = String(s.count);
    const p = s.persisted ?? storagePersisted;
    persistEl.textContent = p === true ? 'granted' : p === false ? 'not granted' : 'unknown';
    noticeEl.textContent = s.notice || cacheNotice || '';
  }

  clearBtn.addEventListener('click', async () => {
    await api.clearMapCache();
    await refresh();
  });
  void refresh();
  return refresh;
}

export function bindOverlayToggles(root: HTMLElement, onToggle: (id: OverlayId, on: boolean) => void): void {
  const container = document.createElement('div');
  container.innerHTML = `
    <h4>Layers</h4>
    <div class="kpi">
      <label>
        <input type="checkbox" id="toggleCorridors" checked>
        <span>UHV corridors</span>
      </label>
    </div>
    <div class="kpi">
      <label>
        <input type="checkbox" id="toggleBuses" checked>
        <span>Buses</span>
      </label>
    </div>
    <div class="kpi">
      <label>
        <input type="checkbox" id="togglePlants" checked>
        <span>Plants</span>
      </label>
    </div>
    <div class="kpi">
      <label>
        <input type="checkbox" id="toggleDispatch" checked>
        <span>Dispatch</span>
      </label>
    </div>
  `;
  root.appendChild(container);

  function handleToggle(id: OverlayId, checkbox: HTMLInputElement): void {
    checkbox.addEventListener('change', () => {
      onToggle(id, checkbox.checked);
    });
  }

  handleToggle('corridors', container.querySelector<HTMLInputElement>('#toggleCorridors')!);
  handleToggle('buses', container.querySelector<HTMLInputElement>('#toggleBuses')!);
  handleToggle('plants', container.querySelector<HTMLInputElement>('#togglePlants')!);
  handleToggle('dispatch', container.querySelector<HTMLInputElement>('#toggleDispatch')!);
}
