/**
 * Parse OSM 500 kV+ power lines (ODbL).
 * @param geojson - FeatureCollection from Overpass
 * @returns count, filtered FeatureCollection, and attribution
 */
type OsmFc = {
  type: 'FeatureCollection';
  features: Array<{
    type: 'Feature';
    geometry: { type: string; coordinates: unknown } | null;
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
