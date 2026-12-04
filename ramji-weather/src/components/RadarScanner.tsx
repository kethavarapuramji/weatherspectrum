import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import * as maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { initMapLibreWorker } from '../utils/maplibreWorker';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Maximize2,
  Minimize2,
  Layers,
  X,
  Check,
  Radio,
  Sparkles,
  Cloud,
  Wind,
  CloudRain,
  Info,
  Navigation,
  Compass,
  ZoomIn,
  ZoomOut,
  Crosshair,
  Sliders,
  Palette,
  Eye,
  MapPin,
  Activity,
  BookOpen,
  Share2,
} from 'lucide-react';
import { City, CurrentWeather, RadarFrame } from '../types/weather';
import {
  fetchLiveWeatherField,
  fetchLiveCyclones,
  sampleFieldAt,
  LiveWeatherField,
  LiveCycloneTrack,
} from '../services/liveWeatherField';
import { getCompassDirection } from '../utils/weatherFormat';
import { WeatherParticleCanvas } from './WeatherParticleCanvas';
import { ClickWeatherCard } from './ClickWeatherCard';
import { RadarIntelligenceDashboard } from './RadarIntelligenceDashboard';
import { RadarAcademyModal } from './RadarAcademyModal';
import { RadarProductKey } from '../services/scientificRadarPhysics';
import { probeLocationWeather, WeatherCardProbeData } from '../services/weatherProbeService';
import {
  findNearestRadarStation,
  classifyHydrometeor,
  INDIAN_DOPPLER_STATIONS,
  DopplerRadarStation,
  createRangeRingGeoJson,
  calculateRadarConfidence,
} from '../services/scientificRadarPhysics';

interface RadarScannerProps {
  currentCity: City;
  currentWeather?: CurrentWeather | null;
  onSelectCity?: (city: City) => void;
  initialMode?: 'past';
}

type MapTheme = 'light' | 'dark' | 'satellite';
type RadarLayerMode = 'past';
type LegendUnit = 'dbz' | 'mmh';
type RadarPalette = 3 | 4 | 2 | 7; // 3: Weather.com TITAN, 4: TWC, 2: Universal Blue, 7: Rainbow
type ResolutionMode = 'native' | 'display';

const INDIA_OCEANIC_BOUNDS: [[number, number], [number, number]] = [
  [55.0, 2.0],   // Southwest: Arabian Sea & Lakshadweep
  [100.0, 37.5], // Northeast: Bay of Bengal, Andaman, & North India
];

const OPENFREEMAP_LIGHT_STYLE = 'https://tiles.openfreemap.org/styles/positron';

const BASEMAP_TILES: Record<
  MapTheme,
  { styleUrl?: string; tiles: string[]; attribution: string; paint?: Record<string, number> }
> = {
  light: {
    styleUrl: OPENFREEMAP_LIGHT_STYLE,
    tiles: [],
    attribution: '© OpenFreeMap, © OpenStreetMap contributors',
  },
  dark: {
    tiles: [
      'https://a.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png',
      'https://b.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png',
    ],
    attribution: '© OpenStreetMap contributors, © CARTO',
  },
  satellite: {
    tiles: [
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    ],
    attribution: '© Esri, Maxar, Earthstar Geographics',
  },
};

// Weather.com standard discrete reflectivity bands
const REFLECTIVITY_BANDS = [
  { dbz: '15–20', mmh: '0.5–1.5', label: 'Drizzle / Mist', color: '#00e5ff', twcColor: '#00e5ff' },
  { dbz: '20–30', mmh: '1.5–4.0', label: 'Light Rain', color: '#00e676', twcColor: '#00e676' },
  { dbz: '30–40', mmh: '4.0–10.0', label: 'Moderate Rain', color: '#ffea00', twcColor: '#ffea00' },
  { dbz: '40–50', mmh: '10.0–25.0', label: 'Heavy Rain', color: '#ff6d00', twcColor: '#ff6d00' },
  { dbz: '50–60', mmh: '25.0–50.0', label: 'Downpour', color: '#ff1744', twcColor: '#ff1744' },
  { dbz: '60+', mmh: '50.0+', label: 'Severe / Hail', color: '#d500f9', twcColor: '#d500f9' },
];

export const RadarScanner: React.FC<RadarScannerProps> = ({
  currentCity,
  currentWeather,
  onSelectCity,
  initialMode = 'past',
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<maplibregl.Map | null>(null);
  const [mapReadyInstance, setMapReadyInstance] = useState<maplibregl.Map | null>(null);
  const markerRef = useRef<maplibregl.Marker | null>(null);
  const userGpsMarkerRef = useRef<maplibregl.Marker | null>(null);
  const cycloneMarkersRef = useRef<maplibregl.Marker[]>([]);
  const fieldDebounceRef = useRef<number | null>(null);
  const playTimerRef = useRef<number | null>(null);

  // Settings & Toggles: Clean initial slate (all atmospheric particle toggles default to OFF)
  // Past 2-hour Doppler radar frames active by default
  const [menuOpen, setMenuOpen] = useState<boolean>(false);
  const [theme, setTheme] = useState<MapTheme>('light'); // Clean daylight OpenStreetMap / Carto Voyager tiles
  const [layerMode, setLayerMode] = useState<RadarLayerMode>(initialMode || 'past');
  const [palette, setPalette] = useState<RadarPalette>(3); // 3 = Weather.com TITAN
  const [resolutionMode, setResolutionMode] = useState<ResolutionMode>('display'); // 'native' = zero smoothing / raw bins, 'display' = linear
  const [showWindParticles, setShowWindParticles] = useState<boolean>(true);
  const [showRainParticles, setShowRainParticles] = useState<boolean>(true);
  const [showCloudParticles, setShowCloudParticles] = useState<boolean>(true);
  const [showStormParticles, setShowStormParticles] = useState<boolean>(true);
  const [legendUnit, setLegendUnit] = useState<LegendUnit>('dbz');
  const [showAcademyModal, setShowAcademyModal] = useState<boolean>(false);
  const [activeRadarProduct, setActiveRadarProduct] = useState<RadarProductKey>('composite_reflectivity');
  const [showLegendInfo, setShowLegendInfo] = useState<boolean>(false);
  const [showRangeRings, setShowRangeRings] = useState<boolean>(false); // Disabled by default so no green/blue circles appear around cities
  const [hoveredScrubTime, setHoveredScrubTime] = useState<{ time: string; rel: string; pct: number } | null>(null);

  // Click-Anywhere Weather Intelligence Card State
  const [clickedProbeData, setClickedProbeData] = useState<WeatherCardProbeData | null>(null);
  const [isProbingClick, setIsProbingClick] = useState<boolean>(false);

  // Radar frames & playback
  const [frames] = useState<RadarFrame[]>([]);
  const [currentFrameIdx, setCurrentFrameIdx] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [playSpeed, setPlaySpeed] = useState<number>(750); // ms per frame

  // Atmospheric Grid Telemetry
  const [liveField, setLiveField] = useState<LiveWeatherField | null>(null);
  const [cyclones, setCyclones] = useState<LiveCycloneTrack[]>([]);
  const [cursorProbe, setCursorProbe] = useState<{
    lat: number;
    lon: number;
    speedKmh: number;
    dirDeg: number;
    precip: number;
    cape: number;
    cloudCover: number;
  } | null>(null);

  // Map Controls
  const [opacity, setOpacity] = useState<number>(0.85);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isLocating, setIsLocating] = useState<boolean>(false);

  const activeFramesRef = useRef<RadarFrame[]>([]);
  activeFramesRef.current = frames;
  const currentIdxRef = useRef<number>(0);
  currentIdxRef.current = currentFrameIdx;
  const opacityRef = useRef<number>(opacity);
  opacityRef.current = opacity;
  const paletteRef = useRef<RadarPalette>(palette);
  paletteRef.current = palette;
  const resolutionModeRef = useRef<ResolutionMode>(resolutionMode);
  resolutionModeRef.current = resolutionMode;
  const showRangeRingsRef = useRef<boolean>(showRangeRings);
  showRangeRingsRef.current = showRangeRings;
  const showRainParticlesRef = useRef<boolean>(showRainParticles);
  showRainParticlesRef.current = showRainParticles;
  const showCloudParticlesRef = useRef<boolean>(showCloudParticles);
  showCloudParticlesRef.current = showCloudParticles;
  const layerModeRef = useRef<RadarLayerMode>(layerMode);
  layerModeRef.current = layerMode;

  // Active Radar Station telemetry relative to center city
  const nearestStationInfo = useMemo(() => {
    return findNearestRadarStation(currentCity.lat, currentCity.lon);
  }, [currentCity.lat, currentCity.lon]);
  const nearestStationRef = useRef<DopplerRadarStation>(nearestStationInfo.station);
  nearestStationRef.current = nearestStationInfo.station;

  const radarConfidence = useMemo(() => {
    return calculateRadarConfidence(nearestStationInfo.distanceKm, nearestStationInfo.station.maxRangeKm);
  }, [nearestStationInfo]);

  // Mount or update 100km & 250km DWR Coverage Rings on MapLibre
  const updateRangeRings = useCallback((map: maplibregl.Map | null, show: boolean, station: DopplerRadarStation) => {
    if (!map || !map.isStyleLoaded()) return;

    const ring100SourceId = 'dwr-ring-100-src';
    const ring100LayerId = 'dwr-ring-100-lyr';
    const ring250SourceId = 'dwr-ring-250-src';
    const ring250LayerId = 'dwr-ring-250-lyr';

    // Remove existing layers if present
    if (map.getLayer(ring100LayerId)) map.removeLayer(ring100LayerId);
    if (map.getSource(ring100SourceId)) map.removeSource(ring100SourceId);
    if (map.getLayer(ring250LayerId)) map.removeLayer(ring250LayerId);
    if (map.getSource(ring250SourceId)) map.removeSource(ring250SourceId);

    if (!show) return;

    const poly100 = createRangeRingGeoJson(station.lat, station.lon, 100);
    const poly250 = createRangeRingGeoJson(station.lat, station.lon, 250);

    map.addSource(ring100SourceId, { type: 'geojson', data: poly100 });
    map.addLayer({
      id: ring100LayerId,
      type: 'line',
      source: ring100SourceId,
      paint: {
        'line-color': '#06b6d4',
        'line-width': 1.5,
        'line-opacity': 0.6,
        'line-dasharray': [3, 2],
      },
    });

    map.addSource(ring250SourceId, { type: 'geojson', data: poly250 });
    map.addLayer({
      id: ring250LayerId,
      type: 'line',
      source: ring250SourceId,
      paint: {
        'line-color': '#f59e0b',
        'line-width': 1.5,
        'line-opacity': 0.5,
        'line-dasharray': [4, 3],
      },
    });
  }, []);

  // Apply basemap style cleanly (OpenFreeMap vector for light, raster for dark/satellite)
  const applyThemeBasemap = useCallback((map: maplibregl.Map, nextTheme: MapTheme) => {
    const cfg = BASEMAP_TILES[nextTheme];
    if (cfg.styleUrl) {
      map.setStyle(cfg.styleUrl);
    } else {
      map.setStyle({
        version: 8,
        sources: {
          'ws-basemap-source': {
            type: 'raster',
            tiles: cfg.tiles,
            tileSize: 256,
            attribution: cfg.attribution,
          },
        },
        layers: [
          {
            id: 'ws-basemap-layer',
            type: 'raster',
            source: 'ws-basemap-source',
            minzoom: 0,
            maxzoom: 22,
            paint: cfg.paint || {},
          },
        ],
      });
    }
    map.once('styledata', () => {
      updateRangeRings(map, showRangeRingsRef.current, nearestStationRef.current);
    });
  }, [updateRangeRings]);

  const refreshLiveFieldForMap = useCallback(async (map: maplibregl.Map) => {
    try {
      const b = map.getBounds();
      const field = await fetchLiveWeatherField({
        west: b.getWest(),
        south: b.getSouth(),
        east: b.getEast(),
        north: b.getNorth(),
      });
      setLiveField(field);
    } catch (err) {
      console.warn('Live spatial grid fetch skipped:', err);
    }
  }, []);

  // MapLibre raster radar layers will be wired to R2/free source next

  // Initialize MapLibre GL map
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const initialLat = currentCity?.lat || 13.0827;
    const initialLon = currentCity?.lon || 80.2707;
    const initialZoom = 7.5;

    initMapLibreWorker();
    const initialCfg = BASEMAP_TILES[theme];
    const map = new maplibregl.Map({
      container: mapContainerRef.current,
      style: initialCfg.styleUrl
        ? initialCfg.styleUrl
        : {
            version: 8,
            sources: {
              'ws-basemap-source': {
                type: 'raster',
                tiles: initialCfg.tiles,
                tileSize: 256,
                attribution: initialCfg.attribution,
              },
            },
            layers: [
              {
                id: 'ws-basemap-layer',
                type: 'raster',
                source: 'ws-basemap-source',
                minzoom: 0,
                maxzoom: 22,
                paint: initialCfg.paint || {},
              },
            ],
          },
      center: [initialLon, initialLat],
      zoom: initialZoom,
      minZoom: 4,
      maxZoom: 18,
      maxBounds: [
        [58.0, 4.0],
        [100.0, 38.0],
      ],
      scrollZoom: true,
      boxZoom: true,
      dragPan: true,
      touchZoomRotate: true,
      doubleClickZoom: true,
      attributionControl: false, // Clean custom attribution
    });

    // Custom city marker
    const el = document.createElement('div');
    el.className = 'w-4 h-4 rounded-full bg-cyan-400 border-2 border-white shadow-lg ring-4 ring-cyan-500/30';
    markerRef.current = new maplibregl.Marker({ element: el })
      .setLngLat([initialLon, initialLat])
      .addTo(map);

    // Trigger live R2 weather field & particle canvas immediately without waiting for all vector tiles
    setMapReadyInstance(map);
    refreshLiveFieldForMap(map);

    map.on('load', async () => {
      map.resize();
      setMapReadyInstance(map);
      setIsLoading(true);
      setErrorMsg(null);

      refreshLiveFieldForMap(map);

      fetchLiveCyclones().then((list) => {
        // Strictly filter to active tropical cyclones inside the Indian Ocean basin (Bay of Bengal / Arabian Sea)
        const indianBasinCyclones = list.filter(
          (c) => c.currentLat >= 0 && c.currentLat <= 35 && c.currentLon >= 50 && c.currentLon <= 105
        );
        setCyclones(indianBasinCyclones);
        cycloneMarkersRef.current.forEach((m) => m.remove());
        cycloneMarkersRef.current = indianBasinCyclones.map((cyc) => {
          const cycEl = document.createElement('div');
          cycEl.className =
            'px-2.5 py-1 rounded-full bg-rose-600/90 text-white text-[11px] font-bold shadow-xl border border-white/80 whitespace-nowrap cursor-pointer hover:scale-105 transition-transform backdrop-blur-md flex items-center gap-1.5';
          cycEl.innerHTML = `<span>🌀</span><span>${cyc.name}</span><span class="text-[9.5px] px-1.5 py-0.2 rounded bg-black/40">${cyc.category}</span>`;
          return new maplibregl.Marker({ element: cycEl })
            .setLngLat([cyc.currentLon, cyc.currentLat])
            .addTo(map);
        });
      });

      updateRangeRings(map, showRangeRings, nearestStationInfo.station);
      setIsLoading(false);
    });

    map.on('moveend', () => {
      if (fieldDebounceRef.current) clearTimeout(fieldDebounceRef.current);
      fieldDebounceRef.current = window.setTimeout(() => {
        refreshLiveFieldForMap(map);
      }, 350);
    });

    // Auto-refresh live Open-Meteo wind/cloud/rain field every 2 minutes
    const liveRefreshInterval = window.setInterval(async () => {
      if (typeof document !== 'undefined' && document.hidden) return;
      refreshLiveFieldForMap(map);
    }, 120_000);

    mapInstanceRef.current = map;

    return () => {
      window.clearInterval(liveRefreshInterval);
      if (fieldDebounceRef.current) clearTimeout(fieldDebounceRef.current);
      if (playTimerRef.current) clearTimeout(playTimerRef.current);
      cycloneMarkersRef.current.forEach((m) => m.remove());
      userGpsMarkerRef.current?.remove();
      map.remove();
      mapInstanceRef.current = null;
      setMapReadyInstance(null);
    };
  }, []); // Strictly initialize map once; frame & mode changes update raster layers without tearing down WebGL canvas

  // Apply theme basemap dynamically when theme changes without destroying MapLibre instance
  useEffect(() => {
    if (mapReadyInstance && mapReadyInstance.isStyleLoaded()) {
      applyThemeBasemap(mapReadyInstance, theme);
    }
  }, [theme, mapReadyInstance, applyThemeBasemap]);

  // Sync DWR Range Rings when showRangeRings or nearest station changes
  useEffect(() => {
    if (mapReadyInstance) {
      updateRangeRings(mapReadyInstance, showRangeRings, nearestStationInfo.station);
    }
  }, [mapReadyInstance, showRangeRings, nearestStationInfo.station, updateRangeRings]);

  // Mousemove probe sampling live interpolated grid
  useEffect(() => {
    const map = mapReadyInstance;
    if (!map) return;

    const onMouseMove = (e: maplibregl.MapMouseEvent) => {
      const sample = sampleFieldAt(liveField, e.lngLat.lat, e.lngLat.lng);
      if (!sample) return;
      const toDeg = ((Math.atan2(sample.u, sample.v) * 180) / Math.PI + 360) % 360;
      const fromDeg = (toDeg + 180) % 360;
      setCursorProbe({
        lat: e.lngLat.lat,
        lon: e.lngLat.lng,
        speedKmh: Math.round(sample.speedKmh),
        dirDeg: Math.round(fromDeg),
        precip: Number(sample.precipitation.toFixed(1)),
        cape: Math.round(sample.cape),
        cloudCover: Math.round(sample.cloudCover),
      });
    };

    const onMouseLeave = () => setCursorProbe(null);
    map.on('mousemove', onMouseMove);
    map.getCanvas().addEventListener('mouseleave', onMouseLeave);

    // Click-Anywhere Weather Intelligence Card
    const onMapClick = async (e: maplibregl.MapMouseEvent) => {
      try {
        setIsProbingClick(true);
        const probeResult = await probeLocationWeather(e.lngLat.lat, e.lngLat.lng, currentCity);
        setClickedProbeData(probeResult);
      } catch (err) {
        console.warn('Map click probe failed:', err);
      } finally {
        setIsProbingClick(false);
      }
    };
    map.on('click', onMapClick);

    return () => {
      map.off('mousemove', onMouseMove);
      map.off('click', onMapClick);
      map.getCanvas().removeEventListener('mouseleave', onMouseLeave);
    };
  }, [mapReadyInstance, liveField, currentCity]);

  // Recenter when currentCity prop updates
  useEffect(() => {
    if (mapInstanceRef.current) {
      mapInstanceRef.current.flyTo({
        center: [currentCity.lon, currentCity.lat],
        zoom: 7.5,
        essential: true,
        speed: 1.2,
      });
      markerRef.current?.setLngLat([currentCity.lon, currentCity.lat]);
    }
  }, [currentCity]);

  // Resize handler on menu/fullscreen toggle
  useEffect(() => {
    if (mapInstanceRef.current) {
      setTimeout(() => mapInstanceRef.current?.resize(), 120);
    }
  }, [menuOpen, isFullscreen]);

  // Continuous animation loop (Weather.com / Windy style with loop hold on latest real-time frame)
  useEffect(() => {
    if (!isPlaying || frames.length === 0) {
      if (playTimerRef.current) clearTimeout(playTimerRef.current);
      return;
    }

    const isAtLastFrame = currentFrameIdx === frames.length - 1;
    // Extra hold on latest real-time frame before looping back (Weather.com loop pause)
    const holdDuration = isAtLastFrame ? playSpeed + 900 : playSpeed;

    playTimerRef.current = window.setTimeout(() => {
      const nextIdx = (currentFrameIdx + 1) % frames.length;
      setCurrentFrameIdx(nextIdx);
    }, holdDuration);

    return () => {
      if (playTimerRef.current) clearTimeout(playTimerRef.current);
    };
  }, [isPlaying, currentFrameIdx, frames.length, playSpeed]);

  // Manual frame scrubbing
  const handleScrub = (idx: number) => {
    const clamped = Math.max(0, Math.min(frames.length - 1, idx));
    setCurrentFrameIdx(clamped);
  };

  // Step back / forward single frame
  const handleStep = (delta: number) => {
    if (frames.length === 0) return;
    const next = (currentFrameIdx + delta + frames.length) % frames.length;
    handleScrub(next);
  };

  // Play / Pause toggle
  const togglePlay = () => {
    setIsPlaying((p) => !p);
  };

  // Map controls
  const handleZoomIn = () => mapInstanceRef.current?.zoomIn({ duration: 250 });
  const handleZoomOut = () => mapInstanceRef.current?.zoomOut({ duration: 250 });
  const handleResetNorth = () => mapInstanceRef.current?.resetNorth({ duration: 250 });

  const handleRecenterCity = () => {
    if (mapInstanceRef.current && currentCity) {
      mapInstanceRef.current.flyTo({
        center: [currentCity.lon, currentCity.lat],
        zoom: 7.5,
        essential: true,
        speed: 1.2,
      });
      markerRef.current?.setLngLat([currentCity.lon, currentCity.lat]);
    }
  };

  const handleLocateMe = () => {
    if (!navigator.geolocation) {
      alert('Geolocation is not supported by your browser.');
      return;
    }
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setIsLocating(false);
        const { latitude, longitude } = pos.coords;
        if (mapInstanceRef.current) {
          mapInstanceRef.current.flyTo({
            center: [longitude, latitude],
            zoom: 9.5,
            essential: true,
            speed: 1.4,
          });

          if (!userGpsMarkerRef.current) {
            const gpsEl = document.createElement('div');
            gpsEl.className =
              'w-5 h-5 rounded-full bg-blue-500 border-2 border-white shadow-xl ring-8 ring-blue-500/30 animate-pulse';
            userGpsMarkerRef.current = new maplibregl.Marker({ element: gpsEl })
              .setLngLat([longitude, latitude])
              .addTo(mapInstanceRef.current);
          } else {
            userGpsMarkerRef.current.setLngLat([longitude, latitude]);
          }
        }
      },
      (err) => {
        setIsLocating(false);
        console.warn('Geolocation error:', err);
        alert('Could not determine your GPS location. Please check browser permissions.');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  // Keyboard shortcut listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === 'Space') {
        e.preventDefault();
        togglePlay();
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        handleStep(-1);
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        handleStep(1);
      } else if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        handleZoomIn();
      } else if (e.key === '-' || e.key === '_') {
        e.preventDefault();
        handleZoomOut();
      } else if (e.key.toLowerCase() === 'f') {
        e.preventDefault();
        setIsFullscreen((f) => !f);
      } else if (e.key === 'Escape') {
        if (isFullscreen) setIsFullscreen(false);
        if (menuOpen) setMenuOpen(false);
        if (showLegendInfo) setShowLegendInfo(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  const handleThemeChange = (nextTheme: MapTheme) => {
    setTheme(nextTheme);
    if (mapInstanceRef.current?.isStyleLoaded()) {
      applyThemeBasemap(mapInstanceRef.current, nextTheme);
    }
  };

  const handleModeChange = (nextMode: RadarLayerMode) => {
    setLayerMode(nextMode);
  };

  const handleToggleWind = () => {
    setShowWindParticles((v) => !v);
  };

  const handleToggleRain = () => {
    setShowRainParticles((v) => !v);
  };

  const handleToggleClouds = () => {
    setShowCloudParticles((v) => !v);
  };

  const [shareSuccess, setShareSuccess] = useState(false);

  const handleShareRadar = useCallback(() => {
    const cityName = currentCity?.name || 'India';
    const citySlug = currentCity?.id || 'chennai';
    const shareText = `🌧️ Live Doppler Rain Radar for ${cityName}: Track approaching rain bands & storm echoes live at district level on Weather Spectrum:`;
    const shareUrl = `https://weatherspectrum.in/radar/${citySlug}/?utm_source=radar_share&utm_medium=viral`;

    if (navigator.share) {
      navigator.share({
        title: `${cityName} Live Rain Radar | Weather Spectrum`,
        text: shareText,
        url: shareUrl,
      }).catch(() => {});
    } else {
      const waUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(`${shareText} ${shareUrl}`)}`;
      window.open(waUrl, '_blank', 'noopener,noreferrer');
      setShareSuccess(true);
      setTimeout(() => setShareSuccess(false), 2000);
    }
  }, [currentCity]);

  const handlePaletteChange = (nextPalette: RadarPalette) => {
    setPalette(nextPalette);
  };

  const handleOpacityChange = (val: number) => {
    setOpacity(val);
  };

  // Format frame timestamp to 12-hour local time & relative minutes
  const activeFrame = frames[currentFrameIdx];
  const isLatestFrame = currentFrameIdx === frames.length - 1;

  let frameTimeString = 'Live Radar Telemetry';
  let relativeTimeTag = 'LIVE';

  if (activeFrame && activeFrame.time) {
    const d = new Date(activeFrame.time * 1000);
    frameTimeString = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const diffMinutes = Math.round((Date.now() - activeFrame.time * 1000) / 60000);
    if (diffMinutes <= 4) {
      relativeTimeTag = 'LIVE NOW';
    } else if (diffMinutes > 0 && diffMinutes < 120) {
      relativeTimeTag = `${diffMinutes}m ago`;
    } else if (diffMinutes <= 0) {
      relativeTimeTag = `+${Math.abs(diffMinutes)}m forecast`;
    } else {
      relativeTimeTag = `${Math.round(diffMinutes / 60)}h ago`;
    }
  }

  // Calculate timeline scrubber progress
  const scrubProgressPercent = frames.length > 1 ? (currentFrameIdx / (frames.length - 1)) * 100 : 100;

  return (
    <div
      className={`${
        isFullscreen
          ? 'fixed inset-0 z-50 bg-[#020712]'
          : 'rounded-2xl border border-white/10 overflow-hidden bg-[#030712] shadow-2xl'
      } flex flex-col text-white font-sans select-none`}
    >
      {/* 1. WEATHER.COM STYLE HERO HEADER BAR */}
      <div className="px-4 py-3 bg-[#080d1a] border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
        {/* Left: Location & Dynamic Active Weather Layer Heading */}
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-pulse shadow-[0_0_8px_#00f0ff]" />
            <h1 className="text-[16px] sm:text-[18px] font-extrabold tracking-tight text-white flex flex-wrap items-center gap-2">
              <span>{currentCity.name}</span>
              <span className="text-cyan-400 font-bold text-sm sm:text-[15px]">
                {showCloudParticles ? 'Live Rain & Weather Map' : 'Live Rain Map'}
              </span>
              {currentCity.state && currentCity.state !== 'India' && (
                <span className="text-white/50 font-normal text-xs">({currentCity.state})</span>
              )}
            </h1>
          </div>

          {/* Sub-heading / Telemetry strip reflecting active atmospheric layers */}
          <div className="flex flex-wrap items-center gap-2 text-[11.5px] text-white/60">
            <span className="font-mono text-cyan-300 font-semibold">{frameTimeString} ({relativeTimeTag})</span>
            <span>•</span>
            <span className={showRainParticles ? 'text-emerald-400 font-medium' : 'text-white/40'}>
              {showRainParticles ? '🌧️ Rain: Active' : '🌧️ Rain: Hidden'}
            </span>
            <span>•</span>
            <span className={showWindParticles ? 'text-blue-400 font-medium' : 'text-white/40'}>
              {showWindParticles ? '💨 Surface Wind: Active' : '💨 Wind: Hidden'}
            </span>
            <span>•</span>
            <span className={showCloudParticles ? 'text-sky-300 font-medium' : 'text-white/40'}>
              {showCloudParticles ? '☁️ Clouds: Active' : '☁️ Clouds: Hidden'}
            </span>
          </div>
        </div>

        {/* Right: Atmospheric Overlays */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Live Atmospheric Overlays: Wind, Rain & Clouds Toggles */}
          <div className="flex items-center gap-1.5 rounded-xl bg-white/10 p-1 border border-white/10">
            <button
              onClick={handleToggleWind}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                showWindParticles
                  ? 'bg-blue-500/80 text-white shadow-md border border-blue-400'
                  : 'text-gray-400 hover:text-white hover:bg-white/5 border border-transparent'
              }`}
              title="Toggle Animated Wind Streamlines"
            >
              <Wind className="w-3.5 h-3.5" />
              <span>Wind</span>
            </button>
            <button
              onClick={handleToggleRain}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                showRainParticles
                  ? 'bg-emerald-500/80 text-white shadow-md border border-emerald-400'
                  : 'text-gray-400 hover:text-white hover:bg-white/5 border border-transparent'
              }`}
              title="Toggle Rain Precipitation Reflectivity & Drops"
            >
              <CloudRain className="w-3.5 h-3.5" />
              <span>Rain</span>
            </button>
            <button
              onClick={handleToggleClouds}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                showCloudParticles
                  ? 'bg-sky-500/80 text-white shadow-md border border-sky-400'
                  : 'text-gray-400 hover:text-white hover:bg-white/5 border border-transparent'
              }`}
              title="Toggle Cloud Cover Layer"
            >
              <Cloud className="w-3.5 h-3.5" />
              <span>Clouds</span>
            </button>
            <button
              onClick={() => setShowStormParticles((v) => !v)}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                showStormParticles
                  ? 'bg-fuchsia-600/85 text-white shadow-md border border-fuchsia-400'
                  : 'text-gray-400 hover:text-white hover:bg-white/5 border border-transparent'
              }`}
              title="Toggle Convective Thunderstorm Tile Layer (CAPE / Storm Data)"
            >
              <Activity className="w-3.5 h-3.5" />
              <span>Storms</span>
            </button>
          </div>

          {/* Viral Social / WhatsApp Live Radar Share Button */}
          <button
            onClick={handleShareRadar}
            className="px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 bg-[#1B4DE4] hover:bg-[#153eb8] text-white shadow-md border border-blue-400/30"
            title="Share Live Radar Alert with Friends & WhatsApp Groups"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>{shareSuccess ? 'Link Shared!' : 'Share Radar'}</span>
          </button>

          {/* Storm Alert Pill if Cyclones Active */}
          {cyclones.length > 0 && (
            <span className="text-[11.5px] font-bold px-2.5 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/40 flex items-center gap-1 animate-pulse">
              <span>🌀</span>
              <span>{cyclones.length} Active Cyclone{cyclones.length > 1 ? 's' : ''} in Basin</span>
            </span>
          )}
        </div>
      </div>

      {/* 3. MAIN INTERACTIVE RADAR WORKSPACE */}
      <div className={`relative flex ${isFullscreen ? 'flex-1' : 'h-[720px]'}`}>
        {/* Map Canvas Container */}
        <div
          className="relative flex-1 bg-[#f8fafc] overflow-hidden"
          role="region"
          aria-label={`Interactive Weather.com grade Doppler Weather Radar for ${currentCity?.name || 'India'}`}
        >
          {/* Assistive Screen Reader Telemetry */}
          <div className="sr-only" aria-live="polite">
            {`Doppler radar for ${currentCity?.name}. Timestamp ${frameTimeString}. Mode ${layerMode}.`}
          </div>

          <div ref={mapContainerRef} className="w-full h-full" />

          {/* GPU Weather Particle Canvas (Wind Streamlines, Rain Streaks & Lightning) */}
          <div className="absolute inset-0 pointer-events-none z-[5]">
            <WeatherParticleCanvas
              mapInstance={mapReadyInstance}
              liveField={liveField}
              enableWind={showWindParticles}
              enableRain={showRainParticles}
              enableClouds={showCloudParticles}
              enableStorms={showStormParticles}
              layerMode={layerMode}
              radarOpacity={opacity}
              centerCity={currentCity}
              windSpeedKmh={currentWeather?.windSpeed ?? 18}
              windDirectionDeg={currentWeather?.windDirection ?? 210}
              cloudCoverPct={currentWeather?.cloudCover ?? 55}
              surfaceTone={theme === 'light' ? 'light' : 'dark'}
              intensity="normal"
              hasRealRadarTiles={frames.length > 0}
            />
          </div>

          {/* Live Hover Telemetry Badge (Wind, Clouds, Rain at cursor position) */}
          {cursorProbe && (
            <div className="absolute top-3 left-3 z-10 px-3 py-1.5 rounded-xl bg-black/85 backdrop-blur-md border border-white/20 text-[11px] text-white flex items-center gap-2.5 shadow-2xl pointer-events-none select-none">
              <div className="flex items-center gap-1 text-cyan-300 font-mono font-semibold">
                <Wind className="w-3.5 h-3.5" />
                <span>{cursorProbe.speedKmh} km/h</span>
              </div>
              <span className="text-white/30">•</span>
              <div className="flex items-center gap-1 text-sky-300 font-mono font-semibold">
                <Cloud className="w-3.5 h-3.5" />
                <span>{cursorProbe.cloudCover}% Clouds</span>
              </div>
              {cursorProbe.precip > 0 && (
                <>
                  <span className="text-white/30">•</span>
                  <div className="flex items-center gap-1 text-emerald-400 font-mono font-semibold">
                    <CloudRain className="w-3.5 h-3.5" />
                    <span>{cursorProbe.precip} mm/h</span>
                  </div>
                </>
              )}
            </div>
          )}

          {/* Click-Anywhere Weather Intelligence Card */}
          {clickedProbeData && (
            <ClickWeatherCard
              data={clickedProbeData}
              onClose={() => setClickedProbeData(null)}
              onNavigateCity={(cityName) => {
                if (onSelectCity) {
                  onSelectCity({
                    id: cityName.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
                    name: cityName,
                    lat: clickedProbeData.lat,
                    lon: clickedProbeData.lon,
                    state: clickedProbeData.stateName || 'India',
                    region: currentCity.region || 'South',
                  });
                }
              }}
            />
          )}

          {/* 5. WEATHER.COM FLOATING MAP NAVIGATION TOOLS (RIGHT DOCK - 4 ESSENTIAL ELEMENTS ONLY) */}
          <div className="absolute top-3 right-3 z-10 flex flex-col gap-1.5">
            {/* 1. Recenter City Button */}
            <button
              onClick={handleRecenterCity}
              className="p-2.5 rounded-xl bg-black/75 hover:bg-black text-white/80 hover:text-white border border-white/15 shadow-xl backdrop-blur-md transition-all cursor-pointer flex items-center justify-center"
              title={`Recenter on ${currentCity.name}`}
              aria-label={`Recenter map on ${currentCity.name}`}
            >
              <MapPin className="w-4 h-4 text-cyan-300" />
            </button>

            {/* 2. GPS Geolocation Button */}
            <button
              onClick={handleLocateMe}
              disabled={isLocating}
              className="p-2.5 rounded-xl bg-black/75 hover:bg-black text-white/80 hover:text-white border border-white/15 shadow-xl backdrop-blur-md transition-all cursor-pointer flex items-center justify-center disabled:opacity-50"
              title="Locate my position via GPS"
              aria-label="Locate me via GPS"
            >
              {isLocating ? (
                <span className="w-4 h-4 rounded-full border-2 border-cyan-400 border-t-transparent animate-spin" />
              ) : (
                <Crosshair className="w-4 h-4 text-emerald-400" />
              )}
            </button>

            {/* 3. Zoom In */}
            <button
              onClick={handleZoomIn}
              className="p-2.5 rounded-xl bg-black/75 hover:bg-black text-white/80 hover:text-white border border-white/15 shadow-xl backdrop-blur-md transition-all cursor-pointer flex items-center justify-center"
              title="Zoom In (+)"
              aria-label="Zoom in"
            >
              <ZoomIn className="w-4 h-4" />
            </button>

            {/* 4. Zoom Out */}
            <button
              onClick={handleZoomOut}
              className="p-2.5 rounded-xl bg-black/75 hover:bg-black text-white/80 hover:text-white border border-white/15 shadow-xl backdrop-blur-md transition-all cursor-pointer flex items-center justify-center"
              title="Zoom Out (-)"
              aria-label="Zoom out"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
          </div>

          {/* Basemap Attribution */}
          <div className="absolute bottom-[66px] right-3 z-10 px-2.5 py-1 rounded-lg bg-black/80 backdrop-blur-md border border-white/15 text-[10.5px] text-white/70 flex items-center gap-1.5 shadow-lg select-none">
            <a
              href="https://openfreemap.org/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-cyan-400 hover:text-cyan-300 font-semibold underline transition-colors"
            >
              OpenFreeMap
            </a>
          </div>

          {/* Loading Indicator */}
          {isLoading && (
            <div className="absolute top-16 left-1/2 -translate-x-1/2 px-4 py-2 rounded-full bg-black/80 text-white shadow-2xl text-[12px] font-medium z-10 border border-white/15 flex items-center gap-2.5 backdrop-blur-md">
              <span className="w-3.5 h-3.5 rounded-full border-2 border-cyan-400 border-t-transparent animate-spin" />
              <span>Fetching Weather.com Grade Doppler Radar Mosaic...</span>
            </div>
          )}

          {/* Error Message */}
          {errorMsg && (
            <div className="absolute top-16 left-1/2 -translate-x-1/2 px-4 py-2 rounded-full bg-rose-600/90 text-white shadow-xl text-[12px] font-medium z-10 backdrop-blur-md border border-white/20">
              {errorMsg}
            </div>
          )}

          {/* 6. WEATHER.COM INTERACTIVE TIMELINE & PLAYBACK DOCK (BOTTOM DOCK) */}
          <div className="absolute bottom-0 inset-x-0 bg-[#060b17]/90 backdrop-blur-2xl border-t border-white/15 px-3 sm:px-6 py-2.5 z-20 flex flex-col gap-2 select-none">
            {/* Top row: Playback Controls + Scrub Bar + Frame Timestamp */}
            <div className="flex items-center justify-between gap-3 sm:gap-4">
              {/* Play / Pause & Step Buttons (Touch Target >= 44x44px) */}
              <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
                <button
                  onClick={togglePlay}
                  disabled={frames.length === 0}
                  className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-cyan-400 hover:bg-cyan-300 text-black flex items-center justify-center cursor-pointer shadow-[0_0_15px_rgba(0,240,255,0.4)] transition-all disabled:opacity-40"
                  title={isPlaying ? 'Pause animation (Space)' : 'Play animation (Space)'}
                  aria-label={isPlaying ? 'Pause animation' : 'Play animation'}
                >
                  {isPlaying ? (
                    <Pause className="w-4 h-4 fill-black" />
                  ) : (
                    <Play className="w-4 h-4 fill-black ml-0.5" />
                  )}
                </button>

                <button
                  onClick={() => handleStep(-1)}
                  disabled={frames.length === 0}
                  className="w-8 h-8 rounded-lg text-white/70 hover:text-white hover:bg-white/10 flex items-center justify-center cursor-pointer disabled:opacity-30"
                  title="Step backward 10 min (← Arrow Left)"
                  aria-label="Previous frame"
                >
                  <SkipBack className="w-4 h-4" />
                </button>

                <button
                  onClick={() => handleStep(1)}
                  disabled={frames.length === 0}
                  className="w-8 h-8 rounded-lg text-white/70 hover:text-white hover:bg-white/10 flex items-center justify-center cursor-pointer disabled:opacity-30"
                  title="Step forward 10 min (→ Arrow Right)"
                  aria-label="Next frame"
                >
                  <SkipForward className="w-4 h-4" />
                </button>
              </div>

              {/* Weather.com Visual Scrubber with Frame Ticks & Hover Tooltip */}
              <div className="relative flex-1 flex flex-col justify-center">
                {/* Floating Hover Tooltip */}
                {hoveredScrubTime && (
                  <div
                    className="absolute -top-7 -translate-x-1/2 px-2 py-0.5 rounded bg-black/90 text-cyan-300 text-[10px] font-mono border border-cyan-400/40 pointer-events-none shadow-lg whitespace-nowrap z-30"
                    style={{ left: `${hoveredScrubTime.pct}%` }}
                  >
                    {hoveredScrubTime.time} ({hoveredScrubTime.rel})
                  </div>
                )}

                {/* Scrubber Range Input */}
                <div className="relative flex items-center">
                  <input
                    type="range"
                    min={0}
                    max={Math.max(0, frames.length - 1)}
                    value={currentFrameIdx}
                    onChange={(e) => handleScrub(parseInt(e.target.value, 10))}
                    onMouseMove={(e) => {
                      if (frames.length === 0) return;
                      const rect = e.currentTarget.getBoundingClientRect();
                      const x = e.clientX - rect.left;
                      const pct = Math.max(0, Math.min(100, (x / rect.width) * 100));
                      const idx = Math.round((pct / 100) * (frames.length - 1));
                      const targetFrame = frames[idx];
                      if (targetFrame?.time) {
                        const d = new Date(targetFrame.time * 1000);
                        const tStr = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                        const diffM = Math.round((Date.now() - targetFrame.time * 1000) / 60000);
                        const rel = diffM <= 4 ? 'LIVE' : diffM > 0 ? `-${diffM}m` : `+${Math.abs(diffM)}m`;
                        setHoveredScrubTime({ time: tStr, rel, pct });
                      }
                    }}
                    onMouseLeave={() => setHoveredScrubTime(null)}
                    disabled={frames.length === 0}
                    className="w-full h-2 rounded-lg bg-white/20 accent-cyan-400 cursor-pointer z-10 focus:outline-none"
                    aria-label="Weather radar timeline scrubber"
                  />
                </div>

                {/* Timeline Step Tick Markers */}
                <div className="flex justify-between items-center px-1 mt-1 text-[9px] text-white/40 font-mono">
                  <span>Earlier</span>
                  <div className="flex items-center gap-1 text-[9.5px]">
                    <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
                    <span className="text-cyan-300 font-bold">10-Min Radar Loops</span>
                  </div>
                  <span>Live Now</span>
                </div>
              </div>

              {/* Timestamp & Status Pill */}
              <div className="flex items-center gap-2 shrink-0">
                <div className="text-right">
                  <div className="text-[13px] font-mono font-bold text-cyan-300 leading-tight">
                    {frameTimeString}
                  </div>
                  <div className="text-[10px] text-white/50 leading-tight">IST (+05:30)</div>
                </div>

                {isLatestFrame ? (
                  <span className="px-2 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 text-[10px] font-bold border border-emerald-500/40 flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                    LIVE
                  </span>
                ) : (
                  <span className="px-2 py-1 rounded-lg bg-white/10 text-white/70 text-[10px] font-mono">
                    {relativeTimeTag}
                  </span>
                )}

                {/* Speed Switcher (0.5x, 1x, 2x) */}
                <button
                  onClick={() => setPlaySpeed((s) => (s === 750 ? 450 : s === 450 ? 1100 : 750))}
                  className="px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-bold text-cyan-300 border border-white/10 cursor-pointer"
                  title="Loop animation playback speed"
                >
                  {playSpeed === 750 ? '1x' : playSpeed === 450 ? '2x' : '0.5x'}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Weather.com Style Settings Right Panel */}
        {menuOpen && (
          <aside className="w-80 shrink-0 bg-[#070c18] border-l border-white/10 p-5 overflow-y-auto z-30 space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="text-[16px] font-bold text-white flex items-center gap-2">
                <Sliders className="w-4 h-4 text-cyan-400" />
                <span>Radar & Map Settings</span>
              </h3>
              <button
                onClick={() => setMenuOpen(false)}
                className="p-1.5 rounded-full hover:bg-white/10 text-white/70 cursor-pointer"
                aria-label="Close settings"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Map Theme (Weather.com OLED Dark, Light, Satellite) */}
            <div>
              <div className="text-[12px] font-bold text-white/80 uppercase tracking-wider mb-2">Basemap Theme</div>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'dark', label: 'Dark', desc: 'OLED Contrast', bg: 'bg-[#0f172a] text-white' },
                    { id: 'light', label: 'Light', desc: 'Daylight Street', bg: 'bg-white text-gray-900' },
                    { id: 'satellite', label: 'Satellite', desc: 'Esri Orbital', bg: 'bg-[#142921] text-white' },
                  ] as const
                ).map((t) => {
                  const selected = theme === t.id;
                  return (
                    <button
                      key={t.id}
                      onClick={() => handleThemeChange(t.id)}
                      className={`relative h-18 rounded-xl p-2.5 flex flex-col justify-end text-left text-[11px] font-semibold transition-all cursor-pointer border-2 ${
                        t.bg
                      } ${selected ? 'border-cyan-400 ring-2 ring-cyan-500/30' : 'border-white/10 hover:border-white/30'}`}
                    >
                      {selected && (
                        <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-cyan-400 text-black flex items-center justify-center shadow">
                          <Check className="w-3 h-3 stroke-[3]" />
                        </span>
                      )}
                      <span className="font-bold">{t.label}</span>
                      <span className="text-[9.5px] opacity-70">{t.desc}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Radar Color Palette */}
            <div>
              <div className="text-[12px] font-bold text-white/80 uppercase tracking-wider mb-2">Reflectivity Palette</div>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 3 as const, name: 'Weather.com', sub: 'TITAN' },
                  { id: 2 as const, name: 'NWS Standard', sub: 'Universal Blue' },
                  { id: 7 as const, name: 'Rainbow', sub: 'Full Spectrum' },
                ].map((p) => (
                  <button
                    key={p.id}
                    onClick={() => handlePaletteChange(p.id)}
                    className={`p-2.5 rounded-xl text-left border text-xs cursor-pointer transition-all ${
                      palette === p.id
                        ? 'bg-cyan-500/20 text-cyan-300 border-cyan-400 font-bold'
                        : 'bg-white/5 text-gray-300 border-white/10 hover:bg-white/10'
                    }`}
                  >
                    <div>{p.name}</div>
                    <div className="text-[10px] text-white/50">{p.sub}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Scientific Radar Accuracy & Resampling Mode */}
            <div>
              <div className="text-[12px] font-bold text-white/80 uppercase tracking-wider mb-1">
                Scientific Radar Accuracy
              </div>
              <p className="text-[11px] text-white/50 mb-2">
                Choose between pixel-true raw Doppler gate bins (zero smoothing) and display smoothing.
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => setResolutionMode('native')}
                  className={`p-2.5 rounded-xl text-left border text-xs cursor-pointer transition-all ${
                    resolutionMode === 'native'
                      ? 'bg-amber-500/20 text-amber-300 border-amber-400 font-bold shadow-[0_0_12px_rgba(245,158,11,0.2)]'
                      : 'bg-white/5 text-gray-300 border-white/10 hover:bg-white/10'
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <span>⚡</span>
                    <span>Raw Radar Bins</span>
                  </div>
                  <div className="text-[10px] text-white/50 mt-0.5">Pixel-true (No blur)</div>
                </button>
                <button
                  onClick={() => setResolutionMode('display')}
                  className={`p-2.5 rounded-xl text-left border text-xs cursor-pointer transition-all ${
                    resolutionMode === 'display'
                      ? 'bg-cyan-500/20 text-cyan-300 border-cyan-400 font-bold'
                      : 'bg-white/5 text-gray-300 border-white/10 hover:bg-white/10'
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <span>🎨</span>
                    <span>Smooth Resample</span>
                  </div>
                  <div className="text-[10px] text-white/50 mt-0.5">Linear Bi-Cubic</div>
                </button>
              </div>
            </div>

            {/* Nearest Radar Station Quality & Beam Physics */}
            <div className="p-3.5 rounded-xl bg-gradient-to-br from-blue-950/40 to-slate-900 border border-white/10 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-cyan-300 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
                  <span>{nearestStationInfo.station.name}</span>
                </span>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/10 text-white/70">
                  {nearestStationInfo.station.band}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-[11px] text-white/70 pt-1 border-t border-white/10">
                <div>
                  <span className="text-white/40 block text-[10px]">Station Distance:</span>
                  <span className="font-bold text-white font-mono">{nearestStationInfo.distanceKm} km</span>
                </div>
                <div>
                  <span className="text-white/40 block text-[10px]">Beam Altitude MSL:</span>
                  <span className="font-bold text-amber-300 font-mono">{nearestStationInfo.beamHeightKm} km</span>
                </div>
                <div>
                  <span className="text-white/40 block text-[10px]">Radar Frequency:</span>
                  <span className="font-mono text-white">{nearestStationInfo.station.frequencyGhz} GHz</span>
                </div>
                <div>
                  <span className="text-white/40 block text-[10px]">Operator:</span>
                  <span className="font-mono text-white">{nearestStationInfo.station.operator}</span>
                </div>
              </div>

              {/* RDQ Confidence Status */}
              <div className="pt-2 border-t border-white/10 flex items-center justify-between">
                <span className="text-white/60">Radar Data Quality (RDQ):</span>
                <span className="font-bold flex items-center gap-1.5" style={{ color: radarConfidence.color }}>
                  <span>{radarConfidence.confidencePct}%</span>
                  <span className="text-[10px] px-1.5 py-0.2 rounded bg-white/10">{radarConfidence.rating}</span>
                </span>
              </div>
              <p className="text-[10.5px] text-white/50 leading-relaxed italic">
                {radarConfidence.note}
              </p>

              {/* Range Rings Toggle in Settings */}
              <div className="pt-2 border-t border-white/10 flex items-center justify-between">
                <span className="text-white/70">100 km &amp; 250 km Range Rings</span>
                <button
                  onClick={() => setShowRangeRings((v) => !v)}
                  className={`px-2 py-0.5 rounded text-[11px] font-bold cursor-pointer transition-all ${
                    showRangeRings
                      ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-400'
                      : 'bg-white/10 text-white/50 hover:text-white'
                  }`}
                >
                  {showRangeRings ? 'Visible' : 'Hidden'}
                </button>
              </div>
            </div>

            {/* Radar Layer Transparency */}
            <div>
              <div className="flex items-center justify-between text-[12px] mb-2">
                <span className="font-bold text-white/80 uppercase tracking-wider">Radar Opacity</span>
                <span className="font-mono text-cyan-300 font-bold">{Math.round(opacity * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.2}
                max={1}
                step={0.05}
                value={opacity}
                onChange={(e) => handleOpacityChange(parseFloat(e.target.value))}
                className="w-full h-1.5 rounded-lg bg-white/20 accent-cyan-400 cursor-pointer"
                aria-label="Radar transparency slider"
              />
            </div>

            {/* Atmospheric Overlays */}
            <div>
              <div className="text-[12px] font-bold text-white/80 uppercase tracking-wider mb-1">
                Atmospheric Overlays
              </div>
              <p className="text-[11px] text-white/50 mb-2.5">
                Real-time physics grid from ECMWF IFS and GFS numerical models.
              </p>
              <div className="grid grid-cols-2 gap-2">
                {[
                  {
                    id: 'wind',
                    label: 'Wind Streamlines',
                    active: showWindParticles,
                    toggle: () => setShowWindParticles((v) => !v),
                    icon: <Wind className="w-4 h-4" />,
                  },
                  {
                    id: 'rain',
                    label: 'Rain',
                    active: showRainParticles,
                    toggle: () => setShowRainParticles((v) => !v),
                    icon: <CloudRain className="w-4 h-4" />,
                  },
                  {
                    id: 'clouds',
                    label: 'Clouds',
                    active: showCloudParticles,
                    toggle: () => setShowCloudParticles((v) => !v),
                    icon: <Cloud className="w-4 h-4" />,
                  },
                  {
                    id: 'storms',
                    label: 'Thunderstorm Tiles',
                    active: showStormParticles,
                    toggle: () => setShowStormParticles((v) => !v),
                    icon: <Activity className="w-4 h-4" />,
                  },
                ].map((ov) => (
                  <button
                    key={ov.id}
                    onClick={ov.toggle}
                    className={`rounded-xl p-3 flex flex-col items-start gap-1.5 text-left text-xs font-semibold transition-all cursor-pointer border ${
                      ov.active
                        ? 'bg-cyan-500/20 text-cyan-300 border-cyan-400 shadow-[0_0_12px_rgba(0,240,255,0.15)]'
                        : 'bg-white/5 text-gray-300 border-white/10 hover:border-white/30'
                    }`}
                  >
                    <span className={ov.active ? 'text-cyan-400' : 'text-gray-400'}>{ov.icon}</span>
                    <span>{ov.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Keyboard Shortcuts Guide */}
            <div className="p-3 rounded-xl bg-white/5 border border-white/10 text-[11px] space-y-1.5 text-white/60">
              <div className="font-bold text-white/90">Keyboard Shortcuts</div>
              <div className="flex justify-between"><span>Play / Pause:</span> <kbd className="px-1.5 py-0.5 rounded bg-black/40 text-cyan-300 font-mono">Space</kbd></div>
              <div className="flex justify-between"><span>Step Frame:</span> <kbd className="px-1.5 py-0.5 rounded bg-black/40 text-cyan-300 font-mono">← / →</kbd></div>
              <div className="flex justify-between"><span>Zoom In / Out:</span> <kbd className="px-1.5 py-0.5 rounded bg-black/40 text-cyan-300 font-mono">+ / -</kbd></div>
              <div className="flex justify-between"><span>Fullscreen:</span> <kbd className="px-1.5 py-0.5 rounded bg-black/40 text-cyan-300 font-mono">F</kbd></div>
            </div>
          </aside>
        )}
      </div>

      {/* 7. INTERACTIVE RADAR ACADEMY MODAL */}
      <RadarAcademyModal
        isOpen={showAcademyModal}
        onClose={() => setShowAcademyModal(false)}
      />
    </div>
  );
};
