import { City } from '../types/weather';
import { CITIES } from '../data/cities';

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

function determineRegion(lat: number, lon: number, stateName?: string): 'North' | 'South' | 'West' | 'East' | 'Central' | 'Northeast' {
  const s = (stateName || '').toLowerCase();
  if (s.includes('tamil nadu') || s.includes('kerala') || s.includes('karnataka') || s.includes('andhra') || s.includes('telangana') || s.includes('puducherry') || s.includes('goa') || s.includes('lakshadweep')) {
    return 'South';
  }
  if (s.includes('assam') || s.includes('tripura') || s.includes('meghalaya') || s.includes('manipur') || s.includes('mizoram') || s.includes('nagaland') || s.includes('arunachal') || s.includes('sikkim')) {
    return 'Northeast';
  }
  if (s.includes('bengal') || s.includes('odisha') || s.includes('bihar') || s.includes('jharkhand')) {
    return 'East';
  }
  if (s.includes('gujarat') || s.includes('maharashtra') || s.includes('rajasthan')) {
    return 'West';
  }
  if (s.includes('madhya') || s.includes('chhattisgarh')) {
    return 'Central';
  }
  if (s.includes('delhi') || s.includes('uttar pradesh') || s.includes('punjab') || s.includes('haryana') || s.includes('jammu') || s.includes('kashmir') || s.includes('ladakh') || s.includes('himachal') || s.includes('uttarakhand') || s.includes('chandigarh')) {
    return 'North';
  }

  // Fallback to geographical coordinates
  if (lat > 23 && lon > 88) return 'Northeast';
  if (lat > 24) return 'North';
  if (lon > 83) return 'East';
  if (lon < 74) return 'West';
  if (lat < 18) return 'South';
  return 'Central';
}

/**
 * Search any Indian city/station from the local curated CITIES index (100% offline & commercial-safe; no non-commercial Open-Meteo API).
 */
export async function searchIndiaLocations(query: string): Promise<City[]> {
  const q = query.trim().toLowerCase();
  if (q.length < 2) return [];

  return CITIES.filter(
    (c) =>
      c.id !== 'all-india' &&
      c.id !== 'india' &&
      (c.name.toLowerCase().includes(q) ||
        c.state.toLowerCase().includes(q) ||
        (c.district && c.district.toLowerCase().includes(q)))
  ).slice(0, 10);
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
        region: determineRegion(lat, lon, stateName),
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
    region: determineRegion(lat, lon),
    lat: Number(lat.toFixed(4)),
    lon: Number(lon.toFixed(4)),
    url: `/?lat=${lat.toFixed(4)}&lon=${lon.toFixed(4)}`,
    isCustomLocation: true
  };
}
