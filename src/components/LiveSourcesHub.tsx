import React, { useState, useEffect } from 'react';
import {
  Radio,
  Waves,
  Globe,
  RotateCw,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import {
  FREE_LIVE_WEATHER_SOURCES,
  fetchLiveMarineTelemetry,
  probeLiveSourceStatuses,
  MarineData,
} from '../services/freeLiveWeatherSources';
import { LiveWeatherSourceItem } from '../types/metar';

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
  onOpenRadar?: () => void;
}

export const LiveSourcesHub: React.FC<LiveSourcesHubProps> = ({
  onOpenRadar,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'sources' | 'marine'>('sources');
  const [sources, setSources] = useState<LiveWeatherSourceItem[]>(FREE_LIVE_WEATHER_SOURCES);
  const [isProbing, setIsProbing] = useState<boolean>(false);
  const [marineDataMap, setMarineDataMap] = useState<Record<string, MarineData>>({});
  const [isLoadingMarine, setIsLoadingMarine] = useState<boolean>(false);

  const runLiveProbes = async () => {
    setIsProbing(true);
    try {
      const updated = await probeLiveSourceStatuses(FREE_LIVE_WEATHER_SOURCES);
      setSources(updated);
    } finally {
      setIsProbing(false);
    }
  };

  useEffect(() => {
    runLiveProbes();
  }, []);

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
    if (activeSubTab === 'marine' && Object.keys(marineDataMap).length === 0) {
      loadMarineData();
    }
  }, [activeSubTab]);

  return (
    <div className="space-y-6">
      {/* Header Summary */}
      <div className="rounded-2xl bg-[#F4F5F7] p-6 flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-[#EEF2FF] text-[#1B4DE4]">
              Open Weather Telemetry
            </span>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              Commercial-Safe Public Feeds
            </span>
          </div>

          <h1 className="text-[24px] sm:text-[26px] font-bold text-[#1f1f1f] tracking-tight">
            Open Meteorological &amp; Marine Data Sources
          </h1>
          <p className="text-[13px] text-[#5f6368] mt-1 max-w-2xl">
            Verified zero-cost, commercially unrestricted numerical weather models, R2 satellite/radar rasters, and public geohazard feeds.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="bg-white rounded-xl px-4 py-3 text-center border border-gray-200">
            <div className="text-xl font-bold text-[#1f1f1f] tabular-nums">{sources.length}</div>
            <div className="text-[11px] text-[#5f6368]">Active Feeds</div>
          </div>
          <button
            onClick={runLiveProbes}
            disabled={isProbing}
            className="px-3.5 py-2.5 rounded-xl bg-white hover:bg-gray-50 border border-gray-200 text-xs font-semibold text-[#1f1f1f] flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <RotateCw className={`w-3.5 h-3.5 ${isProbing ? 'animate-spin text-[#1B4DE4]' : ''}`} />
            <span>{isProbing ? 'Probing...' : 'Re-check Status'}</span>
          </button>
        </div>
      </div>

      {/* Sub-Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 pb-3">
        <div className="inline-flex rounded-full bg-[#F4F5F7] p-1">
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
          {onOpenRadar && (
            <button
              onClick={onOpenRadar}
              className="px-4 py-1.5 rounded-full bg-[#0B162C] hover:bg-[#17284b] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Radio className="w-3.5 h-3.5" />
              <span>Open Weather Map</span>
            </button>
          )}
        </div>
      </div>

      {/* Open Data Sources Tab */}
      {activeSubTab === 'sources' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {sources.map((src) => {
            const badgeClass =
              src.status === 'operational'
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : src.status === 'degraded'
                  ? 'bg-amber-50 text-amber-800 border-amber-200'
                  : src.status === 'unavailable'
                    ? 'bg-rose-50 text-rose-700 border-rose-200'
                    : 'bg-gray-100 text-gray-600 border-gray-200';
            const statusLabel =
              src.status === 'operational'
                ? 'Live'
                : src.status === 'degraded'
                  ? 'Stale / Degraded'
                  : src.status === 'unavailable'
                    ? 'Unavailable'
                    : 'Checking…';
            return (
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
                  <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border shrink-0 ${badgeClass}`}>
                    <CheckCircle2 className="w-3 h-3" />
                    {statusLabel}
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

              <div className="mt-4 pt-3 border-t border-gray-100 flex flex-wrap items-center justify-between gap-2 text-xs text-[#5f6368]">
                <span className="flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  {src.updateFrequency}
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-[#F4F5F7] text-[#1f1f1f] font-semibold text-[11px]">
                  {src.license}
                </span>
              </div>
              {(src.latencyMs !== undefined || src.detailNote) && (
                <div className="mt-2 text-[11px] font-mono text-[#5f6368] flex flex-wrap justify-between gap-2">
                  <span>{src.detailNote || ''}</span>
                  {src.latencyMs !== undefined && <span>Probe RTT: {src.latencyMs} ms</span>}
                </div>
              )}
            </div>
            );
          })}
        </div>
      )}

      {/* Marine Tab */}
      {activeSubTab === 'marine' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-[#1f1f1f]">
                Indian Coastal Wave Dynamics &amp; Swell Telemetry
              </h2>
              <p className="text-xs text-[#5f6368]">
                Copernicus CMEMS / Open Ocean Wave Telemetry (Commercial-Safe Feed Pending)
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
                          {m ? `${m.waveHeight} m` : isLoadingMarine ? 'Loading...' : '--'}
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
                    <span className={m ? 'text-emerald-700 font-semibold' : 'text-amber-700 font-semibold'}>
                      {m ? 'Live' : 'Feed Pending'}
                    </span>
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
