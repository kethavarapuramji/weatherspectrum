import { AQIItem, City } from '../types/weather';
import { fetchR2Tile } from './weatherApi';

export function getAQICategory(value: number): {
  category: 'Good' | 'Satisfactory' | 'Moderate' | 'Poor' | 'Very Poor' | 'Severe';
  color: string;
  bgClass: string;
  advice: string;
} {
  if (value <= 50) {
    return {
      category: 'Good',
      color: '#059669', // Emerald-600 (3.7:1 UI contrast ratio)
      bgClass: 'bg-emerald-600',
      advice: 'Air quality is considered satisfactory, and air pollution poses little or no risk.'
    };
  }
  if (value <= 100) {
    return {
      category: 'Satisfactory',
      color: '#4d7c0f', // Lime-700 (4.55:1 contrast on white, WCAG AA compliant)
      bgClass: 'bg-lime-700',
      advice: 'Air quality is acceptable; however, sensitive people may experience minor breathing discomfort.'
    };
  }
  if (value <= 200) {
    return {
      category: 'Moderate',
      color: '#b45309', // Amber-700 (4.71:1 contrast on white, WCAG AA compliant)
      bgClass: 'bg-amber-700',
      advice: 'Breathing discomfort to people with lungs, asthma, and heart diseases. Limit prolonged outdoor exertion.'
    };
  }
  if (value <= 300) {
    return {
      category: 'Poor',
      color: '#c2410c', // Orange-700 (4.92:1 contrast on white, WCAG AA compliant)
      bgClass: 'bg-orange-700',
      advice: 'Breathing discomfort to most people on prolonged exposure. Sensitive groups should stay indoors.'
    };
  }
  if (value <= 400) {
    return {
      category: 'Very Poor',
      color: '#e11d48', // Rose-600 (4.64:1 contrast on white, WCAG AA compliant)
      bgClass: 'bg-rose-600',
      advice: 'Respiratory illness to the people on prolonged exposure. Avoid strenuous outdoor activities and wear masks.'
    };
  }
  return {
    category: 'Severe',
    color: '#7e22ce', // Purple-700 (7.21:1 contrast on white, WCAG AAA compliant)
    bgClass: 'bg-purple-700',
    advice: 'Affects healthy people and seriously impacts those with existing diseases. Keep windows closed and run air purifiers.'
  };
}

export async function fetchCityAQI(city: City): Promise<AQIItem | null> {
  if (!Number.isFinite(city.lat) || !Number.isFinite(city.lon)) {
    return null;
  }

  let liveAqi: any = null;

  // 1. Check shared self-hosted R2 tile first if AQI telemetry is present in bucket
  try {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const tile = await Promise.race([
      fetchR2Tile(city.lat, city.lon),
      new Promise<null>((resolve) => {
        timer = setTimeout(() => resolve(null), 1800);
      }),
    ]).finally(() => {
      if (timer !== undefined) clearTimeout(timer);
    });
    if (tile) {
      const cells = tile.cells || {};
      let best: any = null;
      let bestDist = 1e9;
      for (const [key, val] of Object.entries(cells)) {
        const [clat, clon] = key.split(',').map(Number);
        const dist = Math.hypot(clat - city.lat, clon - city.lon);
        if (dist < bestDist) {
          bestDist = dist;
          best = val;
        }
      }
      if (best?.aqi && typeof best.aqi.aqi === 'number') {
        liveAqi = best.aqi;
      }
    }
  } catch {
    // R2 optional for AQI; proceed to /api/aqi
  }

  // 2. Live US Gov Public Domain NASA GMAO GEOS-CF v2 via /api/aqi
  if (!liveAqi) {
    try {
      const apiRes = await fetch(
        `/api/aqi?lat=${encodeURIComponent(city.lat.toFixed(4))}&lon=${encodeURIComponent(city.lon.toFixed(4))}`,
        {
          headers: { Accept: 'application/json' },
          signal: AbortSignal.timeout(15000),
        }
      );
      if (apiRes.ok) {
        const payload = await apiRes.json();
        if (payload && typeof payload.aqi === 'number' && !payload.unavailable) {
          liveAqi = payload;
        }
      }
    } catch {
      return null;
    }
  }

  if (!liveAqi || typeof liveAqi.aqi !== 'number') {
    return null;
  }

  const cat = getAQICategory(liveAqi.aqi);
  return {
    aqi: Math.round(liveAqi.aqi),
    category: cat.category,
    color: cat.color,
    pm25: typeof liveAqi.pm25 === 'number' ? Math.round(liveAqi.pm25) : 0,
    pm10: typeof liveAqi.pm10 === 'number' ? Math.round(liveAqi.pm10) : 0,
    no2: typeof liveAqi.no2 === 'number' ? Math.round(liveAqi.no2) : undefined,
    so2: typeof liveAqi.so2 === 'number' ? Math.round(liveAqi.so2) : undefined,
    co: typeof liveAqi.co === 'number' ? Math.round(liveAqi.co) : undefined,
    o3: typeof liveAqi.o3 === 'number' ? Math.round(liveAqi.o3) : undefined,
  };
}
