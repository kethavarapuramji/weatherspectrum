/**
 * /api/b2b/energy — Authenticated B2B Renewable Energy & Aviation Weather Endpoint
 *
 * Security:
 *   - Reads strictly from private R2 binding `env.B2B_R2` (no public R2 URL).
 *   - Validates hashed Bearer / X-API-Key token against Cloudflare D1 `env.AUTH_DB`.
 *   - Rejects query-string API keys (never leak secrets into logs).
 *   - Atomically enforces per-key daily request quota (HTTP 429 on limit).
 *   - Zero wildcard CORS, private no-store caching, X-Request-Id audit header.
 */

const TOKEN_RE = /^(ws_live_[0-9a-f]{8})_([A-Za-z0-9_-]{20,})$/;

function jsonResp(body, status, reqId, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'private, no-store, max-age=0',
      'X-Content-Type-Options': 'nosniff',
      'X-Robots-Tag': 'noindex, nofollow',
      'X-Request-Id': reqId,
      ...extraHeaders,
    },
  });
}

function extractToken(request) {
  const auth = request.headers.get('Authorization') || '';
  if (auth.toLowerCase().startsWith('bearer ')) {
    return auth.slice(7).trim();
  }
  const xKey = request.headers.get('X-API-Key') || '';
  return xKey.trim();
}

async function sha256Hex(text) {
  const buf = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest('SHA-256', buf);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function constantTimeEq(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function haversineKm(lat1, lon1, lat2, lon2) {
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function filterStations(payload, icao, lat, lon) {
  if (!payload || !Array.isArray(payload.stations)) return payload;
  let stations = payload.stations;
  let nearestMeta = undefined;
  if (icao) {
    stations = stations.filter((s) => String(s.icaoId || '').toUpperCase() === icao);
  } else if (Number.isFinite(lat) && Number.isFinite(lon)) {
    let best = null;
    let bestDist = Infinity;
    for (const s of stations) {
      if (typeof s.lat !== 'number' || typeof s.lon !== 'number') continue;
      const d = haversineKm(lat, lon, s.lat, s.lon);
      if (d < bestDist) {
        bestDist = d;
        best = s;
      }
    }
    if (best) {
      stations = [best];
      nearestMeta = { requestedLat: lat, requestedLon: lon, distanceKm: Math.round(bestDist * 10) / 10 };
    } else {
      stations = [];
    }
  }
  return {
    ...payload,
    count: stations.length,
    ...(nearestMeta ? { nearest: nearestMeta } : {}),
    stations,
  };
}

export async function onRequest(context) {
  const { request, env } = context;
  const reqId = crypto.randomUUID();
  const url = new URL(request.url);

  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return jsonResp({ error: 'Method not allowed' }, 405, reqId);
  }

  // Reject API keys passed via URL query string to prevent credential leakage in logs.
  if (url.searchParams.has('api_key') || url.searchParams.has('key') || url.searchParams.has('token')) {
    return jsonResp({ error: 'Send API key in Authorization: Bearer or X-API-Key header only.' }, 400, reqId);
  }

  if (!env?.AUTH_DB || !env?.B2B_R2 || !env?.AUTH_PEPPER || String(env.AUTH_PEPPER).length < 16) {
    return jsonResp({ error: 'B2B authentication service is not fully configured.' }, 503, reqId);
  }

  const token = extractToken(request);
  const match = token.match(TOKEN_RE);
  if (!match) {
    return jsonResp({ error: 'Missing or malformed API key.' }, 401, reqId);
  }
  const [, keyId, secret] = match;

  let keyRow;
  try {
    keyRow = await env.AUTH_DB.prepare(
      'SELECT key_id, secret_hash, org_name, tier, status, daily_quota, expires_at FROM api_keys WHERE key_id = ?1'
    )
      .bind(keyId)
      .first();
  } catch (err) {
    return jsonResp({ error: 'Authentication store unavailable.' }, 503, reqId);
  }

  if (!keyRow || keyRow.status !== 'active') {
    return jsonResp({ error: 'Invalid or revoked API key.' }, 401, reqId);
  }
  if (keyRow.expires_at) {
    const expMs = Date.parse(keyRow.expires_at);
    if (Number.isFinite(expMs) && Date.now() >= expMs) {
      return jsonResp({ error: 'API key expired.' }, 401, reqId);
    }
  }

  const computedHash = await sha256Hex(`${env.AUTH_PEPPER}:${secret}`);
  if (!constantTimeEq(computedHash, String(keyRow.secret_hash || ''))) {
    return jsonResp({ error: 'Invalid API key.' }, 401, reqId);
  }

  const quota = Number(keyRow.daily_quota ?? 1000);
  const nowIso = new Date().toISOString();
  const dayUtc = nowIso.slice(0, 10);
  if (!Number.isFinite(quota) || quota <= 0) {
    return jsonResp(
      { error: 'Daily quota exceeded.', quota: 0, dayUtc },
      429,
      reqId,
      { 'Retry-After': '3600', 'X-RateLimit-Limit': '0', 'X-RateLimit-Remaining': '0' }
    );
  }

  let usedRow;
  try {
    usedRow = await env.AUTH_DB.prepare(
      'INSERT INTO usage_daily (key_id, day_utc, requests) VALUES (?1, ?2, 1) ' +
        'ON CONFLICT (key_id, day_utc) DO UPDATE SET requests = requests + 1 ' +
        'WHERE usage_daily.requests < ?3 RETURNING requests'
    )
      .bind(keyId, dayUtc, quota)
      .first();
  } catch (err) {
    return jsonResp({ error: 'Quota metering unavailable.' }, 503, reqId);
  }

  if (!usedRow) {
    const now = new Date();
    const nextUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1);
    const retryAfter = Math.max(60, Math.ceil((nextUtc - now.getTime()) / 1000));
    return jsonResp(
      { error: 'Daily quota exceeded.', quota, dayUtc },
      429,
      reqId,
      {
        'Retry-After': String(retryAfter),
        'X-RateLimit-Limit': String(quota),
        'X-RateLimit-Remaining': '0',
      }
    );
  }

  context.waitUntil(
    env.AUTH_DB.prepare('UPDATE api_keys SET last_used_at = ?1 WHERE key_id = ?2')
      .bind(nowIso, keyId)
      .run()
      .catch(() => {})
  );

  const used = Number(usedRow.requests || 1);
  const rateHeaders = {
    'X-RateLimit-Limit': String(quota),
    'X-RateLimit-Remaining': String(Math.max(0, quota - used)),
  };

  const dataset = (url.searchParams.get('dataset') || 'both').toLowerCase();
  if (!['both', 'gfs', 'ecmwf'].includes(dataset)) {
    return jsonResp({ error: 'Invalid dataset parameter (use both, gfs, or ecmwf).' }, 400, reqId, rateHeaders);
  }
  const icao = (url.searchParams.get('icao') || '').trim().toUpperCase();
  const latRaw = url.searchParams.get('lat');
  const lonRaw = url.searchParams.get('lon');
  const lat = latRaw !== null ? Number(latRaw) : NaN;
  const lon = lonRaw !== null ? Number(lonRaw) : NaN;

  const responseData = {
    requestId: reqId,
    org: keyRow.org_name,
    tier: keyRow.tier,
    fetchedAt: nowIso,
    attribution:
      'NOAA GFS/GEFS (US Government Public Domain, 17 USC 105) · Copyright © 2026 ECMWF. Source: ECMWF Open Data (IFS 0.25°), licensed under CC BY 4.0',
  };

  if (dataset === 'both' || dataset === 'gfs') {
    const obj = await env.B2B_R2.get('b2b/gfs/latest_airports.json');
    if (obj) {
      responseData.gfs = filterStations(await obj.json(), icao, lat, lon);
    } else {
      responseData.gfs = null;
    }
  }
  if (dataset === 'both' || dataset === 'ecmwf') {
    const obj = await env.B2B_R2.get('ecmwf/v1/airports.json');
    if (obj) {
      responseData.ecmwf = filterStations(await obj.json(), icao, lat, lon);
    } else {
      responseData.ecmwf = null;
    }
  }

  if (
    (dataset === 'gfs' && !responseData.gfs) ||
    (dataset === 'ecmwf' && !responseData.ecmwf) ||
    (dataset === 'both' && !responseData.gfs && !responseData.ecmwf)
  ) {
    return jsonResp({ error: 'Private B2B data not yet populated in weatherspectrum-b2b.' }, 503, reqId, rateHeaders);
  }

  return jsonResp(responseData, 200, reqId, rateHeaders);
}
