import React, { useState } from 'react';
import {
  Droplets,
  Wind,
  Thermometer,
  Gauge,
  Sun,
  Eye,
  Cloud,
  ChevronDown,
  ChevronUp,
  ArrowUp,
} from 'lucide-react';
import { City, HourlyForecast } from '../types/weather';
import { formatTemperature, getCompassDirection, renderWeatherIcon } from '../utils/weatherFormat';

interface HourlyViewProps {
  currentCity: City;
  hourly: HourlyForecast[];
  tempUnit: 'C' | 'F';
  updatedAt?: string;
  onImproveLocation: () => void;
}

export const HourlyView: React.FC<HourlyViewProps> = ({
  currentCity,
  hourly,
  tempUnit,
  updatedAt,
  onImproveLocation,
}) => {
  const [expandedIdx, setExpandedIdx] = useState<number | null>(0);

  // Group hourly rows by dateLabel
  const groups: Array<{ dateLabel: string; items: Array<{ item: HourlyForecast; globalIdx: number }> }> = [];
  hourly.forEach((item, globalIdx) => {
    const last = groups[groups.length - 1];
    if (!last || last.dateLabel !== item.dateLabel) {
      groups.push({ dateLabel: item.dateLabel, items: [{ item, globalIdx }] });
    } else {
      last.items.push({ item, globalIdx });
    }
  });

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      <div className="lg:col-span-12 space-y-6">
        {/* Heading (+15% scale) */}
        <div>
          <h1 className="text-[28px] sm:text-[30px] font-bold text-[#1f1f1f] tracking-tight">
            {currentCity.name} Hourly Forecast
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

        {/* Grouped Hourly Accordions (+15% typography) */}
        <div className="space-y-6">
          {groups.map((group) => (
            <section key={group.dateLabel}>
              <div className="flex items-end justify-between border-b border-gray-200 pb-2.5 mb-1">
                <h2 className="text-[19px] font-bold text-[#1f1f1f]">{group.dateLabel}</h2>
                <div className="hidden sm:grid grid-cols-3 gap-6 w-[290px] text-[13.5px] font-medium text-[#5f6368] pr-7">
                  <span>Humidity</span>
                  <span>Wind</span>
                  <span>Precip</span>
                </div>
              </div>

              <div className="divide-y divide-gray-100">
                {group.items.map(({ item, globalIdx }) => {
                  const isExpanded = expandedIdx === globalIdx;
                  return (
                    <div key={globalIdx}>
                      <button
                        onClick={() => setExpandedIdx(isExpanded ? null : globalIdx)}
                        className="w-full py-3 sm:py-3.5 px-1.5 sm:px-2 -mx-1.5 sm:-mx-2 flex items-center justify-between gap-1.5 sm:gap-2 hover:bg-[#F7F8FA] rounded-xl transition-colors text-left cursor-pointer"
                      >
                        <div className="flex items-center gap-2 sm:gap-5 min-w-0 flex-1">
                          <span
                            className={`text-[13px] sm:text-[14.5px] font-semibold w-14 sm:w-16 text-center py-0.5 rounded-full shrink-0 tabular-nums ${
                              isExpanded
                                ? 'bg-[#1B4DE4] text-white'
                                : 'text-[#1f1f1f]'
                            }`}
                          >
                            {item.hourLabel}
                          </span>

                          <span className="text-[17px] sm:text-[19px] font-bold text-[#1f1f1f] w-11 sm:w-13 tabular-nums shrink-0">
                            {formatTemperature(item.temp, tempUnit)}
                          </span>

                          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
                            {renderWeatherIcon(item.weatherCode, 'w-5 h-5 sm:w-5.5 sm:h-5.5 shrink-0', item.isDay, false)}
                            <span className="text-[14.5px] sm:text-[16px] text-[#1f1f1f] truncate">{item.condition}</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 sm:gap-4 shrink-0">
                          {/* Rain Probability Pill */}
                          <div className="hidden md:flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F4F5F7] text-[13px] font-medium text-[#4B5563]">
                            <Droplets className="w-3.5 h-3.5 text-[#1B4DE4]" />
                            <span className="tabular-nums">{item.rainChance}%</span>
                          </div>

                          <div className="hidden sm:grid grid-cols-3 gap-6 w-[270px] text-[15px] text-[#1f1f1f] font-medium tabular-nums">
                            <span>{item.humidity}%</span>
                            <span className="flex items-center gap-1">
                              {item.windDirection !== null && item.windDirection !== undefined && (
                                <ArrowUp
                                  className="w-3.5 h-3.5 text-[#4B5563]"
                                  style={{ transform: `rotate(${item.windDirection + 180}deg)` }}
                                />
                              )}
                              {item.windSpeed} km/h
                            </span>
                            <span>{item.precipitation} mm</span>
                          </div>

                          <span className="text-[#4B5563]">
                            {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                          </span>
                        </div>
                      </button>

                      {/* Expanded Weather.com Detail Drawer */}
                      {isExpanded && (
                        <div className="mb-3 mx-1 p-3.5 sm:p-4 rounded-xl bg-[#F4F5F7] grid grid-cols-2 sm:grid-cols-4 gap-x-4 sm:gap-x-6 gap-y-3 text-[13px]">
                          <div className="flex items-center justify-between sm:block">
                            <span className="text-[#4B5563] flex items-center gap-1.5 text-xs">
                              <Thermometer className="w-3.5 h-3.5" /> Feels Like
                            </span>
                            <span className="font-bold text-[#1f1f1f] mt-0.5 block">
                              {formatTemperature(item.feelsLike, tempUnit)}
                            </span>
                          </div>

                          <div className="flex items-center justify-between sm:block">
                            <span className="text-[#4B5563] flex items-center gap-1.5 text-xs">
                              <Droplets className="w-3.5 h-3.5" /> Rain Amount
                            </span>
                            <span className="font-bold text-[#1f1f1f] mt-0.5 block">
                              {item.precipitation} mm ({item.rainChance}%)
                            </span>
                          </div>

                          <div className="flex items-center justify-between sm:block">
                            <span className="text-[#4B5563] flex items-center gap-1.5 text-xs">
                              <Wind className="w-3.5 h-3.5" /> Wind
                            </span>
                            <span className="font-bold text-[#1f1f1f] mt-0.5 block">
                              {item.windSpeed} km/h{item.windDirection !== null && item.windDirection !== undefined ? ` ${getCompassDirection(item.windDirection)}` : ''}
                            </span>
                          </div>

                          <div className="flex items-center justify-between sm:block">
                            <span className="text-[#4B5563] flex items-center gap-1.5 text-xs">
                              <Gauge className="w-3.5 h-3.5" /> Pressure
                            </span>
                            <span className="font-bold text-[#1f1f1f] mt-0.5 block">
                              {item.pressure !== null && item.pressure !== undefined ? `${item.pressure} hPa` : '--'}
                            </span>
                          </div>

                          <div className="flex items-center justify-between sm:block">
                            <span className="text-[#4B5563] flex items-center gap-1.5 text-xs">
                              <Cloud className="w-3.5 h-3.5" /> Cloud Cover
                            </span>
                            <span className="font-bold text-[#1f1f1f] mt-0.5 block">
                              {item.cloudCover !== null && item.cloudCover !== undefined ? `${item.cloudCover}%` : '--'}
                            </span>
                          </div>

                          <div className="flex items-center justify-between sm:block">
                            <span className="text-[#4B5563] flex items-center gap-1.5 text-xs">
                              <Thermometer className="w-3.5 h-3.5" /> Dew Point
                            </span>
                            <span className="font-bold text-[#1f1f1f] mt-0.5 block">
                              {formatTemperature(item.dewPoint, tempUnit)}
                            </span>
                          </div>

                          <div className="flex items-center justify-between sm:block">
                            <span className="text-[#4B5563] flex items-center gap-1.5 text-xs">
                              <Sun className="w-3.5 h-3.5" /> UV Index
                            </span>
                            <span className="font-bold text-[#1f1f1f] mt-0.5 block">
                              {item.uvIndex !== null && item.uvIndex !== undefined ? `${item.uvIndex} of 11` : '--'}
                            </span>
                          </div>

                          <div className="flex items-center justify-between sm:block">
                            <span className="text-[#4B5563] flex items-center gap-1.5 text-xs">
                              <Eye className="w-3.5 h-3.5" /> Visibility
                            </span>
                            <span className="font-bold text-[#1f1f1f] mt-0.5 block">
                              {item.visibility !== null && item.visibility !== undefined ? `${item.visibility} km` : '--'}
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
};

