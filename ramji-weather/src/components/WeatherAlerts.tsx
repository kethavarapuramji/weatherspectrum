import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Bell } from 'lucide-react';
import { City } from '../types/weather';

interface WeatherAlertsProps {
  currentCity: City;
}

export const WeatherAlerts: React.FC<WeatherAlertsProps> = ({ currentCity }) => {
  const [isExpanded, setIsExpanded] = useState(false);

  const getAlertInfo = () => {
    if (currentCity.region === 'South') {
      return {
        level: 'Yellow Watch',
        title: 'Peninsular Rainfall & Coastal Breeze Advisory',
        desc: `Moderate convection observed over the Bay of Bengal & Arabian Sea coastal belts. Isolated showers expected across ${currentCity.name} and adjoining districts. Fishermen advised caution near high swell coastlines.`,
        source: 'IMD Coastal Warning Bulletin',
        pillClass: 'bg-amber-100 text-amber-800 border-amber-200',
        dotClass: 'text-amber-600',
      };
    }
    if (currentCity.region === 'West') {
      return {
        level: 'Coastal Watch',
        title: 'Konkan & Western Ghats Weather Advisory',
        desc: `Humid conditions prevailing over Mumbai and northern Konkan. Passing cloud formations tracked on Doppler radar. Sea conditions normal with moderate wave heights.`,
        source: 'Regional Meteorological Centre Mumbai',
        pillClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
        dotClass: 'text-emerald-600',
      };
    }
    if (currentCity.region === 'North') {
      return {
        level: 'Orange Watch',
        title: 'North-Western Plains Haze & Visibility Watch',
        desc: `Surface wind speed between 8–15 km/h. Moderate haze and morning particulate accumulation observed across Delhi NCR and Indo-Gangetic plains.`,
        source: 'IMD New Delhi Regional Bulletin',
        pillClass: 'bg-orange-100 text-orange-800 border-orange-200',
        dotClass: 'text-orange-600',
      };
    }
    return {
      level: 'Active Network',
      title: 'National Doppler Weather Radar Network Active',
      desc: 'All IMD Doppler stations operational. Track real-time convective storm cells, thunderstorm progression, and 60-minute nowcasts directly on the Radar tab.',
      source: 'National Weather Forecasting Centre',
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
            <span className="font-semibold text-[#1B4DE4]">Live Bulletin</span>
          </div>
        </div>
      )}
    </div>
  );
};
