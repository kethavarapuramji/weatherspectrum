import React, { useState, useEffect, useRef } from 'react';
import {
  Navigation,
  ChevronDown,
  Search,
  MapPin,
  LocateFixed,
  RotateCw,
  Loader2,
  X,
  Sparkles,
} from 'lucide-react';
import { City } from '../types/weather';
import { CITIES, PRIMARY_CHIPS } from '../data/cities';
import { searchIndiaLocations, reverseGeocodeGPS } from '../services/geocodingApi';
import { NavSection } from './SidebarNav';

export type ForecastSubTab = 'today' | 'hourly' | 'tenday' | 'monthly';

interface TopBarPillsProps {
  currentCity: City;
  onSelectCity: (city: City) => void;
  activeSection: NavSection;
  forecastTab: ForecastSubTab;
  onSelectForecastTab: (tab: ForecastSubTab) => void;
  onSelectSection: (section: NavSection) => void;
  tempUnit: 'C' | 'F';
  onToggleTempUnit: () => void;
  onRefresh: () => void;
  isRefreshing: boolean;
}

export const TopBarPills: React.FC<TopBarPillsProps> = ({
  currentCity,
  onSelectCity,
  activeSection,
  forecastTab,
  onSelectForecastTab,
  onSelectSection,
  tempUnit,
  onToggleTempUnit,
  onRefresh,
  isRefreshing,
}) => {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchingLive, setIsSearchingLive] = useState(false);
  const [liveVillageResults, setLiveVillageResults] = useState<City[]>([]);
  const [isLocating, setIsLocating] = useState(false);
  const pickerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const q = searchQuery.trim();
    if (q.length < 2) {
      setLiveVillageResults([]);
      setIsSearchingLive(false);
      return;
    }

    setIsSearchingLive(true);
    const timer = setTimeout(async () => {
      try {
        const liveResults = await searchIndiaLocations(q);
        const localNames = new Set(CITIES.map((c) => c.name.toLowerCase()));
        setLiveVillageResults(liveResults.filter((r) => !localNames.has(r.name.toLowerCase())));
      } catch (err) {
        console.warn('Geocoding error:', err);
      } finally {
        setIsSearchingLive(false);
      }
    }, 260);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  const localFilteredCities = searchQuery.trim()
    ? CITIES.filter(
        (c) =>
          c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          c.state.toLowerCase().includes(searchQuery.toLowerCase()) ||
          (c.district && c.district.toLowerCase().includes(searchQuery.toLowerCase()))
      ).slice(0, 8)
    : [];

  const handlePickCity = (city: City) => {
    onSelectCity(city);
    setSearchQuery('');
    setDropdownOpen(false);
  };

  const handleUseGPS = () => {
    if (!navigator.geolocation) return;
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        try {
          const detected = await reverseGeocodeGPS(latitude, longitude);
          handlePickCity(detected);
        } catch {
          let closest = CITIES[0];
          let minDist = Infinity;
          for (const city of CITIES) {
            const d = Math.hypot(city.lat - latitude, city.lon - longitude);
            if (d < minDist) {
              minDist = d;
              closest = city;
            }
          }
          handlePickCity({ ...closest, name: `${closest.name} (GPS)` });
        } finally {
          setIsLocating(false);
        }
      },
      () => setIsLocating(false),
      { timeout: 10000, enableHighAccuracy: true }
    );
  };

  const forecastTabs: Array<{ id: ForecastSubTab; label: string }> = [
    { id: 'today', label: 'Today' },
    { id: 'hourly', label: 'Hourly' },
    { id: 'tenday', label: '10 Day' },
    { id: 'monthly', label: 'Monthly' },
  ];

  return (
    <header className="sticky top-0 z-30 py-3 px-5 sm:px-8 lg:px-10 bg-[#020712]/80 backdrop-blur-md border-b border-gray-100 pointer-events-none">
      <div className="w-full max-w-[1540px] flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 pointer-events-auto">
          {/* Mobile Brandmark */}
          <div className="md:hidden flex items-center">
            <button
              onClick={() => onSelectSection('forecasts')}
              className="w-10 h-10 rounded-xl bg-[#0B162C] flex items-center justify-center p-1.5 shadow-sm overflow-hidden"
              title="Weather Spectrum"
              aria-label="Weather Spectrum Home"
            >
              <img src="/logo-mark.svg" alt="" width={28} height={28} className="w-7 h-7" />
            </button>
          </div>

          {/* Dark Location Pill (Exact Weather.com format, crisp typography) */}
          <div className="relative" ref={pickerRef}>
            <button
              onClick={() => setDropdownOpen((v) => !v)}
              className="flex items-center gap-2 sm:gap-2.5 px-3.5 sm:px-5 py-2 sm:py-2.5 rounded-full bg-[#1C1D21] hover:bg-[#2b2d33] text-white text-[14.5px] sm:text-[16px] font-semibold shadow-[0_6px_20px_rgba(0,0,0,0.16)] transition-all cursor-pointer"
              aria-expanded={dropdownOpen}
              aria-label={`Select location: ${currentCity.name}`}
            >
              <Navigation className="w-4 h-4 sm:w-4.5 sm:h-4.5 text-white fill-white/20 shrink-0" />
              <span className="max-w-[130px] xs:max-w-[180px] sm:max-w-[260px] truncate">{currentCity.name}</span>
              <ChevronDown className={`w-3.5 h-3.5 sm:w-4 sm:h-4 text-gray-300 transition-transform shrink-0 ${dropdownOpen ? 'rotate-180' : ''}`} />
            </button>

            {/* Search & Location Picker Popover (+15% scale, viewport bounded) */}
            {dropdownOpen && (
              <div className="absolute left-0 top-full mt-2 w-[calc(100vw-2.5rem)] xs:w-[320px] sm:w-[440px] max-w-[440px] bg-white rounded-2xl shadow-2xl border border-gray-200 overflow-hidden z-50">
                <div className="p-3.5 border-b border-gray-100 space-y-3">
                  <div className="relative flex items-center">
                    <Search className="w-4.5 h-4.5 text-[#5f6368] absolute left-3.5 pointer-events-none" />
                    <input
                      type="text"
                      autoFocus
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search any Indian city, town or village..."
                      className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-[#F4F5F7] text-[15px] text-[#1f1f1f] placeholder-[#5f6368] focus:outline-none focus:ring-2 focus:ring-[#1B4DE4]"
                    />
                    {isSearchingLive ? (
                      <Loader2 className="w-4.5 h-4.5 text-[#1B4DE4] animate-spin absolute right-3" />
                    ) : searchQuery ? (
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        aria-label="Clear search"
                        className="absolute right-2.5 text-[#5f6368] hover:text-[#1f1f1f]"
                      >
                        <X className="w-4.5 h-4.5" />
                      </button>
                    ) : null}
                  </div>

                  <button
                    onClick={handleUseGPS}
                    disabled={isLocating}
                    className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-[#EEF2FF] hover:bg-[#E0E7FF] text-[#1B4DE4] text-[13.5px] font-semibold transition-colors cursor-pointer disabled:opacity-60"
                  >
                    <LocateFixed className={`w-4 h-4 ${isLocating ? 'animate-spin' : ''}`} />
                    <span>{isLocating ? 'Detecting GPS coordinates...' : 'Use my current GPS location'}</span>
                  </button>
                </div>

                {/* Search Results or Quick Popular Indian Cities */}
                <div className="max-h-80 overflow-y-auto divide-y divide-gray-100">
                  {searchQuery.trim().length >= 2 ? (
                    <>
                      {localFilteredCities.map((c) => (
                        <button
                          key={c.id}
                          onClick={() => handlePickCity(c)}
                          className="w-full flex items-center justify-between px-4 py-3 hover:bg-[#F4F5F7] text-left transition-colors cursor-pointer"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <MapPin className="w-4.5 h-4.5 text-[#1B4DE4] shrink-0" />
                            <div className="truncate">
                              <div className="text-[15px] font-semibold text-[#1f1f1f] truncate">{c.name}</div>
                              <div className="text-[12.5px] text-[#5f6368] truncate">{c.state}</div>
                            </div>
                          </div>
                          <span className="text-[11.5px] font-medium text-[#5f6368] bg-[#F4F5F7] px-2.5 py-0.5 rounded-full">
                            {c.region}
                          </span>
                        </button>
                      ))}

                      {liveVillageResults.map((v) => (
                        <button
                          key={v.id}
                          onClick={() => handlePickCity(v)}
                          className="w-full flex items-center justify-between px-4 py-3 hover:bg-[#F4F5F7] text-left transition-colors cursor-pointer"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <Sparkles className="w-4.5 h-4.5 text-emerald-600 shrink-0" />
                            <div className="truncate">
                              <div className="text-[15px] font-semibold text-[#1f1f1f] truncate">{v.name}</div>
                              <div className="text-[12.5px] text-[#5f6368] truncate">
                                {v.district ? `${v.district}, ` : ''}{v.state}
                              </div>
                            </div>
                          </div>
                          <span className="text-[11.5px] font-mono text-[#1B4DE4] bg-[#EEF2FF] px-2.5 py-0.5 rounded-full">
                            {v.lat.toFixed(2)}°, {v.lon.toFixed(2)}°
                          </span>
                        </button>
                      ))}

                      {localFilteredCities.length === 0 && liveVillageResults.length === 0 && !isSearchingLive && (
                        <div className="px-4 py-6 text-center text-[13.5px] text-[#5f6368]">
                          No Indian city or village found for &ldquo;{searchQuery}&rdquo;.
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="p-3.5">
                      <div className="text-[12px] font-semibold text-[#5f6368] uppercase tracking-wider mb-2.5 px-1">
                        Major Indian Stations
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {PRIMARY_CHIPS.map((chipName) => {
                          const matched = CITIES.find(
                            (c) =>
                              c.name.toLowerCase().includes(chipName.toLowerCase()) ||
                              c.id === chipName.toLowerCase()
                          );
                          const isSelected = currentCity.name.toLowerCase().includes(chipName.toLowerCase());

                          return (
                            <button
                              key={chipName}
                              onClick={() => matched && handlePickCity(matched)}
                              className={`px-3.5 py-1.5 rounded-full text-[13px] font-medium transition-colors cursor-pointer ${
                                isSelected
                                  ? 'bg-[#1B4DE4] text-white font-semibold'
                                  : 'bg-[#F4F5F7] text-[#1f1f1f] hover:bg-[#E5E7EB]'
                              }`}
                            >
                              {chipName}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* White Sub-Navigation Pill (Today | Hourly | 10 Day | Monthly) */}
          <div className="flex items-center max-w-full overflow-x-auto scrollbar-none bg-white rounded-full shadow-[0_6px_20px_rgba(0,0,0,0.08)] border border-gray-200/80 p-0.5 sm:p-1">
            {forecastTabs.map((tab) => {
              const isTabActive = activeSection === 'forecasts' && forecastTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => {
                    onSelectSection('forecasts');
                    onSelectForecastTab(tab.id);
                  }}
                  className={`px-3 xs:px-4 sm:px-5.5 py-1.5 sm:py-2.5 rounded-full text-[13.5px] xs:text-[14.5px] sm:text-[16px] whitespace-nowrap transition-colors cursor-pointer shrink-0 ${
                    isTabActive
                      ? 'bg-[#F2F4F8] text-[#1B4DE4] font-semibold'
                      : 'text-[#1f1f1f] hover:bg-[#F7F8FA] font-medium'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Utility Pills (API CTA + Mobile °C/°F + Refresh) */}
        <div className="flex items-center gap-2 pointer-events-auto">
          <a
            href="/b2b-api/"
            className="hidden sm:inline-flex items-center justify-center min-h-[44px] px-4 py-2 rounded-full bg-[#1B4DE4] hover:bg-blue-700 text-white text-[13px] font-bold whitespace-nowrap transition-colors"
          >
            Get Weather API
          </a>
          <button
            onClick={onToggleTempUnit}
            className="md:hidden px-3.5 py-2.5 rounded-full bg-white border border-gray-200/80 shadow-sm text-[13px] font-semibold text-[#1f1f1f]"
          >
            °{tempUnit}
          </button>
          <button
            onClick={onRefresh}
            disabled={isRefreshing}
            title="Refresh Live Weather Telemetry"
            aria-label="Refresh Live Weather Telemetry"
            className="p-3 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full bg-white hover:bg-[#F4F5F7] border border-gray-200/80 shadow-[0_4px_14px_rgba(0,0,0,0.06)] text-[#1f1f1f] transition-colors cursor-pointer disabled:opacity-50"
          >
            <RotateCw className={`w-4.5 h-4.5 ${isRefreshing ? 'animate-spin text-[#1B4DE4]' : ''}`} />
          </button>
        </div>
      </div>
    </header>
  );
};

