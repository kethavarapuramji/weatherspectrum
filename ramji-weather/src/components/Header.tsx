import React, { useState, useEffect, useRef } from 'react';
import { Search, MapPin, Compass, RotateCw, Thermometer, Radio, CloudSun, Loader2, Sparkles } from 'lucide-react';
import { City } from '../types/weather';
import { CITIES, PRIMARY_CHIPS } from '../data/cities';
import { searchIndiaLocations, reverseGeocodeGPS } from '../services/geocodingApi';

interface HeaderProps {
  currentCity: City;
  onSelectCity: (city: City) => void;
  activeTab: 'forecast' | 'scanner' | 'totalForecast' | 'aqi' | 'cities';
  onSelectTab: (tab: 'forecast' | 'scanner' | 'totalForecast' | 'aqi' | 'cities') => void;
  tempUnit: 'C' | 'F';
  onToggleTempUnit: () => void;
  onRefresh: () => void;
  isRefreshing: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  currentCity,
  onSelectCity,
  activeTab,
  onSelectTab,
  tempUnit,
  onToggleTempUnit,
  onRefresh,
  isRefreshing,
}) => {
  const [istTime, setIstTime] = useState<string>('');
  const [istDate, setIstDate] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isSearchingLive, setIsSearchingLive] = useState(false);
  const [liveVillageResults, setLiveVillageResults] = useState<City[]>([]);
  const [isLocating, setIsLocating] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setIstTime(
        now.toLocaleTimeString('en-IN', {
          timeZone: 'Asia/Kolkata',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        }) + ' IST'
      );
      setIstDate(
        now.toLocaleDateString('en-IN', {
          timeZone: 'Asia/Kolkata',
          weekday: 'short',
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        })
      );
    };

    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Click outside to close search dropdown
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setIsSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Debounced Live Geocoding for ANY village, town, or mandal in India
  useEffect(() => {
    const q = searchQuery.trim();
    if (q.length < 2) {
      setLiveVillageResults([]);
      setIsSearchingLive(false);
      return;
    }

    setIsSearchingLive(true);
    const handler = setTimeout(async () => {
      try {
        const liveResults = await searchIndiaLocations(q);
        // Exclude results that already match local CITIES exactly
        const localNames = new Set(CITIES.map(c => c.name.toLowerCase()));
        const uniqueLive = liveResults.filter(r => !localNames.has(r.name.toLowerCase()));
        setLiveVillageResults(uniqueLive);
      } catch (err) {
        console.warn('Geocoding error:', err);
      } finally {
        setIsSearchingLive(false);
      }
    }, 280);

    return () => clearTimeout(handler);
  }, [searchQuery]);

  const localFilteredCities = searchQuery.trim()
    ? CITIES.filter(
        c =>
          c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          c.state.toLowerCase().includes(searchQuery.toLowerCase()) ||
          (c.district && c.district.toLowerCase().includes(searchQuery.toLowerCase()))
      ).slice(0, 10)
    : [];

  const handleSelectCity = (c: City) => {
    onSelectCity(c);
    setSearchQuery('');
    setIsSearchOpen(false);
    try {
      if (c.url) window.history.pushState(null, '', c.url);
    } catch {
      // Ignore if restricted
    }
  };

  const handleUseLocation = () => {
    if (!navigator.geolocation) {
      alert('Geolocation is not supported by your browser');
      return;
    }

    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      async pos => {
        const { latitude, longitude } = pos.coords;
        try {
          const detectedCity = await reverseGeocodeGPS(latitude, longitude);
          onSelectCity(detectedCity);
        } catch {
          // Fallback nearest
          let closest = CITIES[1];
          let minDist = Infinity;
          for (const city of CITIES) {
            if (city.id === 'india') continue;
            const d = Math.hypot(city.lat - latitude, city.lon - longitude);
            if (d < minDist) {
              minDist = d;
              closest = city;
            }
          }
          onSelectCity({
            ...closest,
            name: `${closest.name} (Live GPS)`
          });
        } finally {
          setIsLocating(false);
        }
      },
      err => {
        console.warn('Geolocation error:', err.message);
        setIsLocating(false);
      },
      { timeout: 10000, enableHighAccuracy: true }
    );
  };

  const hasAnyResults = localFilteredCities.length > 0 || liveVillageResults.length > 0;

  return (
    <header className="sticky top-0 z-50 bg-zinc-950/95 backdrop-blur-md border-b border-zinc-800 text-zinc-100 shadow-lg">
      <div className="max-w-7xl mx-auto px-3 sm:px-6">
        {/* Top Navbar Row */}
        <div className="flex items-center justify-between h-14 gap-2 sm:gap-4">
          {/* Brand Logo */}
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => onSelectTab('forecast')}>
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-amber-500 to-yellow-300 flex items-center justify-center text-zinc-950 font-black shadow-md shadow-amber-500/20">
              <Radio className="w-5 h-5 text-zinc-950 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-1.5 leading-tight">
                <span className="font-extrabold text-base sm:text-lg tracking-tight text-white">
                  Weather Spectrum
                </span>
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-400/20 text-amber-300 border border-amber-400/40">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-ping" />
                  Live Rain Map
                </span>
              </div>
              <div className="text-[10px] text-zinc-400 hidden sm:block">
                All India Live Rain Map &bull; 600K+ Villages &bull; 10-Day Forecast
              </div>
            </div>
          </div>

          {/* Navigation Mode Tabs */}
          <nav className="hidden md:flex items-center gap-1 bg-zinc-900/80 p-1 rounded-xl border border-zinc-800 text-xs">
            <button
              onClick={() => onSelectTab('forecast')}
              className={`px-3 py-1.5 rounded-lg font-medium transition ${
                activeTab === 'forecast'
                  ? 'bg-amber-400 text-zinc-950 font-bold shadow-sm'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              Overview & 7D
            </button>
            <button
              onClick={() => onSelectTab('scanner')}
              className={`px-3 py-1.5 rounded-lg font-medium transition flex items-center gap-1.5 ${
                activeTab === 'scanner'
                  ? 'bg-amber-400 text-zinc-950 font-bold shadow-sm'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <Radio className="w-3.5 h-3.5" />
              Doppler (20X)
            </button>
            <button
              onClick={() => onSelectTab('totalForecast')}
              className={`px-3 py-1.5 rounded-lg font-medium transition ${
                activeTab === 'totalForecast'
                  ? 'bg-amber-400 text-zinc-950 font-bold shadow-sm'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              Total Rain (7D)
            </button>
            <button
              onClick={() => onSelectTab('aqi')}
              className={`px-3 py-1.5 rounded-lg font-medium transition ${
                activeTab === 'aqi'
                  ? 'bg-amber-400 text-zinc-950 font-bold shadow-sm'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              CPCB AQI
            </button>
            <button
              onClick={() => onSelectTab('cities')}
              className={`px-3 py-1.5 rounded-lg font-medium transition ${
                activeTab === 'cities'
                  ? 'bg-amber-400 text-zinc-950 font-bold shadow-sm'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              Cities & Villages
            </button>
          </nav>

          {/* Quick Stats & Controls */}
          <div className="flex items-center gap-2">
            {/* Live Clock IST */}
            <div className="hidden lg:flex flex-col text-right text-[11px] leading-tight text-zinc-400 bg-zinc-900/60 px-2.5 py-1 rounded-lg border border-zinc-800">
              <span className="font-mono font-semibold text-zinc-200">{istTime}</span>
              <span className="text-[9px] text-zinc-500">{istDate}</span>
            </div>

            {/* Temperature Unit Toggle */}
            <button
              onClick={onToggleTempUnit}
              title={`Switch to °${tempUnit === 'C' ? 'F' : 'C'}`}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 font-semibold text-xs transition"
            >
              <Thermometer className="w-3.5 h-3.5 text-amber-400" />
              <span>&deg;{tempUnit}</span>
            </button>

            {/* Dedicated Vizag Quick Link */}
            <a
              href="/vizag.html"
              title="Visakhapatnam (Vizag) 20X Deep Zoom Live Radar"
              className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-cyan-950/80 hover:bg-cyan-900 border border-cyan-500/40 text-cyan-300 font-semibold text-xs transition shadow-sm"
            >
              <span>📍 Vizag (20X)</span>
            </a>

            {/* Geolocation Button */}
            <button
              onClick={handleUseLocation}
              disabled={isLocating}
              title="Detect My Current Exact Village / Location"
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 font-medium transition disabled:opacity-50"
            >
              <Compass className={`w-3.5 h-3.5 text-sky-400 ${isLocating ? 'animate-spin' : ''}`} />
              <span className="text-[11px] hidden sm:inline">{isLocating ? 'Detecting...' : 'Locate'}</span>
            </button>

            {/* Refresh Button */}
            <button
              onClick={onRefresh}
              disabled={isRefreshing}
              title="Refresh Radar & Weather Data"
              className="p-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 transition disabled:opacity-50"
            >
              <RotateCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-amber-400' : ''}`} />
            </button>
          </div>
        </div>

        {/* Universal Search Bar & City Selector */}
        <div className="pb-2.5 pt-1">
          <div className="relative" ref={searchRef}>
            <div className="relative flex items-center">
              <Search className="w-4 h-4 text-zinc-400 absolute left-3 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => {
                  setSearchQuery(e.target.value);
                  setIsSearchOpen(true);
                }}
                onFocus={() => setIsSearchOpen(true)}
                placeholder="Search ANY Indian city, Tier-2 town, or Village (e.g. Anakapalle, Bhimavaram, Satara, Alwar, Tirupati...)"
                className="w-full pl-9 pr-10 py-2 bg-zinc-900/90 text-zinc-100 placeholder-zinc-500 rounded-xl border border-zinc-700 focus:border-amber-400 focus:outline-none focus:ring-1 focus:ring-amber-400 text-xs sm:text-sm transition shadow-inner"
              />
              {isSearchingLive ? (
                <Loader2 className="w-4 h-4 text-amber-400 animate-spin absolute right-3" />
              ) : searchQuery ? (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 text-zinc-400 hover:text-zinc-200 text-xs px-1"
                >
                  ✕
                </button>
              ) : null}
            </div>

            {/* Universal Search Dropdown */}
            {isSearchOpen && searchQuery.trim().length >= 2 && (
              <div className="absolute top-full left-0 right-0 mt-1 max-h-80 overflow-y-auto bg-zinc-900 border border-zinc-700 rounded-xl shadow-2xl z-50 divide-y divide-zinc-800">
                {/* 1. Pre-Indexed Cities & Tier-2/3 District Matches */}
                {localFilteredCities.length > 0 && (
                  <div>
                    <div className="px-3 py-1.5 text-[10px] uppercase font-bold tracking-wider text-amber-400/90 bg-zinc-950/60 flex items-center justify-between">
                      <span>🏛️ Major Cities & District Headquarters</span>
                      <span className="text-zinc-500">{localFilteredCities.length} matches</span>
                    </div>
                    {localFilteredCities.map(c => (
                      <button
                        key={c.id}
                        onClick={() => handleSelectCity(c)}
                        className="w-full text-left px-3.5 py-2 hover:bg-zinc-800/80 flex items-center justify-between text-xs sm:text-sm transition group"
                      >
                        <div className="flex items-center gap-2">
                          <MapPin className="w-3.5 h-3.5 text-amber-400 group-hover:scale-110 transition-transform" />
                          <div>
                            <span className="font-semibold text-zinc-100">{c.name}</span>
                            <span className="text-zinc-400 text-xs ml-1.5">({c.state})</span>
                          </div>
                        </div>
                        <span className="text-[10px] text-zinc-400 px-2 py-0.5 rounded bg-zinc-800">
                          {c.region}
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                {/* 2. Live Indian Village & Mandal Geocoding Matches */}
                {liveVillageResults.length > 0 && (
                  <div>
                    <div className="px-3 py-1.5 text-[10px] uppercase font-bold tracking-wider text-cyan-400/90 bg-zinc-950/60 flex items-center justify-between">
                      <span className="flex items-center gap-1">
                        <Sparkles className="w-3 h-3 text-cyan-400" />
                        <span>📍 Live Village, Taluk & Town Search</span>
                      </span>
                      <span className="text-zinc-500">{liveVillageResults.length} found</span>
                    </div>
                    {liveVillageResults.map(v => (
                      <button
                        key={v.id}
                        onClick={() => handleSelectCity(v)}
                        className="w-full text-left px-3.5 py-2 hover:bg-zinc-800/80 flex items-center justify-between text-xs sm:text-sm transition group"
                      >
                        <div className="flex items-center gap-2">
                          <MapPin className="w-3.5 h-3.5 text-cyan-400 group-hover:scale-110 transition-transform" />
                          <div>
                            <span className="font-semibold text-zinc-100">{v.name}</span>
                            <span className="text-zinc-400 text-xs ml-1.5">
                              {v.district ? `${v.district}, ` : ''}{v.state}
                            </span>
                          </div>
                        </div>
                        <span className="text-[10px] text-cyan-300 font-mono px-2 py-0.5 rounded bg-cyan-950/80 border border-cyan-800/50">
                          {v.lat.toFixed(2)}°, {v.lon.toFixed(2)}°
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                {!hasAnyResults && !isSearchingLive && (
                  <div className="px-4 py-3 text-center text-xs text-zinc-400">
                    No matching village or city found for "{searchQuery}". Try searching the taluk, district, or pin code.
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Quick Filter City Chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto mt-2 pt-0.5 pb-1 scrollbar-none no-scrollbar">
            {PRIMARY_CHIPS.map((chipName: string) => {
              const matchedCity = CITIES.find(c =>
                c.name.toLowerCase().includes(chipName.toLowerCase()) ||
                c.id === chipName.toLowerCase()
              );
              const isSelected =
                currentCity.name.toLowerCase().includes(chipName.toLowerCase()) ||
                (chipName === 'India' && currentCity.id === 'india');

              return (
                <button
                  key={chipName}
                  onClick={() => {
                    if (matchedCity) handleSelectCity(matchedCity);
                  }}
                  className={`flex-shrink-0 px-2.5 py-1 rounded-lg text-xs font-medium transition ${
                    isSelected
                      ? 'bg-amber-400 text-zinc-950 font-bold shadow-md shadow-amber-400/20'
                      : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border border-zinc-800'
                  }`}
                >
                  {chipName === 'India' ? '🇮🇳 All India' : chipName}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </header>
  );
};
