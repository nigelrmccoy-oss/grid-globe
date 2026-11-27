#!/usr/bin/env node
/**
 * Bake static dispatch from NEA and Ember public sources.
 * Dry-run prints source URLs without network access.
 */
const dry = process.argv.includes('--dry-run');

if (dry) {
  console.log('Ember yearly electricity data (CC BY): https://ember-energy.org/data/yearly-electricity-data');
  console.log('NEA statistical releases (2025–26): https://www.nea.gov.cn (pages 20260129, 20260212, 20260306)');
  process.exit(0);
}

console.error('Refusing to fetch without --dry-run. Use --dry-run for tests.');
process.exit(2);
