/**
 * /api/cyclones — Active Tropical Cyclone Feed (Public Domain Sources)
 * Upstream Sources: NOAA NHC CurrentStorms (Atlantic & E/C Pacific) + NASA EONET v3 severeStorms
 * Note: North Indian Ocean (Bay of Bengal / Arabian Sea) coverage via EONET event feeds only
 *       until direct JTWC / RSMC advisory ingestion is enabled. Always cross-check IMD RSMC New Delhi.
 * Freshness Threshold: < 24 Hours. Older or dissipated storms are strictly excluded.
 */

const NHC_URL = 'https://www.nhc.noaa.gov/CurrentStorms.json';
const EONET_URL =
  'https://eonet.gsfc.nasa.gov/api/v3/events?categories=severeStorms&status=open&limit=25&days=2';
const JTWC_ABIO_URL = 'https://www.metoc.navy.mil/jtwc/products/abioweb.txt';
const JTWC_RSS_URL = 'https://www.metoc.navy.mil/jtwc/rss/jtwc.rss';

function parseJtwcAbio(rawText) {
  const clean = String(rawText || '').replace(/\r/g, '').trim();
  if (!clean) return null;
  const subjMatch = clean.match(/SUBJ\/([^\n/]+)/i);
  const nioBlock = clean.match(/1\.\s*NORTH INDIAN OCEAN AREA[\s\S]*?(?=\n\s*2\.\s*SOUTH INDIAN OCEAN|\n\s*\/\/|$)/i);
  const summaryText = nioBlock ? nioBlock[0].replace(/\s+/g, ' ').trim() : clean.slice(0, 400);
  const hasNone = /TROPICAL CYCLONE SUMMARY:\s*NONE\.[\s\S]*?TROPICAL DISTURBANCE SUMMARY:\s*NONE\./i.test(summaryText);
  return {
    source: 'Joint Typhoon Warning Center (JTWC)',
    url: JTWC_ABIO_URL,
    rssUrl: JTWC_RSS_URL,
    license: 'US Government Public Domain (17 USC 105)',
    subject: subjMatch ? subjMatch[1].trim() : 'Significant Tropical Weather Advisory for the Indian Ocean',
    northIndianOceanSummary: summaryText,
    hasActiveNotice: !hasNone,
  };
}

const BASIN_MAP = {
  bob: { name: 'Bay of Bengal', lonMin: 80, lonMax: 100, latMin: 5, latMax: 25 },
  arb: { name: 'Arabian Sea',   lonMin: 55, lonMax: 78,  latMin: 5, latMax: 25 },
  wpo: { name: 'Western Pacific', lonMin: 100, lonMax: 180, latMin: 0, latMax: 40 },
  epo: { name: 'Eastern Pacific', lonMin: -160, lonMax: -80, latMin: 0, latMax: 35 },
  atl: { name: 'North Atlantic', lonMin: -100, lonMax: -10, latMin: 5, latMax: 45 },
  sio: { name: 'South Indian Ocean', lonMin: 30, lonMax: 115, latMin: -35, latMax: 0 },
  spo: { name: 'South Pacific', lonMin: 135, lonMax: -120, latMin: -35, latMax: 0 },
};

function inferBasin(lat, lon) {
  for (const [, b] of Object.entries(BASIN_MAP)) {
    if (lat >= b.latMin && lat <= b.latMax && lon >= b.lonMin && lon <= b.lonMax) {
      return b.name;
    }
  }
  return 'Tropical Ocean';
}

function inferCategory(titleRaw) {
  const t = (titleRaw || '').toUpperCase();
  if (t.includes('SUPER TYPHOON'))          return 'Super Typhoon';
  if (t.includes('TYPHOON'))                return 'Typhoon';
  if (t.includes('HURRICANE'))              return 'Hurricane';
  if (t.includes('VERY SEVERE'))            return 'Very Severe Cyclonic Storm';
  if (t.includes('SEVERE CYCLONIC'))        return 'Severe Cyclonic Storm';
  if (t.includes('CYCLONIC STORM'))         return 'Cyclonic Storm';
  if (t.includes('DEEP DEPRESSION'))        return 'Deep Depression';
  if (t.includes('DEPRESSION'))             return 'Depression';
  if (t.includes('TROPICAL STORM'))         return 'Tropical Storm';
  if (t.includes('INVEST') || t.includes('DISTURBANCE')) return 'Tropical Disturbance';
  return 'Tropical System';
}

function parseWindSpeed(titleRaw) {
  const m = (titleRaw || '').match(/(\d+)\s*(?:MPH|KT|KNOTS|KM\/H)/i);
  if (m) {
    const val = parseInt(m[1], 10);
    if (/KT|KNOTS/i.test(m[0])) return Math.round(val * 1.852);
    if (/MPH/i.test(m[0])) return Math.round(val * 1.609);
    return val;
  }
  return null;
}

export async function onRequest() {
  const headers = {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Cache-Control': 'public, max-age=120, s-maxage=180',
    'X-Content-Type-Options': 'nosniff',
    'X-Robots-Tag': 'noindex, nofollow',
  };

  const cyclones = [];
  const now = Date.now();
  const MAX_STALE_MS = 24 * 60 * 60 * 1000; // Strict 24-hour freshness limit

  // 1. Ingest official active storms from NOAA NHC
  try {
    const nhcRes = await fetch(NHC_URL, {
      headers: { 'User-Agent': 'WeatherSpectrum/2.0 LiveSynopticEngine' },
      cf: { cacheTtl: 180, cacheEverything: true }
    });
    if (nhcRes.ok) {
      const nhcData = await nhcRes.json();
      const active = nhcData.activeStorms || [];
      for (const s of active) {
        if (!s.latitude || !s.longitude) continue;
        const lat = parseFloat(s.latitude);
        const lon = parseFloat(s.longitude);
        const name = (s.name || 'UNNAMED').toUpperCase();
        const cat = s.classification || inferCategory(s.intensity || name);
        const windKmh = typeof s.windSpeed === 'number' ? Math.round(s.windSpeed * 1.852) : null;
        const p = typeof s.pressure === 'number' ? s.pressure : null;

        cyclones.push({
          id: s.id || `nhc-${name.toLowerCase()}`,
          name: name,
          basin: inferBasin(lat, lon),
          currentLat: lat,
          currentLon: lon,
          centralPressure: p !== null ? `${p} hPa` : 'Not reported',
          sustainedWind: windKmh !== null ? `${windKmh} km/h (Gales to ${Math.round(windKmh * 1.25)} km/h)` : 'Not reported',
          gusts: windKmh !== null ? `${Math.round(windKmh * 1.25)} km/h` : 'Not reported',
          category: cat,
          movement: s.movement || 'Live advisory telemetry tracking',
          advisory: `${cat} ${name}. Active synoptic surveillance ongoing.`,
          forecastTrack: [{ time: 'Current Fix', lat, lon, wind: windKmh, p }],
          source: 'NOAA National Hurricane Center (NHC)',
          sourceUrl: 'https://www.nhc.noaa.gov/CurrentStorms.json',
          license: 'US Government Public Domain (17 USC 105)',
          updatedAt: s.lastUpdate || null
        });
      }
    }
  } catch (err) {
    console.warn('NHC feed notice:', err.message);
  }

  // 2. Ingest verified severe storms from NASA EONET
  try {
    const eonetRes = await fetch(EONET_URL, {
      headers: { 'User-Agent': 'WeatherSpectrum/2.0 LiveSynopticEngine' },
      cf: { cacheTtl: 180, cacheEverything: true }
    });
    if (eonetRes.ok) {
      const eonetData = await eonetRes.json();
      const validStormKeywords = ['CYCLONE', 'TYPHOON', 'HURRICANE', 'TROPICAL STORM', 'DEPRESSION'];

      for (const e of eonetData.events || []) {
        const titleUpper = (e.title || '').toUpperCase();
        // Strictly exclude non-storm events (icebergs, wildfires)
        if (titleUpper.includes('ICEBERG') || titleUpper.includes('WILDFIRE')) continue;
        if (!validStormKeywords.some(kw => titleUpper.includes(kw))) continue;

        const geoms = e.geometry || [];
        if (geoms.length === 0) continue;
        const latest = geoms[geoms.length - 1];
        if (!latest || !latest.coordinates || !latest.date) continue;

        // Freshness audit
        const ageMs = now - new Date(latest.date).getTime();
        if (ageMs > MAX_STALE_MS) continue;

        const [lon, lat] = latest.coordinates;
        const cleanName = (e.title || 'CYCLONE').replace(/\s*\(.*\)/, '').trim().toUpperCase();

        // Avoid duplicate entries if already reported by NHC
        if (cyclones.some(c => Math.hypot(c.currentLat - lat, c.currentLon - lon) < 2.5)) continue;

        const cat = inferCategory(cleanName);
        const windKmh = parseWindSpeed(cleanName);
        const p = null;

        // Build track from actual historical geometry points rather than synthetic offsets
        const recentGeoms = geoms.slice(-5);
        const actualTrack = recentGeoms.map((g, idx) => {
          const isLatest = idx === recentGeoms.length - 1;
          return {
            time: isLatest ? 'Current Fix' : g.date,
            lat: parseFloat(g.coordinates[1].toFixed(2)),
            lon: parseFloat(g.coordinates[0].toFixed(2)),
            wind: windKmh,
            p
          };
        });

        cyclones.push({
          id: e.id || `storm-${cleanName.toLowerCase()}`,
          name: cleanName,
          basin: inferBasin(lat, lon),
          currentLat: parseFloat(lat.toFixed(2)),
          currentLon: parseFloat(lon.toFixed(2)),
          centralPressure: 'Not reported',
          sustainedWind: windKmh !== null ? `${windKmh} km/h (Gales to ${Math.round(windKmh * 1.25)} km/h)` : 'Not reported',
          gusts: windKmh !== null ? `${Math.round(windKmh * 1.25)} km/h` : 'Not reported',
          category: cat,
          movement: 'Observed track from NASA EONET event geometry',
          advisory: `${cat} ${cleanName}. Cross-check official RSMC / IMD bulletins for local warnings.`,
          forecastTrack: actualTrack.length > 0 ? actualTrack : [{ time: 'Current Fix', lat, lon, wind: windKmh, p }],
          source: 'NASA EONET v3 (severeStorms)',
          sourceUrl: e.link || EONET_URL,
          license: 'US Government Public Domain (17 USC 105)',
          updatedAt: latest.date
        });
      }
    }
  } catch (err) {
    console.warn('EONET feed notice:', err.message);
  }

  // 3. Ingest JTWC Indian Ocean Significant Tropical Weather Advisory (ABIO)
  let jtwcIndianOcean = null;
  try {
    const jtwcRes = await fetch(JTWC_ABIO_URL, {
      headers: { 'User-Agent': 'WeatherSpectrum/2.0 LiveSynopticEngine' },
      signal: AbortSignal.timeout(5000),
      cf: { cacheTtl: 600, cacheEverything: true }
    });
    if (jtwcRes.ok) {
      jtwcIndianOcean = parseJtwcAbio(await jtwcRes.text());
    }
  } catch (err) {
    console.warn('JTWC ABIO feed notice:', err.message);
  }

  return new Response(JSON.stringify({
    cyclones,
    count: cyclones.length,
    jtwcIndianOcean,
    status: cyclones.length === 0
      ? 'No active tropical cyclones reported by NOAA NHC or NASA EONET v3 in the past 24 hours. For North Indian Ocean (Bay of Bengal / Arabian Sea) official bulletins, cross-check IMD RSMC New Delhi (mausam.imd.gov.in).'
      : `${cyclones.length} active tropical cyclone system(s) reported by upstream public-domain feeds within the past 24 hours.`,
    sources: [
      {
        name: 'Joint Typhoon Warning Center (JTWC ABIO)',
        coverage: 'North & South Indian Ocean tropical weather advisories (text)',
        license: 'US Government Public Domain (17 USC 105)',
        url: JTWC_ABIO_URL
      },
      {
        name: 'NOAA NHC CurrentStorms',
        coverage: 'North Atlantic & Eastern/Central Pacific only',
        license: 'US Government Public Domain (17 USC 105)',
        url: NHC_URL
      },
      {
        name: 'NASA EONET v3 (severeStorms)',
        coverage: 'Global event feed (may lag or omit weak North Indian Ocean depressions)',
        license: 'US Government Public Domain (17 USC 105)',
        url: EONET_URL
      }
    ],
    officialReference: 'https://rsmcnewdelhi.imd.gov.in/',
    coverageNote: 'Direct JTWC and RSMC advisory ingestion for Bay of Bengal / Arabian Sea is planned; current Indian basin coverage relies on NASA EONET v3 event reports.',
    updatedAt: new Date().toISOString()
  }), { headers });
}
