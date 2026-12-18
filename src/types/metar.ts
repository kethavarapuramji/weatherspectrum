export interface MetarStation {
  icaoId: string;
  name: string;
  city: string;
  state: string;
  lat: number;
  lon: number;
  elevMeters: number;
}

export interface MetarCloudLayer {
  cover: string;
  base?: number;
}

export interface MetarReport {
  icaoId: string;
  stationName: string;
  city: string;
  state: string;
  lat: number;
  lon: number;
  temp: number;
  dewp: number;
  relativeHumidity: number;
  wspdKnots: number;
  wspdKmh: number;
  wdirDegrees: number;
  wdirCardinal: string;
  altimHpa: number;
  visibilityKm: number;
  flightCategory: 'VFR' | 'MVFR' | 'IFR' | 'LIFR';
  wxString: string;
  weatherCondition: string;
  clouds: MetarCloudLayer[];
  rawOb: string;
  obsTimeEpoch: number;
  obsTimeIST: string;
  receiptTime: string;
}

export interface LiveWeatherSourceItem {
  id: string;
  name: string;
  agency: string;
  flag: string;
  category: 'Aviation Surface' | 'Atmospheric Model' | 'Precipitation Map' | 'Air Quality' | 'Marine & Ocean' | 'Seismic & Geohazard' | 'Thermal & Satellite';
  updateFrequency: string;
  dataPoints: string[];
  status: 'operational' | 'live';
  latencyMs: number;
  costTier: '100% Free & Open Access';
  description: string;
  endpoint: string;
}

