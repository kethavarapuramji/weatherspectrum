import React, { useState, useEffect } from 'react';
import {
  Cloud,
  CloudRain,
  Wind,
  Thermometer,
  Newspaper,
  Clock,
  ChevronDown,
} from 'lucide-react';
import { WindUnit } from '../types/weather';

export type NavSection = 'forecasts' | 'radar' | 'aqi' | 'sources';

interface SidebarNavProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  tempUnit: 'C' | 'F';
  onToggleTempUnit: () => void;
  onSelectTempUnit: (unit: 'C' | 'F') => void;
  windUnit: WindUnit;
  onSelectWindUnit: (unit: WindUnit) => void;
  onOpenCompliance: (tab: 'about' | 'contact' | 'privacy' | 'terms') => void;
  onScrollToBriefing: () => void;
}

export const SidebarNav: React.FC<SidebarNavProps> = ({
  activeSection,
  onSelectSection,
  tempUnit,
  onToggleTempUnit: _onToggleTempUnit,
  onSelectTempUnit,
  windUnit,
  onSelectWindUnit,
  onOpenCompliance: _onOpenCompliance,
  onScrollToBriefing: _onScrollToBriefing,
}) => {
  const [istTime, setIstTime] = useState('');

  useEffect(() => {
    const tick = () => {
      setIstTime(
        new Date().toLocaleTimeString('en-IN', {
          timeZone: 'Asia/Kolkata',
          hour: '2-digit',
          minute: '2-digit',
          hour12: true,
        }).toLowerCase()
      );
    };
    tick();
    const id = setInterval(tick, 15000);
    return () => clearInterval(id);
  }, []);

  const navItems: Array<{
    id: NavSection;
    label: string;
    icon: React.ReactNode;
  }> = [
    {
      id: 'forecasts',
      label: 'Forecasts',
      icon: <Cloud className="w-5 h-5" />,
    },
    {
      id: 'radar',
      label: 'Live Rain Map',
      icon: <CloudRain className="w-5 h-5" />,
    },
    {
      id: 'aqi',
      label: 'Air Quality Index',
      icon: <Wind className="w-5 h-5" />,
    },
  ];

  return (
    <>
      {/* Desktop Left Sidebar Rail (+15% scaled width and typography, zero overlaps) */}
      <aside className="hidden md:flex flex-col w-[235px] shrink-0 sticky top-0 h-screen px-4 py-5 bg-white select-none z-40 border-r border-gray-100">
        {/* Brand Logo - font 100% enclosed inside logo with zero overflow */}
        <button
          onClick={() => onSelectSection('forecasts')}
          className="flex items-center gap-3 text-left mb-7 group cursor-pointer"
          title="Weather Spectrum — India Weather & Live Rain Map"
        >
          <img
            src="/logo-mark.svg"
            alt=""
            width={44}
            height={44}
            className="w-11 h-11 shrink-0 transition-transform group-hover:scale-105"
          />
          <div className="flex flex-col leading-none">
            <span className="text-[18px] font-extrabold tracking-tight text-[#1f1f1f]">
              Weather
            </span>
            <span className="text-[15.5px] font-semibold tracking-tight text-[#1B4DE4] mt-0.5">
              Spectrum
            </span>
          </div>
        </button>

        {/* Primary Vertical Navigation */}
        <div className="px-3 mb-1.5 text-[10.5px] font-bold text-[#5f6368] uppercase tracking-wider">
          Weather
        </div>
        <nav className="flex flex-col gap-1.5" aria-label="Primary Sidebar Navigation">
          {navItems.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onSelectSection(item.id)}
                className={`relative w-full flex items-center gap-3 px-3.5 py-2.5 min-h-[44px] rounded-xl text-[15px] transition-colors cursor-pointer text-left ${
                  isActive
                    ? 'bg-[#F2F4F8] text-[#1B4DE4] font-semibold'
                    : 'text-[#1f1f1f] hover:bg-[#F7F8FA] font-medium'
                }`}
              >
                {isActive && (
                  <span aria-hidden="true" className="absolute left-0 top-2.5 bottom-2.5 w-[3.5px] rounded-full bg-[#1B4DE4]" />
                )}
                <span className={isActive ? 'text-[#1B4DE4]' : 'text-[#5f6368]'}>
                  {item.icon}
                </span>
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
          <a
            href="/insights/"
            className="w-full flex items-center gap-2.5 px-3 py-2.5 min-h-[44px] rounded-xl text-[14px] leading-tight transition-colors cursor-pointer text-left text-[#1f1f1f] hover:bg-[#F7F8FA] font-medium"
            title="WeatherSpectrum Blog"
          >
            <span className="text-[#5f6368] shrink-0">
              <Newspaper className="w-5 h-5" />
            </span>
            <span>WeatherSpectrum Blog</span>
          </a>
        </nav>

        {/* B2B Data API Spotlight */}
        <div className="mt-6 rounded-2xl bg-[#EEF2FF] border border-gray-200 p-3.5 space-y-2">
          <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[#0B162C] text-[10px] font-bold tracking-wider uppercase text-cyan-300">
            B2B Data API
          </span>
          <div className="text-[14px] font-extrabold text-[#1f1f1f] leading-snug">
            Solar &amp; Logistics API
          </div>
          <p className="text-[11.5px] text-[#4B5563] leading-snug">
            350+ cities · JSON · SLA-ready
          </p>
          <a
            href="/verification/"
            className="block text-[11.5px] font-semibold text-emerald-700 hover:underline"
          >
            Live accuracy benchmark
          </a>
          <a
            href="/b2b-api/"
            className="w-full inline-flex items-center justify-center min-h-[38px] px-3 py-1.5 rounded-xl bg-[#1B4DE4] hover:bg-blue-700 text-white text-[12px] font-bold transition-colors"
          >
            View API &amp; Pricing →
          </a>
        </div>

        {/* Unit Settings Combo Boxes */}
        <div className="mt-auto pt-4 space-y-2.5">
          <div className="rounded-2xl bg-[#F8F9FA] p-3 border border-gray-200/80 shadow-xs space-y-2.5">
            <div className="text-[11px] font-bold text-[#5f6368] uppercase tracking-wider flex items-center justify-between">
              <span>Display Units</span>
            </div>

            {/* Temperature Combo Box */}
            <div className="space-y-1">
              <label htmlFor="ws-temp-unit" className="text-[12px] font-medium text-[#4B5563] flex items-center gap-1.5">
                <Thermometer className="w-3.5 h-3.5 text-[#1B4DE4]" />
                <span>Temperature</span>
              </label>
              <div className="relative">
                <select
                  id="ws-temp-unit"
                  value={tempUnit}
                  onChange={(e) => onSelectTempUnit(e.target.value as 'C' | 'F')}
                  className="w-full appearance-none bg-white border border-gray-300 rounded-xl px-3 py-1.5 pr-8 text-[13px] font-semibold text-[#1f1f1f] hover:border-gray-400 focus:outline-none focus:ring-2 focus:ring-[#1B4DE4]/20 focus:border-[#1B4DE4] cursor-pointer shadow-2xs transition-colors"
                >
                  <option value="C">°C (Celsius)</option>
                  <option value="F">°F (Fahrenheit)</option>
                </select>
                <ChevronDown className="w-4 h-4 text-[#5f6368] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            {/* Wind Speed Combo Box */}
            <div className="space-y-1">
              <label htmlFor="ws-wind-unit" className="text-[12px] font-medium text-[#4B5563] flex items-center gap-1.5">
                <Wind className="w-3.5 h-3.5 text-cyan-600" />
                <span>Wind Speed</span>
              </label>
              <div className="relative">
                <select
                  id="ws-wind-unit"
                  value={windUnit}
                  onChange={(e) => onSelectWindUnit(e.target.value as WindUnit)}
                  className="w-full appearance-none bg-white border border-gray-300 rounded-xl px-3 py-1.5 pr-8 text-[13px] font-semibold text-[#1f1f1f] hover:border-gray-400 focus:outline-none focus:ring-2 focus:ring-[#1B4DE4]/20 focus:border-[#1B4DE4] cursor-pointer shadow-2xs transition-colors"
                >
                  <option value="km/h">km/h (Kilometers/hr)</option>
                  <option value="knots">knots (Knots)</option>
                </select>
                <ChevronDown className="w-4 h-4 text-[#5f6368] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>
          </div>

          <div className="px-2 py-1 flex items-center gap-2 text-[12px] text-[#5f6368]">
            <span aria-hidden="true" className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
            <Clock className="w-3.5 h-3.5 shrink-0" />
            <span>Live · {istTime || 'Now'} IST</span>
          </div>
        </div>
      </aside>

      {/* Mobile Bottom Navigation Bar (+15% tap targets & typography, accessible 48px hit areas) */}
      <nav
        aria-label="Mobile Navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-md border-t border-gray-200 px-2 py-1.5 flex items-center justify-around shadow-[0_-4px_16px_rgba(0,0,0,0.06)]"
      >
        {navItems.map((item) => {
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onSelectSection(item.id)}
              className={`flex flex-col items-center justify-center gap-1 min-w-[56px] min-h-[44px] px-2.5 py-1 rounded-xl text-[11.5px] font-medium transition-colors cursor-pointer ${
                isActive ? 'text-[#1B4DE4] font-semibold' : 'text-[#4B5563]'
              }`}
            >
              {item.icon}
              <span className="truncate max-w-[70px]">
                {item.id === 'aqi' ? 'AQI' : item.id === 'sources' ? 'Sources' : item.label}
              </span>
            </button>
          );
        })}
      </nav>
    </>
  );
};

