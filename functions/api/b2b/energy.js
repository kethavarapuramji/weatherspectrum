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
const Z90 = 1.28155; // Gaussian 10th/90th percentile multiplier (mean +/- 1.28155 * sigma)
const IST_OFFSET_MS = 19800 * 1000;

function parseCycleMs(cycleStr) {
  const m = String(cycleStr || '').match(/^(\d{4})(\d{2})(\d{2})_(\d{2})Z$/i);
  if (!m) return null;
  return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4]), 0, 0);
}

function toIstBlockInfo(validMs) {
  const ist = new Date(validMs + IST_OFFSET_MS);
  const ymd = ist.toISOString().slice(0, 10);
  const hh = ist.getUTCHours();
  const mm = ist.getUTCMinutes();
  return {
    validUtc: new Date(validMs).toISOString(),
    validIst: `${ymd} ${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`,
    istBlock: Math.floor((hh * 60 + mm) / 15) + 1,
  };
}

function roundOrNull(v, nd = 2) {
  if (typeof v !== 'number' || !Number.isFinite(v)) return null;
  const f = 10 ** nd;
  return Math.round(v * f) / f;
}

function lerpKey(a, b, key, frac, nd = 2) {
  const va = a?.[key];
  const vb = b?.[key];
  if (typeof va !== 'number' || !Number.isFinite(va)) return null;
  if (typeof vb !== 'number' || !Number.isFinite(vb)) return null;
  return roundOrNull(va + (vb - va) * frac, nd);
}

function interpBracket(points, fhr) {
  if (!points.length) return null;
  if (fhr < points[0].fhr || fhr > points[points.length - 1].fhr) return null;
  for (let i = 0; i < points.length; i++) {
    if (points[i].fhr === fhr) return { a: points[i], b: points[i], frac: 0 };
    if (i + 1 < points.length && points[i].fhr < fhr && fhr < points[i + 1].fhr) {
      const a = points[i];
      const b = points[i + 1];
      return { a, b, frac: (fhr - a.fhr) / (b.fhr - a.fhr) };
    }
  }
  return null;
}

function makeBand(val, spr, nonNeg = false, zeroAtNight = false, nd = 2) {
  if (typeof val !== 'number' || !Number.isFinite(val)) return { p10: null, p50: null, p90: null };
  if (zeroAtNight && val === 0) return { p10: 0, p50: 0, p90: 0 };
  if (typeof spr !== 'number' || !Number.isFinite(spr)) return { p10: null, p50: roundOrNull(val, nd), p90: null };
  const lo = nonNeg ? Math.max(0, val - Z90 * spr) : val - Z90 * spr;
  const hi = nonNeg ? Math.max(0, val + Z90 * spr) : val + Z90 * spr;
  return { p10: roundOrNull(lo, nd), p50: roundOrNull(val, nd), p90: roundOrNull(hi, nd) };
}

function buildGfs15m(payload) {
  const baseMs = parseCycleMs(payload?.cycle);
  if (baseMs === null || !Array.isArray(payload?.stations)) return payload;
  const stations = payload.stations.map((st) => {
    const pts = [];
    if (st.live && typeof st.live === 'object') pts.push({ fhr: 0, p: null, dswrf: null, ...st.live });
    for (const h of st.hourly_24h || []) {
      if (typeof h?.fhr === 'number') pts.push(h);
    }
    pts.sort((x, y) => x.fhr - y.fhr);
    const sprByDate = new Map();
    if (st.day0_spread?.date) sprByDate.set(st.day0_spread.date, st.day0_spread);
    if (st.spread_by_date && typeof st.spread_by_date === 'object') {
      for (const [dk, entry] of Object.entries(st.spread_by_date)) {
        if (entry) sprByDate.set(dk, entry);
      }
    }
    for (const d of st.daily_16d || []) {
      if (d?.date) sprByDate.set(d.date, d);
    }
    const blocks = [];
    for (let q = 0; q < 96; q++) {
      const fhr = q * 0.25;
      const br = interpBracket(pts, fhr);
      const validMs = baseMs + fhr * 3600 * 1000;
      const stamp = toIstBlockInfo(validMs);
      const spr = sprByDate.get(stamp.validUtc.slice(0, 10)) || null;
      const t = br ? lerpKey(br.a, br.b, 't', br.frac, 1) : null;
      const w = br ? lerpKey(br.a, br.b, 'w', br.frac, 1) : null;
      const dswrf = br ? lerpKey(br.a, br.b, 'dswrf', br.frac, 1) : null;
      blocks.push({
        ...stamp,
        fhr,
        t,
        rh: br ? lerpKey(br.a, br.b, 'rh', br.frac, 0) : null,
        w,
        w80: br ? lerpKey(br.a, br.b, 'w80', br.frac, 1) : null,
        w100: br ? lerpKey(br.a, br.b, 'w100', br.frac, 1) : null,
        gust: br ? lerpKey(br.a, br.b, 'gust', br.frac, 1) : null,
        prmsl: br ? lerpKey(br.a, br.b, 'prmsl', br.frac, 1) : null,
        vis_km: br ? lerpKey(br.a, br.b, 'vis_km', br.frac, 2) : null,
        p_mm_h: br ? lerpKey(br.a, br.b, 'p', br.frac, 2) : null,
        dswrf,
        t_band: makeBand(t, spr?.t_spr, false, false, 1),
        w_band: makeBand(w, spr?.w_spr, true, false, 1),
        dswrf_band: makeBand(dswrf, spr?.dswrf_spr, true, true, 1),
      });
    }
    return {
      icaoId: st.icaoId,
      lat: st.lat,
      lon: st.lon,
      gridLat: st.gridLat,
      gridLon: st.gridLon,
      blocks_15m: blocks,
    };
  });
  return {
    source: payload.source,
    license: payload.license,
    cycle: payload.cycle,
    updatedAt: payload.updatedAt,
    interval: '15m',
    count: stations.length,
    ...(payload.nearest ? { nearest: payload.nearest } : {}),
    stations,
  };
}

function buildEcmwf15m(payload) {
  const baseMs = parseCycleMs(payload?.cycle);
  if (baseMs === null || !Array.isArray(payload?.stations)) return payload;
  const stations = payload.stations.map((st) => {
    const raw = (st.steps || []).filter((s) => typeof s?.fhr === 'number').sort((x, y) => x.fhr - y.fhr);
    const pts = raw.map((s, idx) => {
      const prev = idx > 0 ? raw[idx - 1] : null;
      const dtH = prev ? s.fhr - prev.fhr : 0;
      const pRate = prev && dtH > 0 && typeof s.p_mm === 'number' ? roundOrNull(s.p_mm / dtH, 2) : null;
      return { ...s, p_mm_h: pRate };
    });
    const blocks = [];
    for (let q = 0; q < 96; q++) {
      const fhr = q * 0.25;
      const br = interpBracket(pts, fhr);
      const validMs = baseMs + fhr * 3600 * 1000;
      const stamp = toIstBlockInfo(validMs);
      blocks.push({
        ...stamp,
        fhr,
        t: br ? lerpKey(br.a, br.b, 't', br.frac, 1) : null,
        rh: br ? lerpKey(br.a, br.b, 'rh', br.frac, 0) : null,
        w: br ? lerpKey(br.a, br.b, 'w', br.frac, 1) : null,
        w100: br ? lerpKey(br.a, br.b, 'w100', br.frac, 1) : null,
        gust: br ? lerpKey(br.a, br.b, 'gust', br.frac, 1) : null,
        prmsl: br ? lerpKey(br.a, br.b, 'prmsl', br.frac, 1) : null,
        p_mm_h: br ? lerpKey(br.a, br.b, 'p_mm_h', br.frac, 2) : null,
        dswrf: br ? lerpKey(br.a, br.b, 'dswrf', br.frac, 1) : null,
      });
    }
    return {
      icaoId: st.icaoId,
      lat: st.lat,
      lon: st.lon,
      gridLat: st.gridLat,
      gridLon: st.gridLon,
      blocks_15m: blocks,
    };
  });
  return {
    source: payload.source,
    license: payload.license,
    attribution: payload.attribution,
    cycle: payload.cycle,
    updatedAt: payload.updatedAt,
    interval: '15m',
    count: stations.length,
    ...(payload.nearest ? { nearest: payload.nearest } : {}),
    stations,
  };
}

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
  if (!['both', 'gfs', 'ecmwf', 'marine', 'all'].includes(dataset)) {
    return jsonResp({ error: 'Invalid dataset parameter (use both, gfs, ecmwf, marine, or all).' }, 400, reqId, rateHeaders);
  }
  const interval = (url.searchParams.get('interval') || 'raw').toLowerCase();
  if (!['raw', '15m'].includes(interval)) {
    return jsonResp({ error: 'Invalid interval parameter (use raw or 15m).' }, 400, reqId, rateHeaders);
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
    interval,
    fetchedAt: nowIso,
    attribution:
      'NOAA GFS/GEFS (US Government Public Domain, 17 USC 105) · Copyright © 2026 ECMWF. Source: ECMWF Open Data (IFS 0.25°), licensed under CC BY 4.0',
    ...(interval === '15m'
      ? {
          cercDsmNote:
            '96 x 15-min IST time blocks (istBlock 1 = 00:00–00:15 IST). Linear temporal interpolation of NWP hourly/3-hourly forecasts (not sub-hourly SCADA/radar observations). P10/P90 bands use Gaussian ±1.28155σ from matching-date GEFS 0.5° gespr 1-sigma daily max spread (null when matching date spread is absent; 0 floor on wind/solar; solar band = 0 when dswrf = 0).',
        }
      : {}),
  };

  if (dataset === 'both' || dataset === 'all' || dataset === 'gfs') {
    const obj = await env.B2B_R2.get('b2b/gfs/latest_airports.json');
    if (obj) {
      const filtered = filterStations(await obj.json(), icao, lat, lon);
      responseData.gfs = interval === '15m' ? buildGfs15m(filtered) : filtered;
    } else {
      responseData.gfs = null;
    }
  }
  if (dataset === 'both' || dataset === 'all' || dataset === 'ecmwf') {
    const obj = await env.B2B_R2.get('ecmwf/v1/airports.json');
    if (obj) {
      const filtered = filterStations(await obj.json(), icao, lat, lon);
      responseData.ecmwf = interval === '15m' ? buildEcmwf15m(filtered) : filtered;
    } else {
      responseData.ecmwf = null;
    }
  }
  if (dataset === 'marine' || dataset === 'all') {
    const obj = await env.B2B_R2.get('marine/v1/ports.json');
    responseData.marine = obj ? await obj.json() : null;
  }

  if (
    (dataset === 'gfs' && !responseData.gfs) ||
    (dataset === 'ecmwf' && !responseData.ecmwf) ||
    (dataset === 'marine' && !responseData.marine) ||
    (dataset === 'both' && !responseData.gfs && !responseData.ecmwf) ||
    (dataset === 'all' && !responseData.gfs && !responseData.ecmwf && !responseData.marine)
  ) {
    return jsonResp({ error: 'Private B2B data not yet populated in weatherspectrum-b2b.' }, 503, reqId, rateHeaders);
  }

  return jsonResp(responseData, 200, reqId, rateHeaders);
}
