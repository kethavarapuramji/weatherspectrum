/**
 * /api/aqi — Real-Time Commercial-Safe India Air Quality Telemetry
 * Primary Source: NASA GMAO GEOS-CF v2 AWS S3 Zarr (0.25° x 0.25° hourly global grid)
 * Secondary Fallback: NASA NCCS OPeNDAP GEOS-CF v2
 * License: US Government Public Domain (17 USC §105) — 100% Free, Zero API Key, Commercial-Safe
 */

const GEOS_CF_S3_ZARR =
  'https://smce-geos-cf-public.s3.amazonaws.com/geos-cf-v2-fcst-latest.zarr';
const GEOS_CF_DIR =
  'https://opendap.nccs.nasa.gov/dods/gmao/geos-cf/v2/fcst/aqc_tavg_1hr_glo_L1440x721_slv';

const JSON_HEADERS = {
  'Content-Type': 'application/json',
  'Access-Control-Allow-Origin': '*',
  'X-Robots-Tag': 'noindex, nofollow',
};

// Standard dry-air molar density at 298.15 K, 1 atm (P / (R * T)) = 40.874 mol/m³
const AIR_MOLAR_DENSITY = 40.874;
const MW = { co: 28.01, no2: 46.01, o3: 48.0, so2: 64.04 };

// Official CPCB Indian NAQI breakpoints: [C_low, C_high, I_low, I_high]
const NAQI_BREAKPOINTS = {
  pm25: [
    [0, 30, 0, 50],
    [30, 60, 51, 100],
    [60, 90, 101, 200],
    [90, 120, 201, 300],
    [120, 250, 301, 400],
    [250, 500, 401, 500],
  ],
  pm10: [
    [0, 50, 0, 50],
    [50, 100, 51, 100],
    [100, 250, 101, 200],
    [250, 350, 201, 300],
    [350, 430, 301, 400],
    [430, 600, 401, 500],
  ],
  no2: [
    [0, 40, 0, 50],
    [40, 80, 51, 100],
    [80, 180, 101, 200],
    [180, 280, 201, 300],
    [280, 400, 301, 400],
    [400, 600, 401, 500],
  ],
  o3: [
    [0, 50, 0, 50],
    [50, 100, 51, 100],
    [100, 168, 101, 200],
    [168, 208, 201, 300],
    [208, 748, 301, 400],
    [748, 1000, 401, 500],
  ],
  so2: [
    [0, 40, 0, 50],
    [40, 80, 51, 100],
    [80, 380, 101, 200],
    [380, 800, 201, 300],
    [800, 1600, 301, 400],
    [1600, 2000, 401, 500],
  ],
  coMg: [
    [0, 1.0, 0, 50],
    [1.0, 2.0, 51, 100],
    [2.0, 10.0, 101, 200],
    [10.0, 17.0, 201, 300],
    [17.0, 34.0, 301, 400],
    [34.0, 50.0, 401, 500],
  ],
};

let cachedS3Meta = null; // { startMs, timeLen, runCycle, expiresAt }
let cachedOpendapRun = null; // { dataset, baseUrl, startMs, expiresAt }

function calcSubIndex(conc, table) {
  if (!Number.isFinite(conc) || conc < 0) return null;
  for (const [cLo, cHi, iLo, iHi] of table) {
    if (conc <= cHi) {
      return Math.round(((iHi - iLo) / (cHi - cLo)) * (conc - cLo) + iLo);
    }
  }
  return 500;
}

function decompressLz4Prefix(src, outLen, stopAt) {
  const limit = Math.min(outLen - 1, stopAt);
  const out = new Uint8Array(limit + 1);
  let i = 0;
  let o = 0;
  while (i < src.length && o <= limit) {
    const token = src[i++];
    let litLen = token >>> 4;
    if (litLen === 15) {
      let b;
      do {
        b = src[i++];
        litLen += b;
      } while (b === 255);
    }
    for (let k = 0; k < litLen; k++) {
      out[o++] = src[i++];
      if (o > limit) return out;
    }
    if (i >= src.length) break;
    const offset = src[i] | (src[i + 1] << 8);
    i += 2;
    let matchLen = (token & 0x0f) + 4;
    if ((token & 0x0f) === 15) {
      let b;
      do {
        b = src[i++];
        matchLen += b;
      } while (b === 255);
    }
    for (let k = 0; k < matchLen; k++) {
      out[o] = out[o - offset];
      o++;
      if (o > limit) return out;
    }
  }
  return out;
}

function readStreamByte(bytes, pos, csize, streamSize, offsetInStream) {
  if (csize === 0) return 0;
  if (csize === streamSize) return bytes[pos + offsetInStream];
  if (csize > 0) {
    const dec = decompressLz4Prefix(bytes.subarray(pos, pos + csize), streamSize, offsetInStream);
    return dec[offsetInStream];
  }
  throw new Error(`Unsupported Blosc stream size: ${csize}`);
}

function decodeBloscFloat32At(buf, elemIdx) {
  const dv = new DataView(buf);
  const flags = dv.getUint8(2);
  const typesize = dv.getUint8(3);
  const nbytes = dv.getUint32(4, true);
  const blocksize = dv.getUint32(8, true);
  const cbytes = dv.getUint32(12, true);
  const byteOff = elemIdx * typesize;

  if (typesize !== 4 || byteOff < 0 || byteOff + 4 > nbytes) {
    return null;
  }
  if (flags & 0x02) {
    return dv.getFloat32(16 + byteOff, true);
  }
  if (flags & 0x04) {
    throw new Error('Unsupported Blosc bitshuffle codec');
  }

  const nblocks = Math.ceil(nbytes / blocksize);
  const b = Math.floor(byteOff / blocksize);
  const inBlockElemIdx = (byteOff % blocksize) / 4;
  const bstart = dv.getInt32(16 + b * 4, true);
  const curBlockSize = b === nblocks - 1 ? nbytes - b * blocksize : blocksize;

  if (bstart < 0) {
    return 0;
  }

  let blockEnd = cbytes;
  for (let k = b + 1; k < nblocks; k++) {
    const nextStart = dv.getInt32(16 + k * 4, true);
    if (nextStart > 0) {
      blockEnd = nextStart;
      break;
    }
  }

  const bytes = new Uint8Array(buf);
  const firstCsize = dv.getInt32(bstart, true);
  const isSingleStream = bstart + 4 + Math.max(0, firstCsize) === blockEnd;
  const isShuffled = Boolean(flags & 0x01);

  if (!isSingleStream && isShuffled) {
    // 4 separate byte-plane streams: read only index inBlockElemIdx from each stream
    const streamSize = curBlockSize / 4;
    const elemBytes = new Uint8Array(4);
    let pos = bstart;
    for (let s = 0; s < 4; s++) {
      const csize = dv.getInt32(pos, true);
      pos += 4;
      elemBytes[s] = readStreamByte(bytes, pos, csize, streamSize, inBlockElemIdx);
      pos += Math.max(0, csize);
    }
    return new DataView(elemBytes.buffer).getFloat32(0, true);
  }

  // Single-stream block (shuffled or unshuffled)
  const csize = firstCsize;
  const pos = bstart + 4;
  const count = curBlockSize / 4;
  const stopAt = isShuffled ? 3 * count + inBlockElemIdx : inBlockElemIdx * 4 + 3;
  let blockBytes;
  if (csize === 0) {
    return 0;
  } else if (csize === curBlockSize) {
    blockBytes = bytes.subarray(pos, pos + csize);
  } else if (csize > 0) {
    blockBytes = decompressLz4Prefix(bytes.subarray(pos, pos + csize), curBlockSize, stopAt);
  } else {
    throw new Error(`Unsupported Blosc stream size: ${csize}`);
  }

  if (isShuffled) {
    const elemBytes = new Uint8Array([
      blockBytes[inBlockElemIdx],
      blockBytes[count + inBlockElemIdx],
      blockBytes[2 * count + inBlockElemIdx],
      blockBytes[3 * count + inBlockElemIdx],
    ]);
    return new DataView(elemBytes.buffer).getFloat32(0, true);
  }
  return new DataView(blockBytes.buffer, blockBytes.byteOffset + inBlockElemIdx * 4, 4).getFloat32(0, true);
}

function sanitizeValue(v) {
  if (v === null || !Number.isFinite(v) || v >= 1e14 || v < 0) return null;
  return v;
}

async function getS3ZarrMeta() {
  if (cachedS3Meta && cachedS3Meta.expiresAt > Date.now()) {
    return cachedS3Meta;
  }
  const res = await fetch(`${GEOS_CF_S3_ZARR}/.zmetadata`, {
    cf: { cacheTtl: 1800, cacheEverything: true },
    signal: AbortSignal.timeout(5000),
  });
  if (!res.ok) throw new Error(`S3 metadata returned ${res.status}`);
  const zmeta = await res.json();
  const timeAttrs = zmeta?.metadata?.['time/.zattrs'] || {};
  const timeArray = zmeta?.metadata?.['time/.zarray'] || {};
  const m = String(timeAttrs.units || '').match(/hours\s+since\s+(\d{4}-\d{2}-\d{2})[T\s](\d{2}:\d{2}:\d{2})/i);
  if (!m) throw new Error('Missing time units in GEOS-CF Zarr metadata');

  const startMs = Date.parse(`${m[1]}T${m[2]}Z`);
  const timeLen = Number(timeArray.shape?.[0] || 120);
  const hh = m[2].slice(0, 2);
  const runCycle = `${m[1].replace(/-/g, '')}_${hh}z`;

  cachedS3Meta = {
    startMs,
    timeLen,
    runCycle,
    expiresAt: Date.now() + 30 * 60 * 1000,
  };
  return cachedS3Meta;
}

async function fetchFromS3Zarr(latIdx, lonIdx) {
  const meta = await getS3ZarrMeta();
  const tIdx = Math.max(0, Math.min(meta.timeLen - 1, Math.round((Date.now() - meta.startMs) / 3600000)));
  const chunkLat = Math.floor(latIdx / 50);
  const chunkLon = Math.floor(lonIdx / 50);
  const localLat = latIdx % 50;
  const localLon = lonIdx % 50;
  const elemIdx = tIdx * 2500 + localLat * 50 + localLon;
  const chunkKey = `0.0.${chunkLat}.${chunkLon}`;
  const vars = ['pm25_rh35', 'pm10_rh35', 'no2', 'o3', 'so2', 'co'];

  const settled = await Promise.allSettled(
    vars.map(async (v) => {
      const r = await fetch(`${GEOS_CF_S3_ZARR}/${v}/${chunkKey}`, {
        cf: { cacheTtl: 1800, cacheEverything: true },
        signal: AbortSignal.timeout(10000),
      });
      if (!r.ok) throw new Error(`S3 chunk ${v}/${chunkKey} returned ${r.status}`);
      return r.arrayBuffer();
    })
  );

  const val = (idx) => {
    const item = settled[idx];
    if (item.status !== 'fulfilled') return null;
    return sanitizeValue(decodeBloscFloat32At(item.value, elemIdx));
  };

  const pm25Raw = val(0);
  const pm10Raw = val(1);
  if (pm25Raw === null && pm10Raw === null) {
    throw new Error('S3 GEOS-CF particulate matter chunks unavailable');
  }

  return {
    pm25Raw,
    pm10Raw,
    no2Mol: val(2),
    o3Mol: val(3),
    so2Mol: val(4),
    coMol: val(5),
    runCycle: meta.runCycle,
  };
}

function buildOpendapRunCandidate(daysAgo) {
  const dt = new Date(Date.now() - daysAgo * 86400000);
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  const dataset = `aqc_tavg_1hr_glo_L1440x721_slv.${y}${m}${d}_09z`;
  return {
    dataset,
    baseUrl: `${GEOS_CF_DIR}/${dataset}`,
    startMs: Date.UTC(y, dt.getUTCMonth(), dt.getUTCDate(), 9, 30, 0),
  };
}

async function fetchAsciiForRun(run, latIdx, lonIdx) {
  const timeIdx = Math.max(0, Math.min(119, Math.round((Date.now() - run.startMs) / 3600000)));
  const sel = `[${timeIdx}:${timeIdx}][0:0][${latIdx}:${latIdx}][${lonIdx}:${lonIdx}]`;
  const queryUrl = `${run.baseUrl}.ascii?pm25_rh35${sel},pm10_rh35${sel},no2${sel},o3${sel},so2${sel},co${sel}`;

  const res = await fetch(queryUrl, {
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; WeatherSpectrum/2.0)' },
    signal: AbortSignal.timeout(4000),
  });
  if (!res.ok) return null;
  const ascii = await res.text();
  if (!ascii.includes('pm25_rh35,')) return null;
  return ascii;
}

function parseScalar(ascii, varName) {
  const re = new RegExp(
    `${varName},\\s*\\[1\\]\\[1\\]\\[1\\]\\[1\\]\\r?\\n\\[0\\]\\[0\\]\\[0\\],\\s*([^\\s]+)`
  );
  const m = ascii.match(re);
  if (!m) return null;
  return sanitizeValue(Number(m[1]));
}

async function fetchFromOpendap(latIdx, lonIdx) {
  let activeRun = cachedOpendapRun && cachedOpendapRun.expiresAt > Date.now() ? cachedOpendapRun : null;
  let ascii = activeRun ? await fetchAsciiForRun(activeRun, latIdx, lonIdx) : null;

  if (!ascii) {
    const cands = [buildOpendapRunCandidate(0), buildOpendapRunCandidate(1)];
    const results = await Promise.allSettled(cands.map((c) => fetchAsciiForRun(c, latIdx, lonIdx)));
    for (let i = 0; i < cands.length; i++) {
      if (results[i].status === 'fulfilled' && results[i].value) {
        activeRun = { ...cands[i], expiresAt: Date.now() + 3 * 3600 * 1000 };
        ascii = results[i].value;
        break;
      }
    }
    if (activeRun && ascii) {
      cachedOpendapRun = activeRun;
    }
  }

  if (!ascii || !activeRun) {
    throw new Error('No active GEOS-CF v2 OPeNDAP run available');
  }

  return {
    pm25Raw: parseScalar(ascii, 'pm25_rh35'),
    pm10Raw: parseScalar(ascii, 'pm10_rh35'),
    no2Mol: parseScalar(ascii, 'no2'),
    o3Mol: parseScalar(ascii, 'o3'),
    so2Mol: parseScalar(ascii, 'so2'),
    coMol: parseScalar(ascii, 'co'),
    runCycle: activeRun.dataset.split('.').pop(),
  };
}

export async function onRequest(context) {
  const url = new URL(context.request.url);
  const lat = parseFloat(url.searchParams.get('lat') || '');
  const lon = parseFloat(url.searchParams.get('lon') || '');

  if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
    return new Response(JSON.stringify({ error: 'Invalid lat/lon parameters' }), {
      status: 400,
      headers: JSON_HEADERS,
    });
  }

  try {
    const latIdx = Math.max(0, Math.min(720, Math.round((lat + 90) / 0.25)));
    const lonIdx = Math.max(0, Math.min(1439, Math.round((lon + 180) / 0.25)));

    let reading;
    try {
      reading = await fetchFromS3Zarr(latIdx, lonIdx);
    } catch (s3Err) {
      console.warn('S3 GEOS-CF Zarr fallback to OPeNDAP:', s3Err?.message || s3Err);
      reading = await fetchFromOpendap(latIdx, lonIdx);
    }

    const { pm25Raw, pm10Raw, no2Mol, o3Mol, so2Mol, coMol, runCycle } = reading;

    if (pm25Raw === null && pm10Raw === null) {
      throw new Error('Missing particulate matter readings at coordinate');
    }

    const pm25 = pm25Raw !== null ? Math.round(pm25Raw) : null;
    const pm10 = pm10Raw !== null ? Math.round(pm10Raw) : null;
    const no2 = no2Mol !== null ? Math.round(no2Mol * AIR_MOLAR_DENSITY * MW.no2 * 1e6) : null;
    const o3 = o3Mol !== null ? Math.round(o3Mol * AIR_MOLAR_DENSITY * MW.o3 * 1e6) : null;
    const so2 = so2Mol !== null ? Math.round(so2Mol * AIR_MOLAR_DENSITY * MW.so2 * 1e6) : null;
    const coMg = coMol !== null ? coMol * AIR_MOLAR_DENSITY * MW.co * 1e3 : null;
    const co = coMg !== null ? Math.round(coMg * 1000) : null; // µg/m³ for UI unit consistency

    const subIndices = [
      pm25Raw !== null ? calcSubIndex(pm25Raw, NAQI_BREAKPOINTS.pm25) : null,
      pm10Raw !== null ? calcSubIndex(pm10Raw, NAQI_BREAKPOINTS.pm10) : null,
      no2 !== null ? calcSubIndex(no2, NAQI_BREAKPOINTS.no2) : null,
      o3 !== null ? calcSubIndex(o3, NAQI_BREAKPOINTS.o3) : null,
      so2 !== null ? calcSubIndex(so2, NAQI_BREAKPOINTS.so2) : null,
      coMg !== null ? calcSubIndex(coMg, NAQI_BREAKPOINTS.coMg) : null,
    ].filter((v) => v !== null);

    if (subIndices.length === 0) {
      throw new Error('Unable to compute NAQI sub-indices');
    }

    const aqi = Math.max(...subIndices);

    return new Response(
      JSON.stringify({
        aqi,
        pm25: pm25 ?? 0,
        pm10: pm10 ?? 0,
        no2,
        o3,
        so2,
        co,
        standard: 'Indian CPCB NAQI',
        source: 'NASA GMAO GEOS-CF v2',
        license: 'US Government Public Domain (17 USC 105)',
        runCycle,
        gridLat: Number((-90 + latIdx * 0.25).toFixed(2)),
        gridLon: Number((-180 + lonIdx * 0.25).toFixed(2)),
        fetchedAt: new Date().toISOString(),
      }),
      {
        headers: {
          ...JSON_HEADERS,
          'Cache-Control': 'public, max-age=1800, s-maxage=1800',
        },
      }
    );
  } catch (err) {
    console.warn('AQI upstream failed:', err?.message || err);
    return new Response(
      JSON.stringify({
        error: 'Live AQI upstream temporarily unavailable',
        unavailable: true,
      }),
      {
        status: 503,
        headers: {
          ...JSON_HEADERS,
          'Cache-Control': 'no-store, max-age=0',
        },
      }
    );
  }
}
