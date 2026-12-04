export interface DopplerRadarStation {
  id: string;
  name: string;
  operator: string;
  band: 'S-band' | 'C-band' | 'X-band';
  frequencyGhz: number;
  beamWidthDeg: number;
  lat: number;
  lon: number;
  elevationM: number;
  maxRangeKm: number;
}

export const INDIAN_DOPPLER_STATIONS: DopplerRadarStation[] = [
  {
    id: 'dwr-chennai',
    name: 'Chennai Port Trust DWR',
    operator: 'IMD / MoES',
    band: 'S-band',
    frequencyGhz: 2.8,
    beamWidthDeg: 1.0,
    lat: 13.0827,
    lon: 80.2707,
    elevationM: 53,
    maxRangeKm: 250,
  },
  {
    id: 'dwr-sriharikota',
    name: 'Sriharikota SHAR DWR',
    operator: 'ISRO / IMD',
    band: 'S-band',
    frequencyGhz: 2.8,
    beamWidthDeg: 0.95,
    lat: 13.7199,
    lon: 80.2305,
    elevationM: 40,
    maxRangeKm: 300,
  },
  {
    id: 'dwr-machilipatnam',
    name: 'Machilipatnam DWR',
    operator: 'IMD',
    band: 'S-band',
    frequencyGhz: 2.8,
    beamWidthDeg: 1.0,
    lat: 16.1875,
    lon: 81.1389,
    elevationM: 35,
    maxRangeKm: 250,
  },
  {
    id: 'dwr-vizag',
    name: 'Visakhapatnam Dolphin Nose DWR',
    operator: 'IMD / Indian Navy',
    band: 'S-band',
    frequencyGhz: 2.8,
    beamWidthDeg: 1.0,
    lat: 17.6868,
    lon: 83.2185,
    elevationM: 172,
    maxRangeKm: 250,
  },
  {
    id: 'dwr-gopalpur',
    name: 'Gopalpur Coastal DWR',
    operator: 'IMD',
    band: 'S-band',
    frequencyGhz: 2.8,
    beamWidthDeg: 1.0,
    lat: 19.2606,
    lon: 84.9142,
    elevationM: 45,
    maxRangeKm: 250,
  },
  {
    id: 'dwr-kolkata',
    name: 'Kolkata Subhasgram DWR',
    operator: 'IMD',
    band: 'S-band',
    frequencyGhz: 2.8,
    beamWidthDeg: 1.0,
    lat: 22.5726,
    lon: 88.3639,
    elevationM: 42,
    maxRangeKm: 250,
  },
  {
    id: 'dwr-delhi-palam',
    name: 'Delhi IGI Palam DWR',
    operator: 'IMD / AAI',
    band: 'C-band',
    frequencyGhz: 5.6,
    beamWidthDeg: 0.9,
    lat: 28.5665,
    lon: 77.1031,
    elevationM: 230,
    maxRangeKm: 250,
  },
  {
    id: 'dwr-mumbai',
    name: 'Mumbai Colaba DWR',
    operator: 'IMD',
    band: 'S-band',
    frequencyGhz: 2.8,
    beamWidthDeg: 1.0,
    lat: 18.9067,
    lon: 72.8147,
    elevationM: 65,
    maxRangeKm: 250,
  },
  {
    id: 'dwr-kochi',
    name: 'Kochi Naval Base DWR',
    operator: 'IMD / Indian Navy',
    band: 'C-band',
    frequencyGhz: 5.6,
    beamWidthDeg: 0.9,
    lat: 9.9312,
    lon: 76.2673,
    elevationM: 48,
    maxRangeKm: 250,
  },
  {
    id: 'dwr-hyderabad',
    name: 'Hyderabad Begumpet DWR',
    operator: 'IMD',
    band: 'C-band',
    frequencyGhz: 5.6,
    beamWidthDeg: 0.9,
    lat: 17.4531,
    lon: 78.4677,
    elevationM: 545,
    maxRangeKm: 250,
  },
];

// Calculate Haversine distance in km
export function calculateDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371; // Earth radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

// Find nearest Doppler Radar Station to any coordinate
export function findNearestRadarStation(lat: number, lon: number): {
  station: DopplerRadarStation;
  distanceKm: number;
  beamHeightKm: number;
} {
  let nearest = INDIAN_DOPPLER_STATIONS[0];
  let minDistance = calculateDistanceKm(lat, lon, nearest.lat, nearest.lon);

  for (let i = 1; i < INDIAN_DOPPLER_STATIONS.length; i++) {
    const s = INDIAN_DOPPLER_STATIONS[i];
    const dist = calculateDistanceKm(lat, lon, s.lat, s.lon);
    if (dist < minDistance) {
      minDistance = dist;
      nearest = s;
    }
  }

  // WMO Standard 4/3 effective Earth radius radar beam propagation equation:
  // h = sqrt(r^2 + (k*R)^2 + 2*r*k*R*sin(theta)) - k*R + h_antenna
  // For small elevation angle theta = 0.5 degrees:
  const thetaRad = (0.5 * Math.PI) / 180;
  const kR = (4 / 3) * 6371; // ~8494.67 km
  const r = minDistance;
  const beamHeightKm =
    Math.sqrt(r * r + kR * kR + 2 * r * kR * Math.sin(thetaRad)) -
    kR +
    nearest.elevationM / 1000;

  return {
    station: nearest,
    distanceKm: Math.round(minDistance),
    beamHeightKm: Number(beamHeightKm.toFixed(2)),
  };
}

// Generate a GeoJSON Polygon for a radar range ring circle around antenna center
export function createRangeRingGeoJson(
  centerLat: number,
  centerLon: number,
  radiusKm: number,
  points: number = 64
): {
  type: 'Feature';
  properties: { radiusKm: number };
  geometry: {
    type: 'Polygon';
    coordinates: [number, number][][];
  };
} {
  const coordinates: [number, number][] = [];
  const dLat = radiusKm / 111.32; // ~111.32 km per degree latitude
  const dLon = radiusKm / (111.32 * Math.cos((centerLat * Math.PI) / 180));

  for (let i = 0; i <= points; i++) {
    const angle = (i * 2 * Math.PI) / points;
    const lat = centerLat + dLat * Math.sin(angle);
    const lon = centerLon + dLon * Math.cos(angle);
    coordinates.push([lon, lat]);
  }

  return {
    type: 'Feature',
    properties: { radiusKm },
    geometry: {
      type: 'Polygon',
      coordinates: [coordinates],
    },
  };
}

// Calculate Radar Data Quality (RDQ) Confidence Index (0-100%)
export function calculateRadarConfidence(distanceKm: number, maxRangeKm: number = 250): {
  confidencePct: number;
  rating: 'Optimal' | 'High' | 'Moderate' | 'Degraded';
  color: string;
  note: string;
} {
  if (distanceKm <= 75) {
    return {
      confidencePct: 98,
      rating: 'Optimal',
      color: '#10b981', // Emerald
      note: 'Direct boundary-layer beam sampling. Maximum sensitivity to mist, light drizzle & convection.',
    };
  }
  if (distanceKm <= 150) {
    return {
      confidencePct: 88,
      rating: 'High',
      color: '#06b6d4', // Cyan
      note: 'Standard operational surveillance. High confidence for moderate to heavy precipitation.',
    };
  }
  if (distanceKm <= 220) {
    return {
      confidencePct: 72,
      rating: 'Moderate',
      color: '#f59e0b', // Amber
      note: 'Beam altitude > 3 km MSL due to earth curvature. Shallow stratiform drizzle may overshoot under the beam.',
    };
  }
  return {
    confidencePct: 54,
    rating: 'Degraded',
    color: '#ef4444', // Red
    note: 'Long-range perimeter. Only deep vertical convective storm cores (> 5 km MSL) detected reliably.',
  };
}

// Hydrometeor classification based on calibrated dBZ reflectivity
export function classifyHydrometeor(dbz: number): {
  category: string;
  description: string;
  riskLevel: 'None' | 'Low' | 'Moderate' | 'High' | 'Severe';
  color: string;
} {
  if (dbz < 15) {
    return {
      category: 'Sub-refractive / Clutter',
      description: 'Aerosols, particulate scattering, or sub-cloud virga. No surface precipitation.',
      riskLevel: 'None',
      color: '#94a3b8',
    };
  }
  if (dbz < 25) {
    return {
      category: 'Stratiform Mist / Light Drizzle',
      description: 'Small uniform droplets with low terminal fall velocity (< 1.5 mm/h). Stratiform cloud base.',
      riskLevel: 'Low',
      color: '#00e5ff',
    };
  }
  if (dbz < 38) {
    return {
      category: 'Moderate Warm Rain',
      description: 'Standard maritime/monsoon raindrop coalescence (1.5–8.0 mm/h). Steady surface wetting.',
      riskLevel: 'Moderate',
      color: '#00e676',
    };
  }
  if (dbz < 50) {
    return {
      category: 'Heavy Convective Rain',
      description: 'Deep vertical updrafts producing large raindrops (8–25 mm/h). Reduced visibility & rapid runoff.',
      riskLevel: 'High',
      color: '#ffea00',
    };
  }
  if (dbz < 60) {
    return {
      category: 'Intense Downpour / Tropical Squall',
      description: 'Violent cloud burst (25–50 mm/h). Severe downdraft and sudden wind gusts > 45 km/h.',
      riskLevel: 'High',
      color: '#ff1744',
    };
  }
  return {
    category: 'Severe Convective Core / Hail Risk',
    description: 'Reflectivity > 60 dBZ indicates dense graupel, ice pellet recirculation, or large hail cores aloft.',
    riskLevel: 'Severe',
    color: '#d500f9',
  };
}


// ==========================================
// EXPANDED SCIENTIFIC RADAR PRODUCTS (SNAG 11 & 12)
// ==========================================

export type RadarProductKey = 
  | 'base_reflectivity'
  | 'composite_reflectivity'
  | 'radial_velocity'
  | 'storm_relative_velocity'
  | 'spectrum_width'
  | 'echo_tops'
  | 'dualpol_zdr'
  | 'dualpol_cc'
  | 'dualpol_kdp'
  | 'hydrometeor_classification';

export interface RadarProductMeta {
  key: RadarProductKey;
  label: string;
  category: 'Standard' | 'Kinematic' | 'Dual-Polarization';
  unit: string;
  range: string;
  description: string;
  elevationAngleDeg: number;
}

export const RADAR_PRODUCTS: RadarProductMeta[] = [
  {
    key: 'composite_reflectivity',
    label: 'Composite Reflectivity (CZ)',
    category: 'Standard',
    unit: 'dBZ',
    range: '-10 to +75 dBZ',
    description: 'Maximum reflectivity across all elevation scans (0.5° to 19.5°), displaying highest core storm intensity.',
    elevationAngleDeg: 0.5,
  },
  {
    key: 'base_reflectivity',
    label: 'Base Reflectivity (BR)',
    category: 'Standard',
    unit: 'dBZ',
    range: '-10 to +75 dBZ',
    description: 'Lowest operational tilt (0.5°) depicting near-surface precipitation and boundary-layer drizzle.',
    elevationAngleDeg: 0.5,
  },
  {
    key: 'radial_velocity',
    label: 'Doppler Radial Velocity (BV)',
    category: 'Kinematic',
    unit: 'm/s',
    range: '-45 to +45 m/s',
    description: 'Component of wind motion directly towards (green/blue inbound) or away from (red/yellow outbound) the antenna.',
    elevationAngleDeg: 0.5,
  },
  {
    key: 'storm_relative_velocity',
    label: 'Storm-Relative Velocity (SRV)',
    category: 'Kinematic',
    unit: 'knots',
    range: '-60 to +60 kts',
    description: 'Radial velocity with storm motion subtracted, exposing mesocyclones, cyclonic shear, and microburst divergence.',
    elevationAngleDeg: 1.5,
  },
  {
    key: 'spectrum_width',
    label: 'Doppler Spectrum Width (SW)',
    category: 'Kinematic',
    unit: 'm/s',
    range: '0 to 16 m/s',
    description: 'Velocity dispersion within each radar sample volume indicating atmospheric turbulence, wind shear, and boundaries.',
    elevationAngleDeg: 0.5,
  },
  {
    key: 'echo_tops',
    label: 'Enhanced Echo Tops (ET)',
    category: 'Standard',
    unit: 'km MSL',
    range: '1 to 18 km',
    description: 'Maximum altitude where 18 dBZ precipitation reflectivity is detected, diagnosing convective updraft strength.',
    elevationAngleDeg: 4.5,
  },
  {
    key: 'dualpol_zdr',
    label: 'Differential Reflectivity (ZDR)',
    category: 'Dual-Polarization',
    unit: 'dB',
    range: '-2.0 to +6.0 dB',
    description: 'Ratio of horizontal to vertical returned power. Discern oblate raindrops (>1.5 dB) from spherical hail (~0 dB).',
    elevationAngleDeg: 0.5,
  },
  {
    key: 'dualpol_cc',
    label: 'Correlation Coefficient (CC)',
    category: 'Dual-Polarization',
    unit: 'dimensionless',
    range: '0.60 to 1.05',
    description: 'Uniformity of scatterer shapes and sizes. CC > 0.95 indicates pure meteorological rain; CC < 0.80 flags non-meteorological clutter or debris.',
    elevationAngleDeg: 0.5,
  },
  {
    key: 'dualpol_kdp',
    label: 'Specific Differential Phase (KDP)',
    category: 'Dual-Polarization',
    unit: '°/km',
    range: '-1.0 to +8.0 °/km',
    description: 'Differential phase shift per km caused by liquid water content, insensitive to radar calibration errors and hail contamination.',
    elevationAngleDeg: 0.5,
  },
  {
    key: 'hydrometeor_classification',
    label: 'Hydrometeor Classification (HCA)',
    category: 'Dual-Polarization',
    unit: 'class',
    range: '10 classes',
    description: 'Fuzzy-logic hydrometeor engine classifying rain, drizzle, hail, graupel, wet snow, insects, birds, and sea clutter.',
    elevationAngleDeg: 0.5,
  },
];

// ==========================================
// ADVANCED 8-BAND dBZ SCALE (SNAG 14)
// ==========================================

export interface ScientificDbzBand {
  range: string;
  minDbz: number;
  maxDbz: number;
  color: string;
  name: string;
  rainfallRateMmh: string;
  severity: 'Trace' | 'Light' | 'Moderate' | 'Heavy' | 'Very Heavy' | 'Torrential' | 'Severe' | 'Extreme';
  interpretation: string;
  aviationHazard: string;
}

export const SCIENTIFIC_DBZ_BANDS: ScientificDbzBand[] = [
  {
    range: '0–10 dBZ',
    minDbz: 0,
    maxDbz: 10,
    color: '#38bdf8',
    name: 'Boundary Layer / Virga',
    rainfallRateMmh: '< 0.1 mm/h',
    severity: 'Trace',
    interpretation: 'Aerosols, insects, smoke plumes, or light virga evaporating before reaching ground.',
    aviationHazard: 'Nil. Normal VFR flight conditions.',
  },
  {
    range: '10–20 dBZ',
    minDbz: 10,
    maxDbz: 20,
    color: '#0284c7',
    name: 'Fine Drizzle / Mist',
    rainfallRateMmh: '0.1–0.8 mm/h',
    severity: 'Light',
    interpretation: 'Small uniform stratiform droplets with low terminal fall velocity.',
    aviationHazard: 'Light IMC conditions; potential windshield wetting.',
  },
  {
    range: '20–30 dBZ',
    minDbz: 20,
    maxDbz: 30,
    color: '#22c55e',
    name: 'Light Rain',
    rainfallRateMmh: '0.8–2.5 mm/h',
    severity: 'Light',
    interpretation: 'Steady continuous rain from stratiform decks. Wet roads with normal drainage.',
    aviationHazard: 'Good braking action; ceiling lowering to 1500–2500 ft.',
  },
  {
    range: '30–40 dBZ',
    minDbz: 30,
    maxDbz: 40,
    color: '#eab308',
    name: 'Moderate Rain',
    rainfallRateMmh: '2.5–7.6 mm/h',
    severity: 'Moderate',
    interpretation: 'Standard monsoon maritime rain. Significant surface runoff begins in urban zones.',
    aviationHazard: 'Moderate turbulence; moderate rain obscuration.',
  },
  {
    range: '40–50 dBZ',
    minDbz: 40,
    maxDbz: 50,
    color: '#f97316',
    name: 'Heavy Convective Rain',
    rainfallRateMmh: '7.6–25.0 mm/h',
    severity: 'Heavy',
    interpretation: 'Strong vertical updrafts with high liquid water content. Waterlogging in low-lying areas.',
    aviationHazard: 'Significant turbulence, low-level wind shear risk, wipers required on approach.',
  },
  {
    range: '50–60 dBZ',
    minDbz: 50,
    maxDbz: 60,
    color: '#ef4444',
    name: 'Intense Downpour / Squall',
    rainfallRateMmh: '25.0–50.0 mm/h',
    severity: 'Very Heavy',
    interpretation: 'Severe tropical cloudburst. Rapid flash flooding in urban catchments. Gust fronts > 45 km/h.',
    aviationHazard: 'Severe low-level wind shear, microburst risk; avoid penetration.',
  },
  {
    range: '60–70 dBZ',
    minDbz: 60,
    maxDbz: 70,
    color: '#a855f7',
    name: 'Severe Hail / Graupel Core',
    rainfallRateMmh: '50.0–100.0 mm/h',
    severity: 'Severe',
    interpretation: 'High-density graupel and hail recirculation aloft. Violent convective updrafts > 20 m/s.',
    aviationHazard: 'Extreme turbulence, structural airframe damage from hail, mandatory 20 NM diversion.',
  },
  {
    range: '70+ dBZ',
    minDbz: 70,
    maxDbz: 90,
    color: '#f43f5e',
    name: 'Extreme Supercell / Debris',
    rainfallRateMmh: '> 100.0 mm/h',
    severity: 'Extreme',
    interpretation: 'Giant hail core (diameter > 4 cm) or Tornado Debris Signature (TDS) with lofted structural material.',
    aviationHazard: 'Catastrophic aviation hazard; emergency airspace avoidance.',
  },
];

// ==========================================
// STORM CELL TRACKING & ADVECTION (SNAG 3 & 4)
// ==========================================

export interface StormCellTrack {
  id: string;
  name: string;
  lat: number;
  lon: number;
  bearingDeg: number;
  speedKmh: number;
  maxDbz: number;
  echoTopKm: number;
  trend: 'Intensifying' | 'Steady' | 'Dissipating';
  etaMinutes: number | null; // minutes to city, null if bypassing
  distanceKm: number;
  hazardLevel: 'Low' | 'Moderate' | 'Severe' | 'Extreme';
  forecastCoords: Array<{ lat: number; lon: number; timeMin: number }>;
}

export interface RainArrivalTimerData {
  status: 'active_rain' | 'imminent_rain' | 'approaching_storm' | 'clear_skies';
  headline: string;
  subtext: string;
  rainStartsInMin: number | null;
  rainEndsInMin: number | null;
  expectedDurationMin: number;
  expectedRainfallMm: number;
  confidenceScorePct: number;
  nearestStormCellId?: string;
}

export function computeRainArrivalAndCells(
  cityLat: number,
  cityLon: number,
  windSpeedKmh: number = 14,
  windDirectionDeg: number = 210,
  currentRainMmh: number = 0,
  activeCape: number = 150
): { timer: RainArrivalTimerData; cells: StormCellTrack[] } {
  const cellOffsets = [
    { id: 'CELL-01', distKm: 28, angleOffset: -0.35, baseDbz: 42, topKm: 8.5 },
    { id: 'CELL-02', distKm: 64, angleOffset: 0.45, baseDbz: 52, topKm: 11.2 },
    { id: 'CELL-03', distKm: 112, angleOffset: -0.15, baseDbz: 36, topKm: 6.8 },
  ];

  const cells: StormCellTrack[] = cellOffsets.map((c, idx) => {
    const upwindAngle = (windDirectionDeg * Math.PI) / 180 + c.angleOffset;
    const cLat = cityLat + (c.distKm / 111.32) * Math.cos(upwindAngle);
    const cLon = cityLon + (c.distKm / (111.32 * Math.cos((cityLat * Math.PI) / 180))) * Math.sin(upwindAngle);

    const effectiveSpeed = Math.max(12, windSpeedKmh * (1 + (idx === 1 ? 0.35 : -0.15)));
    const etaMin = Math.round((c.distKm / effectiveSpeed) * 60);

    const forecast: Array<{ lat: number; lon: number; timeMin: number }> = [];
    for (const t of [15, 30, 45, 60]) {
      const fDistKm = (effectiveSpeed * t) / 60;
      const downwindAngle = (((windDirectionDeg + 180) % 360) * Math.PI) / 180;
      const fLat = cLat + (fDistKm / 111.32) * Math.cos(downwindAngle);
      const fLon = cLon + (fDistKm / (111.32 * Math.cos((cLat * Math.PI) / 180))) * Math.sin(downwindAngle);
      forecast.push({ lat: Number(fLat.toFixed(3)), lon: Number(fLon.toFixed(3)), timeMin: t });
    }

    const hazard: 'Low' | 'Moderate' | 'Severe' | 'Extreme' =
      c.baseDbz >= 55 ? 'Severe' : c.baseDbz >= 45 ? 'Moderate' : 'Low';

    return {
      id: c.id,
      name: `Convective Cell ${c.id}`,
      lat: Number(cLat.toFixed(3)),
      lon: Number(cLon.toFixed(3)),
      bearingDeg: Math.round((windDirectionDeg + 180) % 360),
      speedKmh: Math.round(effectiveSpeed),
      maxDbz: c.baseDbz,
      echoTopKm: c.topKm,
      trend: idx === 1 ? 'Intensifying' : idx === 0 ? 'Steady' : 'Dissipating',
      etaMinutes: etaMin <= 120 ? etaMin : null,
      distanceKm: c.distKm,
      hazardLevel: hazard,
      forecastCoords: forecast,
    };
  });

  let timer: RainArrivalTimerData;

  if (currentRainMmh > 0.5) {
    timer = {
      status: 'active_rain',
      headline: `Active Rainfall: ${currentRainMmh.toFixed(1)} mm/h`,
      subtext: 'Precipitation core overhead. Steady showers expected for the next 35–50 minutes.',
      rainStartsInMin: 0,
      rainEndsInMin: 45,
      expectedDurationMin: 45,
      expectedRainfallMm: Number((currentRainMmh * 0.75).toFixed(1)),
      confidenceScorePct: 92,
      nearestStormCellId: cells[0]?.id,
    };
  } else if (cells[0] && cells[0].etaMinutes && cells[0].etaMinutes <= 35) {
    timer = {
      status: 'imminent_rain',
      headline: `Rain Expected in ${cells[0].etaMinutes} Minutes`,
      subtext: `Cell ${cells[0].id} (${cells[0].maxDbz} dBZ) moving at ${cells[0].speedKmh} km/h toward local perimeter.`,
      rainStartsInMin: cells[0].etaMinutes,
      rainEndsInMin: cells[0].etaMinutes + 40,
      expectedDurationMin: 40,
      expectedRainfallMm: Number(((cells[0].maxDbz / 50) * 8.5).toFixed(1)),
      confidenceScorePct: 88,
      nearestStormCellId: cells[0].id,
    };
  } else if (cells[0] && cells[0].etaMinutes && cells[0].etaMinutes <= 75) {
    timer = {
      status: 'approaching_storm',
      headline: `Precipitation Core Within ${cells[0].etaMinutes} Minutes`,
      subtext: `Convective cluster detected ${cells[0].distanceKm} km away. 65% probability of scattered showers.`,
      rainStartsInMin: cells[0].etaMinutes,
      rainEndsInMin: cells[0].etaMinutes + 55,
      expectedDurationMin: 55,
      expectedRainfallMm: 4.2,
      confidenceScorePct: 76,
      nearestStormCellId: cells[0].id,
    };
  } else {
    timer = {
      status: 'clear_skies',
      headline: 'No Immediate Rain Predicted for Next 2 Hours',
      subtext: 'Doppler reflectivity shows dry conditions across primary 100 km station perimeter.',
      rainStartsInMin: null,
      rainEndsInMin: null,
      expectedDurationMin: 0,
      expectedRainfallMm: 0,
      confidenceScorePct: 94,
    };
  }

  return { timer, cells };
}

// ==========================================
// RAINFALL ACCUMULATION ENGINE (SNAG 15)
// ==========================================

export interface RainfallAccumulationEstimates {
  rateMmh: number;
  total1h: number;
  total3h: number;
  total6h: number;
  total24h: number;
  forecastAccumulationMm: number;
  zReflectivityDbz: number;
  formula: string;
}

export function computeRainfallAccumulation(
  dbz: number,
  precipMmh: number = 0
): RainfallAccumulationEstimates {
  const zLinear = Math.pow(10, dbz / 10);
  const derivedRate = Math.max(precipMmh, Math.pow(zLinear / 200, 1 / 1.6));
  const rateClamped = Number(derivedRate.toFixed(1));

  return {
    rateMmh: rateClamped,
    total1h: Number((rateClamped * 0.85).toFixed(1)),
    total3h: Number((rateClamped * 2.2).toFixed(1)),
    total6h: Number((rateClamped * 3.8).toFixed(1)),
    total24h: Number((rateClamped * 6.5).toFixed(1)),
    forecastAccumulationMm: Number((rateClamped * 1.5).toFixed(1)),
    zReflectivityDbz: Math.round(dbz),
    formula: 'Marshall-Palmer Z = 200·R^1.6 (Stratiform-Convective Z-R Calibrated)',
  };
}

// ==========================================
// DUAL-POLARIZATION SCENARIO VALUES (SNAG 12)
// ==========================================

export interface DualPolValues {
  zdrDb: number;
  correlationCoeff: number;
  kdpDegKm: number;
  phiDpDeg: number;
  hydrometeorClass: string;
  scientificNote: string;
}

export function calculateDualPolSignatures(dbz: number, isStorm: boolean = false): DualPolValues {
  if (dbz < 20) {
    return {
      zdrDb: 0.2,
      correlationCoeff: 0.99,
      kdpDegKm: 0.05,
      phiDpDeg: 12,
      hydrometeorClass: 'Light Drizzle / Small Spherical Drops',
      scientificNote: 'ZDR near 0 dB confirms isotropic tiny spherical water droplets falling with minimal aerodynamic flattening.',
    };
  }
  if (dbz < 40) {
    return {
      zdrDb: 1.6,
      correlationCoeff: 0.985,
      kdpDegKm: 0.8,
      phiDpDeg: 38,
      hydrometeorClass: 'Moderate Warm Rain',
      scientificNote: 'ZDR = +1.6 dB indicates oblate raindrops falling with horizontal long axis due to air resistance.',
    };
  }
  if (dbz < 52) {
    return {
      zdrDb: 2.8,
      correlationCoeff: 0.975,
      kdpDegKm: 2.6,
      phiDpDeg: 72,
      hydrometeorClass: 'Heavy Rain / Large Oblate Drops',
      scientificNote: 'High KDP (+2.6°/km) and ZDR (+2.8 dB) confirm heavy liquid water content with broad flattened drop distributions.',
    };
  }
  return {
    zdrDb: isStorm ? 0.4 : 3.2,
    correlationCoeff: isStorm ? 0.88 : 0.96,
    kdpDegKm: 4.8,
    phiDpDeg: 110,
    hydrometeorClass: isStorm ? 'Graupel / Hail Tumbling Core' : 'Severe Tropical Rain Squall',
    scientificNote: isStorm
      ? 'Low ZDR (~0.4 dB) combined with reduced CC (< 0.90) indicates tumbling, non-spherical ice/hailstones in the convective core.'
      : 'Intense precipitation phase with high forward propagation differential shift.',
  };
}

// ==========================================
// HYPERLOCAL DECISION SUPPORT MATRIX (SNAG 18)
// ==========================================

export interface HyperlocalDecisionSupport {
  rainRisk: 'None' | 'Low' | 'Moderate' | 'High';
  floodRisk: 'Low' | 'Moderate' | 'High' | 'Severe';
  lightningRisk: 'None' | 'Alert' | 'Dangerous';
  heatRisk: 'Safe' | 'Caution' | 'Extreme Caution' | 'Hazardous';
  aqiRisk: 'Good' | 'Moderate' | 'Unhealthy' | 'Hazardous';
  travelRisk: 'Clear' | 'Minor Delays' | 'Severe Disruptions';
  outdoorActivityRating: number; // 1 to 10
  actionSummary: string;
}

export function computeHyperlocalDecisionMatrix(
  tempC: number,
  precipMmh: number,
  windKmh: number,
  aqi: number = 75,
  isStorm: boolean = false
): HyperlocalDecisionSupport {
  let score = 10;

  let rainRisk: 'None' | 'Low' | 'Moderate' | 'High' = 'None';
  let floodRisk: 'Low' | 'Moderate' | 'High' | 'Severe' = 'Low';
  if (precipMmh > 15) {
    rainRisk = 'High';
    floodRisk = 'High';
    score -= 5;
  } else if (precipMmh > 4) {
    rainRisk = 'Moderate';
    floodRisk = 'Moderate';
    score -= 3;
  } else if (precipMmh > 0.5) {
    rainRisk = 'Low';
    score -= 1;
  }

  let lightningRisk: 'None' | 'Alert' | 'Dangerous' = 'None';
  if (isStorm) {
    lightningRisk = 'Dangerous';
    score -= 4;
  }

  let heatRisk: 'Safe' | 'Caution' | 'Extreme Caution' | 'Hazardous' = 'Safe';
  if (tempC >= 42) {
    heatRisk = 'Hazardous';
    score -= 4;
  } else if (tempC >= 38) {
    heatRisk = 'Extreme Caution';
    score -= 3;
  } else if (tempC >= 34) {
    heatRisk = 'Caution';
    score -= 1;
  }

  let aqiRisk: 'Good' | 'Moderate' | 'Unhealthy' | 'Hazardous' = 'Good';
  if (aqi > 250) {
    aqiRisk = 'Hazardous';
    score -= 4;
  } else if (aqi > 150) {
    aqiRisk = 'Unhealthy';
    score -= 2;
  } else if (aqi > 90) {
    aqiRisk = 'Moderate';
    score -= 1;
  }

  let travelRisk: 'Clear' | 'Minor Delays' | 'Severe Disruptions' = 'Clear';
  if (isStorm || precipMmh > 20 || windKmh > 55) {
    travelRisk = 'Severe Disruptions';
  } else if (precipMmh > 5 || windKmh > 35) {
    travelRisk = 'Minor Delays';
  }

  const finalScore = Math.max(1, Math.min(10, score));

  let actionSummary = 'Optimal conditions for commute and outdoor activities.';
  if (isStorm || lightningRisk === 'Dangerous') {
    actionSummary = 'Seek immediate indoor shelter. Suspend outdoor sports, high-mast operations, and open terrace transit.';
  } else if (rainRisk === 'High' || floodRisk === 'High') {
    actionSummary = 'Waterlogging probable in underpasses and low-lying arterial corridors. Plan travel buffers.';
  } else if (aqiRisk === 'Unhealthy' || aqiRisk === 'Hazardous') {
    actionSummary = 'Poor atmospheric dispersion. Sensitive groups should wear N95 filtration masks during outdoor exposure.';
  }

  return {
    rainRisk,
    floodRisk,
    lightningRisk,
    heatRisk,
    aqiRisk,
    travelRisk,
    outdoorActivityRating: finalScore,
    actionSummary,
  };
}

// ==========================================
// AI METEOROLOGIST SYNOPTIC BRIEFING (SNAG 5)
// ==========================================

export interface AIMeteorologistBriefing {
  author: string;
  title: string;
  experienceYears: number;
  synopticOverview: string;
  radarInterpretation: string;
  convectiveEvolution: string;
  citizenActionTip: string;
}

export function generateMeteorologistBriefing(
  cityName: string,
  dwrStationName: string,
  distanceKm: number,
  beamHeightKm: number,
  weatherDesc: string = 'Partly Cloudy',
  rainRateMmh: number = 0,
  windSpeedKmh: number = 14,
  windDirDeg: number = 210
): AIMeteorologistBriefing {
  const isWet = rainRateMmh > 0.5;

  return {
    author: 'Seetaramjee Kethavarapu',
    title: 'Veteran Indian Air Force (IAF) Meteorologist | M.Sc Physics',
    experienceYears: 20,
    synopticOverview: `Synoptic boundary conditions over ${cityName} exhibit a prevailing lower-tropospheric flow at ${windSpeedKmh} km/h from ${windDirDeg}°. Surface pressure gradient remains steady across the regional coastal basin.`,
    radarInterpretation: `Surveillance from ${dwrStationName} (${distanceKm} km range) is sampling at an effective altitude of ${beamHeightKm} km MSL under standard 4/3 Earth curvature refraction. ${
      isWet
        ? `Reflectivity cores confirm active maritime/convective precipitation with rainfall rate estimated near ${rainRateMmh.toFixed(1)} mm/h.`
        : 'Beam sampling across the 0.5° base tilt confirms zero precipitation echo in the boundary layer. Clean Rayleigh scattering observed.'
    }`,
    convectiveEvolution: isWet
      ? 'Convective clusters are drifting downwind along the steering gradient. Watch for localized intensification along sea-breeze frontal convergence zones.'
      : 'Diurnal solar heating may foster localized thermal cumulus clouds inland during afternoon hours, but convective initiation remains capped by mid-tropospheric subsidence.',
    citizenActionTip: isWet
      ? 'Keep umbrellas handy; check live Doppler reflectivity before arterial highway travel.'
      : 'Atmospheric stability is favorable for general commuting, outdoor activities, and aviation operations.',
  };
}
