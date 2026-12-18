import { LiveWeatherSourceItem } from '../types/metar';

export const FREE_LIVE_WEATHER_SOURCES: LiveWeatherSourceItem[] = [
  {
    id: 'noaa-gfs-r2',
    name: 'NOAA GFS 0.25° High-Resolution Global Numerical Model (R2 Sync)',
    agency: 'NOAA NCEP NOMADS (US Government Public Domain)',
    flag: '🇺🇸',
    category: 'Atmospheric Model',
    updateFrequency: 'Every 6 Hours (00Z/06Z/12Z/18Z Assimilation)',
    dataPoints: [
      '2m Surface Temperature & Humidity',
      'Up to 15-Day Daily Model Guidance',
      'Precipitation Rate (mm/h) & Rainfall Accumulation',
      '10m U/V Wind Vectors & Speeds',
      'Total Cloud Cover (%) & CAPE Convection Index'
    ],
    status: 'operational',
    latencyMs: 45,
    costTier: '100% Free & Open Access',
    description: 'Pre-synced NOAA Global Forecast System (GFS) 0.25° gridded datasets (US Public Domain) served via Weather Spectrum R2 storage for rapid Pan-India forecasts and WebGL map rendering.',
    endpoint: 'https://radar-data.weatherspectrum.in/manifest.json'
  },
  {
    id: 'met-norway',
    name: 'MET Norway Locationforecast 2.0 Global NWP API',
    agency: 'Norwegian Meteorological Institute & ECMWF Open Data (CC BY 4.0)',
    flag: '🇳🇴',
    category: 'Atmospheric Model',
    updateFrequency: 'Hourly Edge-Cached Forecast Assimilation',
    dataPoints: [
      '2m Temperature, Dew Point & Humidity',
      'Mean Sea Level Pressure (hPa)',
      'Wind Speed & Wind Direction (°)',
      'Up to 10-Day Timeseries Guidance',
      'Cloud Area Fraction & Precipitation'
    ],
    status: 'operational',
    latencyMs: 95,
    costTier: '100% Free & Open Access',
    description: 'High-reliability global point numerical weather prediction licensed under Creative Commons Attribution 4.0 International (CC BY 4.0), commercial-safe with attribution.',
    endpoint: '/api/weather'
  },
  {
    id: 'noaa-gfs-radar',
    name: 'NOAA GFS / NASA GPM / JAXA / EUMETSAT Satellite & Precipitation Composite',
    agency: 'NOAA, NASA GES DISC, JAXA & EUMETSAT Open Feeds',
    flag: '🛰️',
    category: 'Precipitation Map',
    updateFrequency: 'R2 Tile & Raster Manifest Sync',
    dataPoints: [
      'Derived Convective Rain Reflectivity & Precipitation',
      'Self-Hosted WebGL GPU Precipitation & Cloud Tiles',
      'NOAA GFS / JAXA GSMaP / EUMETSAT Satellite Compatibility',
      '100% Commercial-Safe Open Feeds'
    ],
    status: 'operational',
    latencyMs: 70,
    costTier: '100% Free & Open Access',
    description: 'Commercial-free map precipitation and cloud layers driven by self-hosted R2 rasters and open meteorological satellite/NWP pipelines.',
    endpoint: 'https://radar-data.weatherspectrum.in/manifest.json'
  },
  {
    id: 'nasa-geos-cf-aqi',
    name: 'NASA GMAO GEOS-CF v2 Global Air Quality Forecast',
    agency: 'NASA Global Modeling and Assimilation Office (US Public Domain)',
    flag: '🌬️',
    category: 'Air Quality',
    updateFrequency: 'Hourly 0.25° Global Chemistry Assimilation',
    dataPoints: [
      'Surface PM2.5 & PM10 Mass Concentration (µg/m³)',
      'NO₂, O₃, SO₂ & CO Atmospheric Chemistry',
      'Indian CPCB NAQI Sub-Index Calculation',
      '100% Free & Public Domain (17 USC §105)'
    ],
    status: 'operational',
    latencyMs: 120,
    costTier: '100% Free & Open Access',
    description: 'Hourly global atmospheric composition model providing verified PM2.5, PM10, NO₂, O₃, SO₂, and CO telemetry across all monitored Indian cities without API restrictions.',
    endpoint: '/api/aqi'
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
    description: 'Automated global seismometer array (Public Domain) detecting tectonic rupture events across the Indian sub-plate boundary, Andaman Arc, and Indian Ocean basin.',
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
    description: 'Spaceborne thermal radiometers (US Public Domain) pinpointing active heat sources and agricultural biomass burning across the Indian subcontinent.',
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

export async function fetchLiveMarineTelemetry(_lat: number, _lon: number): Promise<MarineData | null> {
  // Commercial-safe marine wave endpoint not yet populated in R2; never call non-commercial third-party APIs or return synthetic values.
  return null;
}

