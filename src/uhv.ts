/**
 * Parse OSM 500 kV+ power lines (ODbL).
 * @param geojson - FeatureCollection from Overpass
 * @returns count, filtered FeatureCollection, and attribution
 */
type GeoJsonObject = {
  type: string;
  coordinates?: unknown;
  features?: GeoJsonObject[];
  [key: string]: unknown;
};

type OsmFc = {
  type: 'FeatureCollection';
  features: Array<{
    type: 'Feature';
    geometry: GeoJsonObject | null;
    properties: Record<string, unknown> | null;
  }>;
};

export function parseOsmHv(geojson: OsmFc): {
  count: number;
  fc: OsmFc;
  attribution: string;
} {
  // Filter to only power lines/cables with voltage >= 500 kV
  const features = geojson.features.filter((f) => {
    const p = f.properties;
    if (!p) return false;
    const voltage = p.voltage;
    if (voltage === undefined) return false;
    const v = Number(voltage);
    return !isNaN(v) && v >= 500000;
  });

  return {
    count: features.length,
    fc: { ...geojson, features },
    attribution: '© OpenStreetMap contributors',
  };
}

/**
 * UHV corridor feature type
 */
type UhvFeature = {
  type: 'Feature';
  properties: {
    name: string;
    voltage_kv: number;
    polarity: 'AC' | 'DC';
    rating_gw?: number;
    length_km?: number;
    length_conflict?: Array<{ km: number; source: string }>;
    in_service: boolean | number;
    terminals: string[];
    geometry: GeoJsonObject | null;
    estimate?: boolean;
    notes?: string;
    source?: string;
    sourceUrl?: string;
    nameZh?: string;
    length_note?: string;
    geometryKind?: 'osm' | 'osm+estimate' | 'estimate';
    geometrySource?: string;
    estimateGeometry?: { type: string; coordinates: number[][][] } | null;
    estimateNote?: string;
  };
  geometry: GeoJsonObject | null;
};

export type UhvFc = {
  type: 'FeatureCollection';
  missing_count?: number;
  features: UhvFeature[];
};

/**
 * Load UHV corridors from JSON
 */
export async function loadCorridors(): Promise<UhvFc> {
  const resp = await fetch('./data/uhv-corridors.json');
  if (!resp.ok) throw new Error('Failed to load uhv-corridors.json (' + resp.status + ')');
  return resp.json() as Promise<UhvFc>;
}

/**
 * Count in-service UHV corridors
 */
export function countInService(corridors: UhvFc): number {
  return corridors.features.filter(f =>
    f.properties.in_service === true ||
    (typeof f.properties.in_service === 'number' && f.properties.in_service > 0)
  ).length;
}

/**
 * Get conflict notes for display
 */
export function conflictNotes(corridors: UhvFc): string[] {
  const notes: string[] = [];
  for (const f of corridors.features) {
    const p = f.properties;
    if (p.length_conflict && p.length_conflict.length > 0) {
      const lengths = p.length_conflict.map(lc => `${lc.km} km (${lc.source})`).join(', ');
      notes.push(`${p.name}: ${lengths} CONFLICT`);
    }
  }
  return notes;
}
