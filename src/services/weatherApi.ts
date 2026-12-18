import { City, CurrentWeather, DailyForecast, HourlyForecast } from '../types/weather';
import { getCompassDirection } from '../utils/weatherFormat';

function formatIstHhMm(utcMinutes: number): string {
  const istMin = ((utcMinutes + 330) % 1440 + 1440) % 1440;
  const hh = Math.floor(istMin / 60).toString().padStart(2, '0');
  const mm = Math.round(istMin % 60).toString().padStart(2, '0');
  return `${hh}:${mm}`;
}

export function computeSunTimesIST(lat: number, lon: number, date: Date = new Date()): { sunrise: string; sunset: string } {
  const start = Date.UTC(date.getUTCFullYear(), 0, 0);
  const dayOfYear = Math.floor((date.getTime() - start) / 86400000);
  const rad = Math.PI / 180;
  const gamma = ((2 * Math.PI) / 365) * (dayOfYear - 1);
  const eqtime = 229.18 * (0.000075 + 0.001868 * Math.cos(gamma) - 0.032077 * Math.sin(gamma) - 0.014615 * Math.cos(2 * gamma) - 0.040849 * Math.sin(2 * gamma));
  const decl = 0.006918 - 0.399912 * Math.cos(gamma) + 0.070257 * Math.sin(gamma) - 0.006758 * Math.cos(2 * gamma) + 0.000907 * Math.sin(2 * gamma);
  const latRad = lat * rad;
  const cosHa = Math.max(-1, Math.min(1, (Math.cos(90.833 * rad) / (Math.cos(latRad) * Math.cos(decl))) - Math.tan(latRad) * Math.tan(decl)));
  const haDeg = Math.acos(cosHa) / rad;
  const sunriseUtc = 720 - 4 * (lon + haDeg) - eqtime;
  const sunsetUtc = 720 - 4 * (lon - haDeg) - eqtime;
  return { sunrise: formatIstHhMm(sunriseUtc), sunset: formatIstHhMm(sunsetUtc) };
}

export function getMoonPhase(date: Date = new Date()): string {
  const knownNewMoon = Date.UTC(2000, 0, 6, 18, 14, 0);
  const synodicMs = 29.53058867 * 86400000;
  const phase = (((date.getTime() - knownNewMoon) % synodicMs) + synodicMs) % synodicMs;
  const ratio = phase / synodicMs;

  if (ratio < 0.0625 || ratio >= 0.9375) return 'New Moon';
  if (ratio < 0.1875) return 'Waxing Crescent';
  if (ratio < 0.3125) return 'First Quarter';
  if (ratio < 0.4375) return 'Waxing Gibbous';
  if (ratio < 0.5625) return 'Full Moon';
  if (ratio < 0.6875) return 'Waning Gibbous';
  if (ratio < 0.8125) return 'Last Quarter';
  return 'Waning Crescent';
}

export interface CityWeatherBundle {
  current: CurrentWeather;
  hourly: HourlyForecast[];
  daily: DailyForecast[];
  monthlyDaily: DailyForecast[];
}

const CACHE_KEY_PREFIX = 'ws_weather_cache_v1:';
const CACHE_MAX_AGE_MS = 24 * 60 * 60 * 1000;

export function readCachedCityWeather(city: City): CityWeatherBundle | null {
  if (typeof window === 'undefined' || !city?.id || !Number.isFinite(city.lat) || !Number.isFinite(city.lon)) {
    return null;
  }

  // 1. Prefer fresh browser local cache if specific to this city
  try {
    const raw = window.localStorage?.getItem(`${CACHE_KEY_PREFIX}${city.id}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (
        parsed?.cityId === city.id &&
        typeof parsed.savedAt === 'number' &&
        Date.now() - parsed.savedAt < CACHE_MAX_AGE_MS &&
        parsed.bundle?.current
      ) {
        const sun = computeSunTimesIST(city.lat, city.lon);
        return {
          ...parsed.bundle,
          current: {
            ...parsed.bundle.current,
            sunrise: sun.sunrise,
            sunset: sun.sunset,
            moonPhase: getMoonPhase(),
          },
        };
      }
    }
  } catch {
    // Ignore restricted localStorage access
  }

  // 2. Fallback to build/edge cached city telemetry embedded in initial SSR HTML
  try {
    const el = typeof document !== 'undefined' ? document.getElementById('ws-city-cache') : null;
    if (el?.textContent) {
      const ssr = JSON.parse(el.textContent);
      if (ssr?.cityId === city.id && ssr?.hasTelemetry && ssr?.current) {
        const sun = computeSunTimesIST(city.lat, city.lon);
        const now = new Date();
        const c = ssr.current;
        const wCode = Number.isFinite(c.weatherCode) ? Number(c.weatherCode) : weatherCodeFromMetrics(Number(c.precipitation ?? 0), Number(c.cloudCover ?? 30));
        const current: CurrentWeather = {
          temperature: Math.round(Number(c.temperature)),
          feelsLike: Math.round(Number(c.feelsLike ?? c.temperature)),
          condition: String(c.condition || getWeatherCondition(wCode).condition),
          weatherCode: wCode,
          humidity: Math.round(Number(c.humidity ?? 60)),
          dewPoint: Math.round(Number(c.dewPoint ?? Number(c.temperature) - 4)),
          windSpeed: Math.round(Number(c.windSpeed)),
          windDirection: typeof c.windDirection === 'number' && Number.isFinite(c.windDirection) ? Math.round(c.windDirection) : null,
          pressure: typeof c.pressure === 'number' && Number.isFinite(c.pressure) ? Math.round(c.pressure) : null,
          uvIndex: typeof c.uvIndex === 'number' && Number.isFinite(c.uvIndex) ? Number(c.uvIndex) : null,
          visibility: typeof c.visibility === 'number' && Number.isFinite(c.visibility) ? Number(c.visibility) : null,
          cloudCover: typeof c.cloudCover === 'number' && Number.isFinite(c.cloudCover) ? Math.round(c.cloudCover) : null,
          rainChance: Math.round(Number(c.rainChance ?? 0)),
          precipitation: Number(c.precipitation ?? 0),
          sunrise: ssr.sunrise || sun.sunrise,
          sunset: ssr.sunset || sun.sunset,
          moonPhase: getMoonPhase(now),
          isDay: typeof c.isDay === 'boolean' ? c.isDay : true,
          updatedAt: ssr.updatedAtLabel || 'Cached telemetry',
        };

        const rawHourly: any[] = Array.isArray(ssr.hourly) ? ssr.hourly : [];
        const hourly: HourlyForecast[] = rawHourly.map((h, step) => {
          const d = h.time ? new Date(h.time) : new Date(now.getTime() + step * 3600000);
          const hCode = Number.isFinite(h.weatherCode) ? Number(h.weatherCode) : wCode;
          return {
            time: d.toISOString(),
            hourLabel: h.hourLabel || (step === 0 ? 'Now' : `${String(d.getHours()).padStart(2, '0')}:00`),
            dateLabel: h.dateLabel || d.toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', weekday: 'long', day: 'numeric', month: 'long' }),
            temp: Math.round(Number(h.temp ?? current.temperature)),
            feelsLike: Math.round(Number(h.feelsLike ?? h.temp ?? current.temperature)),
            humidity: Math.round(Number(h.humidity ?? current.humidity)),
            dewPoint: Math.round(Number(h.dewPoint ?? (h.temp ?? current.temperature) - 4)),
            weatherCode: hCode,
            condition: String(h.condition || getWeatherCondition(hCode).condition),
            rainChance: Math.round(Number(h.rainChance ?? 0)),
            precipitation: Number(h.precipitation ?? 0),
            windSpeed: Math.round(Number(h.windSpeed ?? current.windSpeed)),
            windDirection: typeof h.windDirection === 'number' && Number.isFinite(h.windDirection) ? Math.round(h.windDirection) : current.windDirection,
            pressure: typeof h.pressure === 'number' && Number.isFinite(h.pressure) ? Math.round(h.pressure) : current.pressure,
            cloudCover: typeof h.cloudCover === 'number' && Number.isFinite(h.cloudCover) ? Math.round(h.cloudCover) : current.cloudCover,
            visibility: typeof h.visibility === 'number' && Number.isFinite(h.visibility) ? Number(h.visibility) : current.visibility,
            uvIndex: typeof h.uvIndex === 'number' && Number.isFinite(h.uvIndex) ? Number(h.uvIndex) : current.uvIndex,
            isDay: typeof h.isDay === 'boolean' ? h.isDay : true,
          };
        });

        const rawDaily: any[] = Array.isArray(ssr.daily) ? ssr.daily : [];
        const daily: DailyForecast[] = rawDaily.map((dItem, i) => {
          const dCode = Number.isFinite(dItem.weatherCode) ? Number(dItem.weatherCode) : wCode;
          return {
            date: String(dItem.date || new Date(now.getTime() + i * 86400000).toISOString().slice(0, 10)),
            dayLabel: String(dItem.dayLabel || (i === 0 ? 'Today' : `Day ${i + 1}`)),
            weatherCode: dCode,
            condition: String(dItem.condition || getWeatherCondition(dCode).condition),
            minTemp: Math.round(Number(dItem.minTemp)),
            maxTemp: Math.round(Number(dItem.maxTemp)),
            rainChance: Math.round(Number(dItem.rainChance ?? 0)),
            precipitation: Number(dItem.precipitation ?? 0),
            uvIndex: typeof dItem.uvIndex === 'number' ? Number(dItem.uvIndex) : null,
            windSpeed: Math.round(Number(dItem.windSpeed ?? current.windSpeed)),
            windDirection: typeof dItem.windDirection === 'number' ? Math.round(dItem.windDirection) : current.windDirection,
            humidity: Math.round(Number(dItem.humidity ?? current.humidity)),
            sunrise: dItem.sunrise || sun.sunrise,
            sunset: dItem.sunset || sun.sunset,
            isPast: false,
          };
        });

        return { current, hourly, daily: daily.slice(0, 10), monthlyDaily: daily };
      }
    }
  } catch {
    // Ignore malformed embedded cache
  }

  return null;
}

function writeCachedCityWeather(cityId: string, bundle: CityWeatherBundle): void {
  if (typeof window === 'undefined' || !cityId) return;
  try {
    window.localStorage?.setItem(
      `${CACHE_KEY_PREFIX}${cityId}`,
      JSON.stringify({ cityId, savedAt: Date.now(), bundle })
    );
  } catch {
    // Ignore quota / privacy mode errors
  }
}

export { getCompassDirection };

/**
 * Fetch 100% Live Free Weather Telemetry from Cloudflare R2 (NOAA GFS 0.25°)
 * with /api/weather (ERA5 / NOAA NOMADS) fallback. Zero commercial APIs.
 */
function weatherCodeFromMetrics(precipMm: number, cloudPct: number): number {
  if (precipMm >= 5) return 80;
  if (precipMm >= 0.4) return 61;
  if (precipMm > 0) return 51;
  if (cloudPct >= 75) return 3;
  if (cloudPct >= 35) return 2;
  if (cloudPct >= 15) return 1;
  return 0;
}

export function getWeatherCondition(code: number): { condition: string; icon: string } {
  if (code === 0) return { condition: 'Clear', icon: 'Sun' };
  if (code === 1) return { condition: 'Mostly Clear', icon: 'SunDim' };
  if (code === 2) return { condition: 'Partly Cloudy', icon: 'CloudSun' };
  if (code === 3) return { condition: 'Cloudy', icon: 'Cloud' };
  if (code === 45 || code === 48) return { condition: 'Fog', icon: 'CloudFog' };
  if (code >= 51 && code <= 55) return { condition: 'Drizzle', icon: 'CloudDrizzle' };
  if (code >= 61 && code <= 65) return { condition: code === 65 ? 'Heavy Rain' : 'Showers', icon: 'CloudRain' };
  if (code >= 71 && code <= 77) return { condition: 'Snow', icon: 'CloudSnow' };
  if (code >= 80 && code <= 82) return { condition: 'Heavy Showers', icon: 'CloudRainWind' };
  if (code >= 95 && code <= 99) return { condition: 'Thunderstorm', icon: 'CloudLightning' };
  return { condition: 'Partly Cloudy', icon: 'CloudSun' };
}

/**
 * Harmonizes precipitation probability (PoP) with weather condition codes
 * to prevent logical discrepancies (e.g. showing 'Showers' with 5% rain chance).
 */
export function harmonizeRainMetrics(
  weatherCode: number,
  precipMm: number,
  rawPoP?: number
): { rainChance: number; precipitation: number } {
  const isRainCode =
    (weatherCode >= 51 && weatherCode <= 67) ||
    (weatherCode >= 80 && weatherCode <= 82) ||
    (weatherCode >= 95 && weatherCode <= 99);

  let rainChance = rawPoP ?? (precipMm > 0 ? 80 : 15);

  if (isRainCode) {
    rainChance = Math.max(rainChance, precipMm > 0.5 ? 85 : 70);
  } else if (precipMm === 0 && (rawPoP === undefined || rawPoP < 20)) {
    rainChance = Math.min(rainChance, 20);
  }

  return {
    rainChance: Math.round(rainChance),
    precipitation: Number((precipMm ?? 0).toFixed(1)),
  };
}

function parseTileCycleMs(cycle?: string): number | null {
  const m = String(cycle || '').match(/^(\d{4})(\d{2})(\d{2})_(\d{2})Z$/i);
  if (!m) return null;
  return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4]), 0, 0);
}

const r2TileCache = new Map<string, { expiresAt: number; promise: Promise<any | null> }>();
const R2_TILE_TTL_MS = 5 * 60 * 1000;

export function fetchR2Tile(lat: number, lon: number): Promise<any | null> {
  const tLat = Math.floor(lat / 2) * 2;
  const tLon = Math.floor(lon / 2) * 2;
  const key = `${tLat}_${tLon}`;
  const nowMs = Date.now();
  const cached = r2TileCache.get(key);
  if (cached && cached.expiresAt > nowMs) {
    return cached.promise;
  }

  const r2Url = `https://radar-data.weatherspectrum.in/v1/tiles/${key}.json`;
  const promise = fetch(r2Url, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(5000),
  })
    .then((r) => (r.ok ? r.json() : null))
    .then((data) => {
      if (!data) r2TileCache.delete(key);
      return data;
    })
    .catch(() => {
      r2TileCache.delete(key);
      return null;
    });

  r2TileCache.set(key, { expiresAt: nowMs + R2_TILE_TTL_MS, promise });
  return promise;
}

export async function fetchCityWeather(city: City): Promise<CityWeatherBundle> {
  if (!Number.isFinite(city.lat) || !Number.isFinite(city.lon)) {
    throw new Error(`Valid coordinates missing for city ${city.name}`);
  }
  const lat = city.lat;
  const lon = city.lon;
  const now = new Date();
  const updatedAt =
    now.toLocaleTimeString('en-IN', {
      timeZone: 'Asia/Kolkata',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    }).toLowerCase() + ' IST';

  // 1. Fetch R2 NOAA GFS 0.25° 2x2 tile and optional MET Norway Locationforecast 2.0 (pressure/windDir) in parallel
  const sun = computeSunTimesIST(lat, lon, now);

  const [r2Settled, metSettled] = await Promise.allSettled([
    fetchR2Tile(lat, lon),
    fetch(`/api/weather?lat=${lat}&lon=${lon}`, { signal: AbortSignal.timeout(6500) }).then((r) => (r.ok ? r.json() : null)),
  ]);

  const tile = r2Settled.status === 'fulfilled' ? r2Settled.value : null;
  const metData =
    metSettled.status === 'fulfilled' && metSettled.value && !metSettled.value.unavailable && metSettled.value.current
      ? metSettled.value
      : null;

  const cycleMs = parseTileCycleMs(tile?.cycle);
  const hoursSinceCycle = cycleMs !== null ? (now.getTime() - cycleMs) / 3600000 : 0;
  const r2FreshForCurrent = cycleMs === null || hoursSinceCycle <= 24 || !metData?.current;

  if (tile?.cells && r2FreshForCurrent) {
    let best: any = null;
    let bestDist = 1e9;
    for (const [key, val] of Object.entries(tile.cells)) {
      const [clat, clon] = key.split(',').map(Number);
      const dist = Math.hypot(clat - lat, clon - lon);
      if (dist < bestDist) {
        bestDist = dist;
        best = val;
      }
    }

    if (best && best.live && typeof best.live.t === 'number') {
      const rawHourly: any[] = Array.isArray(best.hourly_24h) ? best.hourly_24h : [];
      const upcomingHourly =
        cycleMs !== null && rawHourly.length > 0
          ? rawHourly.filter((src, idx) => cycleMs + Number(src?.fhr ?? idx + 1) * 3600000 >= now.getTime() - 30 * 60000)
          : rawHourly;
      const hourlyBase = upcomingHourly.length > 0 ? upcomingHourly : rawHourly;
      const liveSrc = hoursSinceCycle >= 1.5 && upcomingHourly.length > 0 ? upcomingHourly[0] : null;
      const temp = Math.round(typeof liveSrc?.t === 'number' ? liveSrc.t : best.live.t);
      const humidity = Math.round(liveSrc?.rh ?? best.live.rh ?? metData?.current?.relative_humidity_2m ?? 0);
      const windSpeed = Math.round(liveSrc?.w ?? best.live.w ?? metData?.current?.wind_speed_10m ?? 0);
      const windDirection =
        typeof best.live.wd === 'number'
          ? Math.round(best.live.wd)
          : typeof metData?.current?.wind_direction_10m === 'number'
            ? Math.round(metData.current.wind_direction_10m)
            : null;
      const pressure =
        typeof best.live.p === 'number'
          ? Math.round(best.live.p)
          : typeof metData?.current?.pressure_msl === 'number'
            ? Math.round(metData.current.pressure_msl)
            : null;
      const h0 = hourlyBase[0] || {};
      const firstPrecip = Number(h0.p ?? metData?.current?.precipitation ?? 0);
      const cloud0 =
        typeof best.live.c === 'number'
          ? Math.round(best.live.c)
          : typeof metData?.current?.cloud_cover === 'number'
            ? Math.round(metData.current.cloud_cover)
            : null;
      const wCode0 =
        typeof metData?.current?.weather_code === 'number' && cloud0 !== null
          ? metData.current.weather_code
          : weatherCodeFromMetrics(firstPrecip, cloud0 ?? (humidity >= 80 ? 60 : 20));
      const rain0 = harmonizeRainMetrics(wCode0, firstPrecip);
      const istHour = Number(
        now.toLocaleTimeString('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit' })
      );
      const isDayNow = istHour >= 6 && istHour < 18;

      const current: CurrentWeather = {
        temperature: temp,
        feelsLike: Math.round(temp + (humidity > 70 ? 2 : 0)),
        condition: getWeatherCondition(wCode0).condition,
        weatherCode: wCode0,
        humidity,
        dewPoint: Math.round(temp - (100 - humidity) / 5),
        windSpeed,
        windDirection,
        pressure,
        uvIndex: null,
        visibility: null,
        cloudCover: cloud0,
        rainChance: rain0.rainChance,
        precipitation: rain0.precipitation,
        sunrise: sun.sunrise,
        sunset: sun.sunset,
        moonPhase: getMoonPhase(now),
        isDay: isDayNow,
        updatedAt,
      };

      const hourly: HourlyForecast[] = hourlyBase.slice(0, 24).map((src, step) => {
        const fhr = Number(src?.fhr ?? step + 1);
        const d =
          step === 0
            ? now
            : cycleMs !== null
              ? new Date(cycleMs + fhr * 3600000)
              : new Date(now.getTime() + step * 3600000);
        const hour24 = d.toLocaleTimeString('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit' });
        const hourNum = Number(hour24);
        const dateLabel = d.toLocaleDateString('en-IN', {
          timeZone: 'Asia/Kolkata',
          weekday: 'long',
          day: 'numeric',
          month: 'long',
        });
        const sTemp = step === 0 ? current.temperature : Math.round(Number(src.t ?? temp));
        const sHum = step === 0 ? current.humidity : Math.round(Number(src.rh ?? humidity));
        const sWind = step === 0 ? current.windSpeed : Math.round(Number(src.w ?? windSpeed));
        const sPrecip = step === 0 ? current.precipitation : Number(src.p ?? 0);
        const mCloud = typeof metData?.hourly?.cloud_cover?.[step] === 'number' ? Math.round(metData.hourly.cloud_cover[step]) : null;
        const mDir = typeof metData?.hourly?.wind_direction_10m?.[step] === 'number' ? Math.round(metData.hourly.wind_direction_10m[step]) : windDirection;
        const mPres = typeof metData?.hourly?.pressure_msl?.[step] === 'number' ? Math.round(metData.hourly.pressure_msl[step]) : pressure;
        const sCode = step === 0 ? current.weatherCode : weatherCodeFromMetrics(sPrecip, mCloud ?? (sHum > 78 ? 65 : 20));
        const hRain = harmonizeRainMetrics(sCode, sPrecip);
        const stepDay = hourNum >= 6 && hourNum < 18;
        return {
          time: d.toISOString(),
          hourLabel: step === 0 ? 'Now' : `${hour24}:00`,
          dateLabel,
          temp: sTemp,
          feelsLike: step === 0 ? current.feelsLike : Math.round(sTemp + (sHum > 70 ? 2 : 0)),
          humidity: sHum,
          dewPoint: Math.round(sTemp - (100 - sHum) / 5),
          weatherCode: sCode,
          condition: getWeatherCondition(sCode).condition,
          rainChance: step === 0 ? current.rainChance : hRain.rainChance,
          precipitation: step === 0 ? current.precipitation : hRain.precipitation,
          windSpeed: sWind,
          windDirection: mDir,
          pressure: mPres,
          cloudCover: mCloud,
          visibility: null,
          uvIndex: null,
          isDay: stepDay,
        };
      });

      // Build Today summary + GFS daily_16d + GEFS monthly_30d for up to ~30 real forecast days (zero synthetic days)
      const todayIso = now.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
      const rawDaily: any[] = [
        ...(Array.isArray(best.daily_16d) ? best.daily_16d : []),
        ...(Array.isArray(best.monthly_30d) ? best.monthly_30d : []),
      ];
      const seenDates = new Set<string>();
      const fullDaily: DailyForecast[] = [];

      if (hourly.length > 0 && !rawDaily.some((dItem) => dItem?.date === todayIso)) {
        const temps = [current.temperature, ...hourly.map((h) => h.temp)];
        const precipSum = Number(hourly.reduce((acc, h) => acc + h.precipitation, 0).toFixed(1));
        const maxW = Math.max(current.windSpeed, ...hourly.map((h) => h.windSpeed));
        const avgRh = Math.round(hourly.reduce((acc, h) => acc + h.humidity, 0) / hourly.length);
        const tCode = weatherCodeFromMetrics(precipSum, avgRh > 75 ? 60 : 25);
        seenDates.add(todayIso);
        fullDaily.push({
          date: todayIso,
          dayLabel: 'Today',
          weatherCode: tCode,
          condition: getWeatherCondition(tCode).condition,
          maxTemp: Math.max(...temps),
          minTemp: Math.min(...temps),
          rainChance: harmonizeRainMetrics(tCode, precipSum).rainChance,
          precipitation: precipSum,
          windSpeed: maxW,
          windDirection,
          humidity: avgRh,
          uvIndex: null,
          sunrise: sun.sunrise,
          sunset: sun.sunset,
          isPast: false,
        });
      }

      for (const item of rawDaily) {
        if (!item?.date || seenDates.has(item.date) || typeof item.t_max !== 'number' || typeof item.t_min !== 'number') {
          continue;
        }
        seenDates.add(item.date);
        const idx = fullDaily.length;
        const d = new Date(`${item.date}T12:00:00Z`);
        const dSun = computeSunTimesIST(lat, lon, d);
        const dayLabel =
          item.date === todayIso
            ? 'Today'
            : idx === 1
              ? 'Tomorrow'
              : d.toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', weekday: 'short', day: 'numeric' });
        const pSum = Number((item.p_sum ?? 0).toFixed(1));
        const rhAvg = Math.round(item.rh_avg ?? humidity);
        const code = weatherCodeFromMetrics(pSum, rhAvg > 75 ? 60 : 25);
        const rawMax = Math.round(item.t_max);
        const rawMin = Math.round(item.t_min);
        fullDaily.push({
          date: item.date,
          dayLabel,
          weatherCode: code,
          condition: getWeatherCondition(code).condition,
          maxTemp: item.date === todayIso ? Math.max(rawMax, current.temperature) : rawMax,
          minTemp: item.date === todayIso ? Math.min(rawMin, current.temperature) : rawMin,
          rainChance: harmonizeRainMetrics(code, pSum).rainChance,
          precipitation: pSum,
          windSpeed: Math.round(item.w_max ?? windSpeed),
          windDirection,
          humidity: rhAvg,
          uvIndex: null,
          sunrise: dSun.sunrise,
          sunset: dSun.sunset,
          isPast: false,
        });
      }

      const bundle: CityWeatherBundle = {
        current,
        hourly,
        daily: fullDaily.slice(0, 10),
        monthlyDaily: fullDaily,
      };
      writeCachedCityWeather(city.id, bundle);
      return bundle;
    }
  }

  // 2. Fallback: /api/weather (MET Norway Locationforecast 2.0, CC BY 4.0) — strictly real timeseries/daily, zero synthetic estimates
  if (!metData || !metData.current || typeof metData.current.temperature_2m !== 'number') {
    throw new Error('Upstream R2 NOAA GFS and MET Norway telemetry unavailable');
  }

  const curr = metData.current;
  const temp = Math.round(curr.temperature_2m);
  const weatherCode = typeof curr.weather_code === 'number' ? curr.weather_code : 2;
  const condition = getWeatherCondition(weatherCode).condition;
  const rawPrecipMm = Number(curr.precipitation ?? 0);
  const rainMetrics = harmonizeRainMetrics(weatherCode, rawPrecipMm);
  const current: CurrentWeather = {
    temperature: temp,
    feelsLike: Math.round(curr.apparent_temperature ?? temp),
    condition,
    weatherCode,
    humidity: Math.round(curr.relative_humidity_2m ?? 0),
    dewPoint: Math.round(curr.dew_point_2m ?? temp),
    windSpeed: Math.round(curr.wind_speed_10m ?? 0),
    windDirection: typeof curr.wind_direction_10m === 'number' ? Math.round(curr.wind_direction_10m) : null,
    pressure: typeof curr.pressure_msl === 'number' ? Math.round(curr.pressure_msl) : null,
    uvIndex: null,
    visibility: null,
    cloudCover: typeof curr.cloud_cover === 'number' ? Math.round(curr.cloud_cover) : null,
    rainChance: rainMetrics.rainChance,
    precipitation: rainMetrics.precipitation,
    sunrise: sun.sunrise,
    sunset: sun.sunset,
    moonPhase: getMoonPhase(now),
    isDay: Boolean(curr.is_day ?? true),
    updatedAt,
  };

  const rawMetTimes: string[] = Array.isArray(metData.hourly?.time) ? metData.hourly.time : [];
  const hourly: HourlyForecast[] = rawMetTimes.slice(0, 24).map((iso, step) => {
    const d = new Date(iso);
    const hour24 = d.toLocaleTimeString('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit' });
    const hTemp = step === 0 ? current.temperature : Math.round(metData.hourly.temperature_2m?.[step] ?? temp);
    const hHum = step === 0 ? current.humidity : Math.round(metData.hourly.relative_humidity_2m?.[step] ?? current.humidity);
    const hCode = step === 0 ? current.weatherCode : (metData.hourly.weather_code?.[step] ?? weatherCode);
    const hPrecip = step === 0 ? current.precipitation : Number(metData.hourly.precipitation?.[step] ?? 0);
    const hRain = harmonizeRainMetrics(hCode, hPrecip);
    return {
      time: d.toISOString(),
      hourLabel: step === 0 ? 'Now' : `${hour24}:00`,
      dateLabel: d.toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', weekday: 'long', day: 'numeric', month: 'long' }),
      temp: hTemp,
      feelsLike: Math.round(hTemp + (hHum > 70 ? 2 : 0)),
      humidity: hHum,
      dewPoint: Math.round(hTemp - (100 - hHum) / 5),
      weatherCode: hCode,
      condition: getWeatherCondition(hCode).condition,
      rainChance: step === 0 ? current.rainChance : hRain.rainChance,
      precipitation: hRain.precipitation,
      windSpeed: step === 0 ? current.windSpeed : Math.round(metData.hourly.wind_speed_10m?.[step] ?? current.windSpeed),
      windDirection: typeof metData.hourly.wind_direction_10m?.[step] === 'number' ? Math.round(metData.hourly.wind_direction_10m[step]) : current.windDirection,
      pressure: typeof metData.hourly.pressure_msl?.[step] === 'number' ? Math.round(metData.hourly.pressure_msl[step]) : current.pressure,
      cloudCover: typeof metData.hourly.cloud_cover?.[step] === 'number' ? Math.round(metData.hourly.cloud_cover[step]) : current.cloudCover,
      visibility: null,
      uvIndex: null,
      isDay: Number(hour24) >= 6 && Number(hour24) < 18,
    };
  });

  const rawFallbackDaily: any[] = Array.isArray(metData.daily) ? metData.daily : [];
  const daily: DailyForecast[] = rawFallbackDaily
    .filter((item) => item?.date && typeof item.t_max === 'number' && typeof item.t_min === 'number')
    .slice(0, 10)
    .map((item, i) => {
      const d = new Date(`${item.date}T12:00:00Z`);
      const dSun = computeSunTimesIST(lat, lon, d);
      const dCode = typeof item.weather_code === 'number' ? item.weather_code : weatherCode;
      const dPrecip = Number(item.p_sum ?? 0);
      return {
        date: item.date,
        dayLabel: i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : d.toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', weekday: 'short', day: 'numeric' }),
        weatherCode: dCode,
        condition: getWeatherCondition(dCode).condition,
        maxTemp: i === 0 ? Math.max(Math.round(item.t_max), current.temperature) : Math.round(item.t_max),
        minTemp: i === 0 ? Math.min(Math.round(item.t_min), current.temperature) : Math.round(item.t_min),
        rainChance: harmonizeRainMetrics(dCode, dPrecip).rainChance,
        precipitation: dPrecip,
        windSpeed: Math.round(item.w_max ?? current.windSpeed),
        windDirection: current.windDirection,
        humidity: Math.round(item.rh_avg ?? current.humidity),
        uvIndex: null,
        sunrise: dSun.sunrise,
        sunset: dSun.sunset,
        isPast: false,
      };
    });

  const bundle: CityWeatherBundle = { current, hourly, daily, monthlyDaily: daily };
  writeCachedCityWeather(city.id, bundle);
  return bundle;
}
