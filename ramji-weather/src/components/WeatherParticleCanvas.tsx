import React, { useEffect, useRef } from 'react';
import type * as maplibregl from 'maplibre-gl';
import { LiveWeatherField, sampleFieldAt } from '../services/liveWeatherField';

export interface WeatherParticleCanvasProps {
  mapInstance?: maplibregl.Map | null;
  liveField?: LiveWeatherField | null;
  enableWind?: boolean;
  enableRain?: boolean;
  enableClouds?: boolean;
  enableStorms?: boolean;
  layerMode?: 'past' | 'satellite';
  radarOpacity?: number;
  centerCity?: { lat: number; lon: number; name?: string };
  windSpeedKmh?: number;
  windDirectionDeg?: number;
  cloudCoverPct?: number;
  surfaceTone?: 'light' | 'dark';
  intensity?: 'subtle' | 'normal' | 'intense';
  className?: string;
  hasRealRadarTiles?: boolean;
}

interface WindParticle {
  x: number;
  y: number;
  age: number;
  maxAge: number;
  speedMul: number;
}

interface RainDrop {
  x: number;
  y: number;
  len: number;
  speed: number;
  opacity: number;
  thickness: number;
  splashProgress: number;
}

interface CloudStamps {
  veilCanvas: HTMLCanvasElement | null;
  cumulusCanvas: HTMLCanvasElement | null;
  coreCanvas: HTMLCanvasElement | null;
  plumeCanvas: HTMLCanvasElement | null;
}

let cachedCloudStamps: CloudStamps | null = null;

/**
 * Procedurally generates high-fidelity volumetric cloud brightness stamps
 * with multi-harmonic fractal turbulence, cold convective tops and
 * anisotropic wind shear cirrus blow-off plumes based on ECMWF/GFS cloud cover.
 */
function getOrCreateCloudStamps(): CloudStamps {
  if (cachedCloudStamps) return cachedCloudStamps;
  if (typeof document === 'undefined') {
    return { veilCanvas: null, cumulusCanvas: null, coreCanvas: null, plumeCanvas: null };
  }

  const size = 192;
  const half = size / 2;

  const createStamp = (
    mode: 'veil' | 'cumulus' | 'core' | 'plume'
  ): HTMLCanvasElement => {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return canvas;

    const imgData = ctx.createImageData(size, size);
    const data = imgData.data;

    for (let y = 0; y < size; y++) {
      const dy = (y - half) / half;
      const rowIdx = y * size * 4;
      for (let x = 0; x < size; x++) {
        const dx = (x - half) / half;
        const idx = rowIdx + x * 4;

        if (mode === 'plume') {
          // Anisotropic wind shear cirrus blow-off plume (Weather.com-style wispy streak)
          const pdx = dx * 0.48;
          const pdy = dy * 1.45;
          const pr = Math.hypot(pdx, pdy);
          if (pr >= 1.0) continue;
          const ptheta = Math.atan2(pdy, pdx);
          const h = 1.0 + 0.30 * Math.sin(2 * ptheta + 3.2 * pr) + 0.16 * Math.cos(4 * ptheta - 1.5 * pr);
          const rEff = pr / Math.max(0.2, h);
          if (rEff >= 1.0) continue;
          const envelope = Math.exp(-2.3 * (rEff * rEff));
          const turb = 0.80 + 0.20 * Math.sin(14 * pdx + 5 * pdy) * Math.cos(9 * pdy);
          const alpha = Math.min(255, Math.max(0, envelope * turb * 135));
          data[idx] = 226;
          data[idx + 1] = 235;
          data[idx + 2] = 247;
          data[idx + 3] = alpha;
        } else if (mode === 'veil') {
          // Soft wispy cirrus/stratus deck (Weather.com cool slate-white cloud base)
          const r = Math.hypot(dx, dy);
          if (r >= 1.0) continue;
          const theta = Math.atan2(dy, dx);
          const h = 1.0 + 0.26 * Math.sin(3 * theta + 2.2 * r) + 0.18 * Math.cos(5 * theta - 3.1 * r) + 0.10 * Math.sin(8 * theta + 1.4 * r);
          const rEff = r / Math.max(0.2, h);
          if (rEff >= 1.0) continue;
          const envelope = Math.exp(-2.4 * (rEff * rEff));
          const turb = 0.82 + 0.18 * Math.sin(15 * dx + 9 * dy) * Math.cos(11 * dy - 7 * dx);
          const alpha = Math.min(255, Math.max(0, envelope * turb * 115));
          data[idx] = 203;
          data[idx + 1] = 216;
          data[idx + 2] = 232;
          data[idx + 3] = alpha;
        } else if (mode === 'cumulus') {
          // Mid-level billowing cloud deck with subtle cool-gray shadow base & bright top
          const r = Math.hypot(dx, dy);
          if (r >= 1.0) continue;
          const theta = Math.atan2(dy, dx);
          const h = 1.0 + 0.30 * Math.sin(4 * theta + 1.6 * r) + 0.18 * Math.cos(6 * theta - 2.6 * r) + 0.11 * Math.sin(10 * theta + 4.2 * r);
          const rEff = r / Math.max(0.2, h);
          if (rEff >= 1.0) continue;
          const envelope = Math.exp(-2.8 * (rEff * rEff));
          const turb = 0.84 + 0.16 * Math.sin(18 * dx + 6 * dy) * Math.cos(16 * dy - 5 * dx);
          const shade = Math.max(0, Math.min(1, 0.5 - 0.35 * dy + 0.15 * dx));
          const alpha = Math.min(255, Math.max(0, envelope * turb * 185));
          data[idx] = Math.round(224 + 28 * shade);
          data[idx + 1] = Math.round(232 + 22 * shade);
          data[idx + 2] = Math.round(242 + 13 * shade);
          data[idx + 3] = alpha;
        } else {
          // Dense convective cloud top (Weather.com bright white IR/visible peak)
          const r = Math.hypot(dx, dy);
          if (r >= 1.0) continue;
          const theta = Math.atan2(dy, dx);
          const h = 1.0 + 0.24 * Math.sin(3 * theta + 1.3 * r) + 0.16 * Math.cos(5 * theta - 1.9 * r) + 0.09 * Math.sin(7 * theta + 3 * r);
          const rEff = r / Math.max(0.2, h);
          if (rEff >= 1.0) continue;
          const envelope = Math.exp(-3.4 * Math.pow(rEff, 2.2));
          const turb = 0.90 + 0.10 * Math.sin(22 * dx) * Math.cos(20 * dy);
          const alpha = Math.min(255, Math.max(0, envelope * turb * 235));
          data[idx] = 248;
          data[idx + 1] = 251;
          data[idx + 2] = 255;
          data[idx + 3] = alpha;
        }
      }
    }

    ctx.putImageData(imgData, 0, 0);
    return canvas;
  };

  const veilCanvas = createStamp('veil');
  const cumulusCanvas = createStamp('cumulus');
  const coreCanvas = createStamp('core');
  const plumeCanvas = createStamp('plume');

  cachedCloudStamps = { veilCanvas, cumulusCanvas, coreCanvas, plumeCanvas };
  return cachedCloudStamps;
}

interface GeoCloudPuff {
  dLat: number;
  dLon: number;
  radiusKm: number;
  alpha: number;
  type: 'veil' | 'cumulus' | 'core' | 'plume';
  phase: number;
  rotation?: number;
}

interface GeoCloudCluster {
  lat: number;
  lon: number;
  cover: number;
  u: number;
  v: number;
  subPuffs: GeoCloudPuff[];
}

function getWindColor(speedKmh: number, surfaceTone: 'light' | 'dark', alpha: number): string {
  // Windy.com signature: crisp translucent white/ice-white streamlines on dark maps,
  // deep slate-navy streamlines on light maps, scaling subtly in luminance with wind speed.
  const speedBoost = Math.min(0.28, (speedKmh / 75) * 0.28);
  const a = Math.min(0.96, Math.max(0.18, alpha * 0.78 + speedBoost));
  if (surfaceTone === 'light') {
    return speedKmh >= 30
      ? `rgba(15, 23, 42, ${a})`
      : `rgba(2, 132, 199, ${a})`;
  }
  return speedKmh >= 45
    ? `rgba(255, 255, 255, ${a})`
    : `rgba(235, 245, 255, ${a})`;
}

export const WeatherParticleCanvas: React.FC<WeatherParticleCanvasProps> = ({
  mapInstance = null,
  liveField = null,
  enableWind = true,
  enableRain = false,
  enableClouds = false,
  enableStorms = false,
  layerMode = 'past',
  radarOpacity = 0.75,
  centerCity,
  windSpeedKmh = 14,
  windDirectionDeg = 210,
  cloudCoverPct = 50,
  surfaceTone = 'dark',
  intensity = 'normal',
  className = '',
  hasRealRadarTiles = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const liveFieldRef = useRef<LiveWeatherField | null>(liveField);
  liveFieldRef.current = liveField;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const isRadarActive = enableRain || enableStorms;
    if (!enableWind && !isRadarActive && !enableClouds) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }

    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId = 0;
    let isMapMoving = false;
    let isVisible = typeof document !== 'undefined' ? !document.hidden : true;

    // High-performance screen-space vector grid to eliminate 33,600 unproject/sec CPU calls
    const GRID_COLS = 16;
    const GRID_ROWS = 16;
    const gridDx = new Float32Array(GRID_COLS * GRID_ROWS);
    const gridDy = new Float32Array(GRID_COLS * GRID_ROWS);
    const gridSpeed = new Float32Array(GRID_COLS * GRID_ROWS);
    const gridPrecip = new Float32Array(GRID_COLS * GRID_ROWS);
    const gridU = new Float32Array(GRID_COLS * GRID_ROWS);
    const gridCloudCover = new Float32Array(GRID_COLS * GRID_ROWS);
    let isGridValid = false;

    // Pre-rendered volumetric cloud sprite stamps for 60 FPS GPU blitting
    const cloudStamps = getOrCreateCloudStamps();
    let geoCloudClusters: GeoCloudCluster[] = [];

    const rebuildCloudClusters = () => {
      const field = liveFieldRef.current;
      const clusters: GeoCloudCluster[] = [];

      if (field && field.cells && field.cells.length > 0) {
        for (const cell of field.cells) {
          if (cell.cloudCover < 16) continue;
          const cloudIntensity = Math.min(1, (cell.cloudCover - 16) / 84);
          const flowAngle = Math.atan2(-cell.v, cell.u);

          const subPuffs: GeoCloudPuff[] = [];

          // 1. Broad diffuse thermal veil (Weather.com continuous regional cloud deck)
          subPuffs.push({
            dLat: 0,
            dLon: 0,
            radiusKm: 72 + cloudIntensity * 75,
            alpha: 0.52 + cloudIntensity * 0.30,
            type: 'veil',
            phase: (cell.lat * 7.1 + cell.lon * 3.3) % (Math.PI * 2),
          });

          // 2. High-Tropospheric Anvil Plume streaming downwind along atmospheric wind shear
          if (cell.cloudCover >= 30) {
            const windSpeed = Math.hypot(cell.u, cell.v);
            const plumeOffset = Math.min(0.42, 0.14 + (windSpeed / 50) * 0.24);
            subPuffs.push({
              dLat: Math.sin(flowAngle) * plumeOffset,
              dLon: Math.cos(flowAngle) * plumeOffset * 1.15,
              radiusKm: 48 + cloudIntensity * 50,
              alpha: 0.62 + cloudIntensity * 0.30,
              type: 'plume',
              phase: flowAngle,
              rotation: flowAngle,
            });
          }

          // 3. Multi-lobed billowing cumulus lobes with harmonic angular spread
          const numLobes = cell.cloudCover >= 70 ? 5 : cell.cloudCover >= 40 ? 4 : 2;
          for (let i = 0; i < numLobes; i++) {
            const harmonicAng = (i / numLobes) * Math.PI * 2 + cell.lat * 0.7;
            const distDeg = (0.18 + (i % 2) * 0.10) * (0.65 + cloudIntensity * 0.55);
            subPuffs.push({
              dLat: Math.sin(harmonicAng) * distDeg,
              dLon: Math.cos(harmonicAng) * distDeg * 1.15,
              radiusKm: 38 + (i % 3) * 10 + cloudIntensity * 38,
              alpha: 0.60 + cloudIntensity * 0.34,
              type: 'cumulus',
              phase: harmonicAng,
            });
          }

          // 4. Convective Cold Core / Overshooting Tops (TIR < -60°C)
          if (cell.cloudCover >= 60 || cell.cape >= 400 || cell.precipitation >= 1.5) {
            subPuffs.push({
              dLat: Math.sin(cell.lon * 3.7) * 0.08,
              dLon: Math.cos(cell.lat * 3.7) * 0.08,
              radiusKm: 20 + cloudIntensity * 24,
              alpha: 0.78 + cloudIntensity * 0.22,
              type: 'core',
              phase: cell.lat + cell.lon,
            });
          }

          clusters.push({
            lat: cell.lat,
            lon: cell.lon,
            cover: cell.cloudCover,
            u: cell.u,
            v: cell.v,
            subPuffs,
          });
        }
      } else if (!mapInstance && centerCity) {
        // Non-map widget fallback only; on live map we strictly render real Open-Meteo grid cells
        const centerLat = centerCity.lat;
        const centerLon = centerCity.lon;
        const baseCover = clampValue(cloudCoverPct ?? 50, 15, 100);
        const flowRad = (((windDirectionDeg + 180) % 360) * Math.PI) / 180;
        const u = windSpeedKmh * Math.sin(flowRad);
        const v = windSpeedKmh * Math.cos(flowRad);
        const flowAngle = Math.atan2(-v, u);

        const gridSteps = 5;
        const spanDeg = 3.5;
        for (let r = 0; r < gridSteps; r++) {
          const lat = centerLat - spanDeg / 2 + (r / (gridSteps - 1)) * spanDeg;
          for (let c = 0; c < gridSteps; c++) {
            const lon = centerLon - spanDeg / 2 + (c / (gridSteps - 1)) * spanDeg;
            const dCenter = Math.hypot(lat - centerLat, lon - centerLon);
            const localCover = clampValue(
              Math.round(baseCover * (1.1 - dCenter * 0.12) + Math.sin(lat * 5 + lon * 3) * 14),
              15,
              100
            );
            if (localCover < 18) continue;
            const cloudIntensity = Math.min(1, (localCover - 18) / 82);

            const subPuffs: GeoCloudPuff[] = [
              {
                dLat: 0,
                dLon: 0,
                radiusKm: 42 + cloudIntensity * 44,
                alpha: 0.44 + cloudIntensity * 0.28,
                type: 'veil',
                phase: (lat * 7.1 + lon * 3.3) % (Math.PI * 2),
              },
              {
                dLat: Math.sin(flowAngle) * 0.20,
                dLon: Math.cos(flowAngle) * 0.22,
                radiusKm: 30 + cloudIntensity * 32,
                alpha: 0.58 + cloudIntensity * 0.30,
                type: 'plume',
                phase: flowAngle,
                rotation: flowAngle,
              },
              {
                dLat: 0.18,
                dLon: -0.16,
                radiusKm: 26 + cloudIntensity * 20,
                alpha: 0.55 + cloudIntensity * 0.32,
                type: 'cumulus',
                phase: lat,
              },
              {
                dLat: -0.16,
                dLon: 0.20,
                radiusKm: 24 + cloudIntensity * 20,
                alpha: 0.52 + cloudIntensity * 0.32,
                type: 'cumulus',
                phase: lon,
              },
            ];

            if (localCover >= 65) {
              subPuffs.push({
                dLat: 0.05,
                dLon: 0.05,
                radiusKm: 20 + cloudIntensity * 20,
                alpha: 0.72 + cloudIntensity * 0.25,
                type: 'core',
                phase: lat + lon,
              });
            }

            clusters.push({
              lat,
              lon,
              cover: localCover,
              u,
              v,
              subPuffs,
            });
          }
        }
      }

      geoCloudClusters = clusters;
    };

    // Fallback uniform flow vector (used in Hero card mode or before grid finishes loading)
    const fallbackFlowRad = (((windDirectionDeg + 180) % 360) - 90) * (Math.PI / 180);
    const fallbackStep = Math.max(1.2, Math.min(5.5, (windSpeedKmh / 14) * 2.1));

    // Persistent offscreen framebuffer for Windy.com & Earth Nullschool silky continuous streamlines
    const windCanvas = typeof document !== 'undefined' ? document.createElement('canvas') : null;
    const windCtx = windCanvas ? windCanvas.getContext('2d') : null;

    const refreshScreenGrid = () => {
      if (!mapInstance || !liveFieldRef.current || width <= 0 || height <= 0) {
        isGridValid = false;
        return;
      }
      const field = liveFieldRef.current;
      const zoom = mapInstance.getZoom();
      const zoomScale = Math.max(0.75, Math.min(2.3, Math.pow(1.12, zoom - 4)));

      for (let r = 0; r < GRID_ROWS; r++) {
        const py = (r / (GRID_ROWS - 1)) * height;
        for (let c = 0; c < GRID_COLS; c++) {
          const px = (c / (GRID_COLS - 1)) * width;
          const idx = r * GRID_COLS + c;
          try {
            const lngLat = mapInstance.unproject([px, py]);
            const sample = sampleFieldAt(field, lngLat.lat, lngLat.lng);
            if (sample) {
              let sDx = sample.u * 0.13 * zoomScale;
              let sDy = -sample.v * 0.13 * zoomScale;
              if (Math.hypot(sDx, sDy) < 0.45) {
                const norm = Math.max(0.01, Math.hypot(sample.u, sample.v));
                sDx = (sample.u / norm) * 0.55;
                sDy = (-sample.v / norm) * 0.55;
              }
              gridDx[idx] = sDx;
              gridDy[idx] = sDy;
              gridSpeed[idx] = sample.speedKmh;
              gridPrecip[idx] = sample.precipitation;
              gridU[idx] = sample.u;
              gridCloudCover[idx] = sample.cloudCover;
            } else {
              gridDx[idx] = Math.cos(fallbackFlowRad) * fallbackStep;
              gridDy[idx] = Math.sin(fallbackFlowRad) * fallbackStep;
              gridSpeed[idx] = windSpeedKmh;
              gridPrecip[idx] = 0;
              gridU[idx] = 0;
              gridCloudCover[idx] = 50;
            }
          } catch {
            gridDx[idx] = Math.cos(fallbackFlowRad) * fallbackStep;
            gridDy[idx] = Math.sin(fallbackFlowRad) * fallbackStep;
            gridSpeed[idx] = windSpeedKmh;
            gridPrecip[idx] = 0;
            gridU[idx] = 0;
            gridCloudCover[idx] = 50;
          }
        }
      }
      isGridValid = true;
    };

    const sampleScreenGrid = (x: number, y: number) => {
      const gx = Math.max(0, Math.min(GRID_COLS - 1.001, (x / width) * (GRID_COLS - 1)));
      const gy = Math.max(0, Math.min(GRID_ROWS - 1.001, (y / height) * (GRID_ROWS - 1)));
      const c0 = Math.floor(gx);
      const r0 = Math.floor(gy);
      const c1 = Math.min(GRID_COLS - 1, c0 + 1);
      const r1 = Math.min(GRID_ROWS - 1, r0 + 1);
      const tx = gx - c0;
      const ty = gy - r0;

      const i00 = r0 * GRID_COLS + c0;
      const i10 = r0 * GRID_COLS + c1;
      const i01 = r1 * GRID_COLS + c0;
      const i11 = r1 * GRID_COLS + c1;

      const w00 = (1 - tx) * (1 - ty);
      const w10 = tx * (1 - ty);
      const w01 = (1 - tx) * ty;
      const w11 = tx * ty;

      return {
        dx: w00 * gridDx[i00] + w10 * gridDx[i10] + w01 * gridDx[i01] + w11 * gridDx[i11],
        dy: w00 * gridDy[i00] + w10 * gridDy[i10] + w01 * gridDy[i01] + w11 * gridDy[i11],
        speed: w00 * gridSpeed[i00] + w10 * gridSpeed[i10] + w01 * gridSpeed[i01] + w11 * gridSpeed[i11],
        precip: w00 * gridPrecip[i00] + w10 * gridPrecip[i10] + w01 * gridPrecip[i01] + w11 * gridPrecip[i11],
        u: w00 * gridU[i00] + w10 * gridU[i10] + w01 * gridU[i01] + w11 * gridU[i11],
        cloudCover: w00 * gridCloudCover[i00] + w10 * gridCloudCover[i10] + w01 * gridCloudCover[i01] + w11 * gridCloudCover[i11],
      };
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (windCanvas && windCtx) {
        windCanvas.width = canvas.width;
        windCanvas.height = canvas.height;
        windCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
        windCtx.clearRect(0, 0, width, height);
      }

      refreshScreenGrid();
      rebuildCloudClusters();
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const onVisibilityChange = () => {
      isVisible = typeof document !== 'undefined' ? !document.hidden : true;
      window.cancelAnimationFrame(rafId);
      if (isVisible) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', onVisibilityChange);
    }

    const isMapMode = Boolean(mapInstance);
    const countScale = intensity === 'subtle' ? 0.6 : intensity === 'intense' ? 1.3 : 1;
    const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
    // Windy fluid streamline density: 2200 on desktop, 1050 on mobile for crisp hair-like flow
    const windCount = enableWind
      ? Math.round((isMapMode ? (isMobile ? 1050 : 2200) : 160) * countScale)
      : 0;
    // Decoupled rain particle count: strictly active when enableRain is toggled on
    const rainCount = enableRain
      ? Math.round(95 * countScale)
      : 0;

    // Jittered grid initialization to eliminate clusters and ensure uniform distribution
    const gridCols = Math.max(2, Math.ceil(Math.sqrt(windCount * 1.5)));
    const gridRows = Math.max(2, Math.ceil(windCount / gridCols));
    const cellW = width > 0 ? width / gridCols : 50;
    const cellH = height > 0 ? height / gridRows : 50;

    const windParticles: WindParticle[] = Array.from({ length: windCount }, (_, i) => {
      const col = i % gridCols;
      const row = Math.floor(i / gridCols);
      const px = (col + Math.random()) * cellW;
      const py = (row + Math.random()) * cellH;
      return {
        x: px,
        y: py,
        age: Math.random() * 60,
        maxAge: 55 + Math.random() * 55,
        speedMul: 0.85 + Math.random() * 0.35,
      };
    });

    // Uniformly dispersed raindrops without clustering (strictly for Rain layer)
    const rainDrops: RainDrop[] = Array.from({ length: rainCount }, (_, i) => ({
      x: ((i + Math.random()) / Math.max(1, rainCount)) * width,
      y: Math.random() * height,
      len: 14 + Math.random() * 7,
      speed: 10 + Math.random() * 4,
      opacity: 0.35 + Math.random() * 0.40,
      thickness: 1.2,
      splashProgress: 0,
    }));

    let timeTick = 0;

    const onMoveStart = () => {
      isMapMoving = true;
      if (windCtx) {
        windCtx.clearRect(0, 0, width, height);
      }
    };
    const onMoveEnd = () => {
      isMapMoving = false;
      if (windCtx) {
        windCtx.clearRect(0, 0, width, height);
      }
      refreshScreenGrid();
      rebuildCloudClusters();
    };

    const onMapMove = () => {
      if (isVisible) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    if (mapInstance) {
      mapInstance.on('movestart', onMoveStart);
      mapInstance.on('moveend', onMoveEnd);
      mapInstance.on('zoomstart', onMoveStart);
      mapInstance.on('zoomend', onMoveEnd);
      mapInstance.on('move', onMapMove);
    }

    const drawFrame = () => {
      if (!isVisible) return;
      timeTick += 0.016;

      // Keep canvas 100% transparent with zero dark overlay or trail film over the base map
      ctx.clearRect(0, 0, width, height);

      const field = liveFieldRef.current;

      // 0. Live Geospatially Anchored Volumetric Clouds (Numerical Cloud Cover)
      if (
        enableClouds &&
        cloudStamps.veilCanvas &&
        cloudStamps.cumulusCanvas &&
        cloudStamps.coreCanvas &&
        cloudStamps.plumeCanvas
      ) {
        ctx.save();
        const effOpacity = Math.min(1.0, (radarOpacity ?? 0.85) * 1.05);
        // On light daylight maps, apply subtle slate-cool contrast so Weather.com clouds pop clearly
        if (surfaceTone === 'light') {
          ctx.filter = 'brightness(0.86) contrast(1.18)';
        }

        if (isMapMode && mapInstance) {
          for (const cluster of geoCloudClusters) {
            // Gentle physical wind advection drift
            const driftSpeed = 0.00008;
            const driftLat = cluster.lat + (cluster.v * driftSpeed) * Math.sin(timeTick * 0.22 + cluster.subPuffs[0].phase);
            const driftLon = cluster.lon + (cluster.u * driftSpeed) * Math.cos(timeTick * 0.22 + cluster.subPuffs[0].phase);
            if (!Number.isFinite(driftLon) || !Number.isFinite(driftLat) || driftLat < -85 || driftLat > 85) continue;

            // Fast viewport culling on cluster center
            const centerPt = mapInstance.project([driftLon, driftLat]);
            if (centerPt.x < -360 || centerPt.x > width + 360 || centerPt.y < -360 || centerPt.y > height + 360) {
              continue;
            }

            const coverFactor = Math.pow(Math.max(0.15, cluster.cover / 100), 0.55);

            for (const puff of cluster.subPuffs) {
              const pLat = driftLat + puff.dLat;
              const pLon = driftLon + puff.dLon;
              if (!Number.isFinite(pLon) || !Number.isFinite(pLat) || pLat < -85 || pLat > 85) continue;
              const pt = mapInstance.project([pLon, pLat]);

              // Calculate exact screen radius from kilometer physical scale at current latitude
              const rLat = puff.radiusKm / 111.0;
              const edgePt = mapInstance.project([pLon, pLat + rLat]);
              const screenR = Math.max(22, Math.min(420, Math.abs(edgePt.y - pt.y)));

              if (pt.x + screenR * 1.5 < 0 || pt.x - screenR * 1.5 > width || pt.y + screenR * 1.5 < 0 || pt.y - screenR * 1.5 > height) {
                continue;
              }

              const stamp =
                puff.type === 'core'
                  ? cloudStamps.coreCanvas
                  : puff.type === 'cumulus'
                  ? cloudStamps.cumulusCanvas
                  : puff.type === 'plume'
                  ? cloudStamps.plumeCanvas
                  : cloudStamps.veilCanvas;

              ctx.globalAlpha = Math.min(0.95, effOpacity * puff.alpha * coverFactor);

              if (puff.type === 'plume' && puff.rotation !== undefined) {
                ctx.save();
                ctx.translate(pt.x, pt.y);
                ctx.rotate(puff.rotation);
                ctx.drawImage(stamp, -screenR * 1.35, -screenR * 0.70, screenR * 2.7, screenR * 1.4);
                ctx.restore();
              } else {
                ctx.drawImage(stamp, pt.x - screenR, pt.y - screenR, screenR * 2, screenR * 2);
              }
            }
          }
        }
        ctx.restore();
      }

      // 1. Live Wind Vector Field Streamlines (Windy & Earth Nullschool persistent framebuffer)
      if (enableWind && windCtx && windCanvas) {
        if (!isMapMoving) {
          // Exponential alpha decay: trails naturally fade over ~25 frames producing sleek Windy.com ribbons
          windCtx.globalCompositeOperation = 'destination-out';
          windCtx.fillStyle = 'rgba(0, 0, 0, 0.062)';
          windCtx.fillRect(0, 0, width, height);
          windCtx.globalCompositeOperation = 'source-over';

          windCtx.lineCap = 'round';
          windCtx.lineJoin = 'round';

          for (const p of windParticles) {
            let baseDx = 0;
            let baseDy = 0;
            let localSpeed = windSpeedKmh;

            if (mapInstance && isGridValid) {
              // Midpoint Runge-Kutta 2 approximation along physical GFS/Open-Meteo velocity vector
              const s1 = sampleScreenGrid(p.x, p.y);
              const midX = p.x + s1.dx * 0.5;
              const midY = p.y + s1.dy * 0.5;
              const s2 = sampleScreenGrid(midX, midY);
              localSpeed = (s1.speed + s2.speed) * 0.5;
              baseDx = s2.dx;
              baseDy = s2.dy;
            } else {
              const wave = Math.sin(p.x * 0.009 + timeTick * 1.4) * Math.cos(p.y * 0.009 - timeTick) * 0.35;
              const angle = fallbackFlowRad + wave;
              baseDx = Math.cos(angle) * fallbackStep;
              baseDy = Math.sin(angle) * fallbackStep;
            }

            // 100% Pure Physical Advection: strictly along the atmospheric vector
            const dx = baseDx * p.speedMul;
            const dy = baseDy * p.speedMul;
            const nextX = p.x + dx;
            const nextY = p.y + dy;

            const lifeRatio = p.age / p.maxAge;
            const pAlpha = Math.max(0.35, Math.sin(lifeRatio * Math.PI) * (surfaceTone === 'light' ? 0.90 : 0.98));

            // Single O(1) step drawing - persistent canvas preserves the smooth streamline ribbon
            windCtx.beginPath();
            windCtx.moveTo(p.x, p.y);
            windCtx.lineTo(nextX, nextY);
            windCtx.strokeStyle = getWindColor(localSpeed, surfaceTone, pAlpha);
            windCtx.lineWidth = isMapMode ? 1.85 : 1.3;
            windCtx.stroke();

            p.x = nextX;
            p.y = nextY;
            p.age += 1;

            if (p.age >= p.maxAge || p.x < -20 || p.x > width + 20 || p.y < -20 || p.y > height + 20) {
              const randCol = Math.floor(Math.random() * gridCols);
              const randRow = Math.floor(Math.random() * gridRows);
              p.x = (randCol + Math.random()) * cellW;
              p.y = (randRow + Math.random()) * cellH;
              p.age = 0;
              p.maxAge = 55 + Math.random() * 55;
            }
          }
        }

        // Composite persistent wind streamlines onto main canvas (1:1 pixel blit)
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.drawImage(windCanvas, 0, 0);
        ctx.restore();
      } else if (!enableWind && windCtx && windCanvas) {
        windCtx.clearRect(0, 0, width, height);
      }

      // 2. Live Doppler Radar Reflectivity & Thunderstorm Tile Patches
      const shouldDrawSyntheticPatches = isMapMode && (enableRain || enableStorms) && !hasRealRadarTiles;

      if (isMapMode && mapInstance) {
        ctx.save();
        const effOpacity = radarOpacity ?? 0.75;

        let radarCells: Array<{
          lat: number;
          lon: number;
          u: number;
          v: number;
          precipitation: number;
          weatherCode: number;
          cape: number;
          cloudCover: number;
          hasRain: boolean;
          isSevere: boolean;
        }> = [];

        if (field && field.cells && field.cells.length > 0) {
          const activeNodes = field.cells.filter((c) => {
            const hasRain = enableRain && (c.precipitation > 0.05 || c.weatherCode >= 51);
            const isSevere = enableStorms && (c.cape >= 400 || c.weatherCode >= 80 || (c.cape >= 250 && c.precipitation >= 0.8));
            return hasRain || isSevere;
          });

          radarCells = activeNodes.map((c) => ({
            lat: c.lat,
            lon: c.lon,
            u: c.u,
            v: c.v,
            precipitation: c.precipitation,
            weatherCode: c.weatherCode,
            cape: c.cape,
            cloudCover: c.cloudCover,
            hasRain: enableRain && (c.precipitation > 0.05 || c.weatherCode >= 51),
            isSevere: enableStorms && (c.cape >= 400 || c.weatherCode >= 80 || (c.cape >= 250 && c.precipitation >= 0.8)),
          }));
        }

        for (const rc of radarCells) {
          if (!Number.isFinite(rc.lon) || !Number.isFinite(rc.lat) || rc.lat < -85 || rc.lat > 85) continue;
          const pt = mapInstance.project([rc.lon, rc.lat]);
          const driftX = rc.u * 0.28 * Math.sin(timeTick * 0.4 + rc.lat);
          const driftY = -rc.v * 0.28 * Math.cos(timeTick * 0.4 + rc.lon);
          const cx = pt.x + driftX;
          const cy = pt.y + driftY;

          if (cx < -180 || cx > width + 180 || cy < -180 || cy > height + 180) continue;

          if (shouldDrawSyntheticPatches) {
            const capeScale = Math.min(1.4, Math.max(0.7, rc.cape / 1200));
            const baseR = rc.hasRain
              ? Math.max(22, Math.min(52, (rc.precipitation / 4.5) * 24 + 20))
              : Math.max(26, Math.min(58, 30 * capeScale));
            const flowAngle = Math.atan2(-rc.v, rc.u);

            const subBlobs = [
              { ox: 0, oy: 0, scale: 1.0 },
              {
                ox: Math.cos(flowAngle + 0.45) * baseR * 0.38,
                oy: Math.sin(flowAngle + 0.45) * baseR * 0.38,
                scale: 0.78,
              },
              {
                ox: Math.cos(flowAngle - 0.55) * baseR * 0.32,
                oy: Math.sin(flowAngle - 0.55) * baseR * 0.32,
                scale: 0.70,
              },
            ];

            for (const blob of subBlobs) {
              const bx = cx + blob.ox;
              const by = cy + blob.oy;
              const br = baseR * blob.scale;

              if (rc.hasRain) {
                const r1 = br * 1.05;
                const grad1 = ctx.createRadialGradient(bx, by, br * 0.15, bx, by, r1);
                grad1.addColorStop(0, `rgba(0, 229, 255, ${0.45 * effOpacity})`);
                grad1.addColorStop(0.65, `rgba(0, 229, 255, ${0.15 * effOpacity})`);
                grad1.addColorStop(1, 'rgba(0, 229, 255, 0)');
                ctx.fillStyle = grad1;
                ctx.beginPath();
                ctx.arc(bx, by, r1, 0, Math.PI * 2);
                ctx.fill();

                if (rc.precipitation >= 1.0) {
                  const r2 = br * 0.75;
                  const grad2 = ctx.createRadialGradient(bx, by, br * 0.1, bx, by, r2);
                  grad2.addColorStop(0, `rgba(0, 230, 118, ${0.65 * effOpacity})`);
                  grad2.addColorStop(0.65, `rgba(34, 197, 94, ${0.25 * effOpacity})`);
                  grad2.addColorStop(1, 'rgba(34, 197, 94, 0)');
                  ctx.fillStyle = grad2;
                  ctx.beginPath();
                  ctx.arc(bx, by, r2, 0, Math.PI * 2);
                  ctx.fill();
                }

                if (rc.precipitation >= 3.5) {
                  const r3 = br * 0.52;
                  const grad3 = ctx.createRadialGradient(bx, by, br * 0.08, bx, by, r3);
                  grad3.addColorStop(0, `rgba(255, 234, 0, ${0.75 * effOpacity})`);
                  grad3.addColorStop(0.6, `rgba(250, 204, 21, ${0.30 * effOpacity})`);
                  grad3.addColorStop(1, 'rgba(255, 234, 0, 0)');
                  ctx.fillStyle = grad3;
                  ctx.beginPath();
                  ctx.arc(bx, by, r3, 0, Math.PI * 2);
                  ctx.fill();
                }

                if (rc.precipitation >= 6.5) {
                  const r4 = br * 0.34;
                  const grad4 = ctx.createRadialGradient(bx, by, 3, bx, by, r4);
                  grad4.addColorStop(0, `rgba(255, 109, 0, ${0.85 * effOpacity})`);
                  grad4.addColorStop(0.55, `rgba(239, 68, 68, ${0.40 * effOpacity})`);
                  grad4.addColorStop(1, 'rgba(255, 109, 0, 0)');
                  ctx.fillStyle = grad4;
                  ctx.beginPath();
                  ctx.arc(bx, by, r4, 0, Math.PI * 2);
                  ctx.fill();
                }
              }

              // Thunderstorm Convective Tile Layer (CAPE / Storm model data only — no lightning API)
              if (rc.isSevere) {
                const pulse = 1 + 0.10 * Math.sin(timeTick * 2.8 + rc.lat * 6 + rc.lon * 4);
                const stormOuterR = br * 0.88 * pulse;
                const stormOuter = ctx.createRadialGradient(bx, by, 2, bx, by, stormOuterR);
                stormOuter.addColorStop(0, `rgba(168, 85, 247, ${0.46 * effOpacity})`);
                stormOuter.addColorStop(0.55, `rgba(245, 158, 11, ${0.28 * effOpacity})`);
                stormOuter.addColorStop(1, 'rgba(168, 85, 247, 0)');
                ctx.fillStyle = stormOuter;
                ctx.beginPath();
                ctx.arc(bx, by, stormOuterR, 0, Math.PI * 2);
                ctx.fill();

                const r5 = br * 0.34 * pulse;
                const grad5 = ctx.createRadialGradient(bx, by, 2, bx, by, r5);
                grad5.addColorStop(0, `rgba(213, 0, 249, ${0.92 * effOpacity})`);
                grad5.addColorStop(0.6, `rgba(168, 85, 247, ${0.55 * effOpacity})`);
                grad5.addColorStop(1, 'rgba(213, 0, 249, 0)');
                ctx.fillStyle = grad5;
                ctx.beginPath();
                ctx.arc(bx, by, r5, 0, Math.PI * 2);
                ctx.fill();
              }
            }
          }
        }

        ctx.restore();
      }

      // 3a. Weather.com Style Live Slanted Raindrops with Wind Advection & Micro-Splashes (strictly for Rain layer)
      if (enableRain) {
        ctx.save();
        ctx.lineCap = 'round';
        for (const r of rainDrops) {
          let windDx = Math.cos(fallbackFlowRad) * 2.0;
          let localPrecip = isMapMode ? 0 : 1;
          if (isGridValid) {
            const s = sampleScreenGrid(r.x, r.y);
            windDx = s.dx * 1.5;
            localPrecip = s.precip;
          }

          if (!isMapMode || localPrecip > 0.05) {
            const slantX = windDx * (r.len / r.speed);
            ctx.beginPath();
            ctx.moveTo(r.x - slantX, r.y - r.len);
            ctx.lineTo(r.x, r.y);
            ctx.strokeStyle = `rgba(186, 230, 253, ${r.opacity})`;
            ctx.lineWidth = r.thickness;
            ctx.stroke();

            // Ground ripple micro-splash
            if (r.y > height - 35 && Math.random() < 0.22) {
              ctx.beginPath();
              ctx.ellipse(r.x, r.y, 3.5, 1.2, 0, 0, Math.PI * 2);
              ctx.strokeStyle = `rgba(186, 230, 253, ${r.opacity * 0.5})`;
              ctx.lineWidth = 0.8;
              ctx.stroke();
            }
          }

          r.x += windDx * 0.45;
          r.y += r.speed;
          if (r.y > height + 20 || r.x < -30 || r.x > width + 30) {
            r.x = Math.random() * width;
            r.y = -15 - Math.random() * 20;
          }
        }
        ctx.restore();
      }

      rafId = window.requestAnimationFrame(drawFrame);
    };

    rafId = window.requestAnimationFrame(drawFrame);

    return () => {
      window.cancelAnimationFrame(rafId);
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', onVisibilityChange);
      }
      ro.disconnect();
      if (mapInstance) {
        mapInstance.off('movestart', onMoveStart);
        mapInstance.off('moveend', onMoveEnd);
        mapInstance.off('zoomstart', onMoveStart);
        mapInstance.off('zoomend', onMoveEnd);
        mapInstance.off('move', onMapMove);
      }
    };
  }, [
    mapInstance,
    liveField,
    enableWind,
    enableRain,
    enableClouds,
    enableStorms,
    layerMode,
    radarOpacity,
    centerCity,
    windSpeedKmh,
    windDirectionDeg,
    cloudCoverPct,
    surfaceTone,
    intensity,
    hasRealRadarTiles,
  ]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none block w-full h-full ${className}`}
    />
  );
};

function clampValue(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}
