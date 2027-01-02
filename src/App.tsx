import React, { useState, useEffect, useCallback, useMemo, lazy, Suspense } from 'react';
import { SidebarNav, NavSection } from './components/SidebarNav';
import { TopBarPills, ForecastSubTab } from './components/TopBarPills';
import { TodayView } from './components/TodayView';
import { CookieConsentBanner } from './components/CookieConsentBanner';
const HourlyView = lazy(() => import('./components/HourlyView').then((m) => ({ default: m.HourlyView })));
const TenDayView = lazy(() => import('./components/TenDayView').then((m) => ({ default: m.TenDayView })));
const MonthlyView = lazy(() => import('./components/MonthlyView').then((m) => ({ default: m.MonthlyView })));
const RadarScanner = lazy(() => import('./components/RadarScanner').then((m) => ({ default: m.RadarScanner })));
const AqiView = lazy(() => import('./components/AqiView').then((m) => ({ default: m.AqiView })));
const LiveSourcesHub = lazy(() => import('./components/LiveSourcesHub').then((m) => ({ default: m.LiveSourcesHub })));
const ComplianceModal = lazy(() => import('./components/ComplianceModal').then((m) => ({ default: m.ComplianceModal })));
import { City, CurrentWeather, DailyForecast, HourlyForecast, AQIItem, WindUnit } from './types/weather';
import { CITIES } from './data/cities';
import { fetchCityWeather, readCachedCityWeather } from './services/weatherApi';
import { fetchCityAQI } from './services/aqiApi';
import { reverseGeocodeGPS } from './services/geocodingApi';
import { updateSeoMetadata } from './services/seoHeadManager';

const CITY_SLUG_ALIASES: Record<string, string> = {
  visakhapatnam: 'vizag',
  bengaluru: 'bangalore',
  madras: 'chennai',
  bombay: 'mumbai',
  calcutta: 'kolkata',
  gurgaon: 'gurgaon-gurugram',
  gurugram: 'gurgaon-gurugram',
  allahabad: 'allahabad-prayagraj',
  prayagraj: 'allahabad-prayagraj',
  ooty: 'udhagamandalam-ooty',
  udhagamandalam: 'udhagamandalam-ooty',
  kalpetta: 'wayanad-kalpetta',
  wayanad: 'wayanad-kalpetta',
};

function parseInitialRoute(): {
  city: City;
  section: NavSection;
  tab: ForecastSubTab;
  compliance: 'privacy' | 'terms' | 'about' | 'contact' | null;
  isInvalidCity: boolean;
} {
  const defaultCity = CITIES.find((c) => c.id === 'chennai') || CITIES[0];
  if (typeof window === 'undefined') {
    return { city: defaultCity, section: 'forecasts', tab: 'today', compliance: null, isInvalidCity: false };
  }
  const rawPath = window.location.pathname;
  const path = rawPath.replace(/\/+$/, '') || '/';

  // Custom location query params (?city=...&lat=...&lon=...)
  const searchParams = new URLSearchParams(window.location.search);
  const qLat = parseFloat(searchParams.get('lat') || '');
  const qLon = parseFloat(searchParams.get('lon') || '');
  const qCity = searchParams.get('city');
  if (path === '/' && Number.isFinite(qLat) && Number.isFinite(qLon)) {
    const matched = CITIES.find((c) => c.name.toLowerCase() === (qCity || '').toLowerCase());
    if (matched) {
      return { city: matched, section: 'forecasts', tab: 'today', compliance: null, isInvalidCity: false };
    }
    return {
      city: {
        id: `custom-${qLat.toFixed(3)}-${qLon.toFixed(3)}`,
        name: qCity || `Location (${qLat.toFixed(2)}°N, ${qLon.toFixed(2)}°E)`,
        state: 'India',
        region: 'Central',
        lat: qLat,
        lon: qLon,
        url: window.location.search ? `/${window.location.search}` : '/',
        isCustomLocation: true,
      },
      section: 'forecasts',
      tab: 'today',
      compliance: null,
      isInvalidCity: false,
    };
  }

  if (path === '/' || path === '' || path === '/index.html' || path.endsWith('/index.html')) {
    return { city: defaultCity, section: 'forecasts', tab: 'today', compliance: null, isInvalidCity: false };
  }

  if (path === '/weather' || path === '/forecasts') {
    return { city: defaultCity, section: 'forecasts', tab: 'today', compliance: null, isInvalidCity: false };
  }
  if (path === '/radar') {
    return { city: defaultCity, section: 'radar', tab: 'today', compliance: null, isInvalidCity: false };
  }
  if (path === '/aqi') {
    return { city: defaultCity, section: 'aqi', tab: 'today', compliance: null, isInvalidCity: false };
  }

  if (path === '/about' || path === '/methodology' || path === '/data-sources' || path === '/editorial-policy') {
    return { city: defaultCity, section: 'forecasts', tab: 'today', compliance: 'about', isInvalidCity: false };
  }
  if (path === '/contact') {
    return { city: defaultCity, section: 'forecasts', tab: 'today', compliance: 'contact', isInvalidCity: false };
  }
  if (path === '/privacy' || path === '/privacy-policy') {
    return { city: defaultCity, section: 'forecasts', tab: 'today', compliance: 'privacy', isInvalidCity: false };
  }
  if (path === '/terms' || path === '/terms-of-service') {
    return { city: defaultCity, section: 'forecasts', tab: 'today', compliance: 'terms', isInvalidCity: false };
  }

  if (path.includes('cyclone')) {
    return { city: defaultCity, section: 'radar', tab: 'today', compliance: null, isInvalidCity: false };
  }

  // Matches /weather/city-slug or /weather/city-slug/hourly, /weather/city-slug/10-day
  const weatherMatch = path.match(/^\/weather\/([a-z0-9-]+)(?:\/([a-z0-9-]+))?$/i);
  if (weatherMatch) {
    const rawSlug = weatherMatch[1].toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    const slug = CITY_SLUG_ALIASES[rawSlug] || rawSlug;
    const sub = (weatherMatch[2] || '').toLowerCase();

    const city = CITIES.find((c) => c.id === slug || c.name.toLowerCase() === slug.replace(/-/g, ' '));
    const qTab = (searchParams.get('tab') || '').toLowerCase();
    const initialSection: NavSection = qTab === 'radar' ? 'radar' : qTab === 'aqi' ? 'aqi' : 'forecasts';
    const tab: ForecastSubTab = sub === 'hourly' ? 'hourly' : (sub === '10-day' || sub === 'tenday') ? 'tenday' : sub === 'monthly' ? 'monthly' : 'today';
    if (!city) {
      const name = slug.split('-').map(s => s.charAt(0).toUpperCase() + s.slice(1)).join(' ');
      return {
        city: { id: slug, name, state: 'Unknown Station', lat: NaN, lon: NaN, region: 'Central', isCustomLocation: true },
        section: initialSection,
        tab,
        compliance: null,
        isInvalidCity: true,
      };
    }
    return { city, section: initialSection, tab, compliance: null, isInvalidCity: false };
  }

  // Matches /radar/city-slug
  const radarMatch = path.match(/^\/radar\/([a-z0-9-]+)$/i);
  if (radarMatch) {
    const rawSlug = radarMatch[1].toLowerCase();
    const slug = CITY_SLUG_ALIASES[rawSlug] || rawSlug;
    const city = CITIES.find((c) => c.id === slug || c.name.toLowerCase() === slug.replace(/-/g, ' '));
    if (!city) {
      const name = slug.split('-').map(s => s.charAt(0).toUpperCase() + s.slice(1)).join(' ');
      return {
        city: { id: slug, name, state: 'Unknown Station', lat: NaN, lon: NaN, region: 'Central', isCustomLocation: true },
        section: 'radar',
        tab: 'today',
        compliance: null,
        isInvalidCity: true,
      };
    }
    return { city, section: 'radar', tab: 'today', compliance: null, isInvalidCity: false };
  }

  // Matches /aqi/city-slug
  const aqiMatch = path.match(/^\/aqi\/([a-z0-9-]+)$/i);
  if (aqiMatch) {
    const rawSlug = aqiMatch[1].toLowerCase();
    const slug = CITY_SLUG_ALIASES[rawSlug] || rawSlug;
    const city = CITIES.find((c) => c.id === slug || c.name.toLowerCase() === slug.replace(/-/g, ' '));
    if (!city) {
      const name = slug.split('-').map(s => s.charAt(0).toUpperCase() + s.slice(1)).join(' ');
      return {
        city: { id: slug, name, state: 'Unknown Station', lat: NaN, lon: NaN, region: 'Central', isCustomLocation: true },
        section: 'aqi',
        tab: 'today',
        compliance: null,
        isInvalidCity: true,
      };
    }
    return { city, section: 'aqi', tab: 'today', compliance: null, isInvalidCity: false };
  }

  return { city: defaultCity, section: 'forecasts', tab: 'today', compliance: null, isInvalidCity: false };
}

export default function App() {
  const initial = useMemo(() => parseInitialRoute(), []);
  const initialCached = useMemo(
    () => (initial.isInvalidCity ? null : readCachedCityWeather(initial.city)),
    [initial]
  );
  const [currentCity, setCurrentCity] = useState<City>(initial.city);
  const [activeSection, setActiveSection] = useState<NavSection>(initial.section);
  const [forecastTab, setForecastTab] = useState<ForecastSubTab>(initial.tab);
  const [tempUnit, setTempUnit] = useState<'C' | 'F'>('C');
  const [windUnit, setWindUnit] = useState<WindUnit>('km/h');
  const [currentWeather, setCurrentWeather] = useState<CurrentWeather | null>(initialCached?.current ?? null);
  const [hourlyForecast, setHourlyForecast] = useState<HourlyForecast[]>(initialCached?.hourly ?? []);
  const [dailyForecast, setDailyForecast] = useState<DailyForecast[]>(initialCached?.daily ?? []);
  const [monthlyForecast, setMonthlyForecast] = useState<DailyForecast[]>(initialCached?.monthlyDaily ?? []);
  const [aqiData, setAqiData] = useState<AQIItem | null>(null);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [weatherError, setWeatherError] = useState<boolean>(false);
  const [isInvalidCity, setIsInvalidCity] = useState<boolean>(initial.isInvalidCity);
  const [complianceTab, setComplianceTab] = useState<'privacy' | 'terms' | 'about' | 'contact' | null>(initial.compliance);
  const [showCookiePrefs, setShowCookiePrefs] = useState<boolean>(false);

  // Dynamic SEO & Metadata Synchronization
  useEffect(() => {
    const rawPath = window.location.pathname;
    const path = rawPath.replace(/\/+$/, '') || '/';
    const isHome = path === '/' || path === '' || path === '/index.html' || path.endsWith('/index.html');

    // Only the SPA-driven routes (home + section hubs + city pages) get runtime
    // SEO updates. Pre-rendered content pages (/about/, /radar-status/, /delhi-fog/,
    // /insights/, ...) already ship correct head tags and must not be overwritten.
    const isDynamicSeoRoute = isHome || /^\/(weather|radar|aqi)(\/|$)/.test(path);
    if (!isDynamicSeoRoute) {
      return;
    }

    // pageType is derived from the URL only (never from the active tab), so the
    // head tags always stay consistent with the canonical URL Google indexes.
    let pageType: 'forecast' | 'radar' | 'aqi' | 'cyclone' | 'about' | 'contact' | 'home' = 'home';
    if (isHome) {
      pageType = 'home';
    } else if (path.startsWith('/aqi')) {
      pageType = 'aqi';
    } else if (path.startsWith('/radar')) {
      pageType = 'radar';
    } else {
      pageType = 'forecast';
    }

    const validCityCoords = Number.isFinite(currentCity.lat) && Number.isFinite(currentCity.lon);
    updateSeoMetadata({
      cityName: isHome ? 'India' : currentCity.name,
      stateName: isHome ? 'India' : currentCity.state,
      lat: validCityCoords ? currentCity.lat : 20.59,
      lon: validCityCoords ? currentCity.lon : 78.96,
      pageType,
      canonicalPath: isHome ? '/' : `${path}/`,
      noindex: !isHome && (!validCityCoords || Boolean(currentCity.isCustomLocation)),
    });
  }, [currentCity]);

  // Load Weather & AQI Telemetry
  const loadCityData = useCallback(async (city: City) => {
    if (!Number.isFinite(city.lat) || !Number.isFinite(city.lon)) {
      setCurrentWeather(null);
      setHourlyForecast([]);
      setDailyForecast([]);
      setMonthlyForecast([]);
      setAqiData(null);
      setWeatherError(true);
      setIsRefreshing(false);
      return;
    }

    const cached = readCachedCityWeather(city);
    if (cached) {
      setCurrentWeather(cached.current);
      setHourlyForecast(cached.hourly);
      setDailyForecast(cached.daily);
      setMonthlyForecast(cached.monthlyDaily);
    } else {
      setCurrentWeather(null);
      setHourlyForecast([]);
      setDailyForecast([]);
      setMonthlyForecast([]);
    }

    setWeatherError(false);
    setIsRefreshing(true);

    // Fetch AQI independently so slow /api/aqi never blocks weather rendering
    fetchCityAQI(city)
      .then((aqi) => {
        setAqiData(aqi);
      })
      .catch(() => {});

    try {
      const weather = await fetchCityWeather(city);
      setCurrentWeather(weather.current);
      setHourlyForecast(weather.hourly);
      setDailyForecast(weather.daily);
      setMonthlyForecast(weather.monthlyDaily);
      setWeatherError(false);
    } catch (err) {
      console.error('Error fetching data for', city.name, err);
      if (!cached) setWeatherError(true);
    } finally {
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadCityData(currentCity);
  }, [currentCity, loadCityData]);

  // Handle URL Routing & Navigation Events
  useEffect(() => {
    const handleLocation = () => {
      const res = parseInitialRoute();
      setCurrentCity(res.city);
      setActiveSection(res.section);
      setForecastTab(res.tab);
      setComplianceTab(res.compliance);
      setIsInvalidCity(res.isInvalidCity);
    };

    handleLocation();
    window.addEventListener('popstate', handleLocation);
    return () => window.removeEventListener('popstate', handleLocation);
  }, []);

  const syncSectionUrl = (city: City, section: NavSection) => {
    try {
      if (city.isCustomLocation && city.url) {
        window.history.pushState(null, '', city.url);
        return;
      }
      const nextUrl =
        section === 'radar'
          ? `/radar/${city.id}/`
          : section === 'aqi'
            ? `/aqi/${city.id}/`
            : section === 'forecasts'
              ? `/weather/${city.id}/`
              : window.location.pathname;
      if (nextUrl !== window.location.pathname) {
        window.history.pushState(null, '', nextUrl);
      }
    } catch {
      // Ignore restricted history state
    }
  };

  const handleSelectCity = (city: City) => {
    setIsInvalidCity(false);
    syncSectionUrl(city, activeSection);
    setCurrentCity(city);
  };

  const handleSelectSection = (section: NavSection) => {
    setActiveSection(section);
    if (!isInvalidCity && !currentCity.isCustomLocation && window.location.pathname !== '/') {
      syncSectionUrl(currentCity, section);
    }
  };

  const handleImproveLocation = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(async (pos) => {
      try {
        const detected = await reverseGeocodeGPS(pos.coords.latitude, pos.coords.longitude);
        handleSelectCity(detected);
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
        onSelectSection={handleSelectSection}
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
          onSelectCity={handleSelectCity}
          activeSection={activeSection}
          forecastTab={forecastTab}
          onSelectForecastTab={setForecastTab}
          onSelectSection={handleSelectSection}
          tempUnit={tempUnit}
          onToggleTempUnit={() => setTempUnit((u) => (u === 'C' ? 'F' : 'C'))}
          onRefresh={() => loadCityData(currentCity)}
          isRefreshing={isRefreshing}
        />

        {/* Page View Area (Docked seamlessly to left panel with responsive viewport padding) */}
        <main className="flex-1 w-full max-w-[1540px] px-3.5 sm:px-8 lg:px-10 pt-3 sm:pt-4 pb-8 sm:pb-12 space-y-8 sm:space-y-10">
          {isInvalidCity && (
            <section className="rounded-2xl border border-amber-200 bg-amber-50 p-6 space-y-3">
              <h1 className="text-2xl font-bold text-[#1f1f1f]">Station Not Found: {currentCity.name}</h1>
              <p className="text-sm text-[#4B5563]">
                No cached meteorological telemetry exists for this path. Select one of our 350+ monitored Indian cities below.
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                <a href="/weather/" className="px-4 py-2 rounded-xl bg-[#1B4DE4] text-white text-xs font-semibold">Browse All Cities</a>
                <a href="/radar/" className="px-4 py-2 rounded-xl bg-white border border-gray-200 text-[#1f1f1f] text-xs font-semibold">Live India Rain Map</a>
              </div>
            </section>
          )}

          {!isInvalidCity && activeSection === 'forecasts' && forecastTab === 'today' && (
            <TodayView
              currentCity={currentCity}
              current={currentWeather}
              hourly={hourlyForecast}
              daily={dailyForecast}
              aqiData={aqiData}
              tempUnit={tempUnit}
              windUnit={windUnit}
              isLoading={isRefreshing}
              telemetryUnavailable={weatherError}
              onOpenTenDay={() => setForecastTab('tenday')}
              onOpenHourly={() => setForecastTab('hourly')}
              onOpenRadar={() => handleSelectSection('radar')}
              onOpenAqi={() => handleSelectSection('aqi')}
              onImproveLocation={handleImproveLocation}
            />
          )}

          {!isInvalidCity && activeSection === 'forecasts' && forecastTab === 'hourly' && (
            <Suspense fallback={null}>
              <HourlyView
                currentCity={currentCity}
                hourly={hourlyForecast}
                tempUnit={tempUnit}
                updatedAt={currentWeather?.updatedAt}
                onImproveLocation={handleImproveLocation}
              />
            </Suspense>
          )}

          {!isInvalidCity && activeSection === 'forecasts' && forecastTab === 'tenday' && (
            <Suspense fallback={null}>
              <TenDayView
                currentCity={currentCity}
                daily={dailyForecast}
                tempUnit={tempUnit}
                updatedAt={currentWeather?.updatedAt}
                onImproveLocation={handleImproveLocation}
              />
            </Suspense>
          )}

          {!isInvalidCity && activeSection === 'forecasts' && forecastTab === 'monthly' && (
            <Suspense fallback={null}>
              <MonthlyView
                currentCity={currentCity}
                monthlyDaily={monthlyForecast}
                tempUnit={tempUnit}
                updatedAt={currentWeather?.updatedAt}
                onImproveLocation={handleImproveLocation}
              />
            </Suspense>
          )}

          {!isInvalidCity && activeSection === 'radar' && (
            <Suspense fallback={null}>
              <RadarScanner
                currentCity={currentCity}
                currentWeather={currentWeather}
                onSelectCity={handleSelectCity}
                initialMode="past"
              />
            </Suspense>
          )}

          {!isInvalidCity && activeSection === 'aqi' && (
            <Suspense fallback={null}>
              <AqiView
                currentCity={currentCity}
                aqiData={aqiData}
                onViewForecast={() => {
                  handleSelectSection('forecasts');
                  setForecastTab('today');
                }}
              />
            </Suspense>
          )}

          {!isInvalidCity && activeSection === 'sources' && (
            <Suspense fallback={null}>
              <LiveSourcesHub
                onOpenRadar={() => handleSelectSection('radar')}
              />
            </Suspense>
          )}
        </main>

        {/* Clean Weather.com Light Editorial Footer */}
        <footer className="mt-auto border-t border-gray-200 bg-[#F4F5F7] py-8 text-[13.5px] sm:text-[14px] text-[#4B5563]">
          <div className="w-full max-w-[1540px] px-3.5 sm:px-8 lg:px-10 flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
              <img
                src="/logo-mark.svg"
                alt=""
                width={26}
                height={26}
                className="w-6.5 h-6.5 shrink-0"
              />
              <span className="font-extrabold text-[#1f1f1f]">Weather Spectrum</span>
              <span>·</span>
              <span>
                Founded by <strong className="text-[#1f1f1f]">Seetaramjee Kethavarapu</strong> (IAF Retd. Meteorologist)
              </span>
              <span className="hidden sm:inline">·</span>
              <span>Chennai, Tamil Nadu</span>
              <span className="hidden md:inline">·</span>
              <span className="text-[12.5px] text-[#4B5563]">
                Forecast data adapted from MET Norway Locationforecast 2.0 (CC BY 4.0).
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
                href="/verification/"
                className="hover:text-[#1B4DE4] cursor-pointer min-h-[44px] inline-flex items-center px-2 py-1"
              >
                Verification
              </a>
              <a
                href="/terms/"
                onClick={(e) => { e.preventDefault(); setComplianceTab('terms'); }}
                className="hover:text-[#1B4DE4] cursor-pointer min-h-[44px] inline-flex items-center px-2 py-1"
              >
                Terms of Service
              </a>
              <button
                type="button"
                onClick={() => setShowCookiePrefs(true)}
                className="hover:text-[#1B4DE4] cursor-pointer min-h-[44px] inline-flex items-center px-2 py-1"
              >
                Cookie Preferences
              </button>
            </div>
          </div>
        </footer>
      </div>

      {complianceTab && (
        <Suspense fallback={null}>
          <ComplianceModal
            isOpen={Boolean(complianceTab)}
            onClose={() => setComplianceTab(null)}
            defaultTab={complianceTab}
          />
        </Suspense>
      )}


      <CookieConsentBanner
        forceOpen={showCookiePrefs}
        onClose={() => setShowCookiePrefs(false)}
      />

    </div>
  );
}
