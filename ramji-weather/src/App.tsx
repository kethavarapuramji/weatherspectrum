import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { SidebarNav, NavSection } from './components/SidebarNav';
import { TopBarPills, ForecastSubTab } from './components/TopBarPills';
import { TodayView } from './components/TodayView';
import { HourlyView } from './components/HourlyView';
import { TenDayView } from './components/TenDayView';
import { MonthlyView } from './components/MonthlyView';
import { RadarScanner } from './components/RadarScanner';
import { AqiView } from './components/AqiView';
import { LiveSourcesHub } from './components/LiveSourcesHub';
import { ComplianceModal } from './components/ComplianceModal';
import { City, CurrentWeather, DailyForecast, HourlyForecast, AQIItem, WindUnit } from './types/weather';
import { MetarReport } from './types/metar';
import { fetchIndianMetars, findNearestMetarStation, ICAO_MAP } from './services/metarApi';
import { CITIES } from './data/cities';
import { fetchCityWeather } from './services/weatherApi';
import { fetchCityAQI, DEFAULT_NATIONAL_AQI } from './services/aqiApi';
import { reverseGeocodeGPS } from './services/geocodingApi';
import { updateSeoMetadata } from './services/seoHeadManager';


function parseInitialRoute(): {
  city: City;
  section: NavSection;
  tab: ForecastSubTab;
  compliance: 'privacy' | 'terms' | 'about' | 'contact' | null;
} {
  const defaultCity = CITIES.find((c) => c.id === 'chennai') || CITIES[0];
  if (typeof window === 'undefined') {
    return { city: defaultCity, section: 'forecasts', tab: 'today', compliance: null };
  }
  const rawPath = window.location.pathname;
  const path = rawPath.replace(/\/+$/, '') || '/';

  if (path === '/' || path === '' || path === '/index.html' || path.endsWith('/index.html')) {
    return { city: defaultCity, section: 'forecasts', tab: 'today', compliance: null };
  }

  if (path === '/about' || path === '/methodology' || path === '/data-sources' || path === '/editorial-policy') {
    return { city: defaultCity, section: 'forecasts', tab: 'today', compliance: 'about' };
  }
  if (path === '/contact') {
    return { city: defaultCity, section: 'forecasts', tab: 'today', compliance: 'contact' };
  }
  if (path === '/privacy' || path === '/privacy-policy') {
    return { city: defaultCity, section: 'forecasts', tab: 'today', compliance: 'privacy' };
  }
  if (path === '/terms' || path === '/terms-of-service') {
    return { city: defaultCity, section: 'forecasts', tab: 'today', compliance: 'terms' };
  }

  if (path.includes('cyclone')) {
    return { city: defaultCity, section: 'radar', tab: 'today', compliance: null };
  }

  // Matches /weather/city-slug or /weather/city-slug/hourly, /weather/city-slug/10-day
  const weatherMatch = path.match(/^\/weather\/([a-z0-9-]+)(?:\/([a-z0-9-]+))?$/i);
  if (weatherMatch) {
    let slug = weatherMatch[1].toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    const sub = (weatherMatch[2] || '').toLowerCase();
    if (slug === 'visakhapatnam') slug = 'vizag';
    if (slug === 'bengaluru') slug = 'bangalore';

    let city = CITIES.find((c) => c.id === slug || c.name.toLowerCase() === slug.replace(/-/g, ' '));
    if (!city) {
      const name = slug.split('-').map(s => s.charAt(0).toUpperCase() + s.slice(1)).join(' ');
      city = { id: slug, name, state: 'India', lat: 20.59, lon: 78.96, region: 'Central' };
    }
    const tab: ForecastSubTab = sub === 'hourly' ? 'hourly' : (sub === '10-day' || sub === 'tenday') ? 'tenday' : sub === 'monthly' ? 'monthly' : 'today';
    return { city: city || defaultCity, section: 'forecasts', tab, compliance: null };
  }

  // Matches /radar/city-slug
  const radarMatch = path.match(/^\/radar\/([a-z0-9-]+)?$/i);
  if (radarMatch) {
    let slug = (radarMatch[1] || 'all-india').toLowerCase();
    if (slug === 'visakhapatnam') slug = 'vizag';
    if (slug === 'bengaluru') slug = 'bangalore';
    let city = CITIES.find((c) => c.id === slug || c.name.toLowerCase() === slug.replace(/-/g, ' '));
    if (!city && slug !== 'all-india') {
      const name = slug.split('-').map(s => s.charAt(0).toUpperCase() + s.slice(1)).join(' ');
      city = { id: slug, name, state: 'India', lat: 20.59, lon: 78.96, region: 'Central' };
    }
    return { city: city || defaultCity, section: 'radar', tab: 'today', compliance: null };
  }

  // Matches /aqi/city-slug
  const aqiMatch = path.match(/^\/aqi\/([a-z0-9-]+)?$/i);
  if (aqiMatch) {
    let slug = (aqiMatch[1] || 'delhi').toLowerCase();
    let city = CITIES.find((c) => c.id === slug || c.name.toLowerCase() === slug.replace(/-/g, ' '));
    if (!city) {
      const name = slug.split('-').map(s => s.charAt(0).toUpperCase() + s.slice(1)).join(' ');
      city = { id: slug, name, state: 'India', lat: 20.59, lon: 78.96, region: 'Central' };
    }
    return { city: city || defaultCity, section: 'aqi', tab: 'today', compliance: null };
  }

  return { city: defaultCity, section: 'forecasts', tab: 'today', compliance: null };
}

export default function App() {
  const initial = useMemo(() => parseInitialRoute(), []);
  const [currentCity, setCurrentCity] = useState<City>(initial.city);
  const [activeSection, setActiveSection] = useState<NavSection>(initial.section);
  const [forecastTab, setForecastTab] = useState<ForecastSubTab>(initial.tab);
  const [tempUnit, setTempUnit] = useState<'C' | 'F'>('C');
  const [windUnit, setWindUnit] = useState<WindUnit>('km/h');
  const [currentWeather, setCurrentWeather] = useState<CurrentWeather | null>(null);
  const [hourlyForecast, setHourlyForecast] = useState<HourlyForecast[]>([]);
  const [dailyForecast, setDailyForecast] = useState<DailyForecast[]>([]);
  const [monthlyForecast, setMonthlyForecast] = useState<DailyForecast[]>([]);
  const [aqiData, setAqiData] = useState<AQIItem>(DEFAULT_NATIONAL_AQI);
  const [allMetars, setAllMetars] = useState<MetarReport[]>([]);
  const [selectedMetarIcao, setSelectedMetarIcao] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [complianceTab, setComplianceTab] = useState<'privacy' | 'terms' | 'about' | 'contact' | null>(initial.compliance);

  // Dynamic SEO & Metadata Synchronization
  useEffect(() => {
    const rawPath = window.location.pathname;
    const path = rawPath.replace(/\/+$/, '') || '/';
    const isHome = path === '/' || path === '' || path === '/index.html' || path.endsWith('/index.html');

    let pageType: 'forecast' | 'radar' | 'aqi' | 'cyclone' | 'about' | 'contact' | 'home' = 'home';
    if (isHome) {
      pageType = 'home';
    } else if (path.includes('cyclone')) {
      pageType = 'cyclone';
    } else if (activeSection === 'radar' || path.includes('radar')) {
      pageType = 'radar';
    } else if (activeSection === 'aqi' || path.includes('aqi')) {
      pageType = 'aqi';
    } else if (activeSection === 'forecasts' || path.includes('weather')) {
      pageType = 'forecast';
    }

    updateSeoMetadata({
      cityName: isHome ? 'India' : currentCity.name,
      stateName: isHome ? 'India' : currentCity.state,
      lat: currentCity.lat,
      lon: currentCity.lon,
      pageType,
      canonicalPath: isHome ? '/' : `${path}/`,
    });
  }, [currentCity, activeSection]);

  // Load Weather & AQI Telemetry
  const loadCityData = useCallback(async (city: City) => {
    setIsRefreshing(true);
    try {
      const [weatherRes, aqiRes] = await Promise.allSettled([
        fetchCityWeather(city),
        fetchCityAQI(city),
      ]);

      if (weatherRes.status === 'fulfilled') {
        setCurrentWeather(weatherRes.value.current);
        setHourlyForecast(weatherRes.value.hourly);
        setDailyForecast(weatherRes.value.daily);
        setMonthlyForecast(weatherRes.value.monthlyDaily);
      }

      if (aqiRes.status === 'fulfilled') {
        setAqiData(aqiRes.value);
      }
    } catch (err) {
      console.error('Error fetching data for', city.name, err);
    } finally {
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadCityData(currentCity);
  }, [currentCity, loadCityData]);

  // Preload live IMD METAR reports
  useEffect(() => {
    fetchIndianMetars()
      .then((reports) => {
        if (reports && reports.length > 0) {
          setAllMetars(reports);
        }
      })
      .catch((err) => console.error('Failed to preload IMD METARs:', err));
  }, []);

  const nearestMetarData = useMemo(() => {
    if (selectedMetarIcao && allMetars.length > 0) {
      const match = allMetars.find((m) => m.icaoId === selectedMetarIcao);
      if (match) return { report: match, distanceKm: 0 };
    }
    return findNearestMetarStation(currentCity.lat, currentCity.lon, allMetars);
  }, [currentCity, allMetars, selectedMetarIcao]);

  const handleSelectMetarStation = (icaoId: string) => {
    setSelectedMetarIcao(icaoId);
    const st = ICAO_MAP.get(icaoId);
    if (st) {
      const cityMatch = CITIES.find((c) => c.name.toLowerCase() === st.city.toLowerCase());
      if (cityMatch) setCurrentCity(cityMatch);
    }
    setActiveSection('forecasts');
    setForecastTab('today');
  };

  // Handle URL Routing & Navigation Events
  useEffect(() => {
    const handleLocation = () => {
      const res = parseInitialRoute();
      setCurrentCity(res.city);
      setActiveSection(res.section);
      setForecastTab(res.tab);
      setComplianceTab(res.compliance);
    };

    handleLocation();
    window.addEventListener('popstate', handleLocation);
    return () => window.removeEventListener('popstate', handleLocation);
  }, []);

  const handleImproveLocation = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(async (pos) => {
      try {
        const detected = await reverseGeocodeGPS(pos.coords.latitude, pos.coords.longitude);
        setCurrentCity(detected);
      } catch {
        // Fallback silently if offline
      }
    });
  };

  const scrollToBriefing = () => {
    document.getElementById('daily-meteorological-briefing')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-white text-[#1f1f1f] flex flex-col md:flex-row">
      {/* Left Weather.com Sidebar Navigation */}
      <SidebarNav
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        tempUnit={tempUnit}
        onToggleTempUnit={() => setTempUnit((u) => (u === 'C' ? 'F' : 'C'))}
        onSelectTempUnit={setTempUnit}
        windUnit={windUnit}
        onSelectWindUnit={setWindUnit}
        onOpenCompliance={(tab) => setComplianceTab(tab)}
        onScrollToBriefing={scrollToBriefing}
      />

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col pb-20 md:pb-0">
        {/* Floating Location & Forecast Sub-Tab Pill Bar */}
        <TopBarPills
          currentCity={currentCity}
          onSelectCity={setCurrentCity}
          activeSection={activeSection}
          forecastTab={forecastTab}
          onSelectForecastTab={setForecastTab}
          onSelectSection={setActiveSection}
          tempUnit={tempUnit}
          onToggleTempUnit={() => setTempUnit((u) => (u === 'C' ? 'F' : 'C'))}
          onRefresh={() => loadCityData(currentCity)}
          isRefreshing={isRefreshing}
        />

        {/* Page View Area (Docked seamlessly to left panel with responsive viewport padding) */}
        <main className="flex-1 w-full max-w-[1540px] px-3.5 sm:px-8 lg:px-10 pt-3 sm:pt-4 pb-8 sm:pb-12 space-y-8 sm:space-y-10">
          {activeSection === 'forecasts' && forecastTab === 'today' && (
            <TodayView
              currentCity={currentCity}
              current={currentWeather}
              hourly={hourlyForecast}
              daily={dailyForecast}
              aqiData={aqiData}
              tempUnit={tempUnit}
              windUnit={windUnit}
              nearestMetar={nearestMetarData?.report || null}
              nearestMetarDistanceKm={nearestMetarData?.distanceKm}
              onOpenTenDay={() => setForecastTab('tenday')}
              onOpenHourly={() => setForecastTab('hourly')}
              onOpenRadar={() => setActiveSection('radar')}
              onOpenAqi={() => setActiveSection('aqi')}
              onOpenSources={() => setActiveSection('sources')}
              onSelectMetarStation={handleSelectMetarStation}
              onImproveLocation={handleImproveLocation}
            />
          )}

          {activeSection === 'forecasts' && forecastTab === 'hourly' && (
            <HourlyView
              currentCity={currentCity}
              hourly={hourlyForecast}
              tempUnit={tempUnit}
              updatedAt={currentWeather?.updatedAt}
              onImproveLocation={handleImproveLocation}
            />
          )}

          {activeSection === 'forecasts' && forecastTab === 'tenday' && (
            <TenDayView
              currentCity={currentCity}
              daily={dailyForecast}
              tempUnit={tempUnit}
              updatedAt={currentWeather?.updatedAt}
              onImproveLocation={handleImproveLocation}
            />
          )}

          {activeSection === 'forecasts' && forecastTab === 'monthly' && (
            <MonthlyView
              currentCity={currentCity}
              monthlyDaily={monthlyForecast}
              tempUnit={tempUnit}
              updatedAt={currentWeather?.updatedAt}
              onImproveLocation={handleImproveLocation}
            />
          )}

          {activeSection === 'radar' && (
            <RadarScanner
              currentCity={currentCity}
              currentWeather={currentWeather}
              onSelectCity={setCurrentCity}
            />
          )}

          {activeSection === 'aqi' && (
            <AqiView
              currentCity={currentCity}
              aqiData={aqiData}
              onSelectCity={setCurrentCity}
              onViewForecast={() => {
                setActiveSection('forecasts');
                setForecastTab('today');
              }}
            />
          )}

          {activeSection === 'sources' && (
            <LiveSourcesHub
              onSelectStation={handleSelectMetarStation}
              onOpenRadar={() => setActiveSection('radar')}
            />
          )}
        </main>

        {/* Clean Weather.com Light Editorial Footer */}
        <footer className="mt-auto border-t border-gray-200 bg-[#F4F5F7] py-8 text-[13.5px] sm:text-[14px] text-[#4B5563]">
          <div className="w-full max-w-[1540px] px-3.5 sm:px-8 lg:px-10 flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
              <div className="w-6 h-6 rounded bg-[#003399] flex items-center justify-center text-white font-black text-[11px] shadow-sm">
                WS
              </div>
              <span className="font-extrabold text-[#1f1f1f]">Weather Spectrum</span>
              <span>·</span>
              <span>
                Founded by <strong className="text-[#1f1f1f]">Seetaramjee Kethavarapu</strong> (IAF Retd. Meteorologist)
              </span>
              <span className="hidden sm:inline">·</span>
              <span>Anakapalle, Andhra Pradesh</span>
              <span className="hidden md:inline">·</span>
              <span className="text-[12.5px] text-[#4B5563]">
                Forecast data adapted from ECMWF IFS Open Data (CC BY 4.0).
              </span>
            </div>

            <div className="flex items-center gap-3 sm:gap-5 flex-wrap justify-center font-medium">
              <a
                href="/about/"
                onClick={(e) => { e.preventDefault(); setComplianceTab('about'); }}
                className="hover:text-[#1B4DE4] cursor-pointer min-h-[44px] inline-flex items-center px-2 py-1"
              >
                About &amp; Methodology
              </a>
              <a
                href="/contact/"
                onClick={(e) => { e.preventDefault(); setComplianceTab('contact'); }}
                className="hover:text-[#1B4DE4] cursor-pointer min-h-[44px] inline-flex items-center px-2 py-1"
              >
                Contact
              </a>
              <a
                href="/privacy/"
                onClick={(e) => { e.preventDefault(); setComplianceTab('privacy'); }}
                className="hover:text-[#1B4DE4] cursor-pointer min-h-[44px] inline-flex items-center px-2 py-1"
              >
                Privacy Policy
              </a>
              <a
                href="/terms/"
                onClick={(e) => { e.preventDefault(); setComplianceTab('terms'); }}
                className="hover:text-[#1B4DE4] cursor-pointer min-h-[44px] inline-flex items-center px-2 py-1"
              >
                Terms of Service
              </a>
            </div>
          </div>
        </footer>
      </div>

      {complianceTab && (
        <ComplianceModal
          isOpen={Boolean(complianceTab)}
          onClose={() => setComplianceTab(null)}
          defaultTab={complianceTab}
        />
      )}


    </div>
  );
}
