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
  if (deg === undefined || Number.isNaN(deg)) return 'NNE';
  const dirs = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
  const idx = Math.round(((deg % 360) / 22.5)) % 16;
  return dirs[idx];
}

export function getHeroGradient(code: number | undefined, isDay = true): string {
  if (!isDay) {
    return 'from-[#18223d] via-[#263252] to-[#11182b]';
  }
  if (code === undefined) {
    return 'from-[#5f5670] via-[#4f475f] to-[#3f374f]';
  }
  if (code === 0 || code === 1) {
    return 'from-[#1662c4] via-[#1f75df] to-[#114ea1]';
  }
  if (code === 2) {
    return 'from-[#3369a8] via-[#4a7cb5] to-[#2b5285]';
  }
  if (code === 3) {
    return 'from-[#566376] via-[#4b5769] to-[#3b4554]';
  }
  if (code === 45 || code === 48) {
    return 'from-[#6b6279] via-[#595166] to-[#443d52]';
  }
  if (code >= 51 && code <= 82) {
    return 'from-[#37485e] via-[#2b3b4e] to-[#1f2b3b]';
  }
  if (code >= 95) {
    return 'from-[#282b47] via-[#1d2038] to-[#131526]';
  }
  return 'from-[#566376] via-[#444e5e] to-[#353d4b]';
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

