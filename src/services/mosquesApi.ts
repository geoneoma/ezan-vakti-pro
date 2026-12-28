export interface NearbyMosque {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  distanceMeters: number;
}

interface OverpassElement {
  type: string;
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

interface OverpassResponse {
  elements?: OverpassElement[];
}

const OVERPASS_MIRRORS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
];

const DEG_TO_RAD = Math.PI / 180;

function haversineMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371000;
  const dLat = (lat2 - lat1) * DEG_TO_RAD;
  const dLon = (lon2 - lon1) * DEG_TO_RAD;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * DEG_TO_RAD) *
      Math.cos(lat2 * DEG_TO_RAD) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

export async function fetchNearbyMosques(
  latitude: number,
  longitude: number,
  radiusMeters = 3000,
  timeoutMs = 12000
): Promise<NearbyMosque[]> {
  const query = `[out:json][timeout:10];(node["amenity"="place_of_worship"]["religion"="muslim"](around:${radiusMeters},${latitude},${longitude});way["amenity"="place_of_worship"]["religion"="muslim"](around:${radiusMeters},${latitude},${longitude}););out center 50;`;

  let lastError: unknown = null;

  for (const endpoint of OVERPASS_MIRRORS) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
          Accept: 'application/json',
        },
        body: `data=${encodeURIComponent(query)}`,
      });
      if (!response.ok) {
        throw new Error(`Overpass HTTP ${response.status}`);
      }
      const json = (await response.json()) as OverpassResponse;
      const elements = json.elements ?? [];
      const seen = new Set<string>();
      const results: NearbyMosque[] = [];

      for (const el of elements) {
        const lat = el.lat ?? el.center?.lat;
        const lon = el.lon ?? el.center?.lon;
        if (typeof lat !== 'number' || typeof lon !== 'number') continue;

        const key = `${el.type}_${el.id}`;
        if (seen.has(key)) continue;
        seen.add(key);

        const name = el.tags?.name || el.tags?.['name:tr'] || 'Cami / Mescit';
        results.push({
          id: key,
          name,
          latitude: lat,
          longitude: lon,
          distanceMeters: haversineMeters(latitude, longitude, lat, lon),
        });
      }

      results.sort((a, b) => a.distanceMeters - b.distanceMeters);
      return results;
    } catch (err) {
      lastError = err;
    } finally {
      clearTimeout(timer);
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error('Yakındaki camiler alınamadı. İnternet bağlantınızı kontrol edin.');
}

export function formatDistanceLabel(meters: number): string {
  if (meters < 1000) return `${meters} m`;
  return `${(meters / 1000).toFixed(2)} km`;
}
