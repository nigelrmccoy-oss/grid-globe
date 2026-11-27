#!/usr/bin/env node
/**
 * Bake GEM Global Integrated Power Tracker data for China.
 * CC BY 4.0: https://globalenergymonitor.org/projects/global-integrated-power-tracker
 *
 * Drops TransitionZero non-commercial (NC) rows.
 * Filters to China plants with capacity ≥ 500 MW (v0.1 LOD choice).
 * Writes data/plants-cn.json via temp+rename.
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'csv-parse/sync';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dry = process.argv.includes('--dry-run');

if (dry) {
  console.log('GEM Global Integrated Power Tracker: https://globalenergymonitor.org/projects/global-integrated-power-tracker');
  console.log('Drops TransitionZero non-commercial (NC) rows');
  console.log('Filters to China plants ≥ 500 MW (v0.1 LOD choice)');
  process.exit(0);
}

/**
 * Download GEM data from public source
 * Note: In a real implementation, this would fetch from GEM's public CSV/Excel
 * For now, we use a demo path that would be replaced with actual fetch logic
 */
async function downloadGemData(): Promise<Array<Record<string, unknown>>> {
  // This is a placeholder - actual implementation would fetch from GEM
  // Example: fetch('https://globalenergymonitor.org/data/gem-gipt.csv')
  //          .then(res => res.text())
  //          .then(text => parse(text, { columns: true, skip_empty_lines: true }));

  // For demo purposes, return mock data that matches expected structure
  return [
    {
      plant_name: 'Demo Coal Plant',
      longitude: 116.4,
      latitude: 39.9,
      primary_fuel: 'Coal',
      capacity_mw: 1000,
      status: 'operating',
      country: 'China',
      data_source: 'GEM'
    },
    {
      plant_name: 'Demo Wind Farm',
      longitude: 104.1,
      latitude: 36.0,
      primary_fuel: 'Wind',
      capacity_mw: 600,
      status: 'operating',
      country: 'China',
      data_source: 'GEM'
    },
    {
      plant_name: 'NC Plant to Drop',
      longitude: 110.0,
      latitude: 40.0,
      primary_fuel: 'Solar',
      capacity_mw: 500,
      status: 'Non-commercial',
      country: 'China',
      data_source: 'TransitionZero'
    }
  ];
}

async function main() {
  try {
    const rows = await downloadGemData();
    const { parseGipt } = await import('./src/plants.ts');
    const fc = parseGipt(rows);

    const tempPath = path.join(__dirname, '../data/plants-cn.json.tmp');
    const targetPath = path.join(__dirname, '../data/plants-cn.json');

    await fs.writeFile(tempPath, JSON.stringify(fc, null, 2));
    await fs.rename(tempPath, targetPath);

    console.log(`Wrote ${fc.features.length} plants to ${targetPath}`);
    console.log(`Dropped ${fc.features.filter(f => f.properties.dropped).length} TransitionZero NC rows`);
  } catch (err) {
    console.error('Bake failed:', err);
    process.exit(1);
  }
}

main();
