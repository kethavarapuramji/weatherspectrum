import { LiveWeatherSourceItem } from '../types/metar';

export const FREE_LIVE_WEATHER_SOURCES: LiveWeatherSourceItem[] = [
  {
    id: 'noaa-gfs-r2',
    name: 'NOAA GFS 0.25° & GEFS 0.5° Forecast Grid (R2 Sync)',
    agency: 'NOAA NCEP NOMADS',
    flag: '🇺🇸',
    category: 'Atmospheric Model',
    updateFrequency: 'Every 6 Hours (00Z/06Z/12Z/18Z Cycles)',
    license: 'US Government Public Domain (17 USC §105)',
    dataPoints: [
      '2m Temperature & Relative Humidity',
      '10m U/V Wind Vectors & Rain Rate (mm/h)',
      'Cloud Cover (%) & CAPE Instability',
      'Days 2–16 Daily (GFS) & Days 17–30 (GEFS Mean)'
    ],
    status: 'checking',
    costTier: '100% Free & Open Access',
    description: 'Pre-synced NOAA GFS 0.25° and GEFS 0.5° mean gridded tiles stored in Cloudflare R2 (radar-data.weatherspectrum.in) powering forecasts and the interactive WebGL weather map.',
    endpoint: 'https://radar-data.weatherspectrum.in/manifest.json',
    probeUrl: 'https://radar-data.weatherspectrum.in/manifest.json'
  },
  {
    id: 'met-norway',
    name: 'MET Norway Locationforecast 2.0 Point NWP',
    agency: 'Norwegian Meteorological Institute',
    flag: '🇳🇴',
    category: 'Atmospheric Model',
    updateFrequency: 'Hourly Edge-Cached Forecast',
    license: 'CC BY 4.0 (Commercial-Safe w/ Attribution)',
    dataPoints: [
      '2m Temperature, Dew Point & Humidity',
      'Mean Sea Level Pressure (hPa)',
      'Wind Speed & Wind Direction (°)',
      'Up to 10-Day Point Timeseries Fallback'
    ],
    status: 'checking',
    costTier: '100% Free & Open Access',
    description: 'High-reliability global point forecast supplementing R2 GFS tiles with pressure, wind direction, and automatic failover when an R2 tile is stale or unreachable.',
    endpoint: '/api/weather',
    probeUrl: '/api/weather?lat=13.0827&lon=80.2707'
  },
  {
    id: 'eumetsat-iodc',
    name: 'EUMETSAT Meteosat-9 IODC Infrared WMS',
    agency: 'EUMETSAT (Indian Ocean Data Coverage)',
    flag: '🛰️',
    category: 'Thermal & Satellite',
    updateFrequency: '15-Minute Geostationary IR Overlay',
    license: 'EUMETSAT Open Data License (Attribution)',
    dataPoints: [
      'msg_iodc:ir108 10.8 µm Infrared Imagery',
      'Deep Convection & Cyclone Cloud Tops',
      'Client-Side Optional Map Overlay'
    ],
    status: 'checking',
    costTier: '100% Free & Open Access',
    description: 'Live geostationary infrared satellite overlay loaded directly on demand in /weathermap/ via EUMETSAT GeoServer WMS. Not a ground Doppler radar reflectivity feed.',
    endpoint: 'https://view.eumetsat.int/geoserver/ows'
  },
  {
    id: 'nasa-geos-cf-aqi',
    name: 'NASA GMAO GEOS-CF v2 Global Air Quality Model',
    agency: 'NASA Global Modeling & Assimilation Office',
    flag: '🌬️',
    category: 'Air Quality',
    updateFrequency: 'Hourly 0.25° Chemistry Forecast (Zarr/OPeNDAP)',
    license: 'US Government Public Domain (17 USC §105)',
    dataPoints: [
      'Modelled PM2.5 & PM10 (µg/m³)',
      'NO₂, O₃, SO₂ & CO Concentrations',
      'Scored on Indian CPCB NAQI Breakpoints'
    ],
    status: 'checking',
    costTier: '100% Free & Open Access',
    description: '0.25° global atmospheric chemistry model decoded directly from AWS S3 Zarr (Blosc/LZ4) with OPeNDAP fallback and scored against official Indian CPCB NAQI thresholds (modelled grid, not CAAQMS ground sensors).',
    endpoint: '/api/aqi',
    probeUrl: '/api/aqi?lat=28.6139&lon=77.2090'
  },
  {
    id: 'noaa-metar',
    name: 'Aviation Weather METAR (All Active Indian Airports)',
    agency: 'WMO GTS / NOAA AviationWeather.gov (IMD Originated)',
    flag: '✈️',
    category: 'Aviation Surface',
    updateFrequency: '30–60 Min Airport Reports (5-Min Edge Cache)',
    license: 'Public Domain (WMO GTS Aviation Broadcast)',
    dataPoints: [
      'Full-India ICAO BBox (VA/VE/VI/VO, ~68+ Live Airports)',
      'Surface Wind, Visibility & Cloud Ceiling',
      'Temperature, Dew Point & QNH Altimeter'
    ],
    status: 'checking',
    costTier: '100% Free & Open Access',
    description: 'Live decoded airport surface observations queried via full-India bounding box on NOAA AviationWeather (with TGFTP raw fallback for single-station lookups).',
    endpoint: '/api/metar',
    probeUrl: '/api/metar'
  },
  {
    id: 'nhc-eonet-cyclones',
    name: 'NOAA NHC & NASA EONET v3 Storm Feeds',
    agency: 'NOAA NHC & NASA Earthdata',
    flag: '🌀',
    category: 'Cyclone Tracking',
    updateFrequency: '3-Minute Edge Cache (24h Freshness Filter)',
    license: 'US Government Public Domain (17 USC §105)',
    dataPoints: [
      'NOAA NHC Active Storms (Atlantic & E/C Pacific)',
      'NASA EONET v3 severeStorms Event Geometry',
      'Strict 24-Hour Freshness Cutoff'
    ],
    status: 'checking',
    costTier: '100% Free & Open Access',
    description: 'Public-domain active storm feeds. Note: Direct JTWC/RSMC advisory ingestion for Bay of Bengal & Arabian Sea is pending; always cross-check IMD RSMC New Delhi.',
    endpoint: '/api/cyclones',
    probeUrl: '/api/cyclones'
  }
];

function parseCycleAgeHours(cycle?: string): number | null {
  const m = String(cycle || '').match(/^(\d{4})(\d{2})(\d{2})_(\d{2})Z$/i);
  if (!m) return null;
  const ms = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4]), 0, 0);
  return Math.max(0, (Date.now() - ms) / 3600000);
}

/**
 * Probes live runtime endpoints to replace static status badges with measured latency & freshness.
 */
export async function probeLiveSourceStatuses(
  sources: LiveWeatherSourceItem[] = FREE_LIVE_WEATHER_SOURCES
): Promise<LiveWeatherSourceItem[]> {
  return Promise.all(
    sources.map(async (src) => {
      if (!src.probeUrl) {
        return {
          ...src,
          status: 'operational' as const,
          latencyMs: undefined,
          detailNote: 'Client-side WMS overlay (loaded on demand in /weathermap/)',
          lastCheckedUtc: new Date().toISOString(),
        };
      }
      const start = performance.now();
      try {
        const res = await fetch(src.probeUrl, {
          headers: { Accept: 'application/json' },
          signal: AbortSignal.timeout(7000),
        });
        const latencyMs = Math.round(performance.now() - start);
        if (!res.ok) {
          return {
            ...src,
            status: 'unavailable' as const,
            latencyMs,
            detailNote: `HTTP ${res.status}`,
            lastCheckedUtc: new Date().toISOString(),
          };
        }
        let detailNote = `HTTP ${res.status} OK`;
        let status: LiveWeatherSourceItem['status'] = 'operational';
        if (src.id === 'noaa-gfs-r2') {
          const manifest = await res.json();
          const ageH = parseCycleAgeHours(manifest?.cycle);
          if (ageH !== null) {
            detailNote = `Cycle ${manifest.cycle} (${ageH.toFixed(1)}h old)`;
            if (ageH > 18) status = 'degraded';
          }
        } else if (src.id === 'noaa-metar') {
          const data = await res.json();
          if (typeof data?.count === 'number') {
            detailNote = `${data.count} active Indian airports reporting`;
          }
        }
        return {
          ...src,
          status,
          latencyMs,
          detailNote,
          lastCheckedUtc: new Date().toISOString(),
        };
      } catch (err: any) {
        return {
          ...src,
          status: 'unavailable' as const,
          latencyMs: Math.round(performance.now() - start),
          detailNote: err?.name === 'TimeoutError' ? 'Probe timed out (>7s)' : 'Endpoint unreachable',
          lastCheckedUtc: new Date().toISOString(),
        };
      }
    })
  );
}

export interface MarineData {
  time: string;
  waveHeight: number; // meters
  waveDirection: number; // degrees
  wavePeriod: number; // seconds
  windWaveHeight: number; // meters
  swellWaveHeight: number; // meters
}

export async function fetchLiveMarineTelemetry(_lat: number, _lon: number): Promise<MarineData | null> {
  // Commercial-safe marine wave endpoint not yet populated in R2; never call non-commercial third-party APIs or return synthetic values.
  return null;
}

