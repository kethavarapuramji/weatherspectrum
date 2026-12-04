import { MetarStation, MetarReport } from '../types/metar';

// Standard IMD Airport Meteorological Stations Registry
export const INDIAN_METAR_STATIONS: MetarStation[] = [
  { icaoId: 'VOVZ', name: 'Visakhapatnam Airport (AP)', city: 'Vizag', state: 'Andhra Pradesh', lat: 17.7219, lon: 83.2245, elevMeters: 4 },
  { icaoId: 'VIDP', name: 'Indira Gandhi Intl Airport, New Delhi', city: 'Delhi', state: 'Delhi', lat: 28.5665, lon: 77.1031, elevMeters: 237 },
  { icaoId: 'VOMM', name: 'Chennai International Airport, Meenambakkam', city: 'Chennai', state: 'Tamil Nadu', lat: 12.9941, lon: 80.1709, elevMeters: 16 },
  { icaoId: 'VABB', name: 'Chhatrapati Shivaji Maharaj Intl Airport, Mumbai', city: 'Mumbai', state: 'Maharashtra', lat: 19.0896, lon: 72.8656, elevMeters: 14 },
  { icaoId: 'VOBL', name: 'Kempegowda International Airport, Bengaluru', city: 'Bangalore', state: 'Karnataka', lat: 13.1986, lon: 77.7066, elevMeters: 915 },
  { icaoId: 'VECC', name: 'Netaji Subhash Chandra Bose Intl Airport, Kolkata', city: 'Kolkata', state: 'West Bengal', lat: 22.6547, lon: 88.4467, elevMeters: 5 },
  { icaoId: 'VOHS', name: 'Rajiv Gandhi International Airport, Hyderabad', city: 'Hyderabad', state: 'Telangana', lat: 17.2403, lon: 78.4294, elevMeters: 617 },
  { icaoId: 'VAAH', name: 'Sardar Vallabhbhai Patel Intl Airport, Ahmedabad', city: 'Ahmedabad', state: 'Gujarat', lat: 23.0734, lon: 72.6347, elevMeters: 58 },
  { icaoId: 'VAPO', name: 'Pune International Airport, Lohegaon', city: 'Pune', state: 'Maharashtra', lat: 18.5822, lon: 73.9197, elevMeters: 592 },
  { icaoId: 'VIJP', name: 'Jaipur International Airport, Sanganer', city: 'Jaipur', state: 'Rajasthan', lat: 26.8242, lon: 75.8122, elevMeters: 385 },
  { icaoId: 'VILK', name: 'Chaudhary Charan Singh Intl Airport, Lucknow', city: 'Lucknow', state: 'Uttar Pradesh', lat: 26.7606, lon: 80.8893, elevMeters: 123 },
  { icaoId: 'VOCI', name: 'Cochin International Airport, Nedumbassery', city: 'Kochi', state: 'Kerala', lat: 10.1520, lon: 76.4019, elevMeters: 9 },
  { icaoId: 'VEBS', name: 'Biju Patnaik International Airport, Bhubaneswar', city: 'Bhubaneswar', state: 'Odisha', lat: 20.2444, lon: 85.8178, elevMeters: 42 },
  { icaoId: 'VOCL', name: 'Calicut International Airport, Karipur', city: 'Kozhikode', state: 'Kerala', lat: 11.1367, lon: 75.9553, elevMeters: 104 },
  { icaoId: 'VOTV', name: 'Thiruvananthapuram Intl Airport', city: 'Thiruvananthapuram', state: 'Kerala', lat: 8.4821, lon: 76.9200, elevMeters: 4 },
  { icaoId: 'VAGO', name: 'Dabolim International Airport, Goa', city: 'Goa', state: 'Goa', lat: 15.3808, lon: 73.8314, elevMeters: 56 },
  { icaoId: 'VIAR', name: 'Sri Guru Ram Dass Jee Intl Airport, Amritsar', city: 'Amritsar', state: 'Punjab', lat: 31.7096, lon: 74.7973, elevMeters: 230 },
  { icaoId: 'VISR', name: 'Sheikh ul-Alam International Airport, Srinagar', city: 'Srinagar', state: 'Jammu & Kashmir', lat: 33.9871, lon: 74.7742, elevMeters: 1655 },
  { icaoId: 'VEPT', name: 'Jay Prakash Narayan Airport, Patna', city: 'Patna', state: 'Bihar', lat: 25.5913, lon: 85.0880, elevMeters: 52 },
  { icaoId: 'VEGT', name: 'Lokpriya Gopinath Bordoloi Intl Airport, Guwahati', city: 'Guwahati', state: 'Assam', lat: 26.1061, lon: 91.5859, elevMeters: 49 },
  { icaoId: 'VOPB', name: 'Veer Savarkar Intl Airport, Port Blair', city: 'Port Blair', state: 'Andaman & Nicobar', lat: 11.6410, lon: 92.7297, elevMeters: 16 },
  { icaoId: 'VOBZ', name: 'Vijayawada Airport, Gannavaram', city: 'Vijayawada', state: 'Andhra Pradesh', lat: 16.5304, lon: 80.7968, elevMeters: 25 },
  { icaoId: 'VOTR', name: 'Tirupati Airport, Renigunta', city: 'Tirupati', state: 'Andhra Pradesh', lat: 13.6325, lon: 79.5433, elevMeters: 107 },
  { icaoId: 'VARK', name: 'Rajahmundry Airport, Madhurapudi', city: 'Rajahmundry', state: 'Andhra Pradesh', lat: 17.1104, lon: 81.8184, elevMeters: 46 },
  { icaoId: 'VOCB', name: 'Coimbatore International Airport, Peelamedu', city: 'Coimbatore', state: 'Tamil Nadu', lat: 11.0299, lon: 77.0434, elevMeters: 402 },
  { icaoId: 'VAID', name: 'Devi Ahilya Bai Holkar Airport, Indore', city: 'Indore', state: 'Madhya Pradesh', lat: 22.7217, lon: 75.8011, elevMeters: 564 },
  { icaoId: 'VABP', name: 'Raja Bhoj Airport, Bhopal', city: 'Bhopal', state: 'Madhya Pradesh', lat: 23.2875, lon: 77.3378, elevMeters: 524 },
  { icaoId: 'VANP', name: 'Dr. Babasaheb Ambedkar Intl Airport, Nagpur', city: 'Nagpur', state: 'Maharashtra', lat: 21.0922, lon: 79.0472, elevMeters: 315 },
  { icaoId: 'VASU', name: 'Surat Airport, Magdalla', city: 'Surat', state: 'Gujarat', lat: 21.1141, lon: 72.7418, elevMeters: 5 },
  { icaoId: 'VOMD', name: 'Madurai International Airport', city: 'Madurai', state: 'Tamil Nadu', lat: 9.8345, lon: 78.0934, elevMeters: 136 }
];

export const ICAO_MAP = new Map<string, MetarStation>(
  INDIAN_METAR_STATIONS.map(s => [s.icaoId, s])
);

// Decodes raw METAR weather codes into readable conditions
export function decodeWeatherPhenomenon(wxString?: string, cloudCover?: string): string {
  if (!wxString || wxString === 'NSW' || wxString === 'NOSIG') {
    if (cloudCover === 'CLR' || cloudCover === 'SKC') return 'Clear Sky';
    if (cloudCover === 'FEW') return 'Mainly Clear';
    if (cloudCover === 'SCT') return 'Partly Cloudy';
    if (cloudCover === 'BKN' || cloudCover === 'OVC') return 'Overcast';
    return 'Clear / Good Visibility';
  }

  const wx = wxString.toUpperCase();
  if (wx.includes('TSRA')) return 'Thunderstorm with Rain';
  if (wx.includes('TS')) return 'Thunderstorm Activity';
  if (wx.includes('+RA')) return 'Heavy Rain Showers';
  if (wx.includes('-RA')) return 'Light Passing Rain';
  if (wx.includes('RA')) return 'Rain Showers';
  if (wx.includes('DZ')) return 'Drizzle';
  if (wx.includes('FG')) return 'Dense Fog';
  if (wx.includes('BR')) return 'Mist';
  if (wx.includes('HZ')) return 'Haze (Typical Winter/Inversion)';
  if (wx.includes('FU')) return 'Smoke / Smog';
  if (wx.includes('DU') || wx.includes('BLDU')) return 'Blowing Dust';
  if (wx.includes('SQ')) return 'Squall Wind';

  return wxString;
}

// Converts meteorological degrees to 16-point cardinal compass
export function degreesToCardinal(deg?: number): string {
  if (deg === undefined || isNaN(deg)) return 'Variable';
  const val = Math.floor((deg / 22.5) + 0.5);
  const arr = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
  return arr[val % 16];
}

// Computes relative humidity (%) using the Magnus-Tetens formula from Temperature & Dewpoint
export function calculateRelativeHumidity(tC: number, dpC: number): number {
  if (isNaN(tC) || isNaN(dpC)) return 65;
  const a = 17.625;
  const b = 243.04;
  const alphaT = (a * tC) / (b + tC);
  const alphaDp = (a * dpC) / (b + dpC);
  const rh = 100 * Math.exp(alphaDp - alphaT);
  return Math.min(100, Math.max(5, Math.round(rh)));
}

// Haversine formula for finding the closest IMD METAR airport station to any given coordinates
export function findNearestMetarStation(
  lat: number,
  lon: number,
  stations: MetarReport[]
): { report: MetarReport; distanceKm: number } | null {
  if (!stations || stations.length === 0) return null;

  const toRad = (d: number) => (d * Math.PI) / 180;
  const R = 6371; // Earth radius in km

  let nearest: MetarReport | null = null;
  let minDistance = Infinity;

  for (const s of stations) {
    const dLat = toRad(s.lat - lat);
    const dLon = toRad(s.lon - lon);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat)) * Math.cos(toRad(s.lat)) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const d = R * c;

    if (d < minDistance) {
      minDistance = d;
      nearest = s;
    }
  }

  return nearest ? { report: nearest, distanceKm: Math.round(minDistance) } : null;
}

// Raw aviationweather.gov item schema
interface RawMetarItem {
  icaoId: string;
  receiptTime?: string;
  obsTime?: number;
  reportTime?: string;
  temp?: number;
  dewp?: number;
  wdir?: number;
  wspd?: number;
  visib?: number;
  altim?: number;
  wxString?: string;
  rawOb?: string;
  lat?: number;
  lon?: number;
  elev?: number;
  name?: string;
  cover?: string;
  clouds?: Array<{ cover: string; base?: number }>;
  fltCat?: 'VFR' | 'MVFR' | 'IFR' | 'LIFR';
}

// Transforms raw API response into clean typed MetarReport
function parseMetarRecord(raw: RawMetarItem): MetarReport {
  const meta = ICAO_MAP.get(raw.icaoId);
  const temp = raw.temp ?? 28;
  const dewp = raw.dewp ?? 18;
  const wspd = raw.wspd ?? 5;
  const wspdKmh = Math.round(wspd * 1.852);
  const wdir = raw.wdir ?? 0;
  const altimHpa = Math.round(raw.altim ?? 1013);
  const visibMiles = raw.visib ?? 3.0;
  const visibKm = Number((visibMiles * 1.60934).toFixed(1));

  const obsTime = raw.obsTime ? raw.obsTime * 1000 : Date.now();
  const obsTimeIST = new Date(obsTime).toLocaleTimeString('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  }) + ' IST';

  return {
    icaoId: raw.icaoId,
    stationName: meta?.name || raw.name || `${raw.icaoId} Airport`,
    city: meta?.city || raw.name?.split('/')[0] || raw.icaoId,
    state: meta?.state || 'India',
    lat: raw.lat ?? meta?.lat ?? 20.59,
    lon: raw.lon ?? meta?.lon ?? 78.96,
    temp: Math.round(temp),
    dewp: Math.round(dewp),
    relativeHumidity: calculateRelativeHumidity(temp, dewp),
    wspdKnots: wspd,
    wspdKmh,
    wdirDegrees: wdir,
    wdirCardinal: degreesToCardinal(wdir),
    altimHpa,
    visibilityKm: visibKm,
    flightCategory: raw.fltCat || 'VFR',
    wxString: raw.wxString || '',
    weatherCondition: decodeWeatherPhenomenon(raw.wxString, raw.cover),
    clouds: raw.clouds || [],
    rawOb: raw.rawOb || `METAR ${raw.icaoId} NIL`,
    obsTimeEpoch: obsTime,
    obsTimeIST,
    receiptTime: raw.receiptTime || new Date().toISOString()
  };
}

// In-memory cache for ultra-fast SPA re-renders
let cachedMetarReports: MetarReport[] | null = null;
let lastFetchEpoch = 0;
const CACHE_TTL_MS = 60 * 1000; // 1-minute local throttle

export async function fetchIndianMetars(forceRefresh = false): Promise<MetarReport[]> {
  const now = Date.now();
  if (!forceRefresh && cachedMetarReports && (now - lastFetchEpoch < CACHE_TTL_MS)) {
    return cachedMetarReports;
  }

  const idsParam = INDIAN_METAR_STATIONS.map(s => s.icaoId).join(',');

  // 1. Try our own Cloudflare Pages Function edge proxy first
  try {
    const res = await fetch(`/api/metar?ids=${idsParam}`, {
      headers: { 'Accept': 'application/json' }
    });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data.stations) && data.stations.length > 0) {
        const parsed = data.stations.map((s: RawMetarItem) => parseMetarRecord(s));
        cachedMetarReports = parsed;
        lastFetchEpoch = now;
        return parsed;
      }
    }
  } catch {
    // Edge proxy unreachable, fall over silently
  }

  // 2. Direct upstream failover to NOAA AviationWeather API (100% Free, CORS Enabled)
  try {
    const upstreamUrl = `https://aviationweather.gov/api/data/metar?ids=${idsParam}&format=json`;
    const res = await fetch(upstreamUrl, {
      headers: { 'Accept': 'application/json' }
    });

    if (!res.ok) throw new Error(`AviationWeather responded status: ${res.status}`);
    const rawList: RawMetarItem[] = await res.json();

    cachedMetarReports = rawList.map(item => parseMetarRecord(item));
    lastFetchEpoch = now;
    return cachedMetarReports;
  } catch {
    if (cachedMetarReports) return cachedMetarReports;
    return [];
  }
}
