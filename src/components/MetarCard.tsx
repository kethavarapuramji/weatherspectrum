import React, { useState } from 'react';
import {
  Plane,
  Compass,
  Wind,
  Gauge,
  Eye,
  Droplets,
  RotateCw,
  Copy,
  Check,
  ChevronDown,
  ChevronUp,
  MapPin,
  ShieldCheck,
} from 'lucide-react';
import { MetarReport } from '../types/metar';
import { INDIAN_METAR_STATIONS } from '../services/metarApi';

interface MetarCardProps {
  metar: MetarReport | null;
  availableStations?: MetarReport[];
  distanceKm?: number;
  isLoading?: boolean;
  onRefresh?: () => void;
  onSelectStation?: (icaoId: string) => void;
  className?: string;
}

export const MetarCard: React.FC<MetarCardProps> = ({
  metar,
  availableStations,
  distanceKm,
  isLoading = false,
  onRefresh,
  onSelectStation,
  className = '',
}) => {
  const [showRaw, setShowRaw] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isStationDropdownOpen, setIsStationDropdownOpen] = useState(false);

  const handleCopyRaw = () => {
    if (!metar?.rawOb) return;
    navigator.clipboard.writeText(metar.rawOb);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const getFlightCategoryBadge = (cat?: 'VFR' | 'MVFR' | 'IFR' | 'LIFR') => {
    switch (cat) {
      case 'VFR':
        return {
          label: 'VFR · Visual Flight Rules',
          bg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
          desc: 'Ceiling > 3,000 ft and visibility > 5 miles.',
        };
      case 'MVFR':
        return {
          label: 'MVFR · Marginal VFR',
          bg: 'bg-sky-50 text-sky-700 border-sky-200',
          desc: 'Ceiling 1,000–3,000 ft and/or visibility 3–5 miles.',
        };
      case 'IFR':
        return {
          label: 'IFR · Instrument Flight Rules',
          bg: 'bg-amber-50 text-amber-800 border-amber-200',
          desc: 'Ceiling 500–1,000 ft and/or visibility 1–3 miles.',
        };
      case 'LIFR':
        return {
          label: 'LIFR · Low Instrument',
          bg: 'bg-rose-50 text-rose-700 border-rose-200',
          desc: 'Ceiling < 500 ft and/or visibility < 1 mile.',
        };
      default:
        return {
          label: 'VFR · Visual Rules',
          bg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
          desc: 'Clear aviation weather.',
        };
    }
  };

  const flightBadge = getFlightCategoryBadge(metar?.flightCategory);

  return (
    <div className={`rounded-2xl border border-gray-200 bg-white p-5 space-y-4 ${className}`}>
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-gray-100">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-[#EEF2FF] text-[#1B4DE4] flex items-center justify-center shrink-0">
            <Plane className="w-5 h-5 -rotate-45" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#1B4DE4]">
                Aviation METAR (WMO GTS)
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                NOAA Feed
              </span>
            </div>
            <div className="text-[15px] font-bold text-[#1f1f1f] flex items-center gap-2 mt-0.5">
              <span>{metar?.stationName || 'Loading Airport Station...'}</span>
              <span className="font-mono text-xs px-2 py-0.5 rounded-md bg-[#F4F5F7] text-[#1f1f1f] font-bold">
                {metar?.icaoId || '----'}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {distanceKm !== undefined && (
            <span className="hidden sm:inline-flex items-center gap-1 text-xs font-medium text-[#5f6368] bg-[#F4F5F7] px-2.5 py-1 rounded-full">
              <MapPin className="w-3 h-3 text-[#1B4DE4]" />
              <span>{distanceKm} km away</span>
            </span>
          )}

          {onSelectStation && (
            <div className="relative">
              <button
                onClick={() => setIsStationDropdownOpen(!isStationDropdownOpen)}
                className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#F4F5F7] hover:bg-[#ECEEF2] text-xs font-semibold text-[#1f1f1f] cursor-pointer"
              >
                <span>Switch Airport</span>
                <ChevronDown className="w-3.5 h-3.5 text-[#5f6368]" />
              </button>

              {isStationDropdownOpen && (
                <div className="absolute right-0 top-full mt-1.5 w-64 max-h-72 overflow-y-auto bg-white border border-gray-200 rounded-2xl shadow-xl p-1 z-30 divide-y divide-gray-100">
                  {(availableStations && availableStations.length > 0
                    ? [...availableStations].sort((a, b) => a.city.localeCompare(b.city)).map((r) => ({ icaoId: r.icaoId, city: r.city, name: r.stationName }))
                    : INDIAN_METAR_STATIONS
                  ).map((st) => (
                    <button
                      key={st.icaoId}
                      onClick={() => {
                        onSelectStation(st.icaoId);
                        setIsStationDropdownOpen(false);
                      }}
                      className={`w-full text-left px-3 py-2 rounded-lg text-xs flex items-center justify-between hover:bg-[#F4F5F7] cursor-pointer ${
                        metar?.icaoId === st.icaoId ? 'bg-[#EEF2FF] text-[#1B4DE4] font-bold' : 'text-[#1f1f1f]'
                      }`}
                    >
                      <span className="truncate">
                        {st.city} · {st.name.split(',')[0]}
                      </span>
                      <span className="font-mono text-[10px] text-[#5f6368] font-semibold">{st.icaoId}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {onRefresh && (
            <button
              onClick={onRefresh}
              disabled={isLoading}
              title="Refresh METAR"
              className="p-1.5 rounded-full bg-[#F4F5F7] hover:bg-[#ECEEF2] text-[#1f1f1f] cursor-pointer disabled:opacity-50"
            >
              <RotateCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-[#1B4DE4]' : ''}`} />
            </button>
          )}
        </div>
      </div>

      {/* Condition & Flight Rules */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-[15px] font-bold text-[#1f1f1f]">
            {metar?.weatherCondition || 'Normal Aerodrome Conditions'}
          </span>
          {metar?.wxString && (
            <span className="font-mono text-xs px-2 py-0.5 rounded bg-[#F4F5F7] text-[#1f1f1f]">
              {metar.wxString}
            </span>
          )}
        </div>

        <div
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${flightBadge.bg}`}
          title={flightBadge.desc}
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>{flightBadge.label}</span>
        </div>
      </div>

      {/* 4-Column Light Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-[#F4F5F7] rounded-xl p-3">
          <div className="text-[11px] text-[#5f6368] flex items-center gap-1 mb-1">
            <Droplets className="w-3 h-3 text-[#1B4DE4]" />
            <span>Temp / Dewpoint</span>
          </div>
          <div className="text-lg font-bold text-[#1f1f1f] tabular-nums">
            {metar?.temp !== undefined ? `${metar.temp}°C` : '--'}
            <span className="text-xs font-normal text-[#5f6368] ml-1">
              / {metar?.dewp !== undefined ? `${metar.dewp}°C` : '--'}
            </span>
          </div>
          <div className="text-[11px] text-[#5f6368] mt-0.5">
            Humidity: <strong className="text-[#1f1f1f]">{metar?.relativeHumidity !== undefined ? `${metar.relativeHumidity}%` : '--'}</strong>
          </div>
        </div>

        <div className="bg-[#F4F5F7] rounded-xl p-3">
          <div className="text-[11px] text-[#5f6368] flex items-center gap-1 mb-1">
            <Wind className="w-3 h-3 text-[#1B4DE4]" />
            <span>Runway Wind</span>
          </div>
          <div className="text-lg font-bold text-[#1f1f1f] tabular-nums">
            {metar?.wspdKmh !== undefined ? `${metar.wspdKmh} km/h` : '--'}
          </div>
          <div className="text-[11px] text-[#5f6368] mt-0.5 flex items-center gap-1">
            <Compass className="w-3 h-3" />
            <span>
              {metar?.wdirCardinal || 'VRB'} ({metar?.wdirDegrees !== undefined ? `${metar.wdirDegrees}°` : '--'}) · {metar?.wspdKnots !== undefined ? `${metar.wspdKnots} kt` : '--'}
            </span>
          </div>
        </div>

        <div className="bg-[#F4F5F7] rounded-xl p-3">
          <div className="text-[11px] text-[#5f6368] flex items-center gap-1 mb-1">
            <Gauge className="w-3 h-3 text-[#1B4DE4]" />
            <span>QNH Altimeter</span>
          </div>
          <div className="text-lg font-bold text-[#1f1f1f] tabular-nums">
            {metar?.altimHpa !== undefined ? metar.altimHpa : '--'} <span className="text-xs font-normal text-[#5f6368]">hPa</span>
          </div>
          <div className="text-[11px] text-emerald-700 font-medium mt-0.5">WMO GTS Observation</div>
        </div>

        <div className="bg-[#F4F5F7] rounded-xl p-3">
          <div className="text-[11px] text-[#5f6368] flex items-center gap-1 mb-1">
            <Eye className="w-3 h-3 text-[#1B4DE4]" />
            <span>Flight Visibility</span>
          </div>
          <div className="text-lg font-bold text-[#1f1f1f] tabular-nums">
            {metar?.visibilityKm !== undefined ? `${metar.visibilityKm} km` : '--'}
          </div>
          <div className="text-[11px] text-[#5f6368] mt-0.5 truncate">
            {metar?.clouds?.length
              ? metar.clouds.map((c) => `${c.cover}${c.base ? ` @ ${c.base}ft` : ''}`).join(', ')
              : 'No Cloud Ceilings'}
          </div>
        </div>
      </div>

      {/* Collapsible Raw METAR */}
      <div className="pt-1">
        <div className="flex items-center justify-between text-xs text-[#5f6368]">
          <button
            onClick={() => setShowRaw(!showRaw)}
            className="flex items-center gap-1 hover:text-[#1f1f1f] font-semibold cursor-pointer"
          >
            <span>Raw WMO METAR Telegram</span>
            {showRaw ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
          <span className="text-[11px] font-mono">Reported: {metar?.obsTimeIST || '--:-- IST'}</span>
        </div>

        {showRaw && (
          <div className="mt-2 p-3 rounded-xl bg-[#1C1D21] text-emerald-300 font-mono text-xs flex items-center justify-between gap-2">
            <span className="overflow-x-auto whitespace-pre-wrap select-all">
              {metar?.rawOb || 'METAR DATA UNAVAILABLE'}
            </span>
            <button
              onClick={handleCopyRaw}
              title="Copy Raw METAR"
              className="p-1.5 rounded hover:bg-white/10 text-gray-300 shrink-0 cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
