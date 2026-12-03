/**
 * Kenyan Route & Pickup Stage Geospatial Coordinates
 * Used by ShuleRide Fleet & Boarding Map (Leaflet + OpenStreetMap)
 */

export interface GeoPoint {
  lat: number;
  lng: number;
}

export interface StageGeoInfo extends GeoPoint {
  name: string;
  busId: string;
  order: number;
}

export const SCHOOL_LOCATION: GeoPoint & { name: string } = {
  name: 'Juja Preparatory Academy',
  lat: -1.1025,
  lng: 37.0145,
};

// Realistic coordinates along Thika Superhighway & Kiambu-Kasarani corridor
export const PICKUP_STAGE_COORDS: Record<string, StageGeoInfo> = {
  // Bus 1: KDD 450Y (Thika Road - Ruiru - Juja)
  'Stage 1: Ruiru Bypass Junction': {
    name: 'Stage 1: Ruiru Bypass Junction',
    lat: -1.1485,
    lng: 36.9608,
    busId: 'bus-thika-ruiru-01',
    order: 1,
  },
  'Stage 2: Kimbo Stage': {
    name: 'Stage 2: Kimbo Stage',
    lat: -1.1338,
    lng: 36.9765,
    busId: 'bus-thika-ruiru-01',
    order: 2,
  },
  'Stage 3: Toll Station': {
    name: 'Stage 3: Toll Station',
    lat: -1.1195,
    lng: 36.9968,
    busId: 'bus-thika-ruiru-01',
    order: 3,
  },
  'Stage 4: Juja Flyover': {
    name: 'Stage 4: Juja Flyover',
    lat: -1.1068,
    lng: 37.0112,
    busId: 'bus-thika-ruiru-01',
    order: 4,
  },

  // Bus 2: KCT 892M (Kiambu Road - Kasarani Express)
  'Stage 1: Ridgeways Mall': {
    name: 'Stage 1: Ridgeways Mall',
    lat: -1.2248,
    lng: 36.8435,
    busId: 'bus-kiambu-kasarani-02',
    order: 1,
  },
  'Stage 2: Kasarani Seasons': {
    name: 'Stage 2: Kasarani Seasons',
    lat: -1.2192,
    lng: 36.8915,
    busId: 'bus-kiambu-kasarani-02',
    order: 2,
  },
  'Stage 3: Clayworks Roundabout': {
    name: 'Stage 3: Clayworks Roundabout',
    lat: -1.2015,
    lng: 36.9042,
    busId: 'bus-kiambu-kasarani-02',
    order: 3,
  },
};

export const BUS_ROUTE_COLORS: Record<string, string> = {
  'bus-thika-ruiru-01': '#f59e0b', // Amber
  'bus-kiambu-kasarani-02': '#3b82f6', // Blue
};

export function getBusRoutePolyline(busId: string): [number, number][] {
  const stages = Object.values(PICKUP_STAGE_COORDS)
    .filter((s) => s.busId === busId)
    .sort((a, b) => a.order - b.order);

  const coords: [number, number][] = stages.map((s) => [s.lat, s.lng]);
  coords.push([SCHOOL_LOCATION.lat, SCHOOL_LOCATION.lng]);
  return coords;
}
