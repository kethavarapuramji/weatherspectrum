/**
 * Cloudflare Worker Cron Trigger: Hourly India METAR Truth Archiver
 * Schedule: `7 * * * *` (exact UTC minute via Cloudflare Cron, zero GitHub Actions cron skips)
 * Writes directly to private R2 bucket `weatherspectrum-b2b` (matching archive-metar.yml schema byte-for-byte).
 */

const AWC_URL = 'https://aviationweather.gov/api/data/metar?bbox=6.5,68.0,35.5,97.5&format=json';
const INDIA_RE = /^(VA|VE|VI|VO)[A-Z0-9]{2}$/;

function pad2(n) {
  return String(n).padStart(2, '0');
}

export async function archiveIndiaMetars(env, now = new Date()) {
  const res = await fetch(AWC_URL, {
    headers: {
      Accept: 'application/json',
      'User-Agent': 'WeatherSpectrum/2.0 India-METAR-Archive-Worker',
    },
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) {
    throw new Error(`AviationWeather returned HTTP ${res.status}`);
  }
  const raw = await res.json();
  if (!Array.isArray(raw)) {
    throw new Error('Unexpected non-list JSON from AviationWeather');
  }

  const seen = new Set();
  const stations = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const icao = String(item.icaoId || '').toUpperCase();
    if (!INDIA_RE.test(icao) || seen.has(icao)) continue;
    seen.add(icao);
    stations.push(item);
  }
  if (stations.length === 0) {
    throw new Error('Zero active Indian ICAO METAR stations returned; aborting R2 write');
  }

  const yyyy = now.getUTCFullYear();
  const mm = pad2(now.getUTCMonth() + 1);
  const dd = pad2(now.getUTCDate());
  const hh = pad2(now.getUTCHours());
  const key = `archive/metar/${yyyy}/${mm}/${dd}/${hh}Z.json`;

  const payload = {
    source: 'NOAA AviationWeather.gov / WMO GTS',
    license: 'US Government Public Domain (17 USC 105)',
    bbox: '6.5,68.0,35.5,97.5',
    capturedAtUtc: now.toISOString(),
    count: stations.length,
    stations,
  };
  const body = JSON.stringify(payload);

  await env.B2B_R2.put(key, body, {
    httpMetadata: {
      contentType: 'application/json',
      cacheControl: 'public, max-age=86400, immutable',
    },
  });

  console.log(`Archived ${key} (${body.length} B, ${stations.length} Indian stations) to B2B_R2`);
  return { key, bytes: body.length, count: stations.length };
}

export default {
  async scheduled(_controller, env, ctx) {
    ctx.waitUntil(archiveIndiaMetars(env));
  },
  async fetch() {
    return new Response('Not Found', { status: 404 });
  },
};
