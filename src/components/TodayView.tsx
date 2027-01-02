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

  const areaPath = points.length > 1
    ? `${buildSmoothPath(points)} L ${points[points.length - 1].x} ${svgH} L ${points[0].x} ${svgH} Z`
    : '';

  const detailMetrics = [
    {
      label: 'Wind',
      icon: <Wind className="w-4 h-4 text-sky-500 shrink-0" aria-hidden="true" />,
      value: current ? (
        current.windDirection !== null && current.windDirection !== undefined ? (
          <span className="inline-flex items-center gap-1">
            <ArrowUp
              className="w-3.5 h-3.5 text-[#1f1f1f]"
              style={{ transform: `rotate(${current.windDirection + 180}deg)` }}
              aria-label={`Wind blowing from ${getCompassDirection(current.windDirection)}`}
            />
            <span>{formatWindSpeed(current.windSpeed, windUnit)}</span>
          </span>
        ) : formatWindSpeed(current.windSpeed, windUnit)
      ) : '--',
      sub: current?.windDirection !== null && current?.windDirection !== undefined ? getCompassDirection(current.windDirection) : '',
      onClick: undefined as (() => void) | undefined,
    },
    {
      label: 'Humidity',
      icon: <Droplets className="w-4 h-4 text-sky-500 shrink-0" aria-hidden="true" />,
      value: current ? `${current.humidity}%` : '--',
      sub: '',
      onClick: undefined,
    },
    {
      label: 'Air Quality',
      icon: <Gauge className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />,
      value: aqiScore !== null ? `${aqiScore}` : '--',
      sub: aqiScore !== null ? aqiCategory : '',
      onClick: onOpenAqi,
    },
    {
      label: 'Dew Point',
      icon: <Thermometer className="w-4 h-4 text-sky-500 shrink-0" aria-hidden="true" />,
      value: formatTemperature(current?.dewPoint, tempUnit),
      sub: '',
      onClick: undefined,
    },
    {
      label: 'Pressure',
      icon: <Gauge className="w-4 h-4 text-sky-500 shrink-0" aria-hidden="true" />,
      value: current?.pressure !== null && current?.pressure !== undefined ? `${current.pressure}` : '--',
      sub: current?.pressure !== null && current?.pressure !== undefined ? 'hPa' : '',
      onClick: undefined,
    },
    {
      label: 'UV Index',
      icon: <Sun className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />,
      value: current?.uvIndex !== null && current?.uvIndex !== undefined ? `${current.uvIndex} / 11` : '--',
      sub: current?.uvIndex !== null && current?.uvIndex !== undefined
        ? (current.uvIndex >= 8 ? 'High' : current.uvIndex >= 6 ? 'Mod-High' : current.uvIndex >= 3 ? 'Mod' : 'Low')
        : '',
      onClick: undefined,
    },
    {
      label: 'Visibility',
      icon: <Eye className="w-4 h-4 text-sky-500 shrink-0" aria-hidden="true" />,
      value: current?.visibility !== null && current?.visibility !== undefined ? `${current.visibility} km` : '--',
      sub: '',
      onClick: undefined,
    },
    {
      label: 'Moon Phase',
      icon: <Moon className="w-4 h-4 text-sky-500 shrink-0" aria-hidden="true" />,
      value: moonPhaseLabel,
      sub: '',
      onClick: undefined,
    },
    {
      label: 'Sunrise',
      icon: <Sunrise className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />,
      value: current?.sunrise ?? citySun.sunrise,
      sub: 'IST',
      onClick: undefined,
    },
    {
      label: 'Sunset',
      icon: <Sunset className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />,
      value: current?.sunset ?? citySun.sunset,
      sub: 'IST',
      onClick: undefined,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Row 0: Integrated Page Header + Regional Alert Banner */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-[32px] sm:text-[36px] font-black text-[#1f1f1f] tracking-tight leading-tight">
            {currentCity.name} Weather
          </h1>
          <p className="text-[14.5px] sm:text-[15.5px] text-[#5f6368] mt-1 min-h-[22px] truncate">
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
        <div className="lg:max-w-[460px] w-full lg:w-auto shrink-0">
          <WeatherAlerts currentCity={currentCity} current={current} />
        </div>
      </div>

      {/* Row 1 (8 / 4): Hero Atmospheric Card + Air Quality Index Above the Fold */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <section aria-label="Current Conditions" className="lg:col-span-8 min-w-0 flex">
          <div
            className={`relative overflow-hidden w-full rounded-2xl sm:rounded-3xl bg-gradient-to-br ${heroGradient} text-white p-5 sm:p-8 shadow-sm flex flex-col justify-between`}
          >
            {/* Soft Atmospheric Clouds Overlay */}
            <div className="absolute -top-16 -right-12 w-72 h-72 rounded-full bg-white/10 blur-3xl pointer-events-none" />
            <div className="absolute -bottom-20 left-1/3 w-80 h-60 rounded-full bg-black/15 blur-3xl pointer-events-none" />

            <div className="relative z-10 flex flex-col xs:flex-row xs:items-center justify-between gap-4 sm:gap-6">
              <div>
                <div className="text-[64px] xs:text-[76px] sm:text-[92px] font-black leading-none tracking-tight tabular-nums">
                  {formatTemperature(current?.temperature, tempUnit)}
                </div>
                <div className="mt-2.5 text-[15px] sm:text-[17px] font-medium text-white/95">
                  Feels Like <strong className="font-bold">{formatTemperature(current?.feelsLike, tempUnit)}</strong>
                </div>
              </div>

              <div className="flex xs:flex-col items-center justify-start xs:justify-center text-left xs:text-center shrink-0 pr-1 sm:pr-4 gap-3 xs:gap-0">
                {renderWeatherIcon(current?.weatherCode, 'w-14 h-14 xs:w-20 xs:h-20 sm:w-22 sm:h-22 drop-shadow-lg', current?.isDay ?? true, true)}
                <span className="xs:mt-2 text-[18px] sm:text-[22px] font-black tracking-tight">
                  {current?.condition || (telemetryUnavailable ? 'Unavailable' : 'Synchronizing')}
                </span>
              </div>
            </div>

            {/* Inline Quick-Scan Telemetry Chips */}
            <div className="relative z-10 mt-5 grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              <div className="rounded-xl bg-black/20 border border-white/15 px-3.5 py-2.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-sky-100">High / Low</div>
                <div className="text-[14.5px] font-extrabold tabular-nums mt-0.5">
                  {formatTemperature(todayForecast?.maxTemp, tempUnit)} / {formatTemperature(todayForecast?.minTemp, tempUnit)}
                </div>
              </div>
              <div className="rounded-xl bg-black/20 border border-white/15 px-3.5 py-2.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-sky-100">Rain Chance</div>
                <div className="text-[14.5px] font-extrabold tabular-nums mt-0.5">
                  {current ? `${current.rainChance}% · ${current.precipitation} mm` : '--'}
                </div>
              </div>
              <div className="col-span-2 sm:col-span-1 rounded-xl bg-black/20 border border-white/15 px-3.5 py-2.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-sky-100">Forecast Model</div>
                <div className="text-[14px] font-extrabold mt-0.5">NOAA GFS 0.25°</div>
              </div>
            </div>
          </div>
        </section>

        <aside className="lg:col-span-4 min-w-0 flex">
          <section
            aria-label="Air Quality Index Summary"
            className="w-full rounded-2xl sm:rounded-3xl border border-gray-200 bg-white p-5 sm:p-6 flex flex-col justify-between gap-4"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[19px] font-extrabold text-[#1f1f1f] tracking-tight">
                Air Quality Index
              </h2>
              <span className="px-2.5 py-1 rounded-full bg-[#EEF2FF] text-[10.5px] font-bold uppercase tracking-wider text-[#1B4DE4]">
                Indian NAQI
              </span>
            </div>

            <div className="flex items-center gap-4">
              {/* Circular SVG Ring Gauge */}
              <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
                <svg className="w-24 h-24 -rotate-90" viewBox="0 0 80 80">
                  <circle cx="40" cy="40" r={radius} fill="none" stroke="#E5E7EB" strokeWidth="6" />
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

              <div className="min-w-0">
                <div className="text-[19px] font-extrabold text-[#1f1f1f]">{aqiCategory}</div>
                <p className="text-[13px] text-[#4B5563] leading-snug mt-1">
                  {aqiAdvice}
                </p>
              </div>
            </div>

            <div className="pt-3 border-t border-gray-100 flex items-center justify-between gap-2">
              <button
                onClick={onOpenAqi}
                className="flex items-center gap-1.5 text-[12.5px] text-[#4B5563] hover:text-[#1f1f1f] cursor-pointer"
              >
                <Info className="w-4 h-4 shrink-0" />
                <span>Air Quality Index (Indian NAQI)</span>
              </button>

              <button
                onClick={onOpenAqi}
                className="px-4 py-2 min-h-[40px] rounded-xl bg-[#0B162C] hover:bg-[#17284b] text-white text-[13px] font-semibold transition-colors cursor-pointer shrink-0"
              >
                See details
              </button>
            </div>
          </section>
        </aside>
      </div>

      {/* Row 2 (Full 12 cols): Today's Outlook Hourly Temperature Curve */}
      <section aria-label="Today's Outlook" className="rounded-2xl sm:rounded-3xl border border-gray-200 bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
          <div>
            <h2 className="text-[22px] sm:text-[24px] font-black text-[#1f1f1f] tracking-tight">
              Today&apos;s outlook
            </h2>
            <p className="text-[14.5px] sm:text-[15.5px] text-[#5f6368] mt-1">
              {current && todayForecast
                ? `Today's high will reach ${formatTemperature(todayForecast.maxTemp, tempUnit)} with ${current.condition.toLowerCase()} skies and ${current.rainChance}% rain probability.`
                : `Synchronizing ${currentCity.name} hourly atmospheric outlook...`}
            </p>
          </div>
          <button
            onClick={onOpenHourly}
            className="inline-flex items-center min-h-[38px] px-4 py-1.5 rounded-full bg-[#EEF2FF] text-sm font-bold text-[#1B4DE4] hover:bg-[#E0E7FF] transition-colors cursor-pointer shrink-0"
          >
            Full 48-hr forecast →
          </button>
        </div>

        <div className="relative rounded-2xl border border-gray-100 bg-[#F8F9FA] overflow-hidden group">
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
            className="overflow-x-auto scrollbar-none px-4 sm:px-8 py-4 touch-pan-x overscroll-x-contain"
            style={{ WebkitOverflowScrolling: 'touch' }}
          >
            <div style={{ width: `${svgW + 24}px` }} className="relative pr-6">
              {/* Top Row: Time + Weather Icon */}
              <div className="flex min-h-[80px]">
                {visibleHourly.map((h, i) => {
                  const isNow = i === 0;
                  return (
                    <div
                      key={i}
                      onClick={onOpenHourly}
                      style={{ width: `${colW}px` }}
                      className={`shrink-0 flex flex-col items-center pt-2 pb-1 rounded-t-xl cursor-pointer transition-colors ${
                        isNow
                          ? 'bg-[#EEF2FF] relative z-10'
                          : 'hover:bg-[#F7F8FA]'
                      }`}
                    >
                      <span
                        className={`text-[14px] ${
                          isNow ? 'font-black text-[#1f1f1f]' : 'font-semibold text-[#5f6368]'
                        }`}
                      >
                        {h.hourLabel}
                      </span>
                      <div className="my-2">
                        {renderWeatherIcon(h.weatherCode, 'w-7 h-7', h.isDay, false)}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* SVG Temperature Curve (Styled #10B981 + #38BDF8 via Theme v2 index.css) */}
              <div className="relative" style={{ height: `${svgH}px` }}>
                <svg
                  width={svgW}
                  height={svgH}
                  viewBox={`0 0 ${svgW} ${svgH}`}
                  className="overflow-visible block"
                >
                  <defs>
                    <linearGradient id="ws-outlook-area" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#10b981" stopOpacity="0.22" />
                      <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  {areaPath && <path d={areaPath} fill="url(#ws-outlook-area)" />}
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
                    className="shrink-0 flex items-center justify-center gap-1 text-[13px] font-semibold text-[#5f6368]"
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

      {/* Row 3 (7 / 5): Daily Forecast Card + Weather Details 2×5 Bento Stat Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Daily Forecast Preview */}
        <section
          aria-label="Daily Forecast"
          className="lg:col-span-7 min-w-0 rounded-2xl sm:rounded-3xl border border-gray-200 bg-white p-5 sm:p-6 flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between gap-2 mb-4">
              <h2 className="text-[21px] sm:text-[23px] font-black text-[#1f1f1f] tracking-tight">
                {currentCity.name} Daily Forecast
              </h2>
              <span className="text-[12px] font-semibold text-[#5f6368]">7-Day Preview</span>
            </div>

            <div className={`divide-y divide-gray-100 ${!telemetryUnavailable || previewDays.length > 0 ? 'min-h-[300px]' : ''}`}>
              {previewDays.map((d, idx) => {
                const leftPct = ((d.minTemp - weekMin) / weekSpan) * 100;
                const widthPct = Math.max(12, ((d.maxTemp - d.minTemp) / weekSpan) * 100);
                return (
                  <div
                    key={idx}
                    onClick={onOpenTenDay}
                    className={`py-3 flex items-center justify-between gap-2 sm:gap-3 px-2.5 -mx-1 rounded-xl transition-colors cursor-pointer text-[14.5px] sm:text-[15.5px] ${
                      idx === 0 ? 'bg-[#F2F4F8]' : 'hover:bg-[#F7F8FA]'
                    }`}
                  >
                    <div className="w-16 sm:w-24 font-bold text-[#1f1f1f] shrink-0 text-[14px] sm:text-[15px]">
                      {d.dayLabel}
                    </div>

                    <div className="flex items-center gap-1.5 sm:gap-2 w-14 sm:w-20 shrink-0">
                      {renderWeatherIcon(d.weatherCode, 'w-5 h-5 shrink-0', true, false)}
                      <span className="text-[12.5px] sm:text-[13.5px] text-sky-500 font-semibold tabular-nums">
                        {d.rainChance}%
                      </span>
                    </div>

                    <div className="hidden sm:block flex-1 text-[#4B5563] font-medium truncate text-[14.5px]">
                      {d.condition}
                    </div>

                    <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                      <span className="w-7 sm:w-9 text-right text-[#5f6368] font-semibold tabular-nums text-[13.5px] sm:text-[15px]">
                        {formatTemperature(d.minTemp, tempUnit)}
                      </span>
                      <div className="w-14 xs:w-20 sm:w-36 h-2 bg-[#ECEEF2] rounded-full relative overflow-hidden">
                        <div
                          className="absolute top-0 bottom-0 rounded-full bg-gradient-to-r from-[#F59E0B] to-[#E86C1F]"
                          style={{
                            left: `${Math.min(82, Math.max(0, leftPct))}%`,
                            width: `${Math.min(100 - leftPct, widthPct)}%`,
                          }}
                        />
                      </div>
                      <span className="w-7 sm:w-9 text-right font-black text-[#1f1f1f] tabular-nums text-[13.5px] sm:text-[15px]">
                        {formatTemperature(d.maxTemp, tempUnit)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-5">
            <button
              onClick={onOpenTenDay}
              className="px-6 py-3 rounded-xl bg-[#0B162C] hover:bg-[#17284b] text-white text-[14.5px] font-bold transition-colors cursor-pointer"
            >
              Next 10 days →
            </button>
          </div>
        </section>

        {/* Weather Details 2×5 Bento Stat Card Grid */}
        <section
          aria-label="Weather Details"
          className="lg:col-span-5 min-w-0 bg-[#F4F5F7] border border-gray-200 rounded-2xl sm:rounded-3xl p-5 sm:p-6 flex flex-col"
        >
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="text-[20px] sm:text-[22px] font-black text-[#1f1f1f] tracking-tight">
              Weather Details
            </h2>
            <span className="text-[12px] font-semibold text-[#5f6368]">10 Live Metrics</span>
          </div>

          <div className="grid grid-cols-2 gap-2.5 flex-1">
            {detailMetrics.map((m) => {
              const Wrapper = m.onClick ? 'button' : 'div';
              return (
                <Wrapper
                  key={m.label}
                  onClick={m.onClick}
                  className={`rounded-2xl bg-[#F8F9FA] border border-gray-100 p-3 text-left flex flex-col justify-between min-h-[70px] ${
                    m.onClick ? 'cursor-pointer hover:border-[#1B4DE4] transition-colors' : ''
                  }`}
                >
                  <span className="flex items-center gap-1.5 text-[11.5px] font-semibold text-[#5f6368]">
                    {m.icon}
                    <span className="truncate">{m.label}</span>
                  </span>
                  <div className="mt-1.5 flex items-baseline gap-1.5 flex-wrap">
                    <span className="text-[15.5px] sm:text-[16.5px] font-extrabold text-[#1f1f1f] tabular-nums leading-tight">
                      {m.value}
                    </span>
                    {m.sub && (
                      <span className="text-[11px] font-semibold text-[#5f6368] truncate">
                        {m.sub}
                      </span>
                    )}
                  </div>
                </Wrapper>
              );
            })}
          </div>
        </section>
      </div>

      {/* Row 4 (8 / 4): Live Weather Map Preview + METAR + Native Partner/Verification Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <section
          aria-label={`${currentCity.name} Live Rain & Weather Map Preview`}
          className="lg:col-span-8 min-w-0 rounded-2xl sm:rounded-3xl border border-gray-200 bg-white p-5 sm:p-6 flex flex-col"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
            <h2 className="text-[21px] sm:text-[22px] font-bold text-[#1f1f1f] tracking-tight">
              {currentCity.name} Live Weather Map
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
            className="relative flex-1 min-h-[300px] sm:min-h-[345px] rounded-2xl overflow-hidden border border-gray-200 cursor-pointer group shadow-sm bg-[#020712]"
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

        <div className="lg:col-span-4 min-w-0 flex flex-col gap-5">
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

          {/* Native Partner / Forecast Verification Trust Card */}
          <div className="mt-auto rounded-2xl border border-gray-200 bg-[#EEF2FF] p-5 space-y-2.5">
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#0B162C] text-[10px] font-bold uppercase tracking-wider text-slate-200">
              Verified &amp; Partner
            </span>
            <h3 className="text-[16.5px] font-extrabold text-[#1f1f1f] leading-snug">
              Forecast Verification &amp; API
            </h3>
            <p className="text-[12.5px] text-[#4B5563] leading-relaxed">
              Live 15-min Solar BMS benchmark vs NOAA HRRR for enterprise reliability.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-1 text-[13px] font-bold">
              <a href="/verification/" className="text-sky-500 hover:underline">
                See Verification →
              </a>
              <a href="/b2b-api/" className="text-[#1B4DE4] hover:underline">
                B2B API →
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Row 5 (7 / 5): Daily Weather & Storm Check + Direct B2B Lead Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 min-w-0">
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

        <div className="lg:col-span-5 min-w-0 flex">
          <div className="w-full rounded-2xl sm:rounded-3xl bg-[#1B4DE4] p-6 text-white flex flex-col justify-between gap-4">
            <div className="space-y-1.5">
              <h2 className="text-[20px] font-extrabold leading-snug">
                Need Forecast Data for Business?
              </h2>
              <p className="text-[13.5px] text-white/90">
                Solar · Renewables · Logistics · Agriculture
              </p>
            </div>
            <div>
              <a
                href="/b2b-api/"
                className="inline-flex items-center min-h-[42px] px-5 py-2 rounded-full bg-black/35 hover:bg-black/50 border border-white/20 text-white text-[13px] font-bold transition-colors"
              >
                Explore /b2b-api/ →
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
