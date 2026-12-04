import React, { useRef, useEffect } from 'react';
import * as maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { initMapLibreWorker } from '../utils/maplibreWorker';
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
  Plane,
  Bell,
  MapPin,
  Info,
  ArrowUp,
} from 'lucide-react';
import { City, CurrentWeather, DailyForecast, HourlyForecast, AQIItem, WindUnit, formatWindSpeed } from '../types/weather';
import { MetarReport } from '../types/metar';
import {
  formatTemperature,
  getCompassDirection,
  getHeroGradient,
  renderWeatherIcon,
} from '../utils/weatherFormat';
import { MetarCard } from './MetarCard';
import { DailyBriefing } from './DailyBriefing';
import { AdBanner } from './AdBanner';
import { WeatherAlerts } from './WeatherAlerts';
import { fetchRainViewerMaps, getRadarTileUrl } from '../services/rainViewerApi';

interface TodayViewProps {
  currentCity: City;
  current: CurrentWeather | null;
  hourly: HourlyForecast[];
  daily: DailyForecast[];
  aqiData: AQIItem | null;
  tempUnit: 'C' | 'F';
  windUnit?: WindUnit;
  nearestMetar: MetarReport | null;
  nearestMetarDistanceKm?: number;
  onOpenTenDay: () => void;
  onOpenHourly: () => void;
  onOpenRadar: () => void;
  onOpenAqi: () => void;
  onOpenSources: () => void;
  onSelectMetarStation: (icaoId: string) => void;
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
  nearestMetar,
  nearestMetarDistanceKm,
  onOpenTenDay,
  onOpenHourly,
  onOpenRadar,
  onOpenAqi,
  onOpenSources,
  onSelectMetarStation,
  onImproveLocation,
}) => {
  const scrollStripRef = useRef<HTMLDivElement>(null);
  const miniMapRef = useRef<HTMLDivElement>(null);
  const miniMapInstance = useRef<maplibregl.Map | null>(null);

  const todayForecast = daily[0];
  const visibleHourly = hourly.slice(0, 14);

  // Initialize lightweight Radar Preview Map
  useEffect(() => {
    if (!miniMapRef.current || miniMapInstance.current) return;
    initMapLibreWorker();
    const map = new maplibregl.Map({
      container: miniMapRef.current,
      style: 'https://tiles.openfreemap.org/styles/liberty',
      center: [currentCity.lon || 80.27, currentCity.lat || 13.08],
      zoom: 8.5,
      minZoom: 4,
      maxZoom: 16,
      maxBounds: [
        [55.0, 2.0],
        [100.0, 37.5],
      ],
      interactive: false,
      attributionControl: false,
    });

    const markerEl = document.createElement('div');
    markerEl.className = 'w-3.5 h-3.5 rounded-full bg-[#1B4DE4] border-2 border-white shadow-md';
    new maplibregl.Marker({ element: markerEl })
      .setLngLat([currentCity.lon || 80.27, currentCity.lat || 13.08])
      .addTo(map);

    map.on('load', async () => {
      try {
        const data = await fetchRainViewerMaps();
        if (data?.radar?.past?.length) {
          const latest = data.radar.past[data.radar.past.length - 1];
          const tileUrl = getRadarTileUrl(latest.path, 3, true, true, 256, data.host);
          map.addSource('mini-radar-src', {
            type: 'raster',
            tiles: [tileUrl],
            tileSize: 256,
            maxzoom: 7,
          });
          map.addLayer({
            id: 'mini-radar-lyr',
            type: 'raster',
            source: 'mini-radar-src',
            paint: {
              'raster-opacity': 0.85,
            },
          });
        }
      } catch (e) {
        console.warn('Mini radar preview fetch skipped:', e);
      }
    });

    miniMapInstance.current = map;

    return () => {
      map.remove();
      miniMapInstance.current = null;
    };
  }, []);

  useEffect(() => {
    if (miniMapInstance.current) {
      miniMapInstance.current.jumpTo({
        center: [currentCity.lon || 80.27, currentCity.lat || 13.08],
        zoom: 8.5,
      });
    }
  }, [currentCity]);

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
  const aqiScore = aqiData?.aqi ?? 85;
  const aqiCategory = aqiData?.category ?? 'Satisfactory';
  const aqiColor = aqiData?.color ?? '#22c55e';
  const aqiAdvice =
    aqiScore <= 50
      ? 'Air quality is clean and poses little or no health risk.'
      : aqiScore <= 100
        ? 'May cause minor breathing discomfort to sensitive people.'
        : aqiScore <= 200
          ? 'Breathing discomfort to people with asthma or heart disease.'
          : 'Unhealthy air quality. Limit prolonged outdoor exertion.';
  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const aqiProgress = Math.min(1, Math.max(0.08, aqiScore / 400));
  const strokeDashoffset = circumference * (1 - aqiProgress);

  const heroGradient = getHeroGradient(current?.weatherCode, current?.isDay ?? true);

  return (
    <div className="space-y-8">
      {/* Top Adsterra Leaderboard Banner (Directly below header) */}
      <div className="w-full">
        <AdBanner slot="5432109876" format="horizontal" network="adsterra" />
      </div>

      {/* Main 2-Column Weather.com Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* LEFT MAIN COLUMN (8 cols) */}
        <div className="lg:col-span-8 space-y-8 min-w-0">
          {/* City Weather Heading + Hero Card */}
          <section aria-label="Current Conditions">
            <div className="mb-4">
              <h1 className="text-[32px] sm:text-[36px] font-black text-[#1f1f1f] tracking-tight">
                {currentCity.name} Weather
              </h1>
              <p className="text-[16px] text-[#5f6368] mt-1.5 flex flex-wrap items-center gap-2.5">
                <span>
                  {currentCity.name}
                  {currentCity.state && currentCity.state !== 'India' ? `, ${currentCity.state}` : ''}
                </span>
                <span>·</span>
                <span>As of {current?.updatedAt || 'live IST'}</span>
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
                    {formatTemperature(current?.temperature, tempUnit, 28)}
                  </div>
                  <div className="mt-3 sm:mt-4 text-[14.5px] xs:text-[16px] sm:text-[18px] font-medium text-white/95 flex flex-wrap items-center gap-x-2.5 sm:gap-x-3 gap-y-1">
                    <span>
                      Feels Like <strong className="font-bold">{formatTemperature(current?.feelsLike, tempUnit, 29)}</strong>
                    </span>
                    <span className="text-white/70" aria-hidden="true">|</span>
                    <span>
                      High <strong className="font-bold">{formatTemperature(todayForecast?.maxTemp, tempUnit, 32)}</strong>
                    </span>
                    <span className="text-white/70" aria-hidden="true">|</span>
                    <span>
                      Low <strong className="font-bold">{formatTemperature(todayForecast?.minTemp, tempUnit, 23)}</strong>
                    </span>
                  </div>
                  <div className="mt-1.5 sm:mt-2 text-[14.5px] xs:text-[16px] sm:text-[18px] font-medium text-white/95 flex items-center gap-2.5 sm:gap-3">
                    <span>
                      Chance of Rain <strong className="font-bold">{current?.rainChance ?? 10}%</strong>
                    </span>
                    <span className="text-white/70" aria-hidden="true">|</span>
                    <span>
                      <strong className="font-bold">{current?.precipitation ?? 0} mm</strong>
                    </span>
                  </div>
                </div>

                <div className="flex xs:flex-col items-center justify-start xs:justify-center text-left xs:text-center shrink-0 pr-2 sm:pr-6 gap-3 xs:gap-0">
                  {renderWeatherIcon(current?.weatherCode, 'w-14 h-14 xs:w-20 xs:h-20 sm:w-24 sm:h-24 drop-shadow-lg', current?.isDay ?? true, true)}
                  <span className="xs:mt-2.5 text-[18px] sm:text-[23px] font-black tracking-tight">
                    {current?.condition || 'Partly Cloudy'}
                  </span>
                </div>
              </div>
            </div>
          </section>

          {/* Regional Alert Banner */}
          <WeatherAlerts currentCity={currentCity} />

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
            <p className="text-[16px] text-[#5f6368] mb-4">
              Today&apos;s high will reach {formatTemperature(todayForecast?.maxTemp, tempUnit, 32)} with{' '}
              {(current?.condition || 'partly cloudy').toLowerCase()} skies and {current?.rainChance ?? 15}% rain probability.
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
                  <div className="flex">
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
                  <div className="flex pt-1.5">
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

          {/* Primary High-Visibility In-Feed Ad Banner (Directly below Hourly Outlook) */}
          <div className="my-5">
            <AdBanner slot="5432109876" format="horizontal" network="adsense" />
          </div>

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
                    <ArrowUp
                      className="w-4 h-4 text-[#1f1f1f]"
                      style={{ transform: `rotate(${(current?.windDirection ?? 0) + 180}deg)` }}
                      aria-label={`Wind blowing from ${getCompassDirection(current?.windDirection)}`}
                    />
                    <span>
                      {formatWindSpeed(current?.windSpeed ?? 14, windUnit)} {getCompassDirection(current?.windDirection)}
                    </span>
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
                    {aqiScore} - {aqiCategory}
                  </span>
                </div>

                <div className="py-3.5 sm:py-4 flex items-center justify-between text-[15px] sm:text-[16px]">
                  <span className="flex items-center gap-2.5 sm:gap-3 text-[#4B5563]">
                    <Gauge className="w-5 h-5 text-[#1f1f1f]" aria-hidden="true" />
                    <span>Pressure</span>
                  </span>
                  <span className="font-bold text-[#1f1f1f] tabular-nums">
                    {current?.pressure ?? 1012} hPa
                  </span>
                </div>

                <div className="py-3.5 sm:py-4 flex items-center justify-between text-[15px] sm:text-[16px]">
                  <span className="flex items-center gap-2.5 sm:gap-3 text-[#4B5563]">
                    <Eye className="w-5 h-5 text-[#1f1f1f]" aria-hidden="true" />
                    <span>Visibility</span>
                  </span>
                  <span className="font-bold text-[#1f1f1f] tabular-nums">
                    {current?.visibility ?? 8} km
                  </span>
                </div>

                <div className="py-3.5 sm:py-4 flex items-center justify-between text-[15px] sm:text-[16px]">
                  <span className="flex items-center gap-2.5 sm:gap-3 text-[#4B5563]">
                    <Sunrise className="w-5 h-5 text-[#1f1f1f]" aria-hidden="true" />
                    <span>Sunrise</span>
                  </span>
                  <span className="font-bold text-[#1f1f1f] tabular-nums">
                    {current?.sunrise ?? '06:05'}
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
                    {current?.humidity ?? 72}%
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
                    {current?.uvIndex ?? 5} of 11
                  </span>
                </div>

                <div className="py-3.5 sm:py-4 flex items-center justify-between text-[15px] sm:text-[16px]">
                  <span className="flex items-center gap-2.5 sm:gap-3 text-[#4B5563]">
                    <Moon className="w-5 h-5 text-[#1f1f1f]" aria-hidden="true" />
                    <span>Moon Phase</span>
                  </span>
                  <span className="font-bold text-[#1f1f1f]">
                    {current?.moonPhase ?? 'Waxing Crescent'}
                  </span>
                </div>

                <div className="py-3.5 sm:py-4 flex items-center justify-between text-[15px] sm:text-[16px]">
                  <span className="flex items-center gap-2.5 sm:gap-3 text-[#4B5563]">
                    <Sunset className="w-5 h-5 text-[#1f1f1f]" aria-hidden="true" />
                    <span>Sunset</span>
                  </span>
                  <span className="font-bold text-[#1f1f1f] tabular-nums">
                    {current?.sunset ?? '17:39'}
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

            <div className="divide-y divide-gray-100">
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

          {/* Mid-Feed Radar & Atmospheric Sponsor Ad Banner */}
          <div className="my-6">
            <AdBanner slot="9876543210" format="horizontal" />
          </div>

          {/* Radar Preview Card (+15% height: 300px -> 345px) */}
          <section aria-label={`${currentCity.name} Live Rain Map Preview`}>
            <div className="flex items-center justify-between mb-3.5">
              <h2 className="text-[23px] font-bold text-[#1f1f1f] tracking-tight flex items-center gap-2">
                <span>{currentCity.name} Live Rain Map</span>
              </h2>
              <button
                onClick={onOpenRadar}
                className="text-[13.5px] font-bold text-[#1B4DE4] hover:underline cursor-pointer flex items-center gap-1"
              >
                <span>Open Full Live Rain Map</span>
                <span>→</span>
              </button>
            </div>
            <div
              onClick={onOpenRadar}
              className="relative h-[300px] sm:h-[345px] rounded-2xl overflow-hidden border border-gray-200 cursor-pointer group shadow-sm"
            >
              <div ref={miniMapRef} className="w-full h-full" />
              <div className="absolute top-3.5 left-3.5 px-3.5 py-1.5 rounded-md bg-[#1C1D21]/85 text-white text-[13px] font-semibold flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>Live Rain Map · {currentCity.name}</span>
              </div>
              <div className="absolute bottom-2.5 right-2.5 px-2 py-0.5 rounded bg-black/75 backdrop-blur-sm text-[10.5px] text-white/70 flex items-center gap-1 pointer-events-none">
                <span>Rain map data by</span>
                <span className="text-cyan-400 font-semibold">LibreWXR</span>
              </div>
            </div>
          </section>

          {/* Daily Synoptic Operational Briefing */}
          <DailyBriefing cityName={currentCity.name} />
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
                    {aqiScore}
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
                <span>Air Quality Index (CPCB)</span>
              </button>

              <button
                onClick={onOpenAqi}
                className="px-4 py-2.5 rounded-lg bg-[#0B162C] hover:bg-[#17284b] text-white text-[14px] font-semibold transition-colors cursor-pointer"
              >
                See details
              </button>
            </div>
          </section>

          {/* Right Rail Ad Placement */}
          <AdBanner slot="5432109876" format="rectangle" />
        </aside>
      </div>
    </div>
  );
};
