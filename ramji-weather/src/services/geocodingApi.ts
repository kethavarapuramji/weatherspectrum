import { City } from '../types/weather';
import { getRegion } from '../data/cities';

export interface GeocodingResult {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  country: string;
  admin1?: string; // State / Province
  admin2?: string; // District / County
  admin3?: string; // Mandal / Taluk
  postcodes?: string[];
  population?: number;
}

/**
 * Search any village, mandal, town, or city in India via Photon (OpenStreetMap / ODbL, commercial-unrestricted)
 */
export async function searchIndiaLocations(query: string): Promise<City[]> {
  const q = query.trim();
  if (q.length < 2) return [];

  try {
    const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=10&lang=en&bbox=68.0,6.5,97.5,37.5`;
    const res = await fetch(url, { headers: { Accept: 'application/json' } });
    if (!res.ok) return [];

    const data = await res.json();
    if (!data.features || !Array.isArray(data.features)) return [];

    return data.features
      .filter((f: any) => f.geometry?.coordinates?.length === 2)
      .map((f: any, idx: number) => {
        const [lonVal, latVal] = f.geometry.coordinates;
        const p = f.properties || {};
        const name = p.name || p.city || p.town || p.village || q;
        const stateName = p.state || 'India';
        const district = p.county || p.district || '';
        const cleanId = `loc-${p.osm_id || idx}-${name.toLowerCase().replace(/[^a-z0-9]/g, '-')}`;

        return {
          id: cleanId,
          name,
          state: stateName,
          district,
          region: getRegion(latVal, lonVal, stateName),
          lat: Number(latVal.toFixed(4)),
          lon: Number(lonVal.toFixed(4)),
          url: `/?city=${encodeURIComponent(name)}&lat=${latVal.toFixed(4)}&lon=${lonVal.toFixed(4)}`,
          isCustomLocation: true
        };
      });
  } catch (err) {
    console.warn('Geocoding search error:', err);
    return [];
  }
}

/**
 * Reverse Geocode GPS Coordinates to get exact village/city name
 */
export async function reverseGeocodeGPS(lat: number, lon: number): Promise<City> {
  try {
    // Attempt reverse lookup via BigDataCloud client-side free reverse geocoder
    const url = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=en`;
    const res = await fetch(url);
    if (res.ok) {
      const data = await res.json();
      const placeName = data.locality || data.city || data.principalSubdivision || `Location (${lat.toFixed(2)}°, ${lon.toFixed(2)}°)`;
      const stateName = data.principalSubdivision || 'India';
      const districtName = data.localityInfo?.administrative?.[2]?.name || '';

      return {
        id: `gps-${lat.toFixed(3)}-${lon.toFixed(3)}`,
        name: placeName,
        state: stateName,
        district: districtName,
        region: getRegion(lat, lon, stateName),
        lat: Number(lat.toFixed(4)),
        lon: Number(lon.toFixed(4)),
        url: `/?city=${encodeURIComponent(placeName)}&lat=${lat.toFixed(4)}&lon=${lon.toFixed(4)}`,
        isCustomLocation: true
      };
    }
  } catch {
    // Fallback to coordinates
  }

  return {
    id: `gps-${lat.toFixed(3)}-${lon.toFixed(3)}`,
    name: `GPS Location (${lat.toFixed(2)}°N, ${lon.toFixed(2)}°E)`,
    state: 'Live Geolocation',
    region: getRegion(lat, lon),
    lat: Number(lat.toFixed(4)),
    lon: Number(lon.toFixed(4)),
    url: `/?lat=${lat.toFixed(4)}&lon=${lon.toFixed(4)}`,
    isCustomLocation: true
  };
}
