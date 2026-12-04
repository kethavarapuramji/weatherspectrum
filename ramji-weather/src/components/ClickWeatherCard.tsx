import React from 'react';
import {
  X,
  Compass,
  Droplets,
  Wind,
  Gauge,
  CloudRain,
  Cloud,
  Activity,
  ShieldAlert,
  Sparkles,
  Zap,
  MapPin,
  ExternalLink,
} from 'lucide-react';
import { WeatherCardProbeData } from '../services/weatherProbeService';
import { getCompassDirection } from '../utils/weatherFormat';

interface ClickWeatherCardProps {
  data: WeatherCardProbeData;
  onClose: () => void;
  onNavigateCity?: (cityName: string) => void;
}

export const ClickWeatherCard: React.FC<ClickWeatherCardProps> = ({
  data,
  onClose,
  onNavigateCity,
}) => {
  return (
    <div className="absolute top-16 left-3 sm:left-4 z-30 w-[320px] sm:w-[360px] max-w-[calc(100vw-24px)] rounded-2xl bg-[#030917]/95 text-white backdrop-blur-xl border border-cyan-500/30 shadow-[0_20px_50px_rgba(0,0,0,0.8),0_0_20px_rgba(0,240,255,0.15)] animate-in fade-in slide-in-from-top-2 duration-200 overflow-hidden font-sans select-none">
      {/* Header bar */}
      <div className="p-3.5 bg-gradient-to-r from-cyan-950/60 via-[#071329] to-[#030917] border-b border-white/10 flex items-start justify-between gap-2">
        <div className="flex items-start gap-2.5 min-w-0">
          <div className="p-2 rounded-xl bg-cyan-500/15 text-cyan-400 border border-cyan-500/30 shrink-0 mt-0.5">
            <MapPin className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold tracking-tight text-white truncate">
                {data.locationName}
              </h3>
              {data.stateName && (
                <span className="text-[10px] px-1.5 py-0.2 rounded bg-white/10 text-white/70 font-medium shrink-0">
                  {data.stateName}
                </span>
              )}
            </div>
            <p className="text-[10.5px] font-mono text-cyan-300/80">
              {data.lat.toFixed(4)}°N, {data.lon.toFixed(4)}°E
            </p>
          </div>
        </div>

        <button
          onClick={onClose}
          className="p-1 rounded-lg hover:bg-white/10 text-white/60 hover:text-white cursor-pointer transition-colors"
          aria-label="Close Weather Probe Card"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Body telemetry */}
      <div className="p-4 space-y-3.5 max-h-[460px] overflow-y-auto">
        {/* Core Temperature & Condition Banner */}
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-4xl font-extrabold tracking-tighter text-white font-mono">
                {data.tempC}°C
              </span>
              <span className="text-xs text-white/60">
                Feels like {data.feelsLikeC}°C
              </span>
            </div>
            <div className="text-xs font-semibold text-cyan-300 mt-0.5">
              {data.weatherDesc}
            </div>
          </div>

          {/* AQI Badge */}
          <div className="text-right">
            <span
              className="inline-block px-2.5 py-1 rounded-xl text-xs font-bold text-white shadow-md"
              style={{ backgroundColor: data.aqiColor }}
            >
              AQI {data.aqi} · {data.aqiCategory}
            </span>
            <div className="text-[10px] text-white/50 mt-1">
              PM2.5: {data.pm25} µg/m³
            </div>
          </div>
        </div>

        {/* 6-Grid Physics Telemetry */}
        <div className="grid grid-cols-3 gap-2 text-xs">
          {/* Wind */}
          <div className="p-2 rounded-xl bg-white/5 border border-white/10">
            <div className="flex items-center gap-1 text-[10px] text-white/50 mb-0.5">
              <Wind className="w-3 h-3 text-cyan-400" />
              <span>Wind</span>
            </div>
            <div className="font-bold text-white font-mono">
              {data.windSpeedKmh} <span className="text-[9px] font-normal text-white/60">km/h</span>
            </div>
            <div className="text-[9.5px] text-white/60">
              {getCompassDirection(data.windDirectionDeg)} · Gust {data.windGustKmh}
            </div>
          </div>

          {/* Rain / Precip */}
          <div className="p-2 rounded-xl bg-white/5 border border-white/10">
            <div className="flex items-center gap-1 text-[10px] text-white/50 mb-0.5">
              <CloudRain className="w-3 h-3 text-emerald-400" />
              <span>Precip</span>
            </div>
            <div className="font-bold text-emerald-300 font-mono">
              {data.rainMmH} <span className="text-[9px] font-normal text-white/60">mm/h</span>
            </div>
            <div className="text-[9.5px] text-white/70 flex items-center gap-1 mt-0.5">
              <Cloud className="w-2.5 h-2.5 text-sky-300 shrink-0" />
              <span>Clouds: {data.cloudCoverPct}%</span>
            </div>
          </div>

          {/* Pressure & Humidity */}
          <div className="p-2 rounded-xl bg-white/5 border border-white/10">
            <div className="flex items-center gap-1 text-[10px] text-white/50 mb-0.5">
              <Gauge className="w-3 h-3 text-amber-400" />
              <span>Barometer</span>
            </div>
            <div className="font-bold text-white font-mono">
              {data.pressureHpa} <span className="text-[9px] font-normal text-white/60">hPa</span>
            </div>
            <div className="text-[9.5px] text-white/60">
              Hum: {data.humidityPct}%
            </div>
          </div>
        </div>

        {/* AI Radar Nowcast Engine Insight */}
        <div className="p-3 rounded-xl bg-gradient-to-br from-cyan-950/40 to-blue-950/30 border border-cyan-500/20 space-y-1">
          <div className="flex items-center gap-1.5 text-cyan-300 text-[11px] font-bold">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Next 2 Hours Rain Forecast</span>
          </div>
          <p className="text-[11px] text-white/80 leading-relaxed">
            {data.nowcastSummary}
          </p>
          <div className="pt-1 flex items-center justify-between text-[10px] text-white/50 font-mono">
            <span>CAPE Instability: {data.capeJkg} J/kg</span>
            <span className={data.capeJkg > 1200 ? 'text-amber-300 font-bold' : 'text-emerald-400'}>
              {data.capeJkg > 1200 ? 'Thunder Potential' : 'Stable Column'}
            </span>
          </div>
        </div>

        {/* Meteorologist IAF Operational Insight */}
        <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 space-y-1.5">
          <div className="flex items-center justify-between text-[10.5px]">
            <span className="font-bold text-amber-300 flex items-center gap-1">
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>Today&apos;s Weather Summary</span>
            </span>
            <span className="text-[9.5px] text-white/40">Seetaramjee K. (IAF Retd.)</span>
          </div>
          <p className="text-[10.5px] text-white/75 leading-relaxed italic">
            "{data.meteorologistNote}"
          </p>
        </div>

        {/* Footer Actions */}
        <div className="pt-1 flex items-center justify-between text-xs">
          <span className="text-[10px] text-white/40">
            Click map to inspect any point
          </span>
          {onNavigateCity && data.locationName && (
            <button
              onClick={() => onNavigateCity(data.locationName)}
              className="px-2.5 py-1 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 text-[11px] font-semibold flex items-center gap-1 cursor-pointer transition-colors"
            >
              <span>Full City Forecast</span>
              <ExternalLink className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
