import React from 'react';
import { AQIItem, City } from '../types/weather';
import { getAQICategory } from '../services/aqiApi';

interface AqiViewProps {
  currentCity: City;
  aqiData: AQIItem | null;
  onViewForecast: () => void;
}

const RingGauge: React.FC<{
  value: number | null;
  max: number;
  color: string;
  size?: number;
  strokeWidth?: number;
  fontSize?: string;
}> = ({ value, max, color, size = 84, strokeWidth = 5, fontSize = 'text-2xl' }) => {
  const r = (size - strokeWidth * 2) / 2;
  const circ = 2 * Math.PI * r;
  const pct = value === null ? 0 : Math.min(1, Math.max(0.06, value / max));
  const offset = circ * (1 - pct);

  return (
    <div className="relative flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" viewBox={`0 0 ${size} ${size}`}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="#E5E7EB"
          strokeWidth={strokeWidth}
        />
        {value !== null && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={color}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circ}
            strokeDashoffset={offset}
          />
        )}
      </svg>
      <span className={`absolute font-bold text-[#1f1f1f] tabular-nums ${fontSize}`}>{value ?? '--'}</span>
    </div>
  );
};

const SUBINDEX_TABLE: Record<string, [number, number, number, number][]> = {
  pm25: [[0, 30, 0, 50], [30, 60, 51, 100], [60, 90, 101, 200], [90, 120, 201, 300], [120, 250, 301, 400], [250, 500, 401, 500]],
  pm10: [[0, 50, 0, 50], [50, 100, 51, 100], [100, 250, 101, 200], [250, 350, 201, 300], [350, 430, 301, 400], [430, 600, 401, 500]],
  coMg: [[0, 1, 0, 50], [1, 2, 51, 100], [2, 10, 101, 200], [10, 17, 201, 300], [17, 34, 301, 400], [34, 50, 401, 500]],
  no2: [[0, 40, 0, 50], [40, 80, 51, 100], [80, 180, 101, 200], [180, 280, 201, 300], [280, 400, 301, 400], [400, 600, 401, 500]],
  o3: [[0, 50, 0, 50], [50, 100, 51, 100], [100, 168, 101, 200], [168, 208, 201, 300], [208, 748, 301, 400], [748, 1000, 401, 500]],
  so2: [[0, 40, 0, 50], [40, 80, 51, 100], [80, 380, 101, 200], [380, 800, 201, 300], [800, 1600, 301, 400], [1600, 2000, 401, 500]],
};

function calcNaqiSubIndex(conc: number | undefined, key: keyof typeof SUBINDEX_TABLE): number | null {
  if (conc == null || !Number.isFinite(conc) || conc < 0) return null;
  for (const [cLo, cHi, iLo, iHi] of SUBINDEX_TABLE[key]) {
    if (conc <= cHi) return Math.round(((iHi - iLo) / (cHi - cLo)) * (conc - cLo) + iLo);
  }
  return 500;
}

export const AqiView: React.FC<AqiViewProps> = ({
  currentCity,
  aqiData,
  onViewForecast,
}) => {
  const aqiValue = aqiData?.aqi ?? null;
  const catInfo = aqiValue !== null ? getAQICategory(aqiValue) : null;

  const pollutants = [
    {
      name: 'PM2.5 (Fine particulate matter)',
      value: aqiData?.pm25 ?? null,
      unit: 'µg/m³',
      subIndex: calcNaqiSubIndex(aqiData?.pm25, 'pm25'),
    },
    {
      name: 'PM10 (Coarse particulate matter)',
      value: aqiData?.pm10 ?? null,
      unit: 'µg/m³',
      subIndex: calcNaqiSubIndex(aqiData?.pm10, 'pm10'),
    },
    {
      name: 'CO (Carbon Monoxide)',
      value: aqiData?.co ?? null,
      unit: 'µg/m³',
      subIndex: calcNaqiSubIndex(aqiData?.co != null ? aqiData.co / 1000 : undefined, 'coMg'),
    },
    {
      name: 'NO₂ (Nitrogen Dioxide)',
      value: aqiData?.no2 ?? null,
      unit: 'µg/m³',
      subIndex: calcNaqiSubIndex(aqiData?.no2, 'no2'),
    },
    {
      name: 'O₃ (Ozone)',
      value: aqiData?.o3 ?? null,
      unit: 'µg/m³',
      subIndex: calcNaqiSubIndex(aqiData?.o3, 'o3'),
    },
    {
      name: 'SO₂ (Sulphur Dioxide)',
      value: aqiData?.so2 ?? null,
      unit: 'µg/m³',
      subIndex: calcNaqiSubIndex(aqiData?.so2, 'so2'),
    },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      <div className="lg:col-span-12 space-y-8">
        {/* Main Air Quality Hero (+15% scale) */}
        <section>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-[28px] sm:text-[30px] font-bold text-[#1f1f1f] tracking-tight">
                {currentCity.name} Air Quality
              </h1>
              <p className="text-[14.5px] text-[#4B5563] mt-1">
                {currentCity.name}
                {currentCity.state && currentCity.state !== 'India' ? `, ${currentCity.state}` : ''} · Indian NAQI Standard (NASA GMAO GEOS-CF v2)
              </p>
            </div>
            <button
              onClick={onViewForecast}
              className="text-xs font-semibold text-[#1B4DE4] hover:underline cursor-pointer min-h-[44px] px-3 py-2 flex items-center"
            >
              Back to Forecast
            </button>
          </div>

          <div className="mt-6 pb-6 border-b border-gray-200 grid grid-cols-1 sm:grid-cols-12 gap-6 items-center">
            <div className="sm:col-span-8 flex items-center gap-6">
              <RingGauge value={aqiValue} max={400} color={catInfo?.color ?? '#9CA3AF'} size={110} strokeWidth={7} fontSize="text-4xl" />
              <div>
                <div className="text-[23px] font-bold text-[#1f1f1f]">{catInfo?.category ?? 'Live AQI Feed Pending'}</div>
                <p className="text-[15px] text-[#4B5563] mt-1.5 leading-relaxed">
                  {catInfo?.advice ?? `Live commercial-safe NASA GEOS-CF v2 air quality telemetry for ${currentCity.name} is temporarily unavailable (zero placeholder or synthetic estimates shown).`}
                </p>
              </div>
            </div>

            <div className="sm:col-span-4 sm:border-l sm:border-gray-200 sm:pl-6">
              <div className="text-[15px] font-bold text-[#1f1f1f]">Primary Pollutant:</div>
              <div className="text-[14.5px] text-[#4B5563] mt-1.5 leading-snug">
                PM2.5 / PM10 (Indian CPCB NAQI Standard)
              </div>
            </div>
          </div>
        </section>

        {/* All Pollutants 2-Column Ring Grid (+15% typography & gauges) */}
        <section>
          <h2 className="text-[23px] font-bold text-[#1f1f1f] tracking-tight mb-5">
            All Pollutants
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-6">
            {pollutants.map((p) => {
              const pCat = p.subIndex !== null ? getAQICategory(p.subIndex) : null;
              return (
                <div key={p.name} className="flex items-center gap-4">
                  <RingGauge
                    value={p.subIndex}
                    max={400}
                    color={pCat?.color ?? '#9CA3AF'}
                    size={62}
                    strokeWidth={4.5}
                    fontSize="text-base"
                  />
                  <div className="min-w-0">
                    <div className="text-[16px] font-semibold text-[#1f1f1f] truncate">{p.name}</div>
                    <div className="text-[13.5px] text-[#4B5563]">{pCat?.category ?? 'Unavailable'}</div>
                    <div className="text-[13.5px] text-[#4B5563] tabular-nums">
                      {p.value !== null ? `${p.value} ${p.unit}` : '--'}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
