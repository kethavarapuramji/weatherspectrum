import { RadarFrame, RainViewerData } from '../types/weather';

let cachedRainData: RainViewerData | null = null;
let lastFetchTime = 0;

export async function fetchRainViewerMaps(): Promise<RainViewerData> {
  // Cache for 90 seconds to minimize unnecessary hits while keeping data fresh
  if (cachedRainData && Date.now() - lastFetchTime < 90000) {
    return cachedRainData;
  }

  // Try local proxy /api/radar first, then LibreWXR public endpoint (FOSS, commercial-safe)
  const endpoints = ['/api/radar', 'https://api.librewxr.net/v2/weather-maps.json'];
  for (const endpoint of endpoints) {
    try {
      const res = await fetch(endpoint, { cache: 'no-store' });
      if (res.ok) {
        const data: RainViewerData = await res.json();
        if (data && data.radar && Array.isArray(data.radar.past) && data.radar.past.length > 0) {
          cachedRainData = data;
          lastFetchTime = Date.now();
          return data;
        }
      }
    } catch (err) {
      console.warn(`Rain map fetch failed (${endpoint}):`, err);
    }
  }

  // 3. Fallback to cached data if available
  if (cachedRainData) {
    return cachedRainData;
  }

  // If live data cannot be reached, throw error so UI displays truthful status, never fictitious data
  throw new Error('Live radar telemetry temporarily unavailable from server.');
}

export function getRadarTileUrl(
  path: string,
  colorScheme: number = 2,
  smooth: boolean = true,
  snow: boolean = true,
  size: number = 256,
  host: string = 'https://tilecache.rainviewer.com'
): string {
  const baseHost = host ? host.replace(/\/+$/, '') : 'https://gibs.earthdata.nasa.gov';
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  if (baseHost.includes('gibs.earthdata.nasa.gov') || cleanPath.includes('wmts/epsg3857')) {
    return `${baseHost}${cleanPath}/{z}/{y}/{x}.png`;
  }
  // RainViewer tile template: {host}{path}/{size}/{z}/{x}/{y}/{color}/{smooth}_{snow}.png
  return `${baseHost}${cleanPath}/${size}/{z}/{x}/{y}/${colorScheme}/${smooth ? 1 : 0}_${snow ? 1 : 0}.png`;
}
