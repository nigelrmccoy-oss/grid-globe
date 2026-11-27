#!/usr/bin/env node
/**
 * Bake China 500 kV+ OSM power lines from public Overpass mirrors.
 * --dry-run prints the Overpass QL and exits without fetching.
 * Output: data/osm-500kv.json (ODbL attribution required).
 */
import fs from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const dry = process.argv.includes('--dry-run');

const ONTARIO_LOCAL = 'http://127.0.0.1:12346/api/interpreter';
const PUBLIC_MIRRORS = [
  'https://overpass.kumi.systems/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
  'https://overpass-api.de/api/interpreter',
];

const CHINA_BBOX = '21.11,73.44,53.56,135.05'; // minLat,minLon,maxLat,maxLon (WGS-84)

const QL = `
[out:json][timeout:25];
(
  way["voltage"="500000"]["power"="line"](poly:"${CHINA_BBOX}");
  way["voltage"="500"]["power"="line"](poly:"${CHINA_BBOX}");
  way["voltage"="500000"]["power"="cable"](poly:"${CHINA_BBOX}");
  way["voltage"="500"]["power"="cable"](poly:"${CHINA_BBOX}");
);
out geom;
`;

async function run() {
  if (dry) {
    console.log('Overpass QL:', QL);
    console.log('Target: public mirrors (not Ontario local)');
    process.exit(0);
  }

  // Never use Ontario local for China bbox
  const url = PUBLIC_MIRRORS[0];
  console.log(`Fetching from ${url}...`);

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ data: QL }),
  });

  if (!res.ok) {
    console.error(`Overpass error: ${res.status} ${res.statusText}`);
    process.exit(1);
  }

  const geojson = await res.json();
  await fs.writeFile(
    `${__dirname}/../data/osm-500kv.json`,
    JSON.stringify(geojson, null, 2),
    'utf-8'
  );
  console.log('Wrote data/osm-500kv.json');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
