export interface City {
  id: string;
  name: string;
  state: string;
  region: 'North' | 'South' | 'West' | 'East' | 'Central' | 'Northeast';
  lat: number;
  lon: number;
  url?: string;
  district?: string;
  isCustomLocation?: boolean;
}

export interface CurrentWeather {
  temperature: number; // in Celsius
  feelsLike: number;
  condition: string;
  weatherCode: number;
  humidity: number;
  dewPoint: number;
  windSpeed: number;
  windDirection: number;
  pressure: number;
  uvIndex: number;
  visibility: number;
  cloudCover: number;
  rainChance: number;
  precipitation: number;
  sunrise: string;
  sunset: string;
  moonPhase: string;
  isDay: boolean;
  updatedAt: string;
}

export interface HourlyForecast {
  time: string; // ISO or formatted
  hourLabel: string;
  dateLabel: string;
  temp: number;
  feelsLike: number;
  humidity: number;
  dewPoint: number;
  weatherCode: number;
  condition: string;
  rainChance: number;
  precipitation: number;
  windSpeed: number;
  windDirection: number;
  pressure: number;
  cloudCover: number;
  visibility: number;
  uvIndex: number;
  isDay: boolean;
}

export interface DailyForecast {
  date: string;
  dayLabel: string;
  weatherCode: number;
  condition: string;
  minTemp: number;
  maxTemp: number;
  rainChance: number;
  precipitation: number;
  uvIndex: number;
  windSpeed: number;
  windDirection: number;
  humidity: number;
  sunrise: string;
  sunset: string;
  isPast?: boolean;
}

export interface AQIItem {
  aqi: number;
  category: 'Good' | 'Satisfactory' | 'Moderate' | 'Poor' | 'Very Poor' | 'Severe';
  color: string;
  pm25: number;
  pm10: number;
  no2?: number;
  so2?: number;
  co?: number;
  o3?: number;
}

export interface RadarFrame {
  time: number;
  path: string;
}

export interface RainViewerData {
  version: string;
  generated: number;
  host: string;
  radar: {
    past: RadarFrame[];
    nowcast: RadarFrame[];
  };
  satellite?: {
    infrared?: RadarFrame[];
  };
}

export type WindUnit = 'km/h' | 'knots';

export function formatWindSpeed(speedKmh: number, unit: WindUnit = 'km/h'): string {
  if (unit === 'knots') {
    return `${Math.round(speedKmh * 0.539957)} knots`;
  }
  return `${Math.round(speedKmh)} km/h`;
}

export interface TotalRainCityPoint {
  name: string;
  lat: number;
  lon: number;
  state: string;
  dailyPrecip: number[];
  total7DayRain: number;
  hourlyPrecip: number[];
  currentRain: number;
  cloudCover: number[];
}

export interface TotalForecastSystemData {
  hourlyTimes: string[];
  hourlyCenterPrecip: number[];
  hourlyCenterCloudCover: number[];
  dailyCenterPrecipSum: number[];
  cities: TotalRainCityPoint[];
  model: string;
  lastUpdated: string;
}
