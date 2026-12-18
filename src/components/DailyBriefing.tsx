import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Car,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  CloudRain,
  Compass,
  Map as MapIcon,
  Share2,
  ShieldCheck,
  Sun,
  Umbrella,
  Wind,
} from 'lucide-react';
import {
  AQIItem,
  City,
  CurrentWeather,
  DailyForecast,
  HourlyForecast,
  WindUnit,
  formatWindSpeed,
} from '../types/weather';
import { formatTemperature, getCompassDirection } from '../utils/weatherFormat';

interface DailyBriefingProps {
  city?: City;
  cityName?: string;
  current?: CurrentWeather | null;
  hourly?: HourlyForecast[];
  daily?: DailyForecast[];
  aqiData?: AQIItem | null;
  tempUnit?: 'C' | 'F';
  windUnit?: WindUnit;
  isLoading?: boolean;
  onOpenRadar?: () => void;
  onOpenAqi?: () => void;
}

interface CycloneTrackItem {
  id: string;
  name: string;
  basin: string;
  currentLat: number;
  currentLon: number;
  category: string;
}

interface NearbyCyclone extends CycloneTrackItem {
  distKm: number;
}

type OutlookLevel = 'calm' | 'rain' | 'storm';
type CycloneFeedStatus = 'loading' | 'live' | 'unavailable';

function calculateDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function formatSimpleHour(item: HourlyForecast): string {
  if (item.hourLabel === 'Now') return 'now';
  const match = item.hourLabel.match(/^(\d{1,2}):(\d{2})$/);
  if (match) {
    const h24 = parseInt(match[1], 10);
    const min = match[2];
    const suffix = h24 >= 12 ? 'PM' : 'AM';
    const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
    return min === '00' ? `${h12} ${suffix}` : `${h12}:${min} ${suffix}`;
  }
  return item.hourLabel;
}

function describeWindStrength(speedKmh: number): string {
  if (speedKmh >= 50) return 'strong';
  if (speedKmh >= 30) return 'breezy';
  if (speedKmh >= 15) return 'moderate';
  return 'light';
}

export const DailyBriefing: React.FC<DailyBriefingProps> = ({
  city,
  cityName,
  current = null,
  hourly = [],
  daily = [],
  aqiData = null,
  tempUnit = 'C',
  windUnit = 'km/h',
  isLoading = false,
  onOpenRadar,
  onOpenAqi,
}) => {
  const [showTechnicalDetails, setShowTechnicalDetails] = useState<boolean>(false);
  const [shareLabel, setShareLabel] = useState<'Share' | 'Link copied' | 'Shared'>('Share');
  const [cyclones, setCyclones] = useState<CycloneTrackItem[]>([]);
  const [cycloneStatus, setCycloneStatus] = useState<CycloneFeedStatus>('loading');

  const resolvedCityName = city?.name || cityName || 'India';
  const resolvedLat = city?.lat ?? 13.0827;
  const resolvedLon = city?.lon ?? 80.2707;

  // Fetch live ocean cyclone feed once so city switches stay instant
  useEffect(() => {
    let cancelled = false;
    const loadCyclones = async () => {
      try {
        const res = await fetch('/api/cyclones', { headers: { Accept: 'application/json' } });
        if (!res.ok) throw new Error(`Cyclone feed returned ${res.status}`);
        const data = await res.json();
        if (!cancelled) {
          setCyclones(Array.isArray(data?.cyclones) ? data.cyclones : []);
          setCycloneStatus('live');
        }
      } catch {
        if (!cancelled) {
          setCyclones([]);
          setCycloneStatus('unavailable');
        }
      }
    };
    loadCyclones();
    return () => {
      cancelled = true;
    };
  }, []);

  const todayStr = useMemo(
    () =>
      new Date().toLocaleDateString('en-IN', {
        timeZone: 'Asia/Kolkata',
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }),
    []
  );

  const publishIso = useMemo(() => new Date().toISOString(), [resolvedCityName]);

  const analysis = useMemo(() => {
    const todayForecast = daily[0];
    const nextHours = hourly.slice(0, 18);

    // 1. Check active storms in Indian basins or within 1,500 km of the selected city
    const nearbyCyclones: NearbyCyclone[] = cyclones
      .filter(
        (c) =>
          Number.isFinite(c.currentLat) &&
          Number.isFinite(c.currentLon)
      )
      .map((c) => ({
        ...c,
        distKm: Math.round(calculateDistanceKm(resolvedLat, resolvedLon, c.currentLat, c.currentLon)),
      }))
      .filter(
        (c) =>
          c.basin === 'Bay of Bengal' ||
          c.basin === 'Arabian Sea' ||
          c.distKm <= 1500
      )
      .sort((a, b) => a.distKm - b.distKm);

    const closestCyclone = nearbyCyclones[0] ?? null;

    // 2. Compute rain window & peak risk from live hourly & daily forecasts
    const wetHours = nextHours.filter(
      (h) => h.rainChance >= 45 || h.precipitation >= 0.3 || h.weatherCode >= 51
    );

    let peakHourly: HourlyForecast | null = nextHours[0] ?? null;
    for (const h of nextHours) {
      if (!peakHourly || h.rainChance > peakHourly.rainChance) {
        peakHourly = h;
      }
    }

    const maxHourlyRainChance = peakHourly ? peakHourly.rainChance : 0;
    const maxRainChance = Math.max(
      current?.rainChance ?? 0,
      todayForecast?.rainChance ?? 0,
      maxHourlyRainChance
    );

    const hasThunder =
      (current?.weatherCode ?? 0) >= 95 ||
      (todayForecast?.weatherCode ?? 0) >= 95 ||
      nextHours.some((h) => h.weatherCode >= 95);

    const maxWindKmh = Math.max(
      current?.windSpeed ?? 0,
      todayForecast?.windSpeed ?? 0,
      ...nextHours.map((h) => h.windSpeed)
    );

    const rainWindowLabel = (() => {
      if (wetHours.length === 0) return null;
      const start = formatSimpleHour(wetHours[0]);
      const end = formatSimpleHour(wetHours[wetHours.length - 1]);
      if (wetHours.length === 1 || start === end) {
        return start === 'now' ? 'right now' : `around ${start}`;
      }
      return start === 'now' ? `from now until ${end}` : `between ${start} and ${end}`;
    })();

    const peakWetChance =
      wetHours.length > 0
        ? Math.max(...wetHours.map((h) => h.rainChance))
        : maxRainChance;

    // 3. Plain-English status level (non-statutory informational labels)
    let level: OutlookLevel = 'calm';
    if (
      closestCyclone ||
      hasThunder ||
      (todayForecast?.precipitation ?? 0) >= 35 ||
      maxWindKmh >= 50
    ) {
      level = 'storm';
    } else if (
      maxRainChance >= 50 ||
      (current?.precipitation ?? 0) >= 0.3 ||
      (todayForecast?.precipitation ?? 0) >= 2 ||
      (current?.weatherCode ?? 0) >= 51 ||
      maxWindKmh >= 32
    ) {
      level = 'rain';
    }

    const currentWindKmh = current?.windSpeed ?? todayForecast?.windSpeed ?? 12;
    const windStr = formatWindSpeed(currentWindKmh, windUnit);
    const maxWindStr = formatWindSpeed(maxWindKmh, windUnit);
    const highTemp = todayForecast?.maxTemp ?? current?.temperature;
    const feelsLike = current?.feelsLike ?? current?.temperature;
    const highTempStr = formatTemperature(highTemp, tempUnit);
    const feelsTempStr = formatTemperature(feelsLike, tempUnit);
    const uv = current?.uvIndex ?? todayForecast?.uvIndex ?? 5;
    const visibilityKm = current?.visibility ?? 8;

    // 4. Plain-English headline summary
    let headline = isLoading
      ? `Loading today's live weather summary for ${resolvedCityName}...`
      : `Checking latest conditions for ${resolvedCityName}...`;

    if (current || todayForecast) {
      if (closestCyclone) {
        headline = `${closestCyclone.category} ${closestCyclone.name} is active in the ${closestCyclone.basin} (~${closestCyclone.distKm} km from ${resolvedCityName}). ${
          rainWindowLabel
            ? `Local rain is possible ${rainWindowLabel}.`
            : `Local rain chance is ${maxRainChance}%.`
        } Follow official IMD bulletins for coastal or travel updates.`;
      } else if (level === 'storm') {
        headline = `${
          hasThunder ? 'Thunderstorms and gusty winds' : 'Heavy rain or strong winds'
        } are forecast around ${resolvedCityName}${
          rainWindowLabel ? ` ${rainWindowLabel}` : ' today'
        }. Plan to stay indoors during peak weather and check the live rain map before traveling.`;
      } else if (level === 'rain') {
        headline = `${
          rainWindowLabel
            ? `Rain is most likely in ${resolvedCityName} ${rainWindowLabel}`
            : `Passing showers are possible in ${resolvedCityName} today`
        } (up to ${peakWetChance}% chance). Carry an umbrella; no cyclones are threatening nearby seas.`;
      } else {
        const condLower = (current?.condition || todayForecast?.condition || 'partly cloudy').toLowerCase();
        headline = `No storms threatening ${resolvedCityName} today. Expect ${condLower} skies with a high near ${highTempStr} (feels like ${feelsTempStr}) and low rain risk (${maxRainChance}%).`;
      }
    }

    // 5. Card 1: Storm & Cyclone Check
    let stormCardText = `Checking live ocean storm feeds and local winds (${windStr})...`;
    if (closestCyclone) {
      stormCardText = `${closestCyclone.category} ${closestCyclone.name} tracked in the ${closestCyclone.basin} (~${closestCyclone.distKm} km away). Local winds near ${maxWindStr}.`;
    } else if (cycloneStatus === 'live') {
      if (hasThunder || maxWindKmh >= 40) {
        stormCardText = `No cyclones in the Bay of Bengal or Arabian Sea, but local ${
          hasThunder ? 'thunderstorm gusts' : 'strong breezes'
        } up to ${maxWindStr} are expected.`;
      } else {
        stormCardText = `No active cyclones in the Bay of Bengal or Arabian Sea. Local winds are ${describeWindStrength(
          currentWindKmh
        )} at ${windStr}.`;
      }
    } else if (cycloneStatus === 'unavailable') {
      stormCardText = `Local winds are ${describeWindStrength(
        currentWindKmh
      )} at ${windStr}. Live basin cyclone feed is temporarily unavailable — check Live Weather Map or IMD for ocean updates.`;
    }

    // 6. Card 2: Rain & Travel Timing
    let rainCardText = `Low chance of rain (${maxRainChance}%) today.`;
    if (wetHours.length > 0 && rainWindowLabel) {
      rainCardText =
        wetHours[0].hourLabel === 'Now'
          ? `Rain is likely ${rainWindowLabel} (up to ${peakWetChance}% chance). Expect wet roads and allow extra travel time.`
          : `Rain most likely ${rainWindowLabel} (up to ${peakWetChance}% chance). Earlier hours look drier for commuting.`;
    } else if (maxRainChance >= 35 && peakHourly) {
      rainCardText = `Isolated light showers possible around ${formatSimpleHour(
        peakHourly
      )} (${maxRainChance}% chance). Travel conditions look mostly normal.`;
    } else {
      rainCardText = `Low chance of rain (${maxRainChance}%) over the next 18 hours. Good conditions for daily travel and errands.`;
    }

    // 7. Card 3: Heat, Comfort & Air
    const comfortNote = (() => {
      if (feelsLike === undefined) return 'Checking current temperature comfort and air quality.';
      if (feelsLike >= 38) {
        return `Very warm (feels like ${feelsTempStr}, high ${highTempStr}) — drink water and limit direct noon sun.`;
      }
      if (feelsLike >= 32) {
        return `Warm day (feels like ${feelsTempStr}, high ${highTempStr}).${
          uv >= 7 ? ` Strong sun (UV ${uv}) — wear a cap or sunglasses.` : ''
        }`;
      }
      if (feelsLike <= 15) {
        return `Cool conditions (feels like ${feelsTempStr}, high ${highTempStr}) — keep a light layer handy.`;
      }
      return `Comfortable warmth (feels like ${feelsTempStr}, high ${highTempStr}).`;
    })();

    const aqiNote = aqiData
      ? aqiData.aqi > 200
        ? ` Air is ${aqiData.category} (AQI ${aqiData.aqi}) — limit prolonged outdoor exertion.`
        : aqiData.aqi > 100
          ? ` Air is ${aqiData.category} (AQI ${aqiData.aqi}) — sensitive groups may prefer lighter outdoor pace.`
          : ` Air quality is ${aqiData.category} (AQI ${aqiData.aqi}).`
      : '';

    // 8. 4 Everyday Quick-Check Badges
    const umbrellaAdvice =
      maxRainChance >= 50 || (current?.precipitation ?? 0) >= 0.3 || hasThunder
        ? 'Needed'
        : maxRainChance >= 30
          ? 'Just in case'
          : 'Not needed';

    const outdoorAdvice =
      level === 'storm'
        ? 'Prefer indoors'
        : level === 'rain'
          ? 'Plan around rain'
          : (feelsLike ?? 28) >= 36 || uv >= 8 || (aqiData?.aqi ?? 80) > 150
            ? 'Best morning / eve'
            : 'Good all day';

    const travelAdvice =
      level === 'storm' || visibilityKm <= 2
        ? 'Use caution'
        : level === 'rain' || visibilityKm <= 4
          ? 'Watch wet roads'
          : 'Smooth';

    return {
      level,
      closestCyclone,
      headline,
      stormCardText,
      rainCardText,
      comfortCardText: `${comfortNote}${aqiNote}`,
      umbrellaAdvice,
      outdoorAdvice,
      travelAdvice,
      windStr,
    };
  }, [
    resolvedCityName,
    resolvedLat,
    resolvedLon,
    cyclones,
    cycloneStatus,
    current,
    hourly,
    daily,
    aqiData,
    tempUnit,
    windUnit,
    isLoading,
  ]);

  // Synchronize JSON-LD Article metadata with real plain-English summary
  useEffect(() => {
    const articleScriptId = 'briefing-article-schema';
    let script = document.getElementById(articleScriptId) as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement('script');
      script.id = articleScriptId;
      script.type = 'application/ld+json';
      document.head.appendChild(script);
    }

    const articleSchema = {
      '@context': 'https://schema.org',
      '@type': 'Article',
      mainEntityOfPage: {
        '@type': 'WebPage',
        '@id': 'https://weatherspectrum.in/#daily-meteorological-briefing',
      },
      headline: `Today's Weather & Storm Check for ${resolvedCityName} — ${todayStr}`,
      description: analysis.headline,
      datePublished: publishIso,
      dateModified: publishIso,
      author: {
        '@type': 'Person',
        name: 'Seetaramjee Kethavarapu',
        jobTitle: 'Retd. Indian Air Force (IAF) Meteorologist',
        url: 'https://weatherspectrum.in/about/',
      },
      publisher: {
        '@type': 'Organization',
        name: 'Weather Spectrum',
      },
    };

    script.textContent = JSON.stringify(articleSchema);
  }, [publishIso, todayStr, resolvedCityName, analysis.headline]);

  const handleShare = async () => {
    const title = `${resolvedCityName} Weather & Storm Check | Weather Spectrum`;
    const shareText = `${resolvedCityName} Today: ${analysis.headline}`;
    const shareUrl = `https://weatherspectrum.in/?utm_source=briefing_share&utm_medium=share#daily-meteorological-briefing`;

    if (navigator.share) {
      try {
        await navigator.share({ title, text: shareText, url: shareUrl });
        setShareLabel('Shared');
        setTimeout(() => setShareLabel('Share'), 2000);
      } catch {
        // User dismissed share sheet
      }
      return;
    }

    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(`${shareText} ${shareUrl}`);
        setShareLabel('Link copied');
        setTimeout(() => setShareLabel('Share'), 2200);
        return;
      } catch {
        // Fallback to WhatsApp share below
      }
    }

    const waUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(`${shareText} ${shareUrl}`)}`;
    window.open(waUrl, '_blank', 'noopener,noreferrer');
    setShareLabel('Shared');
    setTimeout(() => setShareLabel('Share'), 2000);
  };

  const statusBadge =
    analysis.level === 'storm'
      ? {
          label: 'Storm / Heavy Weather',
          classes: 'bg-rose-50 text-rose-800 border-rose-200',
          borderAccent: 'border-l-rose-600',
          icon: <AlertTriangle className="w-3.5 h-3.5 text-rose-700 shrink-0" aria-hidden="true" />,
        }
      : analysis.level === 'rain'
        ? {
            label: 'Rain Possible Today',
            classes: 'bg-amber-50 text-amber-900 border-amber-200',
            borderAccent: 'border-l-amber-600',
            icon: <CloudRain className="w-3.5 h-3.5 text-amber-700 shrink-0" aria-hidden="true" />,
          }
        : {
            label: 'All Clear · Calm Weather',
            classes: 'bg-emerald-50 text-emerald-800 border-emerald-200',
            borderAccent: 'border-l-[#1B4DE4]',
            icon: <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" aria-hidden="true" />,
          };

  const compassDir = getCompassDirection(current?.windDirection ?? undefined);

  return (
    <article
      id="daily-meteorological-briefing"
      aria-label={`Today's Weather & Storm Check for ${resolvedCityName}`}
      className={`rounded-2xl border border-gray-200 border-l-4 ${statusBadge.borderAccent} bg-white overflow-hidden shadow-sm`}
    >
      {/* Header */}
      <div className="px-4 sm:px-5 py-3.5 sm:py-4 bg-[#F4F5F7] border-b border-gray-200 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-full bg-[#EEF2FF] text-[#1B4DE4] flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#4B5563]">
              <span className="font-bold uppercase tracking-wider text-[#1B4DE4]">
                Daily Weather Guide
              </span>
              <span aria-hidden="true">·</span>
              <span className="flex items-center gap-1">
                <Clock className="w-3 h-3" aria-hidden="true" />
                <span>{current?.updatedAt ? `Updated ${current.updatedAt}` : todayStr}</span>
              </span>
            </div>
            <h2 className="text-[16px] sm:text-[17px] font-bold text-[#1f1f1f] mt-0.5">
              Today&apos;s Weather &amp; Storm Check · {resolvedCityName}
            </h2>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-bold ${statusBadge.classes}`}
          >
            {statusBadge.icon}
            <span>{statusBadge.label}</span>
          </span>

          <button
            type="button"
            onClick={handleShare}
            className="min-h-[44px] px-3.5 py-2 rounded-full bg-white hover:bg-gray-100 border border-gray-200 text-xs font-semibold text-[#1f1f1f] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            aria-label={`Share today's weather summary for ${resolvedCityName}`}
          >
            <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{shareLabel}</span>
          </button>
        </div>
      </div>

      {/* Always-Visible Plain-English Body */}
      <div className="p-4 sm:p-5 space-y-4 text-[13.5px] text-[#1f1f1f] leading-relaxed">
        {/* Instant 1-Sentence Plain Summary */}
        <p className="text-[14.5px] sm:text-[15px] font-medium text-[#1f1f1f] bg-[#F8F9FA] border border-gray-200/80 rounded-xl px-4 py-3">
          {analysis.headline}
        </p>

        {/* 3 Everyday Question Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="p-3.5 rounded-xl bg-[#F4F5F7] flex items-start gap-2.5">
            <Wind className="w-4 h-4 text-[#1B4DE4] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <div className="text-xs font-bold text-[#1f1f1f]">Storm &amp; Cyclone Check</div>
              <p className="text-[12px] text-[#4B5563] mt-1 leading-relaxed">
                {analysis.stormCardText}
              </p>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-[#F4F5F7] flex items-start gap-2.5">
            <CloudRain className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <div className="text-xs font-bold text-[#1f1f1f]">Rain &amp; Travel Timing</div>
              <p className="text-[12px] text-[#4B5563] mt-1 leading-relaxed">
                {analysis.rainCardText}
              </p>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-[#F4F5F7] flex items-start gap-2.5">
            <Sun className="w-4 h-4 text-[#C2410C] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <div className="text-xs font-bold text-[#1f1f1f]">Heat, Comfort &amp; Air</div>
              <p className="text-[12px] text-[#4B5563] mt-1 leading-relaxed">
                {analysis.comfortCardText}
              </p>
            </div>
          </div>
        </div>

        {/* 4 Everyday Quick-Check Chips */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div className="px-3 py-2.5 rounded-xl border border-gray-200 bg-white flex items-center gap-2">
            <Umbrella className="w-4 h-4 text-[#1B4DE4] shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <div className="text-[11px] text-[#4B5563]">Umbrella</div>
              <div className="text-xs font-bold text-[#1f1f1f]">{analysis.umbrellaAdvice}</div>
            </div>
          </div>

          <div className="px-3 py-2.5 rounded-xl border border-gray-200 bg-white flex items-center gap-2">
            <Sun className="w-4 h-4 text-[#C2410C] shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <div className="text-[11px] text-[#4B5563]">Outdoor Plans</div>
              <div className="text-xs font-bold text-[#1f1f1f]">{analysis.outdoorAdvice}</div>
            </div>
          </div>

          <div className="px-3 py-2.5 rounded-xl border border-gray-200 bg-white flex items-center gap-2">
            <Car className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <div className="text-[11px] text-[#4B5563]">Road Travel</div>
              <div className="text-xs font-bold text-[#1f1f1f]">{analysis.travelAdvice}</div>
            </div>
          </div>

          {onOpenAqi ? (
            <button
              type="button"
              onClick={onOpenAqi}
              className="min-h-[44px] px-3 py-2 rounded-xl border border-gray-200 bg-white hover:bg-[#F4F5F7] flex items-center gap-2 text-left cursor-pointer transition-colors"
            >
              <Wind className="w-4 h-4 text-[#4B5563] shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <div className="text-[11px] text-[#4B5563]">Air Quality</div>
                <div className="text-xs font-bold text-[#1B4DE4]">
                  {aqiData ? `${aqiData.category} (${aqiData.aqi})` : 'Check AQI'}
                </div>
              </div>
            </button>
          ) : (
            <div className="px-3 py-2.5 rounded-xl border border-gray-200 bg-white flex items-center gap-2">
              <Wind className="w-4 h-4 text-[#4B5563] shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <div className="text-[11px] text-[#4B5563]">Air Quality</div>
                <div className="text-xs font-bold text-[#1f1f1f]">
                  {aqiData ? `${aqiData.category} (${aqiData.aqi})` : 'Checking'}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Helpful Action Row + Optional Technical Details Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          {onOpenRadar ? (
            <button
              type="button"
              onClick={onOpenRadar}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#EEF2FF] hover:bg-blue-100 text-[#1B4DE4] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <MapIcon className="w-4 h-4" aria-hidden="true" />
              <span>View Live Rain Map</span>
            </button>
          ) : (
            <span />
          )}

          <button
            type="button"
            onClick={() => setShowTechnicalDetails((v) => !v)}
            aria-expanded={showTechnicalDetails}
            aria-controls="briefing-technical-details"
            className="min-h-[44px] px-3.5 py-2 rounded-xl border border-gray-200 bg-white hover:bg-[#F4F5F7] text-xs font-semibold text-[#4B5563] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Compass className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{showTechnicalDetails ? 'Hide technical details' : 'Show technical details'}</span>
            {showTechnicalDetails ? (
              <ChevronUp className="w-4 h-4" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-4 h-4" aria-hidden="true" />
            )}
          </button>
        </div>

        {showTechnicalDetails && (
          <div
            id="briefing-technical-details"
            className="p-3.5 rounded-xl bg-[#F4F5F7] border border-gray-200/80 space-y-2 text-xs text-[#4B5563]"
          >
            <div className="font-bold text-[#1f1f1f]">Weather Measurements &amp; Data Notes</div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <div>
                <span className="block text-[11px]">Pressure</span>
                <strong className="text-[#1f1f1f] tabular-nums">
                  {current?.pressure !== null && current?.pressure !== undefined ? `${current.pressure} hPa` : '--'}
                </strong>
              </div>
              <div>
                <span className="block text-[11px]">Humidity</span>
                <strong className="text-[#1f1f1f] tabular-nums">
                  {current?.humidity !== undefined ? `${current.humidity}%` : '--'}
                </strong>
              </div>
              <div>
                <span className="block text-[11px]">Dew Point</span>
                <strong className="text-[#1f1f1f] tabular-nums">
                  {formatTemperature(current?.dewPoint, tempUnit)}
                </strong>
              </div>
              <div>
                <span className="block text-[11px]">Wind Direction</span>
                <strong className="text-[#1f1f1f] tabular-nums">
                  {analysis.windStr} {compassDir !== '--' ? compassDir : ''}
                </strong>
              </div>
            </div>
            <p className="leading-relaxed">
              Summary derived from NOAA GFS 0.25° model tiles, MET Norway Locationforecast 2.0 (CC BY 4.0), NASA GEOS-CF v2 air quality (Indian NAQI scale), and satellite storm tracking (NOAA NHC &amp; NASA EONET) for {resolvedCityName} ({resolvedLat.toFixed(2)}°N, {resolvedLon.toFixed(2)}°E).
            </p>
          </div>
        )}

        {/* Attribution + Official Warning Disclaimer */}
        <div className="pt-3 border-t border-gray-100 space-y-1.5 text-xs text-[#4B5563]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
              <span>
                Independent forecast portal curated by{' '}
                <strong className="text-[#1f1f1f]">Seetaramjee Kethavarapu</strong> (Retd. IAF Meteorologist)
              </span>
            </div>
            <span>Chennai, Tamil Nadu</span>
          </div>
          <p className="text-[11px] text-[#4B5563] leading-relaxed">
            Informational summary based on NOAA GFS, MET Norway (CC BY 4.0) &amp; satellite storm feeds — not an official government alert. For statutory storm warnings &amp; safety instructions, always follow{' '}
            <a
              href="https://mausam.imd.gov.in/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#1B4DE4] font-semibold hover:underline"
            >
              IMD (mausam.imd.gov.in)
            </a>{' '}
            and{' '}
            <a
              href="https://sachet.ndma.gov.in/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#1B4DE4] font-semibold hover:underline"
            >
              NDMA SACHET
            </a>
            .
          </p>
        </div>
      </div>
    </article>
  );
};
