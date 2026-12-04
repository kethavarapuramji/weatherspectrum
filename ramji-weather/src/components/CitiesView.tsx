import React, { useState } from 'react';
import { Search, MapPin, Radio, CloudSun, ChevronRight } from 'lucide-react';
import { City } from '../types/weather';
import { CITIES } from '../data/cities';

interface CitiesViewProps {
  currentCity: City;
  onSelectCity: (city: City) => void;
  onOpenForecast: () => void;
  onOpenScanner: () => void;
}

export const CitiesView: React.FC<CitiesViewProps> = ({
  currentCity,
  onSelectCity,
  onOpenForecast,
  onOpenScanner
}) => {
  const [filterRegion, setFilterRegion] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const regions = ['All', 'South', 'North', 'West', 'East', 'Central', 'Northeast'];

  const filtered = CITIES.filter(c => {
    if (c.id === 'india') return false;
    const matchesRegion = filterRegion === 'All' || c.region === filterRegion;
    const matchesQuery =
      c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.state.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesRegion && matchesQuery;
  });

  const handlePickCity = (city: City, target: 'forecast' | 'scanner') => {
    onSelectCity(city);
    if (target === 'forecast') onOpenForecast();
    else onOpenScanner();
  };

  return (
    <div className="space-y-4">
      {/* Header & Filter Controls */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 sm:p-5 shadow-lg">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2">
              <MapPin className="w-5 h-5 text-amber-400" />
              <span>India Cities Weather &amp; Live Rain Map</span>
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Select any city across India
            </p>
          </div>

          {/* Search within cities */}
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-2.5 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Filter cities or states..."
              className="w-full pl-9 pr-3 py-2 bg-zinc-950 text-xs sm:text-sm text-zinc-100 rounded-xl border border-zinc-700 focus:border-amber-400 focus:outline-none"
            />
          </div>
        </div>

        {/* Region Filter Buttons */}
        <div className="flex items-center gap-1.5 overflow-x-auto mt-4 pt-2 border-t border-zinc-800 scrollbar-none">
          {regions.map(r => (
            <button
              key={r}
              onClick={() => setFilterRegion(r)}
              className={`px-3 py-1 rounded-full text-xs font-semibold transition ${
                filterRegion === r
                  ? 'bg-amber-400 text-zinc-950 shadow-md'
                  : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700 hover:text-white'
              }`}
            >
              {r === 'All' ? 'All Regions' : `${r} India`}
            </button>
          ))}
        </div>
      </div>

      {/* Cities Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {filtered.map(city => {
          const isSelected = currentCity.id === city.id;

          return (
            <div
              key={city.id}
              className={`bg-zinc-900 border rounded-xl p-4 shadow-md transition-all hover:border-zinc-600 flex flex-col justify-between gap-3 ${
                isSelected
                  ? 'border-amber-400/80 bg-zinc-900/90 ring-1 ring-amber-400/50 shadow-amber-500/10'
                  : 'border-zinc-800 hover:bg-zinc-850'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="font-bold text-sm sm:text-base text-zinc-100">
                      {city.name}
                    </span>
                    {isSelected && (
                      <span className="text-[10px] bg-amber-400 text-zinc-950 px-1.5 py-0.2 rounded font-bold">
                        Active
                      </span>
                    )}
                  </div>
                  <span className="text-xs text-zinc-400 block mt-0.5">{city.state}</span>
                </div>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-zinc-800 text-zinc-300 font-semibold border border-zinc-700/60">
                  {city.region}
                </span>
              </div>

              {/* Coordinates & Radar Status */}
              <div className="flex items-center justify-between text-[11px] text-zinc-500 font-mono">
                <span>
                  {city.lat.toFixed(2)}° N, {city.lon.toFixed(2)}° E
                </span>
                <span className="text-emerald-400 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                  Live Updates
                </span>
              </div>

              {/* Action Buttons */}
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-zinc-800">
                <button
                  onClick={() => handlePickCity(city, 'forecast')}
                  className="py-1.5 px-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold flex items-center justify-center gap-1 transition"
                >
                  <CloudSun className="w-3.5 h-3.5 text-amber-400" />
                  <span>Forecast</span>
                </button>
                <button
                  onClick={() => handlePickCity(city, 'scanner')}
                  className="py-1.5 px-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold flex items-center justify-center gap-1 transition"
                >
                  <Radio className="w-3.5 h-3.5 text-sky-400" />
                  <span>Live Rain Map</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-8 text-center text-zinc-400 text-sm">
          No cities found matching "{searchQuery}". Try searching another name or region.
        </div>
      )}
    </div>
  );
};
