/**
 * Cloudflare Pages Function: /api/radar
 * Proxies and caches RainViewer API for real-time Doppler radar mosaic telemetry
 */

export async function onRequest() {
  const cacheHeaders = {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Cache-Control': 'public, max-age=120, s-maxage=120', // Cache 2 minutes at edge
    'X-Robots-Tag': 'noindex, nofollow'
  };

  try {
    const res = await fetch('https://api.rainviewer.com/public/weather-maps.json', {
      headers: {
        'User-Agent': 'WeatherSpectrum-DopplerEngine/2.0'
      }
    });

    if (!res.ok) {
      throw new Error(`Upstream returned ${res.status}`);
    }

    const data = await res.json();
    return new Response(JSON.stringify(data), {
      status: 200,
      headers: cacheHeaders
    });
  } catch (err) {
    // Graceful fallback with valid host
    return new Response(JSON.stringify({
      error: 'Upstream temporarily unavailable',
      host: 'https://tilecache.rainviewer.com',
      radar: { past: [], nowcast: [] }
    }), {
      status: 200,
      headers: cacheHeaders
    });
  }
}

