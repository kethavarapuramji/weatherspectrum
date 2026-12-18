import React, { useState } from 'react';
import {
  Droplets,
  Wind,
  Sun,
  Sunrise,
  Sunset,
  ChevronDown,
  ChevronUp,
  ArrowUp,
} from 'lucide-react';
import { City, DailyForecast } from '../types/weather';
import { formatTemperature, getCompassDirection, renderWeatherIcon } from '../utils/weatherFormat';

interface TenDayViewProps {
  currentCity: City;
  daily: DailyForecast[];
  tempUnit: 'C' | 'F';
  updatedAt?: string;
  onImproveLocation: () => void;
}

export const TenDayView: React.FC<TenDayViewProps> = ({
  currentCity,
  daily,
  tempUnit,
  updatedAt,
  onImproveLocation,
}) => {
  const [expandedIdx, setExpandedIdx] = useState<number | null>(0);

  const minAll = daily.length > 0 ? Math.min(...daily.map((d) => d.minTemp)) : 20;
  const maxAll = daily.length > 0 ? Math.max(...daily.map((d) => d.maxTemp)) : 36;
  const spanAll = Math.max(1, maxAll - minAll);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      <div className="lg:col-span-12 space-y-4">
        {/* Heading (+15% scale) */}
        <div>
          <h1 className="text-[28px] sm:text-[30px] font-bold text-[#1f1f1f] tracking-tight">
            {currentCity.name} 10-Day Forecast
          </h1>
          <p className="text-[14.5px] text-[#5f6368] mt-1 flex flex-wrap items-center gap-2">
            <span>
              {currentCity.name}
              {currentCity.state && currentCity.state !== 'India' ? `, ${currentCity.state}` : ''}
            </span>
            <span>·</span>
            <span>As of {updatedAt || 'live IST'}</span>
            <span>·</span>
            <button onClick={onImproveLocation} className="text-[#1B4DE4] hover:underline font-medium cursor-pointer">
              Improve location precision
            </button>
          </p>
        </div>

        {/* Table Header matching Weather.com 10 Day (+15% scale) */}
        <div className="border-b border-gray-200 pb-2.5 pt-2 flex items-center justify-between text-[13px] sm:text-[13.5px] font-medium text-[#4B5563] px-1">
          <div className="flex items-center gap-4 sm:gap-6">
            <span className="w-16 sm:w-24">Day</span>
            <span>Conditions</span>
          </div>
          <div className="flex items-center gap-2 sm:gap-8 pr-2 sm:pr-6">
            <span className="w-7 sm:w-auto text-right">Low</span>
            <span className="hidden sm:inline w-28 text-center" />
            <span className="w-7 sm:w-auto text-right">High</span>
            <span className="w-16 text-right hidden sm:inline">Wind</span>
          </div>
        </div>

        {/* 10-Day Expandable Rows (+15% typography) */}
        <div className="divide-y divide-gray-100">
          {daily.map((d, idx) => {
            const isExpanded = expandedIdx === idx;
            const leftPct = ((d.minTemp - minAll) / spanAll) * 100;
            const widthPct = Math.max(14, ((d.maxTemp - d.minTemp) / spanAll) * 100);

            return (
              <div key={idx}>
                <button
                  onClick={() => setExpandedIdx(isExpanded ? null : idx)}
                  className="w-full py-3 sm:py-3.5 px-1.5 sm:px-2 -mx-1.5 sm:-mx-2 flex items-center justify-between gap-1.5 sm:gap-2 hover:bg-[#F7F8FA] rounded-xl transition-colors text-left cursor-pointer text-[14.5px] sm:text-[16px]"
                >
                  <div className="flex items-center gap-2 sm:gap-5 min-w-0 flex-1">
                    <span className="w-16 sm:w-24 font-semibold text-[#1f1f1f] shrink-0 text-[13.5px] sm:text-[15px]">{d.dayLabel}</span>

                    <div className="flex items-center gap-1.5 sm:gap-2 w-14 sm:w-18 shrink-0">
                      {renderWeatherIcon(d.weatherCode, 'w-5 h-5 sm:w-5.5 sm:h-5.5 shrink-0', true, false)}
                      <span className="text-[12.5px] sm:text-[13.5px] text-[#4B5563] font-medium tabular-nums">
                        {d.rainChance}%
                      </span>
                    </div>

                    <span className="hidden sm:inline text-[#1f1f1f] font-medium truncate text-[15px]">
                      {d.condition}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 sm:gap-4 shrink-0">
                    <span className="w-7 sm:w-9 text-right text-[#4B5563] font-medium tabular-nums text-[13px] sm:text-[15px]">
                      {formatTemperature(d.minTemp, tempUnit)}
                    </span>

                    <div className="w-12 xs:w-16 sm:w-36 h-1.5 sm:h-2 bg-[#ECEEF2] rounded-full relative overflow-hidden">
                      <div
                        className="absolute top-0 bottom-0 rounded-full bg-gradient-to-r from-[#F59E0B] to-[#E86C1F]"
                        style={{
                          left: `${Math.min(82, Math.max(0, leftPct))}%`,
                          width: `${Math.min(100 - leftPct, widthPct)}%`,
                        }}
                      />
                    </div>

                    <span className="w-7 sm:w-8 text-right font-bold text-[#1f1f1f] tabular-nums text-[13.5px] sm:text-[16px]">
                      {formatTemperature(d.maxTemp, tempUnit)}
                    </span>

                    <div className="hidden sm:flex flex-col items-end w-16 text-[12px] leading-tight">
                      <span className="font-semibold text-[#1f1f1f]">{d.windSpeed} km/h</span>
                      <span className="text-[#4B5563] flex items-center gap-0.5 text-[11px]">
                        {d.windDirection !== null && d.windDirection !== undefined ? (
                          <>
                            <ArrowUp
                              className="w-2.5 h-2.5"
                              style={{ transform: `rotate(${d.windDirection + 180}deg)` }}
                            />
                            {getCompassDirection(d.windDirection)}
                          </>
                        ) : '--'}
                      </span>
                    </div>

                    <span className="text-[#4B5563] pl-0.5 sm:pl-0">
                      {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </span>
                  </div>
                </button>

                {isExpanded && (
                  <div className="mb-3 mx-1 p-3.5 sm:p-4 rounded-xl bg-[#F4F5F7] grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 text-[13px]">
                    <div>
                      <span className="text-[#4B5563] flex items-center gap-1.5 text-xs">
                        <Droplets className="w-3.5 h-3.5 text-[#1B4DE4]" /> Rain Total
                      </span>
                      <span className="font-bold text-[#1f1f1f] mt-0.5 block">
                        {d.precipitation} mm ({d.rainChance}%)
                      </span>
                    </div>
                    <div>
                      <span className="text-[#4B5563] flex items-center gap-1.5 text-xs">
                        <Wind className="w-3.5 h-3.5" /> Max Wind
                      </span>
                      <span className="font-bold text-[#1f1f1f] mt-0.5 block">
                        {d.windSpeed} km/h{d.windDirection !== null && d.windDirection !== undefined ? ` ${getCompassDirection(d.windDirection)}` : ''}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#4B5563] flex items-center gap-1.5 text-xs">
                        <Sun className="w-3.5 h-3.5 text-amber-500" /> UV Index
                      </span>
                      <span className="font-bold text-[#1f1f1f] mt-0.5 block">
                        {d.uvIndex !== null && d.uvIndex !== undefined ? `${d.uvIndex} of 11` : '--'}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#4B5563] flex items-center gap-1.5 text-xs">
                        <Sunrise className="w-3.5 h-3.5" /> / <Sunset className="w-3.5 h-3.5" /> Sun
                      </span>
                      <span className="font-bold text-[#1f1f1f] mt-0.5 block">
                        {d.sunrise} – {d.sunset}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

