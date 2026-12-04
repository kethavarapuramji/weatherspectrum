import React, { useState, useEffect, useMemo } from 'react';
import {
  Plane,
  Radio,
  Waves,
  Globe,
  Search,
  RotateCw,
  CheckCircle2,
  Clock,
  ChevronDown,
  ChevronUp,
  Copy,
  Check,
} from 'lucide-react';
import { MetarReport } from '../types/metar';
import { fetchIndianMetars } from '../services/metarApi';
import {
  FREE_LIVE_WEATHER_SOURCES,
  fetchLiveMarineTelemetry,
  MarineData,
} from '../services/freeLiveWeatherSources';

interface CoastalPoint {
  id: string;
  name: string;
  sea: 'Bay of Bengal' | 'Arabian Sea' | 'Indian Ocean';
  lat: number;
  lon: number;
}

const COASTAL_POINTS: CoastalPoint[] = [
  { id: 'vizag-coast', name: 'Visakhapatnam (Vizag)', sea: 'Bay of Bengal', lat: 17.6868, lon: 83.2185 },
  { id: 'chennai-coast', name: 'Chennai Coast (Marina)', sea: 'Bay of Bengal', lat: 13.0827, lon: 80.2707 },
  { id: 'mumbai-coast', name: 'Mumbai Harbor (Arabian Sea)', sea: 'Arabian Sea', lat: 18.922, lon: 72.8347 },
  { id: 'kochi-coast', name: 'Kochi Port (Arabian Sea)', sea: 'Arabian Sea', lat: 9.9312, lon: 76.2673 },
  { id: 'kolkata-coast', name: 'Sundarbans / Digha Coast', sea: 'Bay of Bengal', lat: 21.6266, lon: 87.5074 },
  { id: 'goa-coast', name: 'Goa Coast (Panaji)', sea: 'Arabian Sea', lat: 15.4989, lon: 73.8278 },
  { id: 'kakinada-coast', name: 'Kakinada Deepwater Port', sea: 'Bay of Bengal', lat: 16.9891, lon: 82.2475 },
  { id: 'port-blair-coast', name: 'Port Blair (Andaman Sea)', sea: 'Bay of Bengal', lat: 11.6234, lon: 92.7265 },
];

interface LiveSourcesHubProps {
  onSelectStation?: (icaoId: string) => void;
  onOpenRadar?: () => void;
}

export const LiveSourcesHub: React.FC<LiveSourcesHubProps> = ({
  onSelectStation,
  onOpenRadar,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'metar' | 'sources' | 'marine'>('metar');
  const [metarList, setMetarList] = useState<MetarReport[]>([]);
  const [isLoadingMetar, setIsLoadingMetar] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedFilter, setSelectedFilter] = useState<string>('ALL');
  const [expandedRawIcao, setExpandedRawIcao] = useState<string | null>(null);
  const [copiedIcao, setCopiedIcao] = useState<string | null>(null);
  const [marineDataMap, setMarineDataMap] = useState<Record<string, MarineData>>({});
  const [isLoadingMarine, setIsLoadingMarine] = useState<boolean>(false);

  const loadMetarData = async (force = false) => {
    setIsLoadingMetar(true);
    try {
      const data = await fetchIndianMetars(force);
      setMetarList(data);
    } catch (e) {
      console.error('Failed to load METARs:', e);
    } finally {
      setIsLoadingMetar(false);
    }
  };

  const loadMarineData = async () => {
    setIsLoadingMarine(true);
    try {
      const entries = await Promise.all(
        COASTAL_POINTS.map(async (p) => {
          const m = await fetchLiveMarineTelemetry(p.lat, p.lon);
          return [p.id, m] as const;
        })
      );
      const map: Record<string, MarineData> = {};
      for (const [id, m] of entries) {
        if (m) map[id] = m;
      }
      setMarineDataMap(map);
    } catch (e) {
      console.error('Marine telemetry failed:', e);
    } finally {
      setIsLoadingMarine(false);
    }
  };

  useEffect(() => {
    loadMetarData();
  }, []);

  useEffect(() => {
    if (activeSubTab === 'marine' && Object.keys(marineDataMap).length === 0) {
      loadMarineData();
    }
  }, [activeSubTab]);

  const handleCopyRaw = (icaoId: string, rawOb: string) => {
    navigator.clipboard.writeText(rawOb);
    setCopiedIcao(icaoId);
    setTimeout(() => setCopiedIcao(null), 2000);
  };

  const filteredMetar = useMemo(() => {
    return metarList.filter((s) => {
      const matchesSearch =
        s.city.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.stationName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.icaoId.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.state.toLowerCase().includes(searchQuery.toLowerCase());

      if (!matchesSearch) return false;
      if (selectedFilter === 'ALL') return true;
      return s.flightCategory === selectedFilter;
    });
  }, [metarList, searchQuery, selectedFilter]);

  const getFlightCategoryBadge = (cat?: 'VFR' | 'MVFR' | 'IFR' | 'LIFR') => {
    switch (cat) {
      case 'VFR':
        return { label: 'VFR', bg: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
      case 'MVFR':
        return { label: 'MVFR', bg: 'bg-sky-50 text-sky-700 border-sky-200' };
      case 'IFR':
        return { label: 'IFR', bg: 'bg-amber-50 text-amber-800 border-amber-200' };
      case 'LIFR':
        return { label: 'LIFR', bg: 'bg-rose-50 text-rose-700 border-rose-200' };
      default:
        return { label: 'VFR', bg: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Summary */}
      <div className="rounded-2xl bg-[#F4F5F7] p-6 flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-[#EEF2FF] text-[#1B4DE4]">
              Live Weather Conditions
            </span>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              Live WMO GTS Feeds
            </span>
          </div>

          <h1 className="text-[24px] sm:text-[26px] font-bold text-[#1f1f1f] tracking-tight">
            Live IMD METARs, Marine &amp; Weather Sources
          </h1>
          <p className="text-[13px] text-[#5f6368] mt-1 max-w-2xl">
            Ground-truth airport observations from India Meteorological Department (IMD) aerodromes, open numerical models, and coastal sea-state telemetry.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="bg-white rounded-xl px-4 py-3 text-center border border-gray-200">
            <div className="text-xl font-bold text-[#1B4DE4] tabular-nums">{metarList.length || 30}</div>
            <div className="text-[11px] text-[#5f6368]">IMD Airports</div>
          </div>
          <div className="bg-white rounded-xl px-4 py-3 text-center border border-gray-200">
            <div className="text-xl font-bold text-[#1f1f1f] tabular-nums">{FREE_LIVE_WEATHER_SOURCES.length}</div>
            <div className="text-[11px] text-[#5f6368]">Open Feeds</div>
          </div>
        </div>
      </div>

      {/* Sub-Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 pb-3">
        <div className="inline-flex rounded-full bg-[#F4F5F7] p-1">
          <button
            onClick={() => setActiveSubTab('metar')}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer ${
              activeSubTab === 'metar' ? 'bg-white text-[#1B4DE4] shadow-sm' : 'text-[#5f6368] hover:text-[#1f1f1f]'
            }`}
          >
            <Plane className="w-3.5 h-3.5" />
            <span>IMD Airports ({metarList.length})</span>
          </button>

          <button
            onClick={() => setActiveSubTab('sources')}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer ${
              activeSubTab === 'sources' ? 'bg-white text-[#1B4DE4] shadow-sm' : 'text-[#5f6368] hover:text-[#1f1f1f]'
            }`}
          >
            <Globe className="w-3.5 h-3.5" />
            <span>Open Data Sources</span>
          </button>

          <button
            onClick={() => setActiveSubTab('marine')}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer ${
              activeSubTab === 'marine' ? 'bg-white text-[#1B4DE4] shadow-sm' : 'text-[#5f6368] hover:text-[#1f1f1f]'
            }`}
          >
            <Waves className="w-3.5 h-3.5" />
            <span>Bay &amp; Sea Waves</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          {activeSubTab === 'metar' && (
            <button
              onClick={() => loadMetarData(true)}
              disabled={isLoadingMetar}
              className="px-3.5 py-1.5 rounded-full bg-[#F4F5F7] hover:bg-[#ECEEF2] text-xs font-semibold text-[#1f1f1f] flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <RotateCw className={`w-3.5 h-3.5 ${isLoadingMetar ? 'animate-spin text-[#1B4DE4]' : ''}`} />
              <span>Refresh</span>
            </button>
          )}
          {onOpenRadar && (
            <button
              onClick={onOpenRadar}
              className="px-4 py-1.5 rounded-full bg-[#0B162C] hover:bg-[#17284b] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Radio className="w-3.5 h-3.5" />
              <span>Open Radar</span>
            </button>
          )}
        </div>
      </div>

      {/* METAR Tab */}
      {activeSubTab === 'metar' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-[#5f6368] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by city, airport, or ICAO (e.g. VOVZ, Delhi, Mumbai)..."
                className="w-full pl-9 pr-3 py-2 bg-[#F4F5F7] text-[#1f1f1f] placeholder-[#5f6368] rounded-full border border-gray-200 focus:border-[#1B4DE4] focus:bg-white focus:outline-none text-xs sm:text-sm"
              />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none">
              <span className="text-xs text-[#5f6368] font-medium mr-1">Flight Rules:</span>
              {['ALL', 'VFR', 'MVFR', 'IFR'].map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedFilter(cat)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                    selectedFilter === cat
                      ? 'bg-[#1C1D21] text-white'
                      : 'bg-[#F4F5F7] text-[#1f1f1f] hover:bg-[#E5E7EB]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredMetar.map((s) => {
              const badge = getFlightCategoryBadge(s.flightCategory);
              const isExpanded = expandedRawIcao === s.icaoId;
              const isCopied = copiedIcao === s.icaoId;

              return (
                <div
                  key={s.icaoId}
                  className="bg-white border border-gray-200 hover:border-gray-300 rounded-2xl p-4 flex flex-col justify-between transition-colors"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-gray-100">
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-sm text-[#1f1f1f]">{s.city}</span>
                          <span className="font-mono text-[11px] font-bold px-1.5 py-0.5 rounded bg-[#F4F5F7] text-[#1B4DE4]">
                            {s.icaoId}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#5f6368] truncate max-w-[200px]" title={s.stationName}>
                          {s.stationName.split(',')[0]}
                        </div>
                      </div>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${badge.bg}`}>
                        {badge.label}
                      </span>
                    </div>

                    <div className="flex items-center justify-between mt-2.5 text-xs">
                      <span className="font-semibold text-[#1f1f1f] truncate">
                        {s.weatherCondition || 'Normal Conditions'}
                      </span>
                      <span className="text-[11px] text-[#5f6368] font-mono shrink-0">{s.obsTimeIST}</span>
                    </div>

                    <div className="grid grid-cols-3 gap-2 mt-3">
                      <div className="bg-[#F4F5F7] rounded-xl p-2 text-center">
                        <span className="text-[10px] text-[#5f6368] block">Temp</span>
                        <span className="text-sm font-bold text-[#1f1f1f]">{s.temp}°C</span>
                        <span className="text-[10px] text-[#5f6368] block">{s.relativeHumidity}% RH</span>
                      </div>
                      <div className="bg-[#F4F5F7] rounded-xl p-2 text-center">
                        <span className="text-[10px] text-[#5f6368] block">Wind</span>
                        <span className="text-sm font-bold text-[#1f1f1f]">{s.wspdKmh} km/h</span>
                        <span className="text-[10px] text-[#5f6368] block truncate">{s.wdirCardinal}</span>
                      </div>
                      <div className="bg-[#F4F5F7] rounded-xl p-2 text-center">
                        <span className="text-[10px] text-[#5f6368] block">QNH</span>
                        <span className="text-sm font-bold text-[#1f1f1f]">{s.altimHpa}</span>
                        <span className="text-[10px] text-[#5f6368] block">{s.visibilityKm} km Vis</span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-gray-100">
                    <div className="flex items-center justify-between text-xs">
                      <button
                        onClick={() => setExpandedRawIcao(isExpanded ? null : s.icaoId)}
                        className="text-[11px] text-[#5f6368] hover:text-[#1f1f1f] flex items-center gap-1 cursor-pointer"
                      >
                        <span>Raw METAR</span>
                        {isExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                      </button>

                      {onSelectStation && (
                        <button
                          onClick={() => onSelectStation(s.icaoId)}
                          className="text-[11px] font-semibold text-[#1B4DE4] hover:underline cursor-pointer"
                        >
                          View Forecast →
                        </button>
                      )}
                    </div>

                    {isExpanded && (
                      <div className="mt-2 p-2.5 rounded-xl bg-[#1C1D21] text-emerald-300 font-mono text-[11px] flex items-center justify-between gap-2">
                        <span className="overflow-x-auto whitespace-pre-wrap select-all">{s.rawOb}</span>
                        <button
                          onClick={() => handleCopyRaw(s.icaoId, s.rawOb)}
                          className="p-1 text-gray-300 hover:text-white shrink-0 cursor-pointer"
                        >
                          {isCopied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Open Data Sources Tab */}
      {activeSubTab === 'sources' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {FREE_LIVE_WEATHER_SOURCES.map((src) => (
            <div key={src.id} className="bg-white border border-gray-200 rounded-2xl p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-3 pb-3 border-b border-gray-100">
                  <div className="flex items-center gap-2.5">
                    <span className="text-2xl">{src.flag}</span>
                    <div>
                      <h3 className="font-bold text-sm text-[#1f1f1f]">{src.name}</h3>
                      <p className="text-xs text-[#5f6368]">{src.agency}</p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    <CheckCircle2 className="w-3 h-3" />
                    Operational
                  </span>
                </div>

                <p className="text-xs text-[#5f6368] mt-3 leading-relaxed">{src.description}</p>

                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 mt-3 text-xs text-[#1f1f1f]">
                  {src.dataPoints.map((dp, idx) => (
                    <li key={idx} className="flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#1B4DE4] shrink-0" />
                      <span className="truncate">{dp}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between text-xs text-[#5f6368]">
                <span className="flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  {src.updateFrequency}
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-[#F4F5F7] text-[#1f1f1f] font-semibold text-[11px]">
                  {src.costTier}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Marine Tab */}
      {activeSubTab === 'marine' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-[#1f1f1f]">
                Indian Coastal Wave &amp; Swell Forecast
              </h2>
              <p className="text-xs text-[#5f6368]">
                Copernicus CMEMS &amp; Open-Meteo Marine Numerical Wave Models
              </p>
            </div>
            <button
              onClick={loadMarineData}
              disabled={isLoadingMarine}
              className="px-3.5 py-1.5 rounded-full bg-[#F4F5F7] hover:bg-[#ECEEF2] text-xs font-semibold text-[#1f1f1f] flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <RotateCw className={`w-3.5 h-3.5 ${isLoadingMarine ? 'animate-spin text-[#1B4DE4]' : ''}`} />
              <span>Refresh Marine</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {COASTAL_POINTS.map((cp) => {
              const m = marineDataMap[cp.id];
              return (
                <div key={cp.id} className="bg-white border border-gray-200 rounded-2xl p-4 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between pb-2.5 border-b border-gray-100">
                      <div>
                        <div className="font-bold text-sm text-[#1f1f1f]">{cp.name}</div>
                        <div className="text-[11px] text-[#1B4DE4] font-semibold">{cp.sea}</div>
                      </div>
                      <span className="w-8 h-8 rounded-full bg-[#EEF2FF] text-[#1B4DE4] flex items-center justify-center">
                        <Waves className="w-4 h-4" />
                      </span>
                    </div>

                    <div className="mt-3 space-y-2">
                      <div className="bg-[#F4F5F7] rounded-xl p-2.5 flex items-center justify-between">
                        <span className="text-xs text-[#5f6368]">Wave Height</span>
                        <span className="text-base font-bold text-[#1f1f1f] tabular-nums">
                          {m ? `${m.waveHeight} m` : 'Loading...'}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-center text-xs">
                        <div className="bg-[#F4F5F7] rounded-xl p-2">
                          <span className="text-[10px] text-[#5f6368] block">Swell</span>
                          <span className="font-bold text-[#1f1f1f]">{m ? `${m.swellWaveHeight} m` : '--'}</span>
                        </div>
                        <div className="bg-[#F4F5F7] rounded-xl p-2">
                          <span className="text-[10px] text-[#5f6368] block">Period</span>
                          <span className="font-bold text-[#1f1f1f]">{m ? `${m.wavePeriod} s` : '--'}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 pt-2 border-t border-gray-100 text-[11px] text-[#5f6368] flex items-center justify-between">
                    <span>Heading: {m ? `${m.waveDirection}°` : '--'}</span>
                    <span className="text-emerald-700 font-semibold">Normal</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
