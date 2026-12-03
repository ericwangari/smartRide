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

const DYNAMIC_BUS_PALETTE = [
  '#f59e0b', // Amber
  '#3b82f6', // Blue
  '#10b981', // Emerald
  '#ec4899', // Pink
  '#8b5cf6', // Violet
  '#06b6d4', // Cyan
];

export function getBusColor(busId: string, index = 0): string {
  return BUS_ROUTE_COLORS[busId] || DYNAMIC_BUS_PALETTE[index % DYNAMIC_BUS_PALETTE.length];
}

export function getBusRoutePolyline(
  busId: string,
  schoolPoint: GeoPoint = SCHOOL_LOCATION
): [number, number][] {
  const stages = Object.values(PICKUP_STAGE_COORDS)
    .filter((s) => s.busId === busId)
    .sort((a, b) => a.order - b.order);

  const coords: [number, number][] = stages.map((s) => [s.lat, s.lng]);
  if (coords.length > 0) {
    coords.push([schoolPoint.lat, schoolPoint.lng]);
  }
  return coords;
}

export interface RoadRouteResult {
  coordinates: [number, number][];
  distanceKm?: number;
  durationMin?: number;
}

const roadRouteCache = new Map<string, RoadRouteResult>();

/**
 * Fetches real road-snapped driving geometry from OpenStreetMap OSRM
 * (Free, no API key required), with instant fallback to straight stage polyline.
 */
export async function fetchRoadSnappedRoute(
  busId: string,
  schoolPoint: GeoPoint = SCHOOL_LOCATION
): Promise<RoadRouteResult> {
  const cacheKey = `${busId}:${schoolPoint.lat.toFixed(4)},${schoolPoint.lng.toFixed(4)}`;
  const cached = roadRouteCache.get(cacheKey);
  if (cached) return cached;

  const fallbackCoords = getBusRoutePolyline(busId, schoolPoint);
  if (fallbackCoords.length < 2) {
    return { coordinates: fallbackCoords };
  }

  try {
    const waypoints = fallbackCoords.map(([lat, lng]) => `${lng},${lat}`).join(';');
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3500);

    const res = await fetch(
      `https://router.project-osrm.org/route/v1/driving/${waypoints}?overview=full&geometries=geojson`,
      { signal: controller.signal }
    );
    clearTimeout(timeoutId);

    if (!res.ok) throw new Error('OSRM response not ok');
    const data = await res.json();
    const route = data?.routes?.[0];
    const geoCoords: [number, number][] | undefined = route?.geometry?.coordinates;

    if (Array.isArray(geoCoords) && geoCoords.length > 0) {
      const result: RoadRouteResult = {
        coordinates: geoCoords.map(([lng, lat]) => [lat, lng]),
        distanceKm: route.distance ? Math.round((route.distance / 1000) * 10) / 10 : undefined,
        durationMin: route.duration ? Math.round(route.duration / 60) : undefined,
      };
      roadRouteCache.set(cacheKey, result);
      return result;
    }
  } catch {
    // Silent fallback to straight stage polyline if offline or OSRM unavailable
  }

  return { coordinates: fallbackCoords };
}
