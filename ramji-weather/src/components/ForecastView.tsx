import React from 'react';
import {
  Sun,
  SunDim,
  CloudSun,
  Cloud,
  CloudFog,
  CloudDrizzle,
  CloudRain,
  CloudSnow,
  CloudLightning,
  Droplets,
  Wind,
  Compass,
  Gauge,
  Eye,
  Sunrise,
  Sunset,
  Radio,
  ChevronRight,
  TrendingUp,
  ShieldCheck,
  Calendar,
} from 'lucide-react';
import { CurrentWeather, DailyForecast, HourlyForecast, City } from '../types/weather';
import { AdBanner } from './AdBanner';

interface ForecastViewProps {
  currentCity: City;
  current: CurrentWeather | null;
  hourly: HourlyForecast[];
  daily: DailyForecast[];
  tempUnit: 'C' | 'F';
  onOpenScanner: () => void;
  onOpenTotalForecast?: () => void;
  onOpenAqi?: () => void;
}

export const ForecastView: React.FC<ForecastViewProps> = ({
  currentCity,
  current,
  hourly,
  daily,
  tempUnit,
  onOpenScanner,
  onOpenTotalForecast,
  onOpenAqi,
}) => {
  const formatTemp = (val: number | undefined) => {
    if (val === undefined || isNaN(val)) return '--°';
    if (tempUnit === 'F') {
      return `${Math.round((val * 9) / 5 + 32)}°`;
    }
    return `${Math.round(val)}°`;
  };

  const formatSunTime = (timeStr: string | undefined, defaultPeriod: 'AM' | 'PM') => {
    if (!timeStr) return defaultPeriod === 'AM' ? '05:48 AM' : '05:41 PM';
    const clean = timeStr.trim();
    if (clean.toUpperCase().includes('AM') || clean.toUpperCase().includes('PM')) {
      return clean;
    }
    return `${clean} ${defaultPeriod}`;
  };

  const getWeatherIcon = (code: number, className = 'w-6 h-6') => {
    if (code === 0) return <Sun className={`${className} text-amber-400`} />;
    if (code === 1) return <SunDim className={`${className} text-amber-300`} />;
    if (code === 2) return <CloudSun className={`${className} text-amber-200`} />;
    if (code === 3) return <Cloud className={`${className} text-zinc-300`} />;
    if (code === 45 || code === 48) return <CloudFog className={`${className} text-zinc-400`} />;
    if (code >= 51 && code <= 55) return <CloudDrizzle className={`${className} text-sky-400`} />;
    if (code >= 61 && code <= 65) return <CloudRain className={`${className} text-sky-400`} />;
    if (code >= 71 && code <= 77) return <CloudSnow className={`${className} text-blue-200`} />;
    if (code >= 80 && code <= 82) return <CloudRain className={`${className} text-sky-500`} />;
    if (code >= 95) return <CloudLightning className={`${className} text-amber-400`} />;
    return <CloudSun className={`${className} text-amber-300`} />;
  };

  const todayForecast = daily[0];

  return (
    <div className="space-y-4">
      {/* Hero Weather Card */}
      <div className="relative overflow-hidden bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-950 border border-zinc-800 rounded-2xl p-4 sm:p-6 shadow-xl">
        {/* Ambient glow accent */}
        <div className="absolute -top-12 -right-12 w-64 h-64 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-12 -left-12 w-64 h-64 bg-sky-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          {/* Main Temp & Condition */}
          <div className="flex items-start sm:items-center gap-5 sm:gap-8">
            <div className="flex flex-col">
              <div className="text-6xl sm:text-7xl font-black text-white tracking-tighter leading-none">
                {formatTemp(current?.temperature)}{' '}
              </div>
              <div className="flex items-center gap-2 mt-2 text-xs sm:text-sm text-zinc-400">
                <span>Feels like {formatTemp(current?.feelsLike)}</span>
                <span>•</span>
                <span>
                  H: {formatTemp(todayForecast?.maxTemp)} / L: {formatTemp(todayForecast?.minTemp)}
                </span>
              </div>
            </div>

            <div className="flex flex-col justify-center">
              <div className="flex items-center gap-2.5">
                {getWeatherIcon(current?.weatherCode ?? 2, 'w-8 h-8 sm:w-10 sm:h-10')}
                <div>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-zinc-100">
                    {current?.condition || 'Partly Cloudy'}{' '}
                  </h2>
                  <p className="text-xs sm:text-sm text-zinc-400 font-medium">
                    {currentCity.name}{' '}{currentCity.state ? `• ${currentCity.state}` : ''}
                  </p>
                </div>
              </div>

              {/* Rain Probability Badge */}
              <div className="flex items-center gap-2 mt-2.5">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-sky-500/15 text-sky-300 border border-sky-500/30">
                  <Droplets className="w-3.5 h-3.5 text-sky-400" />
                  {current?.rainChance ?? 20}% Chance of Rain
                </span>

                <button
                  onClick={onOpenScanner}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-400/20 text-amber-300 hover:bg-amber-400/30 border border-amber-400/40 transition group"
                >
                  <Radio className="w-3.5 h-3.5 text-amber-400 group-hover:animate-pulse" />
                  <span>View Live Rain Map</span>
                  <ChevronRight className="w-3 h-3 text-amber-400" />
                </button>
              </div>
            </div>
          </div>

          {/* Quick Atmospheric Metrics Summary */}
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-2 gap-2.5 min-w-[240px]">
            <div className="bg-zinc-950/70 border border-zinc-800/80 rounded-xl p-2.5 text-center">
              <div className="text-[11px] text-zinc-400 flex items-center justify-center gap-1">
                <Droplets className="w-3 h-3 text-sky-400" />
                <span>Humidity </span>
              </div>
              <div className="text-base font-bold text-zinc-100 mt-0.5">
                {' '}{current?.humidity ?? 68}%
              </div>
            </div>

            <div className="bg-zinc-950/70 border border-zinc-800/80 rounded-xl p-2.5 text-center">
              <div className="text-[11px] text-zinc-400 flex items-center justify-center gap-1">
                <Wind className="w-3 h-3 text-teal-400" />
                <span>Wind </span>
              </div>
              <div className="text-base font-bold text-zinc-100 mt-0.5">
                {' '}{current?.windSpeed ?? 14}{' '}<span className="text-xs font-normal text-zinc-400">km/h</span>
              </div>
            </div>

            <div className="bg-zinc-950/70 border border-zinc-800/80 rounded-xl p-2.5 text-center">
              <div className="text-[11px] text-zinc-400 flex items-center justify-center gap-1">
                <Sun className="w-3 h-3 text-amber-400" />
                <span>UV Index </span>
              </div>
              <div className="text-base font-bold text-zinc-100 mt-0.5">
                {' '}{current?.uvIndex ?? 7}{' '}<span className="text-xs font-normal text-zinc-400">/ 11</span>
              </div>
            </div>

            <div
              onClick={onOpenAqi}
              className="bg-zinc-950/70 border border-zinc-800/80 rounded-xl p-2.5 text-center cursor-pointer hover:border-zinc-700 transition"
              title="Click to view detailed Air Quality"
            >
              <div className="text-[11px] text-zinc-400 flex items-center justify-center gap-1">
                <Gauge className="w-3 h-3 text-emerald-400" />
                <span>AQI Status </span>
              </div>
              <div className="text-base font-bold text-amber-400 mt-0.5 flex items-center justify-center gap-1">
                <span>Air Index </span>
                <ChevronRight className="w-3 h-3 text-zinc-500" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Hourly Forecast Carousel */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden shadow-lg">
        <div className="px-4 py-3 border-b border-zinc-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="font-bold text-sm text-zinc-100">Hourly Forecast</span>
            <span className="text-xs text-zinc-400">• Next 24 Hours</span>
          </div>
          <span className="text-xs text-zinc-400 font-mono">IST</span>
        </div>

        <div className="flex overflow-x-auto divide-x divide-zinc-800/80 scrollbar-none py-2 bg-zinc-950/40">
          {hourly.map((h, i) => (
            <div
              key={i}
              className="flex-shrink-0 w-20 py-2.5 px-1.5 flex flex-col items-center justify-center gap-1.5 hover:bg-zinc-800/40 transition rounded-lg mx-0.5"
            >
              <span className="text-[11px] text-zinc-400 font-medium">{h.hourLabel}{' '}</span>
              <div className="my-0.5">{getWeatherIcon(h.weatherCode, 'w-6 h-6')}</div>
              <span className="text-sm font-bold text-zinc-100">{formatTemp(h.temp)}</span>
              <div className="flex items-center gap-0.5 text-[10px] text-sky-400 font-semibold">
                <Droplets className="w-2.5 h-2.5" />
                <span>{h.rainChance}%</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* In-feed Ad Banner Slot between Hourly and 7-Day Outlook */}
      <AdBanner slot="5432109876" format="auto" className="my-2" />

      {/* Grid: 7-Day Forecast & Detailed Environmental Metrics */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* 7-Day Forecast List */}
        <div className="lg:col-span-2 bg-zinc-900 border border-zinc-800 rounded-2xl p-4 shadow-lg flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
              <span className="font-bold text-sm text-zinc-100">7-Day Weather Outlook</span>
              <span className="text-xs text-zinc-400">Min / Max Temperature</span>
            </div>

            <div className="divide-y divide-zinc-800/70 mt-1">
              {daily.map((d, idx) => (
                <div
                  key={idx}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3 text-xs sm:text-sm hover:bg-zinc-800/30 px-2 rounded-xl transition cursor-pointer"
                  onClick={onOpenScanner}
                  title="Click to view live & forecast rain on the Live Rain Map"
                >
                  <div className="flex items-center justify-between sm:justify-start gap-3">
                    <div className="w-24 sm:w-28 font-semibold text-zinc-200">
                      {d.dayLabel}{' '}
                      <span className="block text-[10px] text-zinc-400 font-normal">
                        {d.date.slice(5)}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      {getWeatherIcon(d.weatherCode, 'w-5 h-5')}
                      <span className="text-zinc-300 font-medium">{d.condition}</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-5">
                    {/* Rain probability bar */}
                    <div className="flex items-center gap-1.5 text-xs text-sky-400 font-medium">
                      <Droplets className="w-3.5 h-3.5" />
                      <span>{d.rainChance}%</span>
                    </div>

                    {/* Min/Max Temperature */}
                    <div className="flex items-center gap-3 font-mono text-xs sm:text-sm">
                      <span className="text-zinc-400">{formatTemp(d.minTemp)}</span>
                      <div className="w-16 h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-sky-400 via-amber-400 to-rose-400"
                          style={{
                            width: `${Math.min(100, Math.max(20, (d.maxTemp / 45) * 100))}%`,
                          }}
                        />
                      </div>
                      <span className="font-bold text-zinc-100">{formatTemp(d.maxTemp)}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-zinc-800/60 mt-3 flex items-center justify-between text-xs text-zinc-400">
            <span>High-precision ECMWF IFS 0.25° Model Projections</span>
            <button
              onClick={onOpenScanner}
              className="text-cyan-400 hover:text-cyan-300 font-semibold flex items-center gap-1"
            >
              <span>Launch 20X Doppler Radar</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Detailed Atmospheric Cards & Sun Times */}
        <div className="space-y-4">
          {/* Sun Cycle Card */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 shadow-lg">
            <span className="font-bold text-sm text-zinc-100 block mb-3">Sun Schedule</span>
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-zinc-950/70 border border-zinc-800 rounded-xl p-3 flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
                  <Sunrise className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] text-zinc-400 block">Sunrise</span>
                  <span className="text-sm font-bold text-zinc-100">
                    {formatSunTime(current?.sunrise, 'AM')}
                  </span>
                </div>
              </div>

              <div className="bg-zinc-950/70 border border-zinc-800 rounded-xl p-3 flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-orange-500/10 border border-orange-500/30 flex items-center justify-center text-orange-400">
                  <Sunset className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] text-zinc-400 block">Sunset</span>
                  <span className="text-sm font-bold text-zinc-100">
                    {formatSunTime(current?.sunset, 'PM')}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Barometric Pressure & Visibility */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 shadow-lg space-y-3">
            <span className="font-bold text-sm text-zinc-100 block">Atmosphere & Sky</span>

            <div className="grid grid-cols-2 gap-3">
              <div className="bg-zinc-950/70 border border-zinc-800 rounded-xl p-3">
                <div className="flex items-center gap-1.5 text-zinc-400 text-xs mb-1">
                  <Gauge className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Pressure </span>
                </div>
                <div className="text-sm font-bold text-zinc-100">
                  {Math.min(1085, Math.max(870, Math.round(current?.pressure || 1012)))}{' '}<span className="text-xs font-normal text-zinc-400">hPa</span>
                </div>
                <div className="text-[10px] text-emerald-400 mt-1">WMO Normal (870-1085 hPa)</div>
              </div>

              <div className="bg-zinc-950/70 border border-zinc-800 rounded-xl p-3">
                <div className="flex items-center gap-1.5 text-zinc-400 text-xs mb-1">
                  <Eye className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Visibility </span>
                </div>
                <div className="text-sm font-bold text-zinc-100">
                  {current?.visibility || 9}{' '}<span className="text-xs font-normal text-zinc-400">km</span>
                </div>
                <div className="text-[10px] text-zinc-400 mt-1">Clear visibility</div>
              </div>
            </div>

            {/* Weather Tip for India */}
            <div className="bg-amber-400/10 border border-amber-400/20 rounded-xl p-3 flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
              <div className="text-xs text-zinc-300">
                <span className="font-semibold text-amber-300 block">Regional Weather Advisory</span>
                Coastal & peninsular moisture levels remain active. Stay hydrated and monitor the Doppler radar scanner for passing convective rain cells.
              </div>
            </div>

            {/* ECMWF IFS 7-Day Total Rainfall Overlay Card */}
            {onOpenTotalForecast && (
              <div className="bg-gradient-to-br from-sky-950/60 to-zinc-900 border border-sky-600/40 rounded-2xl p-4 shadow-xl space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-sky-500/20 border border-sky-400/40 flex items-center justify-center text-sky-400">
                      <CloudRain className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-xs font-bold text-zinc-100 block">
                        ECMWF 7-Day Total Rain
                      </span>
                      <span className="text-[10px] text-zinc-400">
                        {currentCity.name}{' '}Accumulation
                      </span>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-extrabold font-mono text-sky-300">
                      {daily.reduce((sum, d) => sum + (d.precipitation || 0), 0).toFixed(1)}{' '}mm
                    </span>
                    <span className="block text-[9px] text-zinc-500 font-mono">168h Total</span>
                  </div>
                </div>
                {/* ECMWF 7-Day Rain Mini Bars */}
                <div className="bg-zinc-950/90 border border-zinc-800/80 rounded-xl p-3 space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-bold text-zinc-300">
                    <span>Day-by-Day Precipitation</span>
                    <span className="text-sky-400 font-mono text-[10px]">7-Day Matrix</span>
                  </div>
                  <div className="grid grid-cols-7 gap-1 text-center">
                    {daily.map((d, i) => {
                      const rainVal = d.precipitation || 0;
                      const col = rainVal < 5 ? '#a8d8ff' : rainVal < 20 ? '#0080ff' : rainVal < 50 ? '#ff8c00' : '#ff0000';
                      return (
                        <div key={i} className="flex flex-col items-center gap-1 bg-zinc-900/60 p-1 rounded-lg">
                          <span className="text-[9px] text-zinc-400">{d.dayLabel.slice(0, 3)}</span>
                          <div className="w-full h-10 bg-zinc-800 rounded flex flex-col justify-end p-0.5">
                            <div
                              className="w-full rounded transition-all"
                              style={{
                                height: `${Math.min(100, Math.max(12, rainVal * 5))}%`,
                                backgroundColor: col,
                              }}
                            />
                          </div>
                          <span className="text-[10px] font-mono font-bold text-zinc-200">{rainVal}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
