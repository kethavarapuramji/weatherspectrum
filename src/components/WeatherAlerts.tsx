import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Bell } from 'lucide-react';
import { City, CurrentWeather } from '../types/weather';

interface WeatherAlertsProps {
  currentCity: City;
  current?: CurrentWeather | null;
}

export const WeatherAlerts: React.FC<WeatherAlertsProps> = ({ currentCity, current }) => {
  const [isExpanded, setIsExpanded] = useState(false);

  const getAlertInfo = () => {
    const temp = current?.temperature;
    const wind = current?.windSpeed;
    const precip = current?.precipitation;

    if (typeof precip === 'number' && precip >= 7.5) {
      return {
        level: 'Rain Advisory',
        title: `Active Heavy Precipitation Watch — ${currentCity.name}`,
        desc: `Model-estimated rainfall rate of ${precip.toFixed(1)} mm/h across ${currentCity.name}. Expect localized waterlogging on low-lying transit routes; consult official IMD Mausam warnings.`,
        source: 'NOAA GFS / MET Norway Forecast Model (Cross-check IMD)',
        pillClass: 'bg-amber-100 text-amber-800 border-amber-200',
        dotClass: 'text-amber-600',
      };
    }
    if (typeof wind === 'number' && wind >= 35) {
      return {
        level: 'Wind Watch',
        title: `Strong Surface Wind Watch (${Math.round(wind)} km/h) — ${currentCity.name}`,
        desc: `Model-estimated 10m surface wind currently indicates ${Math.round(wind)} km/h over ${currentCity.name}. Exercise caution for outdoor structures and coastal navigation.`,
        source: 'NOAA GFS / MET Norway Forecast Model',
        pillClass: 'bg-orange-100 text-orange-800 border-orange-200',
        dotClass: 'text-orange-600',
      };
    }
    if (typeof temp === 'number' && temp >= 40) {
      return {
        level: 'Heat Watch',
        title: `High Heat Stress Threshold (${Math.round(temp)}°C) — ${currentCity.name}`,
        desc: `Model-estimated 2m temperature has reached ${Math.round(temp)}°C across ${currentCity.name}. Avoid prolonged peak-afternoon outdoor exposure and maintain hydration.`,
        source: 'NOAA GFS / MET Norway Forecast Model',
        pillClass: 'bg-orange-100 text-orange-800 border-orange-200',
        dotClass: 'text-orange-600',
      };
    }
    return {
      level: 'Active Telemetry',
      title: `Live Meteorological Monitoring — ${currentCity.name}`,
      desc:
        typeof wind === 'number' && typeof temp === 'number'
          ? `Observed conditions in ${currentCity.name}: ${Math.round(temp)}°C with ${Math.round(wind)} km/h surface wind. Track live precipitation layers and cyclone bulletins across regional tabs.`
          : `Synchronizing live atmospheric telemetry for ${currentCity.name}. Cross-reference official India Meteorological Department (IMD) disaster warnings for severe weather alerts.`,
      source: 'NOAA GFS / MET Norway Live Telemetry',
      pillClass: 'bg-[#EEF2FF] text-[#1B4DE4] border-blue-200',
      dotClass: 'text-[#1B4DE4]',
    };
  };

  const alert = getAlertInfo();

  return (
    <div className="rounded-2xl bg-[#F4F5F7] border border-gray-200/80 overflow-hidden">
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full px-4 py-3 flex items-center justify-between hover:bg-[#ECEEF2] transition-colors gap-3 text-left cursor-pointer"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <Bell className={`w-4 h-4 shrink-0 ${alert.dotClass}`} />
          <span className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border shrink-0 ${alert.pillClass}`}>
            {alert.level}
          </span>
          <span className="font-semibold text-[13px] text-[#1f1f1f] truncate">
            {alert.title}
          </span>
        </div>

        <span className="text-[#5f6368] shrink-0">
          {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </span>
      </button>

      {isExpanded && (
        <div className="px-4 pb-3.5 pt-2 text-[13px] text-[#5f6368] border-t border-gray-200/80 bg-white space-y-1.5">
          <p className="leading-relaxed text-[#1f1f1f]">{alert.desc}</p>
          <div className="flex items-center justify-between text-[11px] text-[#5f6368]">
            <span>Source: {alert.source}</span>
            <span className="font-semibold text-[#1B4DE4]">Live Telemetry</span>
          </div>
        </div>
      )}
    </div>
  );
};
