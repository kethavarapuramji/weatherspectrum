import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CloudRain, Compass, Droplets, Maximize2, Minimize2, Navigation, Wind } from 'lucide-react';
import { City, CurrentWeather } from '../types/weather';

interface RadarScannerProps {
  currentCity: City;
  currentWeather?: CurrentWeather | null;
  onSelectCity?: (city: City) => void;
  initialMode?: 'past';
}

const INDIA_OVERVIEW = { centerLat: 21.0, centerLng: 79.0, zoom: 4.5 };

export const RadarScanner: React.FC<RadarScannerProps> = ({ currentCity, currentWeather }) => {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [iframeLoaded, setIframeLoaded] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const buildIframeUrl = useCallback(
    (city: City) =>
      `/weathermap/?embed=0&lat=${encodeURIComponent(city.lat || 19.5)}&lng=${encodeURIComponent(city.lon || 79.0)}&zoom=6.2&city=${encodeURIComponent(city.name)}`,
    []
  );

  const initialSrc = useRef(buildIframeUrl(currentCity));

  const postMapView = useCallback((lat: number, lng: number, zoom: number, cityName?: string, openPopup = false) => {
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    win.postMessage(
      {
        type: 'WEATHER_SET_VIEW',
        centerLat: lat,
        centerLng: lng,
        zoom,
        cityName,
        openPopup,
      },
      '*'
    );
  }, []);

  useEffect(() => {
    if (!iframeLoaded) return;
    postMapView(currentCity.lat || 19.5, currentCity.lon || 79.0, 6.2, currentCity.name, false);
  }, [currentCity, iframeLoaded, postMapView]);

  useEffect(() => {
    const handleFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', handleFs);
    return () => document.removeEventListener('fullscreenchange', handleFs);
  }, []);

  const toggleFullscreen = async () => {
    const el = containerRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      await el.requestFullscreen?.().catch(() => {});
    } else {
      await document.exitFullscreen?.().catch(() => {});
    }
  };

  const tempDisplay =
    typeof currentWeather?.temperature === 'number' ? `${Math.round(currentWeather.temperature)}°C` : '--';
  const precipDisplay =
    typeof currentWeather?.precipitation === 'number' ? `${currentWeather.precipitation.toFixed(1)} mm` : '--';
  const rainChanceDisplay =
    typeof currentWeather?.rainChance === 'number' ? `${Math.round(currentWeather.rainChance)}%` : '--';
  const windDisplay =
    typeof currentWeather?.windSpeed === 'number' ? `${Math.round(currentWeather.windSpeed)} km/h` : '--';
  const cloudDisplay =
    typeof currentWeather?.cloudCover === 'number' ? `${Math.round(currentWeather.cloudCover)}%` : '--';

  return (
    <section aria-label="Interactive Live India Rain & Weather Map" className="w-full space-y-4">
      {/* Live Station Bar */}
      <div className="rounded-2xl bg-[#04122b] text-white border border-cyan-500/25 p-4 sm:p-5 shadow-md flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-cyan-300">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>Live Rain &amp; Wind Map · NOAA GFS + EUMETSAT IODC</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
            {currentCity.name} Weather &amp; Precipitation Map
          </h1>
          <p className="text-xs text-slate-300">
            {currentCity.state && currentCity.state !== 'India' ? `${currentCity.state} · ` : ''}
            {currentCity.lat.toFixed(2)}°N, {currentCity.lon.toFixed(2)}°E · Tap any point on the map for gridded telemetry &amp; 15-day outlook
          </p>
        </div>

        {/* Live Conditions Strip */}
        <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5 text-left">
          <div className="px-3 py-2 rounded-xl bg-white/5 border border-white/10">
            <div className="text-[10px] text-slate-400 uppercase font-semibold">Temp</div>
            <div className="text-sm font-bold text-white tabular-nums">{tempDisplay}</div>
          </div>
          <div className="px-3 py-2 rounded-xl bg-white/5 border border-white/10">
            <div className="text-[10px] text-slate-400 uppercase font-semibold flex items-center gap-1">
              <CloudRain className="w-3 h-3 text-cyan-400" />
              <span>Rain</span>
            </div>
            <div className="text-sm font-bold text-cyan-300 tabular-nums">{precipDisplay}</div>
          </div>
          <div className="px-3 py-2 rounded-xl bg-white/5 border border-white/10">
            <div className="text-[10px] text-slate-400 uppercase font-semibold flex items-center gap-1">
              <Droplets className="w-3 h-3 text-sky-400" />
              <span>Chance</span>
            </div>
            <div className="text-sm font-bold text-white tabular-nums">{rainChanceDisplay}</div>
          </div>
          <div className="px-3 py-2 rounded-xl bg-white/5 border border-white/10">
            <div className="text-[10px] text-slate-400 uppercase font-semibold flex items-center gap-1">
              <Wind className="w-3 h-3 text-emerald-400" />
              <span>Wind</span>
            </div>
            <div className="text-sm font-bold text-emerald-300 tabular-nums">{windDisplay}</div>
          </div>
          <div className="px-3 py-2 rounded-xl bg-white/5 border border-white/10">
            <div className="text-[10px] text-slate-400 uppercase font-semibold">Clouds</div>
            <div className="text-sm font-bold text-white tabular-nums">{cloudDisplay}</div>
          </div>
        </div>
      </div>

      {/* Quick Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              postMapView(currentCity.lat || 19.5, currentCity.lon || 79.0, 6.8, currentCity.name, true)
            }
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#1B4DE4] hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-2 transition cursor-pointer"
          >
            <Navigation className="w-3.5 h-3.5" />
            <span>Inspect {currentCity.name}</span>
          </button>
          <button
            type="button"
            onClick={() =>
              postMapView(INDIA_OVERVIEW.centerLat, INDIA_OVERVIEW.centerLng, INDIA_OVERVIEW.zoom, currentCity.name, false)
            }
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#F4F5F7] hover:bg-[#ECEEF2] text-[#1f1f1f] text-xs font-semibold inline-flex items-center gap-2 border border-gray-200 transition cursor-pointer"
          >
            <Compass className="w-3.5 h-3.5 text-[#1B4DE4]" />
            <span>All-India View</span>
          </button>
        </div>

        <button
          type="button"
          onClick={toggleFullscreen}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-[#F4F5F7] hover:bg-[#ECEEF2] text-[#1f1f1f] text-xs font-semibold inline-flex items-center gap-2 border border-gray-200 transition cursor-pointer"
        >
          {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          <span>{isFullscreen ? 'Exit Full Screen' : 'Full Screen Map'}</span>
        </button>
      </div>

      {/* Map Viewport */}
      <div
        ref={containerRef}
        className="relative w-full h-[74vh] min-h-[560px] rounded-2xl overflow-hidden border border-slate-800 shadow-xl bg-[#020712]"
      >
        <iframe
          ref={iframeRef}
          src={initialSrc.current}
          onLoad={() => {
            setIframeLoaded(true);
            postMapView(currentCity.lat || 19.5, currentCity.lon || 79.0, 6.2, currentCity.name, false);
          }}
          title={`Weather Spectrum Live Map — ${currentCity.name}`}
          className="w-full h-full border-0 block"
          allow="geolocation"
        />
      </div>
    </section>
  );
};
