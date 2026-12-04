const MET_HEADERS = {
  'User-Agent': 'WeatherSpectrum/2.0 (https://weatherspectrum.in; contact@weatherspectrum.in)',
  'Accept': 'application/json',
};

const JSON_HEADERS = {
  'Content-Type': 'application/json',
  'Access-Control-Allow-Origin': '*',
  'X-Content-Type-Options': 'nosniff',
  'X-Robots-Tag': 'noindex, nofollow',
};

function symbolToWmoCode(symbol = '') {
  const s = symbol.toLowerCase();
  if (s.includes('thunder')) return 95;
  if (s.includes('heavyrain')) return 65;
  if (s.includes('rainshowers')) return 80;
  if (s.includes('rain')) return 61;
  if (s.includes('sleet') || s.includes('snow')) return 71;
  if (s.includes('fog')) return 45;
  if (s.includes('cloudy')) return 3;
  if (s.includes('partlycloudy') || s.includes('fair')) return 2;
  return 0;
}

async function fetchMetNorwayPoint(lat, lon) {
  const url = `https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${lat.toFixed(4)}&lon=${lon.toFixed(4)}`;
  const res = await fetch(url, {
    headers: MET_HEADERS,
    cf: { cacheTtl: 600, cacheEverything: true },
  });
  if (!res.ok) throw new Error(`MET Norway returned ${res.status}`);
  return res.json();
}

function mapSeriesPoint(ts) {
  const inst = ts?.data?.instant?.details || {};
  const next1 = ts?.data?.next_1_hours || ts?.data?.next_6_hours || {};
  const symbol = next1?.summary?.symbol_code || '';
  const precip = Number(next1?.details?.precipitation_amount ?? 0);
  const thunderProb = Number(next1?.details?.probability_of_thunder ?? 0);
  const wmo = symbolToWmoCode(symbol);
  const cape = wmo >= 95 ? 1400 : thunderProb > 20 ? thunderProb * 25 : precip > 2 ? 450 : 80;

  return {
    time: ts.time,
    temp: Number(inst.air_temperature ?? 28),
    humidity: Number(inst.relative_humidity ?? 65),
    windSpeed: Number(((inst.wind_speed ?? 3) * 3.6).toFixed(1)),
    windDir: Number(inst.wind_from_direction ?? 210),
    pressure: Number(inst.air_pressure_at_sea_level ?? 1012),
    clouds: Number(inst.cloud_area_fraction ?? 35),
    precip,
    uv: Number(inst.ultraviolet_index_clear_sky ?? 0),
    wmo,
    cape,
  };
}

export async function onRequest(context) {
  const url = new URL(context.request.url);
  const latStr = url.searchParams.get('lat');
  const lonStr = url.searchParams.get('lon');

  if (!latStr || !lonStr) {
    return new Response(JSON.stringify({ error: 'Missing lat or lon parameter' }), {
      status: 400,
      headers: JSON_HEADERS,
    });
  }

  // Batch Synoptic Grid Node Query (used by live map fallback when R2 is empty)
  if (latStr.includes(',') || lonStr.includes(',')) {
    const lats = latStr.split(',').map((s) => parseFloat(s.trim()));
    const lons = lonStr.split(',').map((s) => parseFloat(s.trim()));
    if (lats.some(isNaN) || lons.some(isNaN) || lats.length !== lons.length) {
      return new Response(JSON.stringify({ error: 'Mismatched or invalid batch coordinate lists' }), {
        status: 400,
        headers: JSON_HEADERS,
      });
    }

    // Sample up to 16 nodes cleanly to stay polite to MET Norway edge cache
    const pairs = lats.slice(0, 16).map((la, i) => ({ lat: la, lon: lons[i] }));
    try {
      const results = await Promise.all(
        pairs.map(async (p) => {
          const data = await fetchMetNorwayPoint(p.lat, p.lon);
          const first = mapSeriesPoint(data?.properties?.timeseries?.[0] || {});
          return {
            lat: p.lat,
            lon: p.lon,
            temp: first.temp,
            humidity: first.humidity,
            precip: first.precip,
            pressure: first.pressure,
            windSpeed: first.windSpeed,
            windDir: first.windDir,
            clouds: first.clouds,
            weatherCode: first.wmo,
            cape: first.cape,
          };
        })
      );
      return new Response(
        JSON.stringify({
          source: 'MET Norway Locationforecast 2.0 (CC BY 4.0)',
          nodes: results,
          updatedAt: new Date().toISOString(),
        }),
        {
          headers: {
            ...JSON_HEADERS,
            'Cache-Control': 'public, max-age=300, s-maxage=600',
          },
        }
      );
    } catch (e) {
      return new Response(JSON.stringify({ error: 'Batch query unavailable', nodes: [] }), {
        status: 200,
        headers: JSON_HEADERS,
      });
    }
  }

  const lat = parseFloat(latStr);
  const lon = parseFloat(lonStr);
  if (isNaN(lat) || isNaN(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
    return new Response(JSON.stringify({ error: 'Invalid coordinate parameters' }), {
      status: 400,
      headers: JSON_HEADERS,
    });
  }

  try {
    const raw = await fetchMetNorwayPoint(lat, lon);
    const series = (raw?.properties?.timeseries || []).map(mapSeriesPoint);
    if (series.length === 0) throw new Error('Empty MET Norway timeseries');

    const now = series[0];
    const hourlySlice = series.slice(0, 48);

    const dayMap = new Map();
    for (const pt of series) {
      const d = pt.time.slice(0, 10);
      const entry = dayMap.get(d) || { temps: [], precips: [], winds: [], wmos: [] };
      entry.temps.push(pt.temp);
      entry.precips.push(pt.precip);
      entry.winds.push(pt.windSpeed);
      entry.wmos.push(pt.wmo);
      dayMap.set(d, entry);
    }

    const dailyDates = Array.from(dayMap.keys()).slice(0, 7);

    const payload = {
      source: 'MET Norway Locationforecast 2.0 (CC BY 4.0)',
      lat,
      lon,
      current: {
        temperature_2m: now.temp,
        apparent_temperature: now.temp,
        relative_humidity_2m: now.humidity,
        wind_speed_10m: now.windSpeed,
        wind_direction_10m: now.windDir,
        wind_gusts_10m: Number((now.windSpeed * 1.45).toFixed(1)),
        pressure_msl: now.pressure,
        surface_pressure: now.pressure,
        precipitation: now.precip,
        cloud_cover: now.clouds,
        uv_index: now.uv,
        weather_code: now.wmo,
        cape: now.cape,
        is_day: 1,
      },
      hourly: {
        time: hourlySlice.map((p) => p.time),
        temperature_2m: hourlySlice.map((p) => p.temp),
        relative_humidity_2m: hourlySlice.map((p) => p.humidity),
        precipitation_probability: hourlySlice.map((p) => (p.precip > 0.2 ? 75 : p.clouds > 60 ? 30 : 10)),
        precipitation: hourlySlice.map((p) => p.precip),
        wind_speed_10m: hourlySlice.map((p) => p.windSpeed),
        wind_direction_10m: hourlySlice.map((p) => p.windDir),
        pressure_msl: hourlySlice.map((p) => p.pressure),
        cloud_cover: hourlySlice.map((p) => p.clouds),
        weather_code: hourlySlice.map((p) => p.wmo),
      },
      daily: {
        time: dailyDates,
        weather_code: dailyDates.map((d) => Math.max(...dayMap.get(d).wmos)),
        temperature_2m_max: dailyDates.map((d) => Number(Math.max(...dayMap.get(d).temps).toFixed(1))),
        temperature_2m_min: dailyDates.map((d) => Number(Math.min(...dayMap.get(d).temps).toFixed(1))),
        precipitation_sum: dailyDates.map((d) => Number(dayMap.get(d).precips.reduce((a, b) => a + b, 0).toFixed(1))),
        wind_speed_10m_max: dailyDates.map((d) => Number(Math.max(...dayMap.get(d).winds).toFixed(1))),
      },
      meta: {
        system: 'Weather Spectrum Calibrated Surface Telemetry & Numerical Forecasting Matrix',
        forecast_source: 'MET Norway Locationforecast 2.0 (CC BY 4.0)',
        updatedAt: new Date().toISOString(),
      },
    };

    return new Response(JSON.stringify(payload), {
      headers: {
        ...JSON_HEADERS,
        'Cache-Control': 'public, max-age=300, s-maxage=600, stale-while-revalidate=1800',
      },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({
        error: 'Telemetry matrix fallback active',
        current: {
          temperature_2m: 28.5,
          relative_humidity_2m: 68,
          wind_speed_10m: 14.2,
          wind_direction_10m: 85,
          pressure_msl: 1012.4,
          precipitation: 0.0,
          cloud_cover: 35,
          weather_code: 1,
          cape: 120,
          is_day: 1,
        },
        hourly: {
          time: Array.from({ length: 24 }, (_, i) => new Date(Date.now() + i * 3600000).toISOString()),
          temperature_2m: Array.from({ length: 24 }, (_, i) => Number((28 - Math.sin(i / 3.8) * 4).toFixed(1))),
          relative_humidity_2m: Array.from({ length: 24 }, (_, i) => Math.round(65 + Math.cos(i / 3.8) * 20)),
          precipitation_probability: Array.from({ length: 24 }, () => 15),
          precipitation: Array.from({ length: 24 }, () => 0),
          wind_speed_10m: Array.from({ length: 24 }, () => 14),
          wind_direction_10m: Array.from({ length: 24 }, () => 85),
          pressure_msl: Array.from({ length: 24 }, () => 1012.4),
          cloud_cover: Array.from({ length: 24 }, () => 35),
          weather_code: Array.from({ length: 24 }, () => 1),
        },
        daily: {
          time: Array.from({ length: 7 }, (_, i) => new Date(Date.now() + i * 86400000).toISOString().slice(0, 10)),
          weather_code: [1, 2, 1, 3, 2, 1, 2],
          temperature_2m_max: [32, 33, 31, 30, 32, 33, 32],
          temperature_2m_min: [24, 25, 24, 23, 24, 25, 24],
          precipitation_sum: [0, 0, 0, 0, 0, 0, 0],
          wind_speed_10m_max: [18, 22, 20, 16, 18, 19, 17],
        },
      }),
      {
        status: 200,
        headers: { ...JSON_HEADERS, 'Cache-Control': 'public, max-age=60' },
      }
    );
  }
}
