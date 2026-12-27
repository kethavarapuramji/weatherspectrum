/**
 * /api/verification — Edge proxy for rolling GFS & ECMWF vs Indian ICAO METAR verification scores
 * Source: Weather Spectrum R2 verification/latest.json (zero mock fallback; HTTP 503 if unavailable)
 */

const R2_URLS = {
  nwp: 'https://radar-data.weatherspectrum.in/verification/latest.json',
  solar: 'https://radar-data.weatherspectrum.in/verification/solar_bms.json',
};
const CACHE_TTL = 1800;

const BASE_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Access-Control-Allow-Origin': '*',
  'X-Content-Type-Options': 'nosniff',
  'X-Robots-Tag': 'noindex, nofollow',
};

export async function onRequest(context) {
  const reqUrl = new URL(context.request.url);
  const dataset = reqUrl.searchParams.get('dataset') === 'solar' ? 'solar' : 'nwp';
  const r2Url = R2_URLS[dataset];
  try {
    const res = await fetch(r2Url, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(5000),
      cf: { cacheTtl: CACHE_TTL, cacheEverything: true },
    });
    if (!res.ok) {
      throw new Error(`Upstream verification JSON HTTP ${res.status}`);
    }
    const text = await res.text();
    return new Response(text, {
      status: 200,
      headers: {
        ...BASE_HEADERS,
        'Cache-Control': `public, max-age=300, s-maxage=${CACHE_TTL}, stale-while-revalidate=600`,
      },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({
        error: err?.message || 'Verification scorecard unavailable',
        unavailable: true,
      }),
      {
        status: 503,
        headers: {
          ...BASE_HEADERS,
          'Cache-Control': 'no-store, max-age=0',
        },
      }
    );
  }
}
