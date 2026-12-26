// Cloudflare Pages Function: /api/metar
// High-Reliability Edge Proxy & Cache for Live Indian ICAO METARs via NOAA AviationWeather (WMO GTS)
// Default (no ?ids=): queries full-India bbox (6.5,68.0,35.5,97.5) and filters to Indian ICAO prefixes (VA/VE/VI/VO).
// Single-station fallback (<= 5 ?ids=): falls back to NOAA NWS TGFTP raw METAR text if AviationWeather fails.

const INDIA_BBOX = '6.5,68.0,35.5,97.5';
const INDIA_ICAO_RE = /^(VA|VE|VI|VO)[A-Z0-9]{2}$/;
const TGFTP_BASE = 'https://tgftp.nws.noaa.gov/data/observations/metar/stations';

const BASE_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Access-Control-Allow-Origin': '*',
  'X-Content-Type-Options': 'nosniff',
  'X-Robots-Tag': 'noindex, nofollow'
};

async function fetchTgftpFallback(ids) {
  const results = await Promise.all(
    ids.slice(0, 5).map(async (icao) => {
      try {
        const res = await fetch(`${TGFTP_BASE}/${icao}.TXT`, {
          headers: { 'User-Agent': 'WeatherSpectrum/2.0 NOAA-TGFTP-Fallback' },
          signal: AbortSignal.timeout(4000),
          cf: { cacheTtl: 300, cacheEverything: true }
        });
        if (!res.ok) return null;
        const text = (await res.text()).trim();
        const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
        const rawOb = lines[lines.length - 1] || '';
        if (!rawOb) return null;
        return { icaoId: icao, rawOb, receiptTime: new Date().toISOString() };
      } catch {
        return null;
      }
    })
  );
  return results.filter(Boolean);
}

export async function onRequest(context) {
  const { request } = context;
  const url = new URL(request.url);
  const idsParam = (url.searchParams.get('ids') || '').trim().toUpperCase();
  const requestedList = idsParam
    ? idsParam.split(',').map((s) => s.trim()).filter((s) => /^[A-Z0-9]{4}$/.test(s))
    : [];

  const upstreamUrl = requestedList.length > 0
    ? `https://aviationweather.gov/api/data/metar?ids=${requestedList.join(',')}&format=json`
    : `https://aviationweather.gov/api/data/metar?bbox=${INDIA_BBOX}&format=json`;

  try {
    const upstreamRes = await fetch(upstreamUrl, {
      headers: {
        'Accept': 'application/json',
        'User-Agent': 'WeatherSpectrum/2.0 India-METAR-Ingestion'
      },
      signal: AbortSignal.timeout(7000),
      cf: {
        cacheTtl: 300,
        cacheEverything: true
      }
    });

    if (!upstreamRes.ok) {
      throw new Error(`Upstream AviationWeather returned status: ${upstreamRes.status}`);
    }

    const raw = await upstreamRes.json();
    const list = Array.isArray(raw) ? raw : [];
    const stations = requestedList.length > 0
      ? list
      : list.filter((s) => s && typeof s.icaoId === 'string' && INDIA_ICAO_RE.test(s.icaoId));

    return new Response(JSON.stringify({
      status: 'success',
      source: 'NOAA AviationWeather.gov / WMO GTS (Public Domain)',
      mode: requestedList.length > 0 ? 'ids' : 'india_bbox',
      count: stations.length,
      stations,
      cachedAt: new Date().toISOString()
    }), {
      headers: {
        ...BASE_HEADERS,
        'Cache-Control': 'public, max-age=180, s-maxage=300, stale-while-revalidate=600'
      }
    });
  } catch (err) {
    if (requestedList.length > 0 && requestedList.length <= 5) {
      const tgftpStations = await fetchTgftpFallback(requestedList);
      if (tgftpStations.length > 0) {
        return new Response(JSON.stringify({
          status: 'success',
          source: 'NOAA NWS TGFTP Fallback (Raw METAR)',
          mode: 'tgftp_fallback',
          count: tgftpStations.length,
          stations: tgftpStations,
          cachedAt: new Date().toISOString()
        }), {
          headers: {
            ...BASE_HEADERS,
            'Cache-Control': 'public, max-age=120, s-maxage=180'
          }
        });
      }
    }

    console.error('METAR Edge Proxy Error:', err);
    return new Response(JSON.stringify({
      status: 'error',
      message: 'Failed to fetch live METAR reports',
      error: err.message
    }), {
      status: 502,
      headers: BASE_HEADERS
    });
  }
}

