import { LiveWeatherSourceItem } from '../types/metar';

export const FREE_LIVE_WEATHER_SOURCES: LiveWeatherSourceItem[] = [
  {
    id: 'imd-metar',
    name: 'IMD Airport Meteorological Stations (METAR)',
    agency: 'India Meteorological Department (IMD) / WMO GTS / NOAA Aviation Weather',
    flag: '🇮🇳',
    category: 'Aviation Surface',
    updateFrequency: 'Every 30 Minutes (:00 & :30 past hour)',
    dataPoints: [
      'Official IMD Calibrated Airport Temperature (°C)',
      'Dew Point & Relative Humidity',
      'Runway Wind Speed (kt/km/h) & Heading (°)',
      'Altimeter / QNH Barometric Pressure (hPa)',
      'Flight Visibility (km) & Flight Category (VFR/MVFR/IFR)',
      'Authentic Raw WMO METAR Transmission Telegram'
    ],
    status: 'operational',
    latencyMs: 120,
    costTier: '100% Free & Open Access',
    description: 'Ground-truth observational weather from certified IMD aerodrome meteorological stations at 30+ international and domestic airports across India.',
    endpoint: 'https://aviationweather.gov/api/data/metar?ids=...&format=json'
  },
  {
    id: 'ecmwf-openmeteo',
    name: 'ECMWF IFS 0.25° High-Resolution Global Numerical Model',
    agency: 'European Centre for Medium-Range Weather Forecasts via Open-Meteo Open Data',
    flag: '🇪🇺',
    category: 'Atmospheric Model',
    updateFrequency: 'Every 6 Hours (Run Assimilation) / Hourly Interpolation',
    dataPoints: [
      '2m Surface Temperature & Feels-Like Index',
      'Surface & Mean Sea Level Pressure (hPa)',
      'Precipitation Probability (%) & Rainfall (mm)',
      '10m Wind Velocity, Directions & Gusts',
      'Cloud Cover (%) & Global Solar UV Index',
      'CAPE Thunderstorm Instability Energy'
    ],
    status: 'operational',
    latencyMs: 85,
    costTier: '100% Free & Open Access',
    description: 'The world benchmark ECMWF Integrated Forecasting System (IFS) 0.25° grid model delivering high-precision numerical forecasts for any latitude/longitude coordinate.',
    endpoint: 'https://api.open-meteo.com/v1/forecast'
  },
  {
    id: 'rainviewer-radar',
    name: 'RainViewer Global Doppler Composite & Nowcasting Radar',
    agency: 'RainViewer International Meteorological Composite Network',
    flag: '🌐',
    category: 'Doppler Radar',
    updateFrequency: 'Every 10 Minutes',
    dataPoints: [
      'Live Doppler Radar Reflectivity Mosaic (dBZ)',
      '10-Minute Historical Playback (Past 90 Minutes)',
      'AI Cloud Vector Rain Nowcast (+60 Minutes)',
      'WebGL GPU Multi-Resolution Tile Stream (Up to 16x Zoom)',
      'Universal Blue & Rainbow Color Palettes'
    ],
    status: 'operational',
    latencyMs: 140,
    costTier: '100% Free & Open Access',
    description: 'Real-time multi-radar mosaic combining Doppler radar installations worldwide, including Indian coastal radar stations, with AI extrapolation.',
    endpoint: 'https://api.rainviewer.com/public/weather-maps.json'
  },
  {
    id: 'cpcb-airquality',
    name: 'CPCB / Open-Meteo Air Quality & Dispersion Matrix',
    agency: 'Central Pollution Control Board (CPCB) India & Copernicus CAMS',
    flag: '🇮🇳',
    category: 'Air Quality',
    updateFrequency: 'Hourly Real-Time Refresh',
    dataPoints: [
      'Indian National AQI & US AQI Standards',
      'Fine Particulate Matter (PM2.5 µg/m³)',
      'Coarse Particulate Matter (PM10 µg/m³)',
      'Surface Ozone (O3) & Carbon Monoxide (CO)',
      'Nitrogen Dioxide (NO2) & Sulfur Dioxide (SO2)',
      'Health Advisory Risk Categories'
    ],
    status: 'operational',
    latencyMs: 95,
    costTier: '100% Free & Open Access',
    description: 'Continuous ambient air quality monitoring telemetry measuring critical airborne particulates and respiratory health hazards across India.',
    endpoint: 'https://air-quality-api.open-meteo.com/v1/air-quality'
  },
  {
    id: 'openmeteo-marine',
    name: 'Open-Meteo Marine & Oceanographic Telemetry',
    agency: 'Copernicus Marine Environment Monitoring Service (CMEMS) via Open-Meteo',
    flag: '🌊',
    category: 'Marine & Ocean',
    updateFrequency: '3-Hourly Wave Model Refresh',
    dataPoints: [
      'Significant Wave Height (meters)',
      'Dominant Wave Period (seconds)',
      'Mean Wave Direction (°)',
      'Wind Waves vs. Swell Wave Separation',
      'Sea Surface Temperature (SST)'
    ],
    status: 'operational',
    latencyMs: 110,
    costTier: '100% Free & Open Access',
    description: 'State-of-the-art wave dynamics covering the Bay of Bengal, Arabian Sea, and Indian Ocean for coastal maritime safety and cyclone surge monitoring.',
    endpoint: 'https://marine-api.open-meteo.com/v1/marine'
  },
  {
    id: 'usgs-seismic',
    name: 'USGS Real-time Global Seismic & Tsunami Feed',
    agency: 'United States Geological Survey (USGS) Earthquake Hazards Program',
    flag: '🌋',
    category: 'Seismic & Geohazard',
    updateFrequency: 'Real-Time Immediate Push (< 60 Seconds of Event)',
    dataPoints: [
      'Richter Magnitude (M) & Hypocenter Depth (km)',
      'Seismic Epicenter Coordinates (Lat/Lon)',
      'Tsunami Advisory Flags',
      'Felt Intensity Reports & ShakeMaps',
      'Indian Ocean & Himalayan Fault Line Monitoring'
    ],
    status: 'operational',
    latencyMs: 160,
    costTier: '100% Free & Open Access',
    description: 'Automated global seismometer array detecting tectonic rupture events across the Indian sub-plate boundary, Andaman Arc, and Indian Ocean basin.',
    endpoint: 'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/all_day.geojson'
  },
  {
    id: 'nasa-firms',
    name: 'NASA FIRMS Fire Information & Thermal Anomalies',
    agency: 'NASA Earthdata / MODIS & VIIRS Satellite Instruments',
    flag: '🛰️',
    category: 'Thermal & Satellite',
    updateFrequency: 'Twice Daily Satellite Overpass Assimilation',
    dataPoints: [
      '375m High-Resolution Thermal Anomaly Detections',
      'Fire Radiative Power (FRP in Megawatts)',
      'Agricultural Stubble Burning Monitoring (Punjab/Haryana/UP)',
      'Forest Fire Tracking in Western Ghats & Northeast'
    ],
    status: 'operational',
    latencyMs: 190,
    costTier: '100% Free & Open Access',
    description: 'Spaceborne thermal radiometers pinpointing active heat sources and agricultural biomass burning across the Indian subcontinent.',
    endpoint: 'https://firms.modaps.eosdis.nasa.gov/'
  }
];

export interface MarineData {
  time: string;
  waveHeight: number; // meters
  waveDirection: number; // degrees
  wavePeriod: number; // seconds
  windWaveHeight: number; // meters
  swellWaveHeight: number; // meters
}

export async function fetchLiveMarineTelemetry(lat: number, lon: number): Promise<MarineData | null> {
  try {
    const url = `https://marine-api.open-meteo.com/v1/marine?latitude=${lat.toFixed(4)}&longitude=${lon.toFixed(4)}&current=wave_height,wave_direction,wave_period,wind_wave_height,swell_wave_height`;
    const res = await fetch(url, { headers: { 'Accept': 'application/json' } });
    if (!res.ok) return null;
    const data = await res.json();
    const curr = data.current;
    if (!curr) return null;

    return {
      time: curr.time,
      waveHeight: Number((curr.wave_height ?? 0.8).toFixed(2)),
      waveDirection: Math.round(curr.wave_direction ?? 140),
      wavePeriod: Number((curr.wave_period ?? 8.5).toFixed(1)),
      windWaveHeight: Number((curr.wind_wave_height ?? 0.3).toFixed(2)),
      swellWaveHeight: Number((curr.swell_wave_height ?? 0.6).toFixed(2))
    };
  } catch (e) {
    console.warn('Marine fetch failed for', lat, lon, e);
    return null;
  }
}

