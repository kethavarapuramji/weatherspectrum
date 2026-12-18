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
  Moon,
  CloudMoon,
} from 'lucide-react';

export function formatTemperature(val: number | undefined, unit: 'C' | 'F', fallbackVal?: number): string {
  const target = val !== undefined && !Number.isNaN(val) ? val : fallbackVal;
  if (target === undefined || Number.isNaN(target)) return '--°';
  if (unit === 'F') {
    return `${Math.round((target * 9) / 5 + 32)}°`;
  }
  return `${Math.round(target)}°`;
}

export function getCompassDirection(deg: number | undefined): string {
  if (deg === undefined || Number.isNaN(deg)) return '--';
  const dirs = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
  const idx = Math.round(((deg % 360) / 22.5)) % 16;
  return dirs[idx];
}

export function getHeroGradient(code: number | undefined, isDay = true): string {
  if (!isDay) {
    return 'from-[#04122b] via-[#062a42] to-[#064e3b]';
  }
  if (code === undefined) {
    return 'from-[#064e3b] via-[#0369a1] to-[#0c4a6e]';
  }
  if (code === 0 || code === 1) {
    return 'from-[#059669] via-[#0284c7] to-[#0369a1]';
  }
  if (code === 2) {
    return 'from-[#047857] via-[#0284c7] to-[#075985]';
  }
  if (code === 3) {
    return 'from-[#065f46] via-[#0f4c75] to-[#0c4a6e]';
  }
  if (code === 45 || code === 48) {
    return 'from-[#115e59] via-[#0e7490] to-[#0c4a6e]';
  }
  if (code >= 51 && code <= 82) {
    return 'from-[#042f2e] via-[#0369a1] to-[#082f49]';
  }
  if (code >= 95) {
    return 'from-[#022c22] via-[#0c4a6e] to-[#020712]';
  }
  return 'from-[#065f46] via-[#0284c7] to-[#082f49]';
}

export function renderWeatherIcon(
  code: number | undefined,
  className = 'w-6 h-6',
  isDay = true,
  onDarkHero = false
): React.ReactElement {
  const c = code ?? 2;
  if (!isDay && (c === 0 || c === 1)) {
    return <Moon className={`${className} ${onDarkHero ? 'text-amber-200' : 'text-indigo-500'}`} />;
  }
  if (!isDay && c === 2) {
    return <CloudMoon className={`${className} ${onDarkHero ? 'text-slate-200' : 'text-slate-500'}`} />;
  }
  if (c === 0) return <Sun className={`${className} text-amber-400`} />;
  if (c === 1) return <SunDim className={`${className} text-amber-400`} />;
  if (c === 2) return <CloudSun className={`${className} ${onDarkHero ? 'text-amber-200' : 'text-amber-500'}`} />;
  if (c === 3) return <Cloud className={`${className} ${onDarkHero ? 'text-white' : 'text-slate-400'}`} />;
  if (c === 45 || c === 48) return <CloudFog className={`${className} ${onDarkHero ? 'text-white' : 'text-slate-400'}`} />;
  if (c >= 51 && c <= 55) return <CloudDrizzle className={`${className} ${onDarkHero ? 'text-sky-200' : 'text-sky-500'}`} />;
  if (c >= 61 && c <= 65) return <CloudRain className={`${className} ${onDarkHero ? 'text-sky-200' : 'text-sky-500'}`} />;
  if (c >= 71 && c <= 77) return <CloudSnow className={`${className} ${onDarkHero ? 'text-sky-100' : 'text-sky-400'}`} />;
  if (c >= 80 && c <= 82) return <CloudRain className={`${className} ${onDarkHero ? 'text-sky-200' : 'text-blue-500'}`} />;
  if (c >= 95) return <CloudLightning className={`${className} text-amber-400`} />;
  return <CloudSun className={`${className} ${onDarkHero ? 'text-amber-200' : 'text-amber-500'}`} />;
}

