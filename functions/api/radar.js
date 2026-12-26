/**
 * /api/radar — Commercial-Safe Multi-Frame India NWP Precipitation & Cloud Forecast Grid API
 * Source: Weather Spectrum R2 NOAA GFS 0.25° Tiles (US Public Domain)
 * Note: This endpoint serves an IDW-interpolated GFS numerical forecast grid (+3h to +24h),
 *       NOT raw IMD S/C-Band Doppler radar reflectivity (dBZ). Cloud layer is a proxy from GFS RH & precip.
 * Zero mock/synthetic frames. Returns HTTP 503 if R2 telemetry is unreachable.
 */

const R2_BASE = 'https://radar-data.weatherspectrum.in';
const CACHE_TTL = 1800; // 30 minutes

const HEADERS = {
  'Content-Type': 'application/json',
  'Access-Control-Allow-Origin': '*',
  'X-Robots-Tag': 'noindex, nofollow',
};

// 28 strategic 2°x2° R2 tiles spanning mainland India, coast, Himalayas, and Northeast
const REGIONAL_TILES = [
  '8_76', '10_76', '12_74', '12_78', '12_80',
  '14_74', '14_78', '16_74', '16_80',
  '18_72', '18_78', '18_84', '20_72', '20_78', '20_86',
  '22_70', '22_78', '22_86', '24_72', '24_78', '24_86', '24_92',
  '26_74', '26_80', '26_92', '28_76', '30_78', '32_76',
];

const BOUNDS = { south: 6.0, north: 38.0, west: 68.0, east: 98.0 };
const GRID_W = 49; // 0.625° lon step
const GRID_H = 53; // 0.615° lat step
const FORECAST_HOURS = [3, 6, 9, 12, 15, 18, 21, 24];
const RAIN_MAX_MM = 18;

function parseCycleMs(manifest) {
  const m = String(manifest?.cycle || '').match(/^(\d{4})(\d{2})(\d{2})_(\d{2})Z$/i);
  if (m) {
    return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4]), 0, 0);
  }
  const ts = Date.parse(manifest?.updatedAt || '');
  return Number.isFinite(ts) ? ts : Date.now();
}

function formatISTStep(ms) {
  return new Date(ms).toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }) + ' IST';
}

export async function onRequest() {
  try {
    const manifestRes = await fetch(`${R2_BASE}/manifest.json`, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(4000),
      cf: { cacheTtl: 300, cacheEverything: true },
    });
    if (!manifestRes.ok) throw new Error(`Manifest HTTP ${manifestRes.status}`);
    const manifest = await manifestRes.json();

    const tileResults = await Promise.allSettled(
      REGIONAL_TILES.map(async (key) => {
        const r = await fetch(`${R2_BASE}/v1/tiles/${key}.json`, {
          headers: { Accept: 'application/json' },
          signal: AbortSignal.timeout(4500),
          cf: { cacheTtl: 1800, cacheEverything: true },
        });
        return r.ok ? r.json() : null;
      })
    );

    const points = [];
    for (const res of tileResults) {
      if (res.status !== 'fulfilled' || !res.value?.cells) continue;
      for (const [coordKey, cell] of Object.entries(res.value.cells)) {
        const [lat, lon] = coordKey.split(',').map(Number);
        // Downsample 4x per 2° tile (keep every 0.5° vertex for crisp fast IDW interpolation)
        if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
        if (Math.abs((lat * 2) - Math.round(lat * 2)) > 0.01) continue;
        if (Math.abs((lon * 2) - Math.round(lon * 2)) > 0.01) continue;
        if (Array.isArray(cell?.hourly_24h) && cell.hourly_24h.length > 0) {
          points.push({ lat, lon, hourly: cell.hourly_24h });
        }
      }
    }

    if (points.length < 10) {
      throw new Error('Insufficient regional GFS tile points');
    }

    const cycleMs = parseCycleMs(manifest);
    const total = GRID_W * GRID_H;
    const latStep = (BOUNDS.north - BOUNDS.south) / (GRID_H - 1);
    const lonStep = (BOUNDS.east - BOUNDS.west) / (GRID_W - 1);

    // Precompute sparse neighbor weights per grid cell so all 8 forecast hours interpolate rapidly
    const neighborIdx = new Array(total);
    for (let gy = 0; gy < GRID_H; gy++) {
      const lat = BOUNDS.north - gy * latStep;
      for (let gx = 0; gx < GRID_W; gx++) {
        const lon = BOUNDS.west + gx * lonStep;
        const cellIdx = gy * GRID_W + gx;
        const hits = [];
        for (let i = 0; i < points.length; i++) {
          const d2 = (lat - points[i].lat) ** 2 + (lon - points[i].lon) ** 2;
          if (d2 <= 6.25) hits.push({ i, w: 1 / (d2 + 0.08) });
        }
        neighborIdx[cellIdx] = hits;
      }
    }

    const frames = FORECAST_HOURS.map((fhr) => {
      const rain = new Array(total);
      const cloud = new Array(total);

      for (let cellIdx = 0; cellIdx < total; cellIdx++) {
        const hits = neighborIdx[cellIdx];
        if (!hits || hits.length === 0) {
          rain[cellIdx] = 0;
          cloud[cellIdx] = 0;
          continue;
        }
        let wSum = 0;
        let pSum = 0;
        let rhSum = 0;
        for (const h of hits) {
          const entry = points[h.i].hourly.find((e) => e.fhr === fhr) || points[h.i].hourly[Math.min(fhr - 1, points[h.i].hourly.length - 1)];
          if (!entry) continue;
          wSum += h.w;
          pSum += h.w * Number(entry.p ?? 0);
          const rhVal = Number(entry.rh ?? 0);
          // Derive realistic convective/frontal cloud proxy only from real GFS RH & precip
          const cldProxy = Number(entry.p ?? 0) >= 0.2 ? Math.max(70, rhVal) : Math.max(0, (rhVal - 52) * 2.1);
          rhSum += h.w * Math.min(100, cldProxy);
        }
        const mm = wSum > 0 ? pSum / wSum : 0;
        const cldPct = wSum > 0 ? rhSum / wSum : 0;
        rain[cellIdx] = Math.min(255, Math.max(0, Math.round((mm / RAIN_MAX_MM) * 255)));
        cloud[cellIdx] = Math.min(255, Math.max(0, Math.round((cldPct / 100) * 255)));
      }

      const validMs = cycleMs + fhr * 3600 * 1000;
      return {
        step: `+${fhr}h`,
        label: `+${fhr}h · ${formatISTStep(validMs)}`,
        time: Math.floor(validMs / 1000),
        width: GRID_W,
        height: GRID_H,
        radar: rain,
        clouds: cloud,
      };
    });

    return new Response(
      JSON.stringify({
        source: `${manifest.source || 'NOAA-GFS-0.25'} Hourly Forecast Grid`,
        data_type: 'nwp_forecast_grid',
        license: 'US Government Public Domain (17 USC 105)',
        interpolation: 'IDW 0.625° grid from 0.5°-subsampled NOAA GFS 0.25° tiles',
        cloud_layer_note: 'Derived proxy from GFS relative humidity and forecast precipitation rate',
        cycle: manifest.cycle || '',
        bounds: BOUNDS,
        width: GRID_W,
        height: GRID_H,
        rain_max_mm: RAIN_MAX_MM,
        pointsCount: points.length,
        frames,
        fetchedAt: new Date().toISOString(),
      }),
      {
        status: 200,
        headers: {
          ...HEADERS,
          'Cache-Control': `public, max-age=${CACHE_TTL}, s-maxage=${CACHE_TTL}`,
        },
      }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({
        error: err?.message || 'Rain map telemetry unavailable',
        unavailable: true,
      }),
      {
        status: 503,
        headers: {
          ...HEADERS,
          'Cache-Control': 'no-store, max-age=0',
        },
      }
    );
  }
}
