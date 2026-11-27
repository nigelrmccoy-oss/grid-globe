/**
 * GEM Global Integrated Power Tracker (CC BY 4.0)
 * https://globalenergymonitor.org/projects/global-integrated-power-tracker
 *
 * China plants ≥ 500 MW capacity. TransitionZero non-commercial rows are dropped.
 * v0.1 LOD choice: capacity floor to keep the dataset light.
 */

export type Plant = {
  name: string;
  lon: number;
  lat: number;
  fuel: string;
  capMw: number;
  status: string;
  source: 'GEM';
  dropped?: boolean;
};

export type PlantsFc = {
  type: 'FeatureCollection';
  features: Array<{
    type: 'Feature';
    properties: Plant;
    geometry: {
      type: 'Point';
      coordinates: [number, number];
    };
  }>;
};

export function credit(): string {
  return 'GEM Global Integrated Power Tracker (CC BY 4.0)';
}

/**
 * Parse GEM GIPT rows, dropping TransitionZero non-commercial (NC) rows.
 * @param rows Array of GEM rows (object format)
 * @returns FeatureCollection with filtered plants
 */
export function parseGipt(rows: Array<Record<string, unknown>>): PlantsFc {
  const features: PlantsFc['features'] = [];

  for (const row of rows) {
    // Skip TransitionZero non-commercial rows
    if (row['data_source'] === 'TransitionZero' && row['status'] === 'Non-commercial') {
      features.push({
        type: 'Feature',
        properties: {
          name: String(row['plant_name'] || ''),
          lon: Number(row['longitude']) || 0,
          lat: Number(row['latitude']) || 0,
          fuel: String(row['primary_fuel'] || ''),
          capMw: Number(row['capacity_mw']) || 0,
          status: String(row['status'] || ''),
          source: 'GEM',
          dropped: true
        },
        geometry: {
          type: 'Point',
          coordinates: [Number(row['longitude']) || 0, Number(row['latitude']) || 0]
        }
      });
      continue;
    }

    // Only include China plants with capacity ≥ 500 MW
    if (String(row['country']) !== 'China' ||
        Number(row['capacity_mw']) < 500) {
      continue;
    }

    features.push({
      type: 'Feature',
      properties: {
        name: String(row['plant_name'] || ''),
        lon: Number(row['longitude']) || 0,
        lat: Number(row['latitude']) || 0,
        fuel: String(row['primary_fuel'] || ''),
        capMw: Number(row['capacity_mw']) || 0,
        status: String(row['status'] || ''),
        source: 'GEM'
      },
      geometry: {
        type: 'Point',
        coordinates: [Number(row['longitude']) || 0, Number(row['latitude']) || 0]
      }
    });
  }

  return {
    type: 'FeatureCollection',
    features
  };
}

/**
 * Demo data for testing - a small subset of real plants
 */
export const demoPlants: PlantsFc = {
  type: 'FeatureCollection',
  features: [
    {
      type: 'Feature',
      properties: {
        name: 'Demo Coal Plant',
        lon: 116.4,
        lat: 39.9,
        fuel: 'Coal',
        capMw: 1000,
        status: 'operating',
        source: 'GEM'
      },
      geometry: {
        type: 'Point',
        coordinates: [116.4, 39.9]
      }
    },
    {
      type: 'Feature',
      properties: {
        name: 'Demo Wind Farm',
        lon: 104.1,
        lat: 36.0,
        fuel: 'Wind',
        capMw: 600,
        status: 'operating',
        source: 'GEM'
      },
      geometry: {
        type: 'Point',
        coordinates: [104.1, 36.0]
      }
    }
  ]
};
