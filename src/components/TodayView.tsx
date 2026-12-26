import React, { useEffect, useRef, useState } from 'react';
import {
  Wind,
  Droplets,
  Gauge,
  Sun,
  Eye,
  Sunrise,
  Sunset,
  Thermometer,
  Moon,
  ChevronLeft,
  ChevronRight,
  Info,
  ArrowUp,
} from 'lucide-react';
import { City, CurrentWeather, DailyForecast, HourlyForecast, AQIItem, WindUnit, formatWindSpeed } from '../types/weather';
import { computeSunTimesIST, getMoonPhase } from '../services/weatherApi';
import {
  formatTemperature,
  getCompassDirection,
  getHeroGradient,
  renderWeatherIcon,
} from '../utils/weatherFormat';
import { DailyBriefing } from './DailyBriefing';
import { WeatherAlerts } from './WeatherAlerts';
import { MetarCard } from './MetarCard';
import { MetarReport } from '../types/metar';
import { fetchIndianMetars, findNearestMetarStation } from '../services/metarApi';

interface TodayViewProps {
  currentCity: City;
  current: CurrentWeather | null;
  hourly: HourlyForecast[];
  daily: DailyForecast[];
  aqiData: AQIItem | null;
  tempUnit: 'C' | 'F';
  windUnit?: WindUnit;
  isLoading?: boolean;
  telemetryUnavailable?: boolean;
  onOpenTenDay: () => void;
  onOpenHourly: () => void;
  onOpenRadar: () => void;
  onOpenAqi: () => void;
  onImproveLocation: () => void;
}

export const TodayView: React.FC<TodayViewProps> = ({
  currentCity,
  current,
  hourly,
  daily,
  aqiData,
  tempUnit,
  windUnit = 'km/h',
  isLoading = false,
  telemetryUnavailable = false,
  onOpenTenDay,
  onOpenHourly,
  onOpenRadar,
  onOpenAqi,
}) => {
  const scrollStripRef = useRef<HTMLDivElement>(null);
  const mapPreviewRef = useRef<HTMLDivElement>(null);
  const [loadMapPreview, setLoadMapPreview] = useState(false);
  const [metarReports, setMetarReports] = useState<MetarReport[]>([]);
  const [metarLoading, setMetarLoading] = useState(false);
  const [selectedIcao, setSelectedIcao] = useState<string | null>(null);

  const loadMetars = (forceRefresh = false) => {
    setMetarLoading(true);
    fetchIndianMetars(forceRefresh)
      .then((reports) => setMetarReports(reports))
      .catch(() => {})
      .finally(() => setMetarLoading(false));
  };

  useEffect(() => {
    loadMetars(false);
  }, []);

  useEffect(() => {
    setSelectedIcao(null);
  }, [currentCity.id]);

  const nearestMetar = Number.isFinite(currentCity.lat) && Number.isFinite(currentCity.lon)
    ? findNearestMetarStation(currentCity.lat, currentCity.lon, metarReports)
    : null;
  const activeMetar = selectedIcao
    ? metarReports.find((r) => r.icaoId === selectedIcao) ?? nearestMetar?.report ?? null
    : nearestMetar?.report ?? null;
  const activeMetarDistanceKm = selectedIcao ? undefined : nearestMetar?.distanceKm;

  useEffect(() => {
    if (loadMapPreview) return;
    const el = mapPreviewRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setLoadMapPreview(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setLoadMapPreview(true);
          observer.disconnect();
        }
      },
      { rootMargin: '80px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [loadMapPreview]);

  const citySun = Number.isFinite(currentCity.lat) && Number.isFinite(currentCity.lon)
    ? computeSunTimesIST(currentCity.lat, currentCity.lon)
    : { sunrise: '--:--', sunset: '--:--' };
  const moonPhaseLabel = current?.moonPhase || getMoonPhase();

  const todayForecast = daily[0];
  const visibleHourly = hourly.slice(0, 14);

  const scrollHourly = (dir: -1 | 1) => {
    if (!scrollStripRef.current) return;
    scrollStripRef.current.scrollBy({ left: dir * 280, behavior: 'smooth' });
  };

  // Global min/max across 7-day preview for Weather.com orange range bars
  const previewDays = daily.slice(0, 7);
  const weekMin = previewDays.length > 0 ? Math.min(...previewDays.map((d) => d.minTemp)) : 20;
  const weekMax = previewDays.length > 0 ? Math.max(...previewDays.map((d) => d.maxTemp)) : 36;
  const weekSpan = Math.max(1, weekMax - weekMin);

  // SVG temperature curve coordinates for Today's Outlook
  const curveTemps = visibleHourly.map((h) => h.temp);
  const cMin = curveTemps.length > 0 ? Math.min(...curveTemps) : 22;
  const cMax = curveTemps.length > 0 ? Math.max(...curveTemps) : 34;
  const cSpan = Math.max(2, cMax - cMin);
  const colW = 84;
  const svgW = Math.max(colW, visibleHourly.length * colW);
  const svgH = 86;

  const points = visibleHourly.map((h, i) => {
    const x = i * colW + colW / 2;
    const norm = (h.temp - cMin) / cSpan;
    const y = svgH - 16 - norm * (svgH - 46);
    return { x, y, temp: h.temp };
  });

  const buildSmoothPath = (pts: Array<{ x: number; y: number }>) => {
    if (pts.length === 0) return '';
    if (pts.length === 1) return `M ${pts[0].x} ${pts[0].y}`;
    let d = `M ${pts[0].x} ${pts[0].y}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i];
      const p1 = pts[i + 1];
      const cx = (p0.x + p1.x) / 2;
      d += ` C ${cx} ${p0.y}, ${cx} ${p1.y}, ${p1.x} ${p1.y}`;
    }
    return d;
  };

  // AQI Ring Gauge calculations
  const aqiScore = aqiData?.aqi ?? null;
  const aqiCategory = aqiData?.category ?? 'Synchronizing';
  const aqiColor = aqiData?.color ?? '#9CA3AF';
  const aqiAdvice = aqiScore === null
    ? `Fetching CPCB air quality telemetry for ${currentCity.name}...`
    : aqiScore <= 50
      ? 'Air quality is clean and poses little or no health risk.'
      : aqiScore <= 100
        ? 'May cause minor breathing discomfort to sensitive people.'
        : aqiScore <= 200
          ? 'Breathing discomfort to people with asthma or heart disease.'
          : 'Unhealthy air quality. Limit prolonged outdoor exertion.';
  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const aqiProgress = aqiScore !== null ? Math.min(1, Math.max(0.08, aqiScore / 400)) : 0.08;
  const strokeDashoffset = circumference * (1 - aqiProgress);

  const heroGradient = getHeroGradient(current?.weatherCode, current?.isDay ?? true);

  return (
    <div className="space-y-8">
      {/* Main 2-Column Weather Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* LEFT MAIN COLUMN (8 cols) */}
        <div className="lg:col-span-8 space-y-8 min-w-0">
          {/* City Weather Heading + Hero Card */}
          <section aria-label="Current Conditions">
            <div className="mb-4">
              <h1 className="text-[32px] sm:text-[36px] font-black text-[#1f1f1f] tracking-tight">
                {currentCity.name} Weather
              </h1>
              <p className="text-[15px] sm:text-[16px] text-[#5f6368] mt-1.5 min-h-[24px] truncate">
                <span>
                  {currentCity.name}
                  {currentCity.state && currentCity.state !== 'India' ? `, ${currentCity.state}` : ''}
                </span>
                <span className="mx-2">·</span>
                <span>
                  {current?.updatedAt
                    ? `As of ${current.updatedAt}`
                    : isLoading
                      ? 'Syncing telemetry...'
                      : telemetryUnavailable
                        ? 'Live telemetry unavailable'
                        : 'Live IST'}
                </span>
              </p>
            </div>

            {/* Hero Atmospheric Card */}
            <div
              className={`relative overflow-hidden rounded-2xl sm:rounded-3xl bg-gradient-to-br ${heroGradient} text-white p-5 sm:p-8 shadow-sm`}
            >
              {/* Soft Atmospheric Clouds Overlay */}
              <div className="absolute -top-16 -right-12 w-72 h-72 rounded-full bg-white/10 blur-3xl pointer-events-none" />
              <div className="absolute -bottom-20 left-1/3 w-80 h-60 rounded-full bg-black/15 blur-3xl pointer-events-none" />

              <div className="relative z-10 flex flex-col xs:flex-row xs:items-center justify-between gap-4 sm:gap-6">
                <div>
                  <div className="text-[64px] xs:text-[76px] sm:text-[96px] font-black leading-none tracking-tight tabular-nums">
                    {formatTemperature(current?.temperature, tempUnit)}
                  </div>
                  <div className="mt-3 sm:mt-4 text-[14.5px] xs:text-[16px] sm:text-[18px] font-medium text-white/95 flex flex-wrap items-center gap-x-2.5 sm:gap-x-3 gap-y-1">
                    <span>
                      Feels Like <strong className="font-bold">{formatTemperature(current?.feelsLike, tempUnit)}</strong>
                    </span>
                    <span className="text-white/70" aria-hidden="true">|</span>
                    <span>
                      High <strong className="font-bold">{formatTemperature(todayForecast?.maxTemp, tempUnit)}</strong>
                    </span>
                    <span className="text-white/70" aria-hidden="true">|</span>
                    <span>
                      Low <strong className="font-bold">{formatTemperature(todayForecast?.minTemp, tempUnit)}</strong>
                    </span>
                  </div>
                  <div className="mt-1.5 sm:mt-2 text-[14.5px] xs:text-[16px] sm:text-[18px] font-medium text-white/95 flex items-center gap-2.5 sm:gap-3">
                    <span>
                      Chance of Rain <strong className="font-bold">{current ? `${current.rainChance}%` : '--'}</strong>
                    </span>
                    <span className="text-white/70" aria-hidden="true">|</span>
                    <span>
                      <strong className="font-bold">{current ? `${current.precipitation} mm` : '--'}</strong>
                    </span>
                  </div>
                </div>

                <div className="flex xs:flex-col items-center justify-start xs:justify-center text-left xs:text-center shrink-0 pr-2 sm:pr-6 gap-3 xs:gap-0">
                  {renderWeatherIcon(current?.weatherCode, 'w-14 h-14 xs:w-20 xs:h-20 sm:w-24 sm:h-24 drop-shadow-lg', current?.isDay ?? true, true)}
                  <span className="xs:mt-2.5 text-[18px] sm:text-[23px] font-black tracking-tight">
                    {current?.condition || (telemetryUnavailable ? 'Unavailable' : 'Synchronizing')}
                  </span>
                </div>
              </div>
            </div>
          </section>

          {/* Regional Alert Banner */}
          <WeatherAlerts currentCity={currentCity} current={current} />

          {/* Today's Outlook (Hourly Temperature Curve Carousel) */}
          <section aria-label="Today's Outlook">
            <div className="flex items-center justify-between mb-1.5">
              <h2 className="text-[24px] font-black text-[#1f1f1f] tracking-tight">
                Today&apos;s outlook
              </h2>
              <button
                onClick={onOpenHourly}
                className="text-sm font-bold text-[#1B4DE4] hover:underline cursor-pointer"
              >
                Full 48-hr forecast →
              </button>
            </div>
            <p className="text-[16px] text-[#5f6368] mb-4 min-h-[48px]">
              {current && todayForecast
                ? `Today's high will reach ${formatTemperature(todayForecast.maxTemp, tempUnit)} with ${current.condition.toLowerCase()} skies and ${current.rainChance}% rain probability.`
                : `Synchronizing ${currentCity.name} hourly atmospheric outlook...`}
            </p>

            <div className="relative rounded-2xl border border-gray-200 bg-white overflow-hidden group">
              {/* Scroll Buttons */}
              <button
                onClick={() => scrollHourly(-1)}
                aria-label="Scroll hourly outlook left"
                className="hidden sm:flex items-center justify-center w-10 h-10 rounded-full bg-white border border-gray-200 shadow-md text-[#1f1f1f] hover:bg-[#F4F5F7] absolute left-3 top-1/2 -translate-y-1/2 z-20 cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                onClick={() => scrollHourly(1)}
                aria-label="Scroll hourly outlook right"
                className="hidden sm:flex items-center justify-center w-10 h-10 rounded-full bg-white border border-gray-200 shadow-md text-[#1f1f1f] hover:bg-[#F4F5F7] absolute right-3 top-1/2 -translate-y-1/2 z-20 cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>

              <div
                ref={scrollStripRef}
                className="overflow-x-auto scrollbar-none px-4 sm:px-8 py-5 touch-pan-x overscroll-x-contain"
                style={{ WebkitOverflowScrolling: 'touch' }}
              >
                <div style={{ width: `${svgW + 24}px` }} className="relative pr-6">
                  {/* Top Row: Time + Weather Icon */}
                  <div className="flex min-h-[82px]">
                    {visibleHourly.map((h, i) => {
                      const isNow = i === 0;
                      return (
                        <div
                          key={i}
                          onClick={onOpenHourly}
                          style={{ width: `${colW}px` }}
                          className={`shrink-0 flex flex-col items-center pt-2 pb-1 rounded-t-xl cursor-pointer transition-colors ${
                            isNow
                              ? 'bg-white shadow-[0_-4px_16px_rgba(0,0,0,0.06)] relative z-10'
                              : 'hover:bg-[#F7F8FA]'
                          }`}
                        >
                          <span
                            className={`text-[14.5px] ${
                              isNow ? 'font-black text-[#1f1f1f]' : 'font-semibold text-[#5f6368]'
                            }`}
                          >
                            {h.hourLabel}
                          </span>
                          <div className="my-2.5">
                            {renderWeatherIcon(h.weatherCode, 'w-7 h-7', h.isDay, false)}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* SVG Orange Temperature Curve */}
                  <div className="relative" style={{ height: `${svgH}px` }}>
                    <svg
                      width={svgW}
                      height={svgH}
                      viewBox={`0 0 ${svgW} ${svgH}`}
                      className="overflow-visible block"
                    >
                      <path
                        d={buildSmoothPath(points)}
                        fill="none"
                        stroke="#E86C1F"
                        strokeWidth="3"
                        strokeLinecap="round"
                      />
                      {points.map((pt, idx) => (
                        <g key={idx}>
                          <text
                            x={pt.x}
                            y={pt.y - 12}
                            textAnchor="middle"
                            fill="#1f1f1f"
                            fontSize="15"
                            fontWeight={idx === 0 ? '800' : '700'}
                          >
                            {formatTemperature(pt.temp, tempUnit)}
                          </text>
                          <circle
                            cx={pt.x}
                            cy={pt.y}
                            r={idx === 0 ? 5 : 3.5}
                            fill="#E86C1F"
                            stroke="#ffffff"
                            strokeWidth="2"
                          />
                        </g>
                      ))}
                    </svg>
                  </div>

                  {/* Bottom Rain % Row */}
                  <div className="flex pt-1.5 min-h-[26px]">
                    {visibleHourly.map((h, i) => (
                      <div
                        key={i}
                        style={{ width: `${colW}px` }}
                        className="shrink-0 flex items-center justify-center gap-1 text-[13.5px] font-semibold text-[#5f6368]"
                      >
                        <Droplets className="w-3.5 h-3.5 text-[#1B4DE4]" />
                        <span>{h.rainChance}%</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Weather Details 2-Column Metric Grid */}
          <section aria-label="Weather Details" className="bg-[#F4F5F7] rounded-3xl px-5 sm:px-8 py-4 sm:py-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 sm:gap-x-12 divide-y sm:divide-y-0 divide-gray-200/80">
              {/* Left Column of Metrics */}
              <div className="divide-y divide-gray-200/80">
                <div className="py-3.5 sm:py-4 flex items-center justify-between text-[15px] sm:text-[16px]">
                  <span className="flex items-center gap-2.5 sm:gap-3 text-[#4B5563]">
                    <Wind className="w-5 h-5 text-[#1f1f1f]" aria-hidden="true" />
                    <span>Wind</span>
                  </span>
                  <span className="font-bold text-[#1f1f1f] flex items-center gap-1.5 tabular-nums">
                    {current ? (
                      current.windDirection !== null && current.windDirection !== undefined ? (
                        <>
                          <ArrowUp
                            className="w-4 h-4 text-[#1f1f1f]"
                            style={{ transform: `rotate(${current.windDirection + 180}deg)` }}
                            aria-label={`Wind blowing from ${getCompassDirection(current.windDirection)}`}
                          />
                          <span>
                            {formatWindSpeed(current.windSpeed, windUnit)} {getCompassDirection(current.windDirection)}
                          </span>
                        </>
                      ) : (
                        <span>{formatWindSpeed(current.windSpeed, windUnit)}</span>
                      )
                    ) : (
                      <span>--</span>
                    )}
                  </span>
                </div>

                <div
                  onClick={onOpenAqi}
                  className="py-3.5 sm:py-4 flex items-center justify-between text-[15px] sm:text-[16px] cursor-pointer hover:text-[#1B4DE4] transition-colors"
                >
                  <span className="flex items-center gap-2.5 sm:gap-3 text-[#4B5563]">
                    <Gauge className="w-5 h-5 text-[#1f1f1f]" aria-hidden="true" />
                    <span>Air Quality</span>
                  </span>
                  <span className="font-bold text-[#1f1f1f] tabular-nums">
                    {aqiScore !== null ? `${aqiScore} - ${aqiCategory}` : '--'}
                  </span>
                </div>

                <div className="py-3.5 sm:py-4 flex items-center justify-between text-[15px] sm:text-[16px]">
                  <span className="flex items-center gap-2.5 sm:gap-3 text-[#4B5563]">
                    <Gauge className="w-5 h-5 text-[#1f1f1f]" aria-hidden="true" />
                    <span>Pressure</span>
                  </span>
                  <span className="font-bold text-[#1f1f1f] tabular-nums">
                    {current?.pressure !== null && current?.pressure !== undefined ? `${current.pressure} hPa` : '--'}
                  </span>
                </div>

                <div className="py-3.5 sm:py-4 flex items-center justify-between text-[15px] sm:text-[16px]">
                  <span className="flex items-center gap-2.5 sm:gap-3 text-[#4B5563]">
                    <Eye className="w-5 h-5 text-[#1f1f1f]" aria-hidden="true" />
                    <span>Visibility</span>
                  </span>
                  <span className="font-bold text-[#1f1f1f] tabular-nums">
                    {current?.visibility !== null && current?.visibility !== undefined ? `${current.visibility} km` : '--'}
                  </span>
                </div>

                <div className="py-3.5 sm:py-4 flex items-center justify-between text-[15px] sm:text-[16px]">
                  <span className="flex items-center gap-2.5 sm:gap-3 text-[#4B5563]">
                    <Sunrise className="w-5 h-5 text-[#1f1f1f]" aria-hidden="true" />
                    <span>Sunrise</span>
                  </span>
                  <span className="font-bold text-[#1f1f1f] tabular-nums">
                    {current?.sunrise ?? citySun.sunrise}
                  </span>
                </div>
              </div>

              {/* Right Column of Metrics */}
              <div className="divide-y divide-gray-200/80">
                <div className="py-3.5 sm:py-4 flex items-center justify-between text-[15px] sm:text-[16px]">
                  <span className="flex items-center gap-2.5 sm:gap-3 text-[#4B5563]">
                    <Droplets className="w-5 h-5 text-[#1f1f1f]" aria-hidden="true" />
                    <span>Humidity</span>
                  </span>
                  <span className="font-bold text-[#1f1f1f] tabular-nums">
                    {current ? `${current.humidity}%` : '--'}
                  </span>
                </div>

                <div className="py-3.5 sm:py-4 flex items-center justify-between text-[15px] sm:text-[16px]">
                  <span className="flex items-center gap-2.5 sm:gap-3 text-[#4B5563]">
                    <Thermometer className="w-5 h-5 text-[#1f1f1f]" aria-hidden="true" />
                    <span>Dew Point</span>
                  </span>
                  <span className="font-bold text-[#1f1f1f] tabular-nums">
                    {formatTemperature(current?.dewPoint, tempUnit)}
                  </span>
                </div>

                <div className="py-3.5 sm:py-4 flex items-center justify-between text-[15px] sm:text-[16px]">
                  <span className="flex items-center gap-2.5 sm:gap-3 text-[#4B5563]">
                    <Sun className="w-5 h-5 text-[#1f1f1f]" aria-hidden="true" />
                    <span>UV Index</span>
                  </span>
                  <span className="font-bold text-[#1f1f1f] tabular-nums">
                    {current?.uvIndex !== null && current?.uvIndex !== undefined ? `${current.uvIndex} of 11` : '--'}
                  </span>
                </div>

                <div className="py-3.5 sm:py-4 flex items-center justify-between text-[15px] sm:text-[16px]">
                  <span className="flex items-center gap-2.5 sm:gap-3 text-[#4B5563]">
                    <Moon className="w-5 h-5 text-[#1f1f1f]" aria-hidden="true" />
                    <span>Moon Phase</span>
                  </span>
                  <span className="font-bold text-[#1f1f1f]">
                    {moonPhaseLabel}
                  </span>
                </div>

                <div className="py-3.5 sm:py-4 flex items-center justify-between text-[15px] sm:text-[16px]">
                  <span className="flex items-center gap-2.5 sm:gap-3 text-[#4B5563]">
                    <Sunset className="w-5 h-5 text-[#1f1f1f]" aria-hidden="true" />
                    <span>Sunset</span>
                  </span>
                  <span className="font-bold text-[#1f1f1f] tabular-nums">
                    {current?.sunset ?? citySun.sunset}
                  </span>
                </div>
              </div>
            </div>
          </section>

          {/* Daily Forecast Preview */}
          <section aria-label="Daily Forecast">
            <h2 className="text-[22px] sm:text-[24px] font-black text-[#1f1f1f] tracking-tight mb-4">
              {currentCity.name} Daily Forecast
            </h2>

            <div className={`divide-y divide-gray-100 ${!telemetryUnavailable || previewDays.length > 0 ? 'min-h-[315px] sm:min-h-[364px]' : ''}`}>
              {previewDays.map((d, idx) => {
                const leftPct = ((d.minTemp - weekMin) / weekSpan) * 100;
                const widthPct = Math.max(12, ((d.maxTemp - d.minTemp) / weekSpan) * 100);
                return (
                  <div
                    key={idx}
                    onClick={onOpenTenDay}
                    className="py-3 sm:py-3.5 flex items-center justify-between gap-1.5 sm:gap-3 hover:bg-[#F7F8FA] px-1.5 sm:px-2.5 -mx-1.5 sm:-mx-2.5 rounded-xl transition-colors cursor-pointer text-[14.5px] sm:text-[16px]"
                  >
                    <div className="w-16 sm:w-28 font-bold text-[#1f1f1f] shrink-0 text-[14px] sm:text-[16px]">
                      {d.dayLabel}
                    </div>

                    <div className="flex items-center gap-1.5 sm:gap-2.5 w-14 sm:w-24 shrink-0">
                      {renderWeatherIcon(d.weatherCode, 'w-5 h-5 sm:w-6 sm:h-6 shrink-0', true, false)}
                      <span className="text-[12.5px] sm:text-[14px] text-[#4B5563] font-semibold tabular-nums">
                        {d.rainChance}%
                      </span>
                    </div>

                    <div className="hidden sm:block flex-1 text-[#1f1f1f] font-medium truncate text-[16px]">
                      {d.condition}
                    </div>

                    <div className="flex items-center gap-1.5 sm:gap-4 shrink-0">
                      <span className="w-7 sm:w-9 text-right text-[#4B5563] font-semibold tabular-nums text-[13.5px] sm:text-[16px]">
                        {formatTemperature(d.minTemp, tempUnit)}
                      </span>
                      <div className="w-12 xs:w-18 sm:w-48 h-1.5 sm:h-2 bg-[#ECEEF2] rounded-full relative overflow-hidden">
                        <div
                          className="absolute top-0 bottom-0 rounded-full bg-gradient-to-r from-[#F59E0B] to-[#E86C1F]"
                          style={{
                            left: `${Math.min(82, Math.max(0, leftPct))}%`,
                            width: `${Math.min(100 - leftPct, widthPct)}%`,
                          }}
                        />
                      </div>
                      <span className="w-7 sm:w-9 text-right font-black text-[#1f1f1f] tabular-nums text-[13.5px] sm:text-[16px]">
                        {formatTemperature(d.maxTemp, tempUnit)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-5">
              <button
                onClick={onOpenTenDay}
                className="px-6 py-3 rounded-xl bg-[#0B162C] hover:bg-[#17284b] text-white text-[15px] font-bold transition-colors cursor-pointer"
              >
                Next 10 days →
              </button>
            </div>
          </section>

          {/* Weather Map Preview Card (+15% height: 300px -> 345px) */}
          <section aria-label={`${currentCity.name} Live Rain & Weather Map Preview`}>
            <div className="flex items-center justify-between mb-3.5">
              <h2 className="text-[23px] font-bold text-[#1f1f1f] tracking-tight flex items-center gap-2">
                <span>{currentCity.name} Live Weather Map</span>
              </h2>
              <button
                onClick={onOpenRadar}
                className="text-[13.5px] font-bold text-[#1B4DE4] hover:underline cursor-pointer flex items-center gap-1"
              >
                <span>Open Full Weather Map</span>
                <span>→</span>
              </button>
            </div>
            <div
              ref={mapPreviewRef}
              onMouseEnter={() => setLoadMapPreview(true)}
              onClick={onOpenRadar}
              className="relative h-[300px] sm:h-[345px] rounded-2xl overflow-hidden border border-gray-200 cursor-pointer group shadow-sm bg-[#020712]"
            >
              {loadMapPreview ? (
                <iframe
                  src={`/weathermap/?embed=1&lat=${encodeURIComponent(Number.isFinite(currentCity.lat) ? currentCity.lat : 20.59)}&lng=${encodeURIComponent(Number.isFinite(currentCity.lon) ? currentCity.lon : 78.96)}&zoom=6.8&city=${encodeURIComponent(currentCity.name)}`}
                  title={`${currentCity.name} Weather Map Preview`}
                  loading="lazy"
                  className="w-full h-full border-0 pointer-events-none block"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#020712] via-[#04122b] to-[#062040] text-slate-300 text-xs font-medium px-4 text-center">
                  Interactive Live Rain &amp; Wind Map · Tap or scroll to load
                </div>
              )}
              <div className="absolute top-3.5 left-3.5 px-3.5 py-1.5 rounded-md bg-[#1C1D21]/85 text-white text-[13px] font-semibold flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>Live Weather Map · {currentCity.name}</span>
              </div>
              <div className="absolute bottom-2.5 right-2.5 px-2 py-0.5 rounded bg-black/75 backdrop-blur-sm text-[10.5px] text-white/70 flex items-center gap-1 pointer-events-none">
                <span>NOAA GFS 0.25° · Weather Spectrum</span>
              </div>
            </div>
          </section>

          {/* Daily Weather & Storm Check */}
          <DailyBriefing
            city={currentCity}
            current={current}
            hourly={hourly}
            daily={daily}
            aqiData={aqiData}
            tempUnit={tempUnit}
            windUnit={windUnit}
            isLoading={isLoading}
            onOpenRadar={onOpenRadar}
            onOpenAqi={onOpenAqi}
          />
        </div>

        {/* RIGHT RAIL SIDEBAR (4 cols) */}
        <aside className="lg:col-span-4 space-y-8">
          {/* Air Quality Index Card */}
          <section aria-label="Air Quality Index Summary">
            <h2 className="text-[22px] font-bold text-[#1f1f1f] tracking-tight mb-4">
              Air Quality Index
            </h2>

            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-4">
                {/* Circular SVG Ring Gauge */}
                <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
                  <svg className="w-24 h-24 -rotate-90" viewBox="0 0 80 80">
                    <circle
                      cx="40"
                      cy="40"
                      r={radius}
                      fill="none"
                      stroke="#E5E7EB"
                      strokeWidth="6"
                    />
                    <circle
                      cx="40"
                      cy="40"
                      r={radius}
                      fill="none"
                      stroke={aqiColor}
                      strokeWidth="6"
                      strokeLinecap="round"
                      strokeDasharray={circumference}
                      strokeDashoffset={strokeDashoffset}
                    />
                  </svg>
                  <span className="absolute text-[26px] font-bold text-[#1f1f1f] tabular-nums">
                    {aqiScore !== null ? aqiScore : '--'}
                  </span>
                </div>

                <div>
                  <div className="text-[18px] font-bold text-[#1f1f1f]">{aqiCategory}</div>
                  <p className="text-[13.5px] sm:text-[14px] text-[#4B5563] leading-snug mt-1">
                    {aqiAdvice}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between">
              <button
                onClick={onOpenAqi}
                className="flex items-center gap-1.5 text-[14px] text-[#4B5563] hover:text-[#1f1f1f] cursor-pointer"
              >
                <Info className="w-4 h-4" />
                <span>Air Quality Index (Indian NAQI)</span>
              </button>

              <button
                onClick={onOpenAqi}
                className="px-4 py-2.5 rounded-lg bg-[#0B162C] hover:bg-[#17284b] text-white text-[14px] font-semibold transition-colors cursor-pointer"
              >
                See details
              </button>
            </div>
          </section>

          {/* Nearest Live Airport METAR Observation */}
          {(activeMetar || metarLoading) && (
            <MetarCard
              metar={activeMetar}
              availableStations={metarReports}
              distanceKm={activeMetarDistanceKm}
              isLoading={metarLoading}
              onRefresh={() => loadMetars(true)}
              onSelectStation={(icaoId) => setSelectedIcao(icaoId)}
            />
          )}
        </aside>
      </div>
    </div>
  );
};
