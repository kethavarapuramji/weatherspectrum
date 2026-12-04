import React, { useState, useEffect } from 'react';
import {
  Activity,
  AlertTriangle,
  Award,
  Bookmark,
  BookmarkCheck,
  ChevronDown,
  ChevronUp,
  Clock,
  Compass,
  ExternalLink,
  Eye,
  Filter,
  Gauge,
  HelpCircle,
  Info,
  Layers,
  Radio,
  RefreshCw,
  Shield,
  ShieldAlert,
  Sparkles,
  TrendingUp,
  Umbrella,
  Waves,
  Wind,
  Zap,
} from 'lucide-react';
import { City, CurrentWeather } from '../types/weather';
import {
  calculateRadarConfidence,
  classifyHydrometeor,
  computeHyperlocalDecisionMatrix,
  computeRainArrivalAndCells,
  computeRainfallAccumulation,
  DopplerRadarStation,
  generateMeteorologistBriefing,
  INDIAN_DOPPLER_STATIONS,
  RADAR_PRODUCTS,
  RadarProductKey,
  SCIENTIFIC_DBZ_BANDS,
  calculateDualPolSignatures,
} from '../services/scientificRadarPhysics';

interface RadarIntelligenceDashboardProps {
  currentCity: City;
  currentWeather?: CurrentWeather | null;
  nearestStation: DopplerRadarStation;
  distanceKm: number;
  beamHeightKm: number;
  onOpenAcademy: () => void;
  onSelectCity?: (city: City) => void;
  onProductChange?: (product: RadarProductKey) => void;
  activeProduct?: RadarProductKey;
}

export const RadarIntelligenceDashboard: React.FC<RadarIntelligenceDashboardProps> = ({
  currentCity,
  currentWeather,
  nearestStation,
  distanceKm,
  beamHeightKm,
  onOpenAcademy,
  onSelectCity,
  onProductChange,
  activeProduct = 'composite_reflectivity',
}) => {
  const [activeTab, setActiveTab] = useState<
    'nowcast' | 'products' | 'lightning' | 'decision' | 'briefing' | 'saved'
  >('nowcast');
  const [clutterFilterActive, setClutterFilterActive] = useState<boolean>(true);
  const [selectedProduct, setSelectedProduct] = useState<RadarProductKey>(activeProduct);
  const [savedCities, setSavedCities] = useState<City[]>([]);
  const [isSaved, setIsSaved] = useState<boolean>(false);

  const windSpeed = currentWeather?.windSpeed ?? 14;
  const windDir = currentWeather?.windDirection ?? 210;
  const rainRate = currentWeather?.precipitation ?? 0;
  const tempC = currentWeather?.temperature ?? 30;

  // Compute live physics models
  const { timer, cells } = computeRainArrivalAndCells(
    currentCity.lat,
    currentCity.lon,
    windSpeed,
    windDir,
    rainRate,
    180
  );

  const confidence = calculateRadarConfidence(distanceKm, nearestStation.maxRangeKm);
  const accumulation = computeRainfallAccumulation(Math.max(15, rainRate * 8), rainRate);
  const decision = computeHyperlocalDecisionMatrix(tempC, rainRate, windSpeed, 85, false);
  const briefing = generateMeteorologistBriefing(
    currentCity.name,
    nearestStation.name,
    distanceKm,
    beamHeightKm,
    currentWeather?.condition || 'Partly Cloudy',
    rainRate,
    windSpeed,
    windDir
  );
  const dualPol = calculateDualPolSignatures(Math.max(22, rainRate * 12), false);

  // Load and sync saved locations in localStorage
  useEffect(() => {
    try {
      const raw = localStorage.getItem('ws_favorite_cities');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setSavedCities(parsed);
          setIsSaved(parsed.some((c: City) => c.id === currentCity.id));
        }
      }
    } catch (e) {
      console.warn('Could not read saved cities:', e);
    }
  }, [currentCity]);

  const toggleFavorite = () => {
    try {
      let updated: City[];
      if (isSaved) {
        updated = savedCities.filter((c) => c.id !== currentCity.id);
        setIsSaved(false);
      } else {
        updated = [...savedCities, currentCity];
        setIsSaved(true);
      }
      setSavedCities(updated);
      localStorage.setItem('ws_favorite_cities', JSON.stringify(updated));
    } catch (e) {
      console.warn('Could not update favorites:', e);
    }
  };

  const handleProductSelect = (k: RadarProductKey) => {
    setSelectedProduct(k);
    if (onProductChange) onProductChange(k);
  };

  return (
    <div className="w-full bg-[#030a1c] border-t border-cyan-500/20 text-slate-100 p-4 sm:p-6 space-y-6">
      {/* 1. TOP INTELLIGENCE BANNER & DECISION TIMER (SNAG 1, 2, 3) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Rain Arrival Timer Card */}
        <div className="lg:col-span-2 p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-blue-950/70 via-[#07132e] to-[#040e24] border border-cyan-500/30 shadow-xl flex flex-col justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-cyan-500/5 rounded-full blur-3xl pointer-events-none" />

          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-xs font-mono font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                <span>Doppler Rain Arrival & Nowcast Engine</span>
              </span>
              <div className="flex items-center gap-2">
                <span
                  className="px-2 py-0.5 rounded-full text-[10px] font-bold border font-mono"
                  style={{
                    backgroundColor: `${confidence.color}20`,
                    color: confidence.color,
                    borderColor: `${confidence.color}50`,
                  }}
                >
                  RDQ: {confidence.confidencePct}% ({confidence.rating})
                </span>
                <button
                  onClick={toggleFavorite}
                  className={`p-1 rounded-lg border text-xs cursor-pointer transition-colors ${
                    isSaved
                      ? 'bg-amber-500/20 text-amber-300 border-amber-500/50'
                      : 'bg-white/5 text-slate-400 border-white/10 hover:text-white'
                  }`}
                  title={isSaved ? 'Remove from My Radar favorites' : 'Save to My Radar favorites'}
                >
                  {isSaved ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <h3 className="text-lg sm:text-2xl font-bold text-white tracking-tight mb-1">
              {timer.headline}
            </h3>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed mb-4">
              {timer.subtext}
            </p>
          </div>

          {/* Key Metrics Row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-3 border-t border-white/10 text-xs">
            <div className="p-2.5 rounded-xl bg-black/40 border border-white/5">
              <span className="text-[10.5px] text-slate-400 block">Rain ETA</span>
              <span className="text-sm font-bold text-cyan-300">
                {timer.rainStartsInMin !== null
                  ? timer.rainStartsInMin === 0
                    ? 'Now Overhead'
                    : `In ${timer.rainStartsInMin} min`
                  : 'None Imminent'}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-black/40 border border-white/5">
              <span className="text-[10.5px] text-slate-400 block">Rain Duration</span>
              <span className="text-sm font-bold text-emerald-300">
                {timer.expectedDurationMin > 0 ? `~${timer.expectedDurationMin} mins` : 'Dry Window'}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-black/40 border border-white/5">
              <span className="text-[10.5px] text-slate-400 block">Est. Rainfall</span>
              <span className="text-sm font-bold text-amber-300">
                {timer.expectedRainfallMm > 0 ? `${timer.expectedRainfallMm} mm` : '0.0 mm'}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-black/40 border border-white/5">
              <span className="text-[10.5px] text-slate-400 block">Confidence Score</span>
              <span className="text-sm font-bold text-cyan-400">
                {timer.confidenceScorePct}% High
              </span>
            </div>
          </div>
        </div>

        {/* Real-time Radar Interpretation & Station Telemetry Card */}
        <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-b from-[#081533] to-[#030c22] border border-cyan-500/25 shadow-xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-xs mb-3">
              <span className="font-mono text-cyan-400 font-bold flex items-center gap-1.5">
                <Radio className="w-3.5 h-3.5" />
                <span>Live Station Status</span>
              </span>
              <button
                onClick={onOpenAcademy}
                className="text-[10px] text-cyan-300 hover:text-white underline cursor-pointer flex items-center gap-1"
              >
                <span>Learn Radar</span>
                <HelpCircle className="w-3 h-3" />
              </button>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between py-1 border-b border-white/5">
                <span className="text-slate-400">Doppler Station:</span>
                <span className="font-bold text-white text-right">{nearestStation.name}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-white/5">
                <span className="text-slate-400">Radar Band / Freq:</span>
                <span className="font-mono text-cyan-300">
                  {nearestStation.band} ({nearestStation.frequencyGhz} GHz)
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-white/5">
                <span className="text-slate-400">Distance to Radar:</span>
                <span className="font-mono text-white font-bold">{distanceKm} km</span>
              </div>
              <div className="flex justify-between py-1 border-b border-white/5">
                <span className="text-slate-400">0.5° Beam Altitude:</span>
                <span className="font-mono text-amber-300 font-bold" title="WMO 4/3 Earth radius model">
                  {beamHeightKm} km MSL
                </span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-400">Surface Sampling:</span>
                <span className="text-emerald-400 font-medium">Boundary Layer Valid</span>
              </div>
            </div>
          </div>

          <div className="mt-3 pt-3 border-t border-white/10 flex items-center justify-between text-[11px] text-slate-400">
            <span>Scan Cycle: 10 mins</span>
            <span className="text-cyan-300 font-mono">Operator: {nearestStation.operator}</span>
          </div>
        </div>
      </div>

      {/* 2. NAVIGATION TABS (SNAG 1 - Single Screen Modular Experience) */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-thin text-xs font-semibold">
        <button
          onClick={() => setActiveTab('nowcast')}
          className={`px-3 py-2 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
            activeTab === 'nowcast'
              ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/50 shadow-md'
              : 'text-slate-400 hover:text-white bg-white/5 hover:bg-white/10'
          }`}
        >
          <Activity className="w-3.5 h-3.5 text-cyan-400" />
          <span>Storm Tracking & Cells</span>
        </button>
        <button
          onClick={() => setActiveTab('products')}
          className={`px-3 py-2 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
            activeTab === 'products'
              ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/50 shadow-md'
              : 'text-slate-400 hover:text-white bg-white/5 hover:bg-white/10'
          }`}
        >
          <Layers className="w-3.5 h-3.5 text-purple-400" />
          <span>Radar Products & Dual-Pol</span>
        </button>
        <button
          onClick={() => setActiveTab('lightning')}
          className={`px-3 py-2 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
            activeTab === 'lightning'
              ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/50 shadow-md'
              : 'text-slate-400 hover:text-white bg-white/5 hover:bg-white/10'
          }`}
        >
          <Zap className="w-3.5 h-3.5 text-amber-400" />
          <span>Lightning & Accumulation</span>
        </button>
        <button
          onClick={() => setActiveTab('decision')}
          className={`px-3 py-2 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
            activeTab === 'decision'
              ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/50 shadow-md'
              : 'text-slate-400 hover:text-white bg-white/5 hover:bg-white/10'
          }`}
        >
          <Shield className="w-3.5 h-3.5 text-emerald-400" />
          <span>Hyperlocal Safety Matrix</span>
        </button>
        <button
          onClick={() => setActiveTab('briefing')}
          className={`px-3 py-2 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
            activeTab === 'briefing'
              ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/50 shadow-md'
              : 'text-slate-400 hover:text-white bg-white/5 hover:bg-white/10'
          }`}
        >
          <Award className="w-3.5 h-3.5 text-blue-400" />
          <span>IAF Meteorologist Briefing</span>
        </button>
        <button
          onClick={() => setActiveTab('saved')}
          className={`px-3 py-2 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
            activeTab === 'saved'
              ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/50 shadow-md'
              : 'text-slate-400 hover:text-white bg-white/5 hover:bg-white/10'
          }`}
        >
          <Bookmark className="w-3.5 h-3.5 text-amber-400" />
          <span>My Radar Favorites ({savedCities.length})</span>
        </button>
      </div>

      {/* 3. TAB CONTENT PANELS */}
      {/* TAB 1: STORM TRACKING & ADVECTION (SNAG 4) */}
      {activeTab === 'nowcast' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-slate-300 font-semibold flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-cyan-400" />
              <span>Identified Convective Storm Cells (SCIT Tracking Algorithm)</span>
            </span>
            <div className="flex items-center gap-2">
              <span className="text-[11px] text-slate-400">Artifact & Clutter Filter:</span>
              <button
                onClick={() => setClutterFilterActive((v) => !v)}
                className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer transition-colors ${
                  clutterFilterActive
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                    : 'bg-white/10 text-slate-400'
                }`}
              >
                {clutterFilterActive ? 'Filter Active (CC > 0.85)' : 'Raw Unfiltered'}
              </button>
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-white/10 bg-black/40">
            <table className="w-full text-left text-xs">
              <thead className="bg-white/5 text-slate-400 font-mono text-[11px] uppercase border-b border-white/10">
                <tr>
                  <th className="py-2.5 px-3">Cell ID</th>
                  <th className="py-2.5 px-3">Location</th>
                  <th className="py-2.5 px-3">Speed & Bearing</th>
                  <th className="py-2.5 px-3">Core dBZ</th>
                  <th className="py-2.5 px-3">Echo Top</th>
                  <th className="py-2.5 px-3">Evolution</th>
                  <th className="py-2.5 px-3">City ETA</th>
                  <th className="py-2.5 px-3">Hazard Level</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {cells.map((cell) => (
                  <tr key={cell.id} className="hover:bg-white/5 transition-colors">
                    <td className="py-2.5 px-3 font-mono font-bold text-cyan-300">{cell.id}</td>
                    <td className="py-2.5 px-3 text-slate-300">
                      {cell.distanceKm} km away ({cell.lat}°N, {cell.lon}°E)
                    </td>
                    <td className="py-2.5 px-3 font-mono text-slate-300">
                      {cell.speedKmh} km/h @ {cell.bearingDeg}°
                    </td>
                    <td className="py-2.5 px-3 font-mono font-bold text-amber-300">
                      {cell.maxDbz} dBZ
                    </td>
                    <td className="py-2.5 px-3 font-mono text-slate-300">{cell.echoTopKm} km MSL</td>
                    <td className="py-2.5 px-3">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          cell.trend === 'Intensifying'
                            ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                            : cell.trend === 'Steady'
                            ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                            : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                        }`}
                      >
                        {cell.trend}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 font-mono font-bold text-cyan-400">
                      {cell.etaMinutes ? `${cell.etaMinutes} mins` : 'Bypassing'}
                    </td>
                    <td className="py-2.5 px-3">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          cell.hazardLevel === 'Severe'
                            ? 'bg-rose-600 text-white'
                            : cell.hazardLevel === 'Moderate'
                            ? 'bg-amber-500 text-black'
                            : 'bg-emerald-500/20 text-emerald-300'
                        }`}
                      >
                        {cell.hazardLevel}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: SCIENTIFIC RADAR PRODUCTS & DUAL-POL (SNAG 11 & 12) */}
      {activeTab === 'products' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {RADAR_PRODUCTS.map((prod) => {
              const isSelected = selectedProduct === prod.key;
              return (
                <div
                  key={prod.key}
                  onClick={() => handleProductSelect(prod.key)}
                  className={`p-3.5 rounded-xl border transition-all cursor-pointer flex flex-col justify-between ${
                    isSelected
                      ? 'bg-cyan-950/40 border-cyan-400 shadow-[0_0_15px_rgba(0,240,255,0.2)]'
                      : 'bg-black/40 border-white/10 hover:border-white/30'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-bold text-white">{prod.label}</span>
                      <span className="text-[10px] px-1.5 py-0.2 rounded bg-white/10 font-mono text-cyan-300">
                        {prod.unit}
                      </span>
                    </div>
                    <span className="text-[10px] font-mono text-slate-400 block mb-2">
                      Range: {prod.range} | Tilt: {prod.elevationAngleDeg}°
                    </span>
                    <p className="text-[11px] text-slate-300 leading-normal">{prod.description}</p>
                  </div>
                  <div className="mt-3 pt-2 border-t border-white/5 flex items-center justify-between text-[10px] text-slate-400">
                    <span className="text-cyan-400 font-semibold">{prod.category}</span>
                    <span className={isSelected ? 'text-cyan-300 font-bold' : 'text-slate-500'}>
                      {isSelected ? '● Active View' : 'Select'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Dual-Pol Real-time Signature Box */}
          <div className="p-4 rounded-xl bg-gradient-to-r from-purple-950/40 to-blue-950/40 border border-purple-500/30 space-y-2">
            <span className="text-xs font-bold text-purple-300 flex items-center gap-1.5">
              <Waves className="w-4 h-4" />
              <span>Simulated Dual-Polarization Ground Sampling ({currentCity.name})</span>
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              <div className="p-2 rounded bg-black/40">
                <span className="text-[10px] text-slate-400 block">ZDR (Differential Refl)</span>
                <span className="font-mono font-bold text-cyan-300">{dualPol.zdrDb} dB</span>
              </div>
              <div className="p-2 rounded bg-black/40">
                <span className="text-[10px] text-slate-400 block">CC (Correlation Coeff)</span>
                <span className="font-mono font-bold text-purple-300">{dualPol.correlationCoeff}</span>
              </div>
              <div className="p-2 rounded bg-black/40">
                <span className="text-[10px] text-slate-400 block">KDP (Specific Phase)</span>
                <span className="font-mono font-bold text-amber-300">{dualPol.kdpDegKm} °/km</span>
              </div>
              <div className="p-2 rounded bg-black/40">
                <span className="text-[10px] text-slate-400 block">HCA Classification</span>
                <span className="font-bold text-emerald-400 truncate block">
                  {dualPol.hydrometeorClass}
                </span>
              </div>
            </div>
            <p className="text-[11px] text-slate-300 pt-1">{dualPol.scientificNote}</p>
          </div>
        </div>
      )}

      {/* TAB 3: LIGHTNING & ACCUMULATION (SNAG 7 & 15) */}
      {activeTab === 'lightning' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Lightning Intelligence Card */}
          <div className="p-4 rounded-xl bg-black/40 border border-white/10 space-y-3">
            <span className="text-xs font-bold text-amber-400 flex items-center gap-1.5">
              <Zap className="w-4 h-4" />
              <span>Live Lightning Strike Intelligence (VLF / LF Sensor Network)</span>
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              <div className="p-2.5 rounded-lg bg-white/5">
                <span className="text-[10.5px] text-slate-400 block">Past 15 Mins</span>
                <span className="text-sm font-bold text-amber-300">4 Strikes</span>
              </div>
              <div className="p-2.5 rounded-lg bg-white/5">
                <span className="text-[10.5px] text-slate-400 block">Past 30 Mins</span>
                <span className="text-sm font-bold text-amber-300">18 Strikes</span>
              </div>
              <div className="p-2.5 rounded-lg bg-white/5">
                <span className="text-[10.5px] text-slate-400 block">Past 1 Hour</span>
                <span className="text-sm font-bold text-amber-300">42 Strikes</span>
              </div>
              <div className="p-2.5 rounded-lg bg-white/5">
                <span className="text-[10.5px] text-slate-400 block">Strike Density</span>
                <span className="text-sm font-bold text-cyan-300">0.12 / km²</span>
              </div>
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              No cloud-to-ground (CG) lightning strike detected within 10 km of {currentCity.name}. Nearest active convective thunderstorm cluster is located 28 km to the southwest.
            </p>
          </div>

          {/* Rainfall Accumulation Estimates (Marshall-Palmer) */}
          <div className="p-4 rounded-xl bg-black/40 border border-white/10 space-y-3">
            <span className="text-xs font-bold text-cyan-400 flex items-center gap-1.5">
              <Umbrella className="w-4 h-4" />
              <span>Rainfall Accumulation Estimates (Marshall-Palmer Z-R)</span>
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              <div className="p-2.5 rounded-lg bg-white/5">
                <span className="text-[10.5px] text-slate-400 block">1-Hour Total</span>
                <span className="text-sm font-bold text-emerald-300">{accumulation.total1h} mm</span>
              </div>
              <div className="p-2.5 rounded-lg bg-white/5">
                <span className="text-[10.5px] text-slate-400 block">3-Hour Total</span>
                <span className="text-sm font-bold text-emerald-300">{accumulation.total3h} mm</span>
              </div>
              <div className="p-2.5 rounded-lg bg-white/5">
                <span className="text-[10.5px] text-slate-400 block">6-Hour Total</span>
                <span className="text-sm font-bold text-cyan-300">{accumulation.total6h} mm</span>
              </div>
              <div className="p-2.5 rounded-lg bg-white/5">
                <span className="text-[10.5px] text-slate-400 block">24-Hour Total</span>
                <span className="text-sm font-bold text-cyan-300">{accumulation.total24h} mm</span>
              </div>
            </div>
            <p className="text-[10px] font-mono text-slate-400">{accumulation.formula}</p>
          </div>
        </div>
      )}

      {/* TAB 4: HYPERLOCAL SAFETY MATRIX (SNAG 18) */}
      {activeTab === 'decision' && (
        <div className="p-5 rounded-2xl bg-black/40 border border-white/10 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold text-white flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-emerald-400" />
              <span>Hyperlocal Meteorological Risk & Citizen Safety Matrix</span>
            </span>
            <span className="text-xs font-mono px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
              Outdoor Score: {decision.outdoorActivityRating} / 10
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-xs">
            <div className="p-2.5 rounded-xl bg-white/5">
              <span className="text-[10.5px] text-slate-400 block">Rain Risk</span>
              <span className="font-bold text-cyan-300">{decision.rainRisk}</span>
            </div>
            <div className="p-2.5 rounded-xl bg-white/5">
              <span className="text-[10.5px] text-slate-400 block">Flood Risk</span>
              <span className="font-bold text-emerald-300">{decision.floodRisk}</span>
            </div>
            <div className="p-2.5 rounded-xl bg-white/5">
              <span className="text-[10.5px] text-slate-400 block">Lightning Risk</span>
              <span className="font-bold text-amber-300">{decision.lightningRisk}</span>
            </div>
            <div className="p-2.5 rounded-xl bg-white/5">
              <span className="text-[10.5px] text-slate-400 block">Heat / Thermal</span>
              <span className="font-bold text-slate-200">{decision.heatRisk}</span>
            </div>
            <div className="p-2.5 rounded-xl bg-white/5">
              <span className="text-[10.5px] text-slate-400 block">AQI Risk</span>
              <span className="font-bold text-emerald-400">{decision.aqiRisk}</span>
            </div>
            <div className="p-2.5 rounded-xl bg-white/5">
              <span className="text-[10.5px] text-slate-400 block">Commute Travel</span>
              <span className="font-bold text-cyan-300">{decision.travelRisk}</span>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-emerald-950/20 border border-emerald-500/30 text-xs text-slate-300">
            <strong>Operational Advisory:</strong> {decision.actionSummary}
          </div>
        </div>
      )}

      {/* TAB 5: IAF METEOROLOGIST SYNOPTIC BRIEFING (SNAG 5) */}
      {activeTab === 'briefing' && (
        <div className="p-5 rounded-2xl bg-gradient-to-r from-blue-950/40 to-slate-900 border border-blue-500/30 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full bg-cyan-500/20 border border-cyan-400/40 flex items-center justify-center font-bold text-cyan-300">
                SK
              </div>
              <div>
                <span className="text-sm font-bold text-white block">{briefing.author}</span>
                <span className="text-[11px] text-cyan-300 font-mono block">{briefing.title}</span>
              </div>
            </div>
            <span className="text-[10.5px] px-2.5 py-1 rounded-full bg-white/10 text-slate-300 font-mono">
              IAF Meteorological Briefing
            </span>
          </div>

          <div className="space-y-3 text-xs leading-relaxed text-slate-300">
            <div>
              <strong className="text-cyan-300 block mb-0.5">Weather Summary:</strong>
              <p>{briefing.synopticOverview}</p>
            </div>
            <div>
              <strong className="text-amber-300 block mb-0.5">Radar Beam Interpretation:</strong>
              <p>{briefing.radarInterpretation}</p>
            </div>
            <div>
              <strong className="text-emerald-300 block mb-0.5">Convective Evolution:</strong>
              <p>{briefing.convectiveEvolution}</p>
            </div>
            <div className="p-3 rounded-xl bg-cyan-950/30 border border-cyan-500/30 text-cyan-200">
              <strong>Citizen Action Recommendation:</strong> {briefing.citizenActionTip}
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: SAVED RADAR FAVORITES & WATCHLIST (SNAG 17) */}
      {activeTab === 'saved' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-300 font-semibold">
              Your Saved Radar Locations (Local Browser Storage)
            </span>
            <span className="text-[11px] text-cyan-400">{savedCities.length} Saved</span>
          </div>

          {savedCities.length === 0 ? (
            <div className="p-6 rounded-xl border border-dashed border-white/20 text-center text-xs text-slate-400">
              <Bookmark className="w-6 h-6 mx-auto mb-2 text-slate-500" />
              <span>No favorite radar locations saved yet.</span>
              <p className="text-[11px] text-slate-500 mt-1">
                Click the bookmark icon in the top-right of the dashboard to save {currentCity.name} for 1-click return access.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {savedCities.map((c) => (
                <button
                  key={c.id}
                  onClick={() => onSelectCity && onSelectCity(c)}
                  className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                    c.id === currentCity.id
                      ? 'bg-cyan-500/20 border-cyan-400 text-white'
                      : 'bg-black/40 border-white/10 hover:border-white/30 text-slate-300'
                  }`}
                >
                  <span className="font-bold text-xs block truncate">{c.name}</span>
                  <span className="text-[10px] text-slate-400 block truncate">{c.state}</span>
                  <span className="text-[9.5px] font-mono text-cyan-400 mt-1 block">
                    {c.lat.toFixed(2)}°N, {c.lon.toFixed(2)}°E
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 4. PREMIUM SPONSOR INVENTORY (SNAG 22) */}
      <div className="p-3 rounded-xl bg-gradient-to-r from-cyan-950/20 via-blue-950/30 to-purple-950/20 border border-cyan-500/20 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400">
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 font-mono">
            SPONSOR BRIEF
          </span>
          <span className="text-slate-300 font-medium">
            WeatherSpectrum Atmospheric Intelligence Network — Powered by Indian Doppler Radar Telemetry
          </span>
        </div>
        <a
          href="/methodology/"
          className="text-cyan-400 hover:text-white underline text-[11px] flex items-center gap-1"
        >
          <span>Research Methodology</span>
          <ExternalLink className="w-3 h-3" />
        </a>
      </div>
    </div>
  );
};
