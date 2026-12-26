const MET_USER_AGENT = 'WeatherSpectrum/2.0 (https://weatherspectrum.in; contact@weatherspectrum.in)';
const JSON_NOINDEX = {
  'Content-Type': 'application/json',
  'Access-Control-Allow-Origin': '*',
  'X-Robots-Tag': 'noindex, nofollow'
};

function symbolToWmo(symbolCode = '') {
  const s = symbolCode.toLowerCase();
  if (s.includes('thunder')) return 95;
  if (s.includes('heavyrain') || s.includes('heavysleet')) return 65;
  if (s.includes('rainshowers') || s.includes('sleetshowers')) return 80;
  if (s.includes('lightrain')) return 51;
  if (s.includes('rain')) return 61;
  if (s.includes('snow')) return 71;
  if (s.includes('fog')) return 45;
  if (s.includes('cloudy') && !s.includes('partly')) return 3;
  if (s.includes('partlycloudy')) return 2;
  if (s.includes('fair')) return 1;
  if (s.includes('clearsky')) return 0;
  return 2;
}

function calcDewPoint(tempC, rh) {
  const safeRh = Math.max(5, Math.min(100, rh));
  const a = 17.625;
  const b = 243.04;
  const alpha = Math.log(safeRh / 100) + (a * tempC) / (b + tempC);
  return Number(((b * alpha) / (a - alpha)).toFixed(1));
}

function isDayIST(isoTime) {
  const hourStr = new Date(isoTime).toLocaleTimeString('en-GB', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    hour12: false
  });
  const h = Number(hourStr);
  return h >= 6 && h < 18 ? 1 : 0;
}

async function fetchMetNorway(lat, lon) {
  const url = `https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${lat.toFixed(4)}&lon=${lon.toFixed(4)}`;
  const res = await fetch(url, {
    headers: {
      'User-Agent': MET_USER_AGENT,
      Accept: 'application/json'
    },
    signal: AbortSignal.timeout(6000),
    cf: { cacheTtl: 10800, cacheEverything: true }
  });
  if (!res.ok) {
    throw new Error(`MET Norway returned ${res.status}`);
  }
  return res.json();
}

function parseEntry(entry) {
  const instant = entry?.data?.instant?.details || {};
  const next1 = entry?.data?.next_1_hours || entry?.data?.next_6_hours || {};
  const temp = typeof instant.air_temperature === 'number' ? Number(instant.air_temperature.toFixed(1)) : null;
  const humidity = typeof instant.relative_humidity === 'number' ? Math.round(instant.relative_humidity) : null;
  const windKmh = typeof instant.wind_speed === 'number' ? Number((instant.wind_speed * 3.6).toFixed(1)) : null;
  const windDir = typeof instant.wind_from_direction === 'number' ? Math.round(instant.wind_from_direction) : null;
  const pressure = typeof instant.air_pressure_at_sea_level === 'number' ? Number(instant.air_pressure_at_sea_level.toFixed(1)) : null;
  const clouds = typeof instant.cloud_area_fraction === 'number' ? Math.round(instant.cloud_area_fraction) : null;
  const precip = typeof next1?.details?.precipitation_amount === 'number' ? Number(next1.details.precipitation_amount.toFixed(1)) : 0;
  const symbol = next1?.summary?.symbol_code || '';
  const weatherCode = symbol ? symbolToWmo(symbol) : null;
  const dewPoint = temp !== null && humidity !== null ? calcDewPoint(temp, humidity) : null;
  const apparent = temp !== null && humidity !== null ? Number((temp + (humidity > 70 ? 2 : 0)).toFixed(1)) : null;

  return {
    time: entry?.time || new Date().toISOString(),
    temp,
    humidity,
    dewPoint,
    apparent,
    windSpeed: windKmh,
    windDir,
    pressure,
    clouds,
    precip,
    weatherCode,
    isDay: isDayIST(entry?.time || Date.now())
  };
}

function buildDailyFromTimeseries(series) {
  const byDate = new Map();
  for (const raw of series) {
    const p = parseEntry(raw);
    const dateKey = new Date(p.time).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
    if (!byDate.has(dateKey)) {
      byDate.set(dateKey, {
        date: dateKey,
        temps: [],
        precips: [],
        winds: [],
        humidities: [],
        codes: []
      });
    }
    const bucket = byDate.get(dateKey);
    if (p.temp !== null) bucket.temps.push(p.temp);
    bucket.precips.push(p.precip);
    if (p.windSpeed !== null) bucket.winds.push(p.windSpeed);
    if (p.humidity !== null) bucket.humidities.push(p.humidity);
    if (p.weatherCode !== null) bucket.codes.push(p.weatherCode);
  }

  return Array.from(byDate.values())
    .filter((b) => b.temps.length > 0)
    .slice(0, 10)
    .map((b) => ({
      date: b.date,
      t_max: Math.round(Math.max(...b.temps)),
      t_min: Math.round(Math.min(...b.temps)),
      p_sum: Number(b.precips.reduce((acc, v) => acc + v, 0).toFixed(1)),
      w_max: b.winds.length > 0 ? Math.round(Math.max(...b.winds)) : null,
      rh_avg: b.humidities.length > 0 ? Math.round(b.humidities.reduce((acc, v) => acc + v, 0) / b.humidities.length) : null,
      weather_code: b.codes.length > 0 ? Math.max(...b.codes) : null
    }));
}

export async function onRequest(context) {
  const { request } = context;
  const url = new URL(request.url);
  const latStr = url.searchParams.get('lat');
  const lonStr = url.searchParams.get('lon');

  if (!latStr || !lonStr) {
    return new Response(JSON.stringify({ error: 'Missing lat or lon parameter' }), {
      status: 400,
      headers: JSON_NOINDEX
    });
  }

  // Batch mode: multiple lat/lon pairs
  if (latStr.includes(',') || lonStr.includes(',')) {
    const lats = latStr.split(',').map((s) => parseFloat(s.trim()));
    const lons = lonStr.split(',').map((s) => parseFloat(s.trim()));
    if (lats.some(isNaN) || lons.some(isNaN) || lats.length !== lons.length || lats.length > 25) {
      return new Response(JSON.stringify({ error: 'Invalid batch coordinate lists (max 25)' }), {
        status: 400,
        headers: JSON_NOINDEX
      });
    }

    const nodes = await Promise.all(
      lats.map(async (lat, i) => {
        const lon = lons[i];
        if (lat < -90 || lat > 90 || lon < -180 || lon > 180) {
          return { lat, lon, error: 'Out of bounds' };
        }
        try {
          const metData = await fetchMetNorway(lat, lon);
          const first = metData?.properties?.timeseries?.[0];
          if (first) {
            const p = parseEntry(first);
            if (p.temp !== null) {
              return {
                lat,
                lon,
                temp: p.temp,
                humidity: p.humidity,
                precip: p.precip,
                weatherCode: p.weatherCode,
                clouds: p.clouds,
                windSpeed: p.windSpeed,
                windDir: p.windDir,
                pressure: p.pressure
              };
            }
          }
        } catch (e) {
          console.warn('MET Norway batch failed for node', i, e.message);
        }
        return {
          lat,
          lon,
          unavailable: true
        };
      })
    );

    return new Response(JSON.stringify({
      source: 'MET Norway Locationforecast 2.0 (CC-BY-4.0)',
      data_type: 'nwp_point_forecast',
      license: 'CC-BY-4.0',
      attribution: 'Adapted from MET Norway Locationforecast 2.0 (CC BY 4.0)',
      nodes,
      updatedAt: new Date().toISOString()
    }), {
      headers: {
        ...JSON_NOINDEX,
        'Cache-Control': 'public, max-age=900, s-maxage=10800'
      }
    });
  }

  // Single coordinate mode
  const lat = parseFloat(latStr);
  const lon = parseFloat(lonStr);

  if (isNaN(lat) || isNaN(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
    return new Response(JSON.stringify({ error: 'Invalid coordinate parameters' }), {
      status: 400,
      headers: JSON_NOINDEX
    });
  }

  try {
    const metData = await fetchMetNorway(lat, lon);
    const series = metData?.properties?.timeseries || [];
    if (series.length > 0) {
      const curr = parseEntry(series[0]);
      const hourlySlice = series.slice(0, 24).map(parseEntry);
      const daily = buildDailyFromTimeseries(series);

      return new Response(JSON.stringify({
        source: 'MET Norway Locationforecast 2.0 (CC-BY-4.0)',
        current: {
          temperature_2m: curr.temp,
          relative_humidity_2m: curr.humidity,
          dew_point_2m: curr.dewPoint,
          apparent_temperature: curr.apparent,
          precipitation: curr.precip,
          weather_code: curr.weatherCode,
          cloud_cover: curr.clouds,
          wind_speed_10m: curr.windSpeed,
          wind_direction_10m: curr.windDir,
          pressure_msl: curr.pressure,
          is_day: curr.isDay
        },
        hourly: {
          time: hourlySlice.map((h) => h.time),
          temperature_2m: hourlySlice.map((h) => h.temp),
          relative_humidity_2m: hourlySlice.map((h) => h.humidity),
          precipitation: hourlySlice.map((h) => h.precip),
          wind_speed_10m: hourlySlice.map((h) => h.windSpeed),
          wind_direction_10m: hourlySlice.map((h) => h.windDir),
          pressure_msl: hourlySlice.map((h) => h.pressure),
          cloud_cover: hourlySlice.map((h) => h.clouds),
          weather_code: hourlySlice.map((h) => h.weatherCode)
        },
        daily,
        meta: {
          system: 'MET Norway Locationforecast 2.0',
          data_type: 'nwp_point_forecast',
          license: 'CC-BY-4.0',
          attribution: 'Adapted from MET Norway Locationforecast 2.0 (CC BY 4.0)',
          updated_at: metData?.properties?.meta?.updated_at || new Date().toISOString()
        }
      }), {
        headers: {
          ...JSON_NOINDEX,
          'Cache-Control': 'public, max-age=900, s-maxage=10800'
        }
      });
    }
  } catch (e) {
    console.warn('MET Norway fetch failed:', e.message);
  }

  // Return 503 instead of synthetic Chennai-like fallback weather
  return new Response(JSON.stringify({
    error: 'Upstream forecast sources temporarily unavailable',
    unavailable: true
  }), {
    status: 503,
    headers: {
      ...JSON_NOINDEX,
      'Cache-Control': 'no-store, max-age=0'
    }
  });
}
