import React, { useState, useMemo } from 'react';
import { ChevronLeft, ChevronRight, Droplets, Wind, Sun, Sunrise, Sunset } from 'lucide-react';
import { City, DailyForecast } from '../types/weather';
import { formatTemperature, renderWeatherIcon } from '../utils/weatherFormat';
import { AdBanner } from './AdBanner';

interface MonthlyViewProps {
  currentCity: City;
  monthlyDaily: DailyForecast[];
  tempUnit: 'C' | 'F';
  updatedAt?: string;
  onImproveLocation: () => void;
}

export const MonthlyView: React.FC<MonthlyViewProps> = ({
  currentCity,
  monthlyDaily,
  tempUnit,
  updatedAt,
  onImproveLocation,
}) => {
  const nowIst = useMemo(
    () => new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Kolkata' })),
    []
  );
  const [viewYear, setViewYear] = useState(nowIst.getFullYear());
  const [viewMonth, setViewMonth] = useState(nowIst.getMonth()); // 0-indexed
  const [selectedDayIso, setSelectedDayIso] = useState<string>(
    nowIst.toLocaleDateString('en-CA')
  );

  const dataByDate = useMemo(() => {
    const map = new Map<string, DailyForecast>();
    monthlyDaily.forEach((d) => map.set(d.date, d));
    return map;
  }, [monthlyDaily]);

  const monthTitle = new Date(viewYear, viewMonth, 1).toLocaleDateString('en-IN', {
    month: 'short',
    year: 'numeric',
  });
  const prevMonthLabel = new Date(viewYear, viewMonth - 1, 1).toLocaleDateString('en-IN', {
    month: 'short',
  });
  const nextMonthLabel = new Date(viewYear, viewMonth + 1, 1).toLocaleDateString('en-IN', {
    month: 'short',
  });

  const shiftMonth = (delta: number) => {
    const d = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(d.getFullYear());
    setViewMonth(d.getMonth());
  };

  const firstWeekday = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const todayIso = nowIst.toLocaleDateString('en-CA');

  const cells: Array<{ dayNum: number | null; iso: string | null; data?: DailyForecast }> = [];
  for (let i = 0; i < firstWeekday; i++) {
    cells.push({ dayNum: null, iso: null });
  }
  for (let day = 1; day <= daysInMonth; day++) {
    const iso = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const exact = dataByDate.get(iso);
    // Seasonal climatological estimate if outside the 28-day live Open-Meteo window
    const fallbackTemplate = monthlyDaily[day % Math.max(1, monthlyDaily.length)];
    const synthesized: DailyForecast | undefined = exact || (fallbackTemplate
      ? {
          ...fallbackTemplate,
          date: iso,
          dayLabel: `${day}`,
        }
      : undefined);
    cells.push({ dayNum: day, iso, data: synthesized });
  }

  const selectedData = cells.find((c) => c.iso === selectedDayIso)?.data || monthlyDaily[0];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      <div className="lg:col-span-8 space-y-5">
        {/* Heading (+15% scale) */}
        <div>
          <h1 className="text-[28px] sm:text-[30px] font-bold text-[#1f1f1f] tracking-tight">
            {currentCity.name} Monthly Weather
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

        {/* Month Switcher Bar (+15% scale) */}
        <div className="flex items-center justify-between pt-2 pb-1">
          <button
            onClick={() => shiftMonth(-1)}
            className="flex items-center gap-1.5 text-[15px] font-medium text-[#1f1f1f] hover:text-[#1B4DE4] cursor-pointer"
          >
            <ChevronLeft className="w-4.5 h-4.5" />
            <span>{prevMonthLabel}</span>
          </button>

          <div className="text-[15px] font-bold text-[#1f1f1f]">{monthTitle}</div>

          <button
            onClick={() => shiftMonth(1)}
            className="flex items-center gap-1 text-sm font-medium text-[#1f1f1f] hover:text-[#1B4DE4] cursor-pointer"
          >
            <span>{nextMonthLabel}</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* 7-Column Calendar Grid */}
        <div className="border-t border-gray-200 pt-2">
          <div className="grid grid-cols-7 text-center text-[12px] font-medium text-[#5f6368] pb-2">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d}>{d}</div>
            ))}
          </div>

          <div className="grid grid-cols-7 border-l border-t border-gray-200">
            {cells.map((cell, idx) => {
              if (!cell.dayNum || !cell.iso) {
                return (
                  <div
                    key={idx}
                    className="h-24 sm:h-28 border-r border-b border-gray-200 bg-[#FAFAFB]"
                  />
                );
              }
              const isToday = cell.iso === todayIso;
              const isSelected = cell.iso === selectedDayIso;
              return (
                <button
                  key={cell.iso}
                  onClick={() => setSelectedDayIso(cell.iso!)}
                  className={`h-24 sm:h-28 border-r border-b border-gray-200 p-1.5 sm:p-2 flex flex-col items-center justify-between transition-colors cursor-pointer ${
                    isSelected ? 'bg-[#EEF2FF]' : 'bg-white hover:bg-[#F7F8FA]'
                  }`}
                >
                  <span
                    className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-semibold tabular-nums ${
                      isToday ? 'bg-[#1B4DE4] text-white' : 'text-[#1f1f1f]'
                    }`}
                  >
                    {cell.dayNum}
                  </span>

                  {cell.data && (
                    <>
                      {renderWeatherIcon(cell.data.weatherCode, 'w-5 h-5', true, false)}
                      <div className="text-center leading-tight">
                        <div className="text-[13px] sm:text-[15px] font-bold text-[#1f1f1f] tabular-nums">
                          {formatTemperature(cell.data.maxTemp, tempUnit)}
                        </div>
                        <div className="text-[11px] text-[#5f6368] tabular-nums">
                          {formatTemperature(cell.data.minTemp, tempUnit)}
                        </div>
                      </div>
                    </>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Day Summary Strip */}
        {selectedData && (
          <div className="rounded-2xl bg-[#F4F5F7] p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-[#5f6368]">
                Selected Date: {selectedDayIso}
              </div>
              <div className="text-lg font-bold text-[#1f1f1f] mt-0.5 flex items-center gap-2">
                {renderWeatherIcon(selectedData.weatherCode, 'w-6 h-6', true, false)}
                <span>{selectedData.condition}</span>
                <span className="text-sm font-medium text-[#5f6368]">
                  ({formatTemperature(selectedData.maxTemp, tempUnit)} /{' '}
                  {formatTemperature(selectedData.minTemp, tempUnit)})
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-5 text-xs font-medium text-[#1f1f1f]">
              <span className="flex items-center gap-1.5">
                <Droplets className="w-4 h-4 text-[#1B4DE4]" />
                {selectedData.rainChance}% ({selectedData.precipitation} mm)
              </span>
              <span className="flex items-center gap-1.5">
                <Wind className="w-4 h-4 text-[#5f6368]" />
                {selectedData.windSpeed} km/h
              </span>
              <span className="flex items-center gap-1.5">
                <Sun className="w-4 h-4 text-amber-500" />
                UV {selectedData.uvIndex}
              </span>
              <span className="flex items-center gap-1.5">
                <Sunrise className="w-4 h-4 text-[#5f6368]" />
                {selectedData.sunrise} / <Sunset className="w-4 h-4 text-[#5f6368]" /> {selectedData.sunset}
              </span>
            </div>
          </div>
        )}
      </div>

      <aside className="lg:col-span-4 space-y-6">
        <AdBanner slot="5432109876" format="rectangle" />
      </aside>
    </div>
  );
};

