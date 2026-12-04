import React from 'react';
import { Wind, ChevronRight } from 'lucide-react';
import { AQIItem, City } from '../types/weather';
import { CITIES } from '../data/cities';
import { getAQICategory } from '../services/aqiApi';
import { AdBanner } from './AdBanner';

interface AqiViewProps {
  currentCity: City;
  aqiData: AQIItem | null;
  onSelectCity: (city: City) => void;
  onViewForecast: () => void;
}

const RingGauge: React.FC<{
  value: number;
  max: number;
  color: string;
  size?: number;
  strokeWidth?: number;
  fontSize?: string;
}> = ({ value, max, color, size = 84, strokeWidth = 5, fontSize = 'text-2xl' }) => {
  const r = (size - strokeWidth * 2) / 2;
  const circ = 2 * Math.PI * r;
  const pct = Math.min(1, Math.max(0.06, value / max));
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
      </svg>
      <span className={`absolute font-bold text-[#1f1f1f] tabular-nums ${fontSize}`}>{value}</span>
    </div>
  );
};

export const AqiView: React.FC<AqiViewProps> = ({
  currentCity,
  aqiData,
  onSelectCity,
  onViewForecast,
}) => {
  const aqiValue = aqiData?.aqi ?? 85;
  const catInfo = getAQICategory(aqiValue);

  const pollutants = [
    {
      name: 'PM2.5 (Fine particulate matter)',
      value: aqiData?.pm25 ?? 32,
      unit: 'µg/m³',
      subIndex: Math.min(400, Math.round((aqiData?.pm25 ?? 32) * 2.2)),
    },
    {
      name: 'PM10 (Coarse particulate matter)',
      value: aqiData?.pm10 ?? 68,
      unit: 'µg/m³',
      subIndex: Math.min(400, Math.round((aqiData?.pm10 ?? 68) * 1.1)),
    },
    {
      name: 'CO (Carbon Monoxide)',
      value: aqiData?.co ?? 433,
      unit: 'µg/m³',
      subIndex: Math.min(400, Math.max(12, Math.round((aqiData?.co ?? 433) / 22))),
    },
    {
      name: 'NO₂ (Nitrogen Dioxide)',
      value: aqiData?.no2 ?? 18,
      unit: 'µg/m³',
      subIndex: Math.min(400, Math.max(5, Math.round((aqiData?.no2 ?? 18) * 0.8))),
    },
    {
      name: 'O₃ (Ozone)',
      value: aqiData?.o3 ?? 48,
      unit: 'µg/m³',
      subIndex: Math.min(400, Math.round((aqiData?.o3 ?? 48) * 1.15)),
    },
    {
      name: 'SO₂ (Sulphur Dioxide)',
      value: aqiData?.so2 ?? 11,
      unit: 'µg/m³',
      subIndex: Math.min(400, Math.max(4, Math.round((aqiData?.so2 ?? 11) * 0.7))),
    },
  ];

  const METRO_AQI = [
    { name: 'Visakhapatnam', state: 'Andhra Pradesh', aqi: 84, pm25: 28 },
    { name: 'Bengaluru', state: 'Karnataka', aqi: 68, pm25: 22 },
    { name: 'Chennai', state: 'Tamil Nadu', aqi: 85, pm25: 31 },
    { name: 'Hyderabad', state: 'Telangana', aqi: 118, pm25: 42 },
    { name: 'Mumbai', state: 'Maharashtra', aqi: 152, pm25: 58 },
    { name: 'Kolkata', state: 'West Bengal', aqi: 178, pm25: 72 },
    { name: 'Lucknow', state: 'Uttar Pradesh', aqi: 198, pm25: 82 },
    { name: 'Delhi', state: 'Delhi NCR', aqi: 248, pm25: 112 },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      <div className="lg:col-span-8 space-y-8">
        {/* Main Air Quality Hero (+15% scale) */}
        <section>
          <h1 className="text-[28px] sm:text-[30px] font-bold text-[#1f1f1f] tracking-tight">
            {currentCity.name} Air Quality
          </h1>
          <p className="text-[14.5px] text-[#4B5563] mt-1">
            {currentCity.name}
            {currentCity.state && currentCity.state !== 'India' ? `, ${currentCity.state}` : ''} · CPCB National Air Quality Index
          </p>

          <div className="mt-6 pb-6 border-b border-gray-200 grid grid-cols-1 sm:grid-cols-12 gap-6 items-center">
            <div className="sm:col-span-8 flex items-center gap-6">
              <RingGauge value={aqiValue} max={400} color={catInfo.color} size={110} strokeWidth={7} fontSize="text-4xl" />
              <div>
                <div className="text-[23px] font-bold text-[#1f1f1f]">{catInfo.category}</div>
                <p className="text-[15px] text-[#4B5563] mt-1.5 leading-relaxed">{catInfo.advice}</p>
              </div>
            </div>

            <div className="sm:col-span-4 sm:border-l sm:border-gray-200 sm:pl-6">
              <div className="text-[15px] font-bold text-[#1f1f1f]">Primary Pollutant:</div>
              <div className="text-[14.5px] text-[#4B5563] mt-1.5 leading-snug">
                PM2.5 (Particulate matter less than 2.5 microns)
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
              const pCat = getAQICategory(p.subIndex);
              return (
                <div key={p.name} className="flex items-center gap-4">
                  <RingGauge
                    value={p.subIndex}
                    max={400}
                    color={pCat.color}
                    size={62}
                    strokeWidth={4.5}
                    fontSize="text-base"
                  />
                  <div className="min-w-0">
                    <div className="text-[16px] font-semibold text-[#1f1f1f] truncate">{p.name}</div>
                    <div className="text-[13.5px] text-[#4B5563]">{pCat.category}</div>
                    <div className="text-[13.5px] text-[#4B5563] tabular-nums">
                      {p.value} {p.unit}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Major Indian Metros AQI Comparison */}
        <section className="pt-2 border-t border-gray-200">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-[18px] font-bold text-[#1f1f1f] flex items-center gap-2">
              <Wind className="w-4 h-4 text-[#1B4DE4]" />
              <span>Major Indian Cities AQI</span>
            </h2>
            <button
              onClick={onViewForecast}
              className="text-xs font-semibold text-[#1B4DE4] hover:underline cursor-pointer min-h-[44px] px-3 py-2 flex items-center"
            >
              Back to Forecast
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {METRO_AQI.map((m) => {
              const c = getAQICategory(m.aqi);
              const cityObj = CITIES.find((item) => item.name.toLowerCase().includes(m.name.toLowerCase()));
              return (
                <button
                  key={m.name}
                  onClick={() => cityObj && onSelectCity(cityObj)}
                  className="p-3.5 rounded-xl bg-[#F4F5F7] hover:bg-[#ECEEF2] transition-colors flex items-center justify-between text-left cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <RingGauge value={m.aqi} max={400} color={c.color} size={46} strokeWidth={3.5} fontSize="text-xs" />
                    <div>
                      <div className="text-[14px] font-bold text-[#1f1f1f]">{m.name}</div>
                      <div className="text-[12px] text-[#4B5563]">
                        {c.category} · PM2.5 {m.pm25} µg/m³
                      </div>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#4B5563]" />
                </button>
              );
            })}
          </div>
        </section>
      </div>

      <aside className="lg:col-span-4 space-y-6">
        <AdBanner slot="9876543210" format="rectangle" />
      </aside>
    </div>
  );
};
