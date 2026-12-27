/** Slide-out ? Help (H) panel for Grid Globe v0.2. */
export function mountHelp(): void {
  if (document.getElementById('helpBtn')) return;

  const btn = document.createElement('button');
  btn.id = 'helpBtn';
  btn.type = 'button';
  btn.textContent = '? Help (H)';
  btn.title = 'Help (H)';
  const host = document.querySelector('#top');
  if (host) host.appendChild(btn);
  else document.body.appendChild(btn);

  const panel = document.createElement('aside');
  panel.id = 'helpPanel';
  panel.hidden = true;
  panel.setAttribute('aria-label', 'Grid Globe help');
  panel.innerHTML = [
    '<button type="button" id="helpClose">Close</button>',
    '<h2>Grid Globe help</h2>',
    '<h3>UHVDC vs UHVAC</h3>',
    '<p><b>±800 kV and ±1100 kV UHVDC</b> are ultra-high-voltage direct-current corridors, drawn in gold. The ± sign is the pole-to-ground voltage. Changji–Guquan is the ±1100 kV line.</p>',
    '<p><b>1000 kV UHVAC</b> is ultra-high-voltage alternating current, drawn in cyan. AC corridors move power between regional grids without a converter station at each end.</p>',
    '<h3>Dashed ESTIMATE gap links</h3>',
    '<p>A solid line is an OpenStreetMap trace. A dashed segment is an <b>ESTIMATE</b> link: OSM has a gap, or the route is a schematic join between known terminals. Four of the 45 corridors use dashed ESTIMATE gap links. Dashes are not a surveyed alignment.</p>',
    '<h3>Eight regional buses</h3>',
    '<p>The cyan dots are ESTIMATE regional representative points, not substations: Northwest (Lanzhou), North (Beijing), Northeast (Shenyang), Central (Wuhan), East (Shanghai), Southwest (Chengdu), South (Changsha) and CSG (Guangzhou). Click a bus for its regional generation-mix breakdown.</p>',
    '<h3>Twelve power plant types</h3>',
    '<ul>',
    '<li>Hydro</li><li>Pumped-storage hydro</li><li>Nuclear</li><li>Coal</li>',
    '<li>Natural gas</li><li>Wind</li><li>Solar PV / CSP</li><li>Biomass / waste</li>',
    '<li>Geothermal</li><li>Oil</li><li>Battery storage</li><li>Other</li>',
    '</ul>',
    '<p>All 19,036 OpenStreetMap China power plants are kept. Use <b>Major plants only (≥500 MW)</b> and <b>Hide unnamed sites</b> in the plant legend to thin East China at country zoom. Untagged capacity does not count as ≥500 MW.</p>',
    '<h3>Search, pulses and province mix</h3>',
    '<p>The search box finds a UHV corridor or a named power plant and flies the camera there. <b>Power-flow pulses</b> are a subtle animation along the 45 corridors. They are a visual cue, not a live measured dispatch.</p>',
    '<p>Click a regional bus, or choose a province in <b>Province summary</b>, to open a generation-mix breakdown. The mix is counted from OSM plant sites and tagged capacity. It is not metered generation.</p>',
    '<h3>WGS-84 vs GCJ-02</h3>',
    '<p>OpenStreetMap and GEM coordinates are WGS-84. Official maps published in China may use GCJ-02, which offsets positions by tens to hundreds of metres. Grid Globe does not apply a secret offset, so a plant or line can sit slightly off GCJ-02 imagery.</p>',
    '<h3>Controls</h3>',
    '<ul>',
    '<li>Drag to pan, right-drag or wheel to zoom, middle-drag to tilt.</li>',
    '<li>Hover a corridor, bus or plant for a short label. Click for details.</li>',
    '<li>Press H to open or close this help. Esc closes it.</li>',
    '</ul>',
  ].join('');

  function toggle(): void { panel.hidden = !panel.hidden; }
  btn.addEventListener('click', toggle);
  panel.querySelector('#helpClose')!.addEventListener('click', () => { panel.hidden = true; });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'h' || e.key === 'H') {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT')) return;
      toggle();
    }
    if (e.key === 'Escape') panel.hidden = true;
  });
  document.body.appendChild(panel);
}
