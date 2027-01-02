import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const HOST = 'https://weatherspectrum.in';
const PUBLIC_DIR = path.resolve(__dirname, '../public');

interface EeatPageConfig {
  slug: string;
  title: string;
  description: string;
  h1: string;
  schemaType?: string;
  categoryBadge?: string;
  publishedDate?: string;
  datePublishedIso?: string;
  dateModifiedIso?: string;
  readTime?: string;
  breadcrumbs: { name: string; url: string }[];
  extraGraphNodes?: Record<string, unknown>[];
  contentHtml: string;
}

const pages: EeatPageConfig[] = [
  // ==========================================
  // 1. ABOUT FOUNDER & MISSION (HUMAN STORY)
  // ==========================================
  {
    slug: 'about',
    schemaType: 'AboutPage',
    title: 'About Seetaramjee Kethavarapu | Weather Spectrum',
    description: 'Meet the founder of Weather Spectrum: 20+ years of Indian Air Force operational weather forecasting behind an independent radar portal.',
    h1: 'From Indian Air Force Weather Briefings to Weather Spectrum',
    categoryBadge: 'Founder Narrative & Mission',
    publishedDate: 'November 2026',
    readTime: '6 min read',
    breadcrumbs: [
      { name: 'Home', url: `${HOST}/` },
      { name: 'About', url: `${HOST}/about/` }
    ],
    contentHtml: `
      <section class="space-y-4 text-base text-[#2d3748] leading-relaxed">
        <p class="font-serif text-lg text-[#1a202c] leading-relaxed italic">
          "When you brief a fighter pilot or transport aircrew before a sortie, you cannot show them a cute animated cloud icon with a 40% probability tag. You have to tell them exactly where the thunderstorm tops are reaching 45,000 feet, what the crosswind shear is over the runway threshold, and whether that squall line will hit in 18 minutes or 40 minutes."
        </p>

        <h2 class="text-xl font-bold text-[#1f1f1f] pt-4">Who I Am: Two Decades in Military Meteorology</h2>
        <p>
          My name is <strong>Seetaramjee Kethavarapu</strong>. I hold a Master of Science (M.Sc.) in Physics and spent over 20 years serving as an operational meteorologist in the <strong>Indian Air Force (IAF)</strong>.
        </p>
        <p>
          During my military career, I was stationed across diverse geographic terrains of India—from active coastal airbases along the Bay of Bengal and Arabian Sea to high-altitude forward posts and the vast heat plains of central India. My daily responsibility was synoptic surface analysis, upper-air radiosonde balloon soundings, Doppler weather radar interpretation, and mission-critical flight route forecasts.
        </p>
        <p>
          In military aviation, precision is not a luxury. If your forecast misses a low-level wind shear or severe downdraft, you risk human lives and multi-million-dollar defense aircraft. That experience conditioned me to respect atmospheric physics over guesswork.
        </p>

        <h2 class="text-xl font-bold text-[#1f1f1f] pt-4">Why I Built Weather Spectrum (Headquartered in Chennai)</h2>
        <p>
          I hail from <strong>Anakapalle, in the Visakhapatnam district of Andhra Pradesh</strong>, and <strong>Weather Spectrum is headquartered in Chennai, Tamil Nadu</strong>. Living and serving along the storm-prone east coast of India, I have seen firsthand how monsoonal depressions, flash cloudbursts, and Bay of Bengal cyclones affect daily life, coastal industry, energy grids, and transport.
        </p>
        <p>
          I noticed a glaring problem with the weather information available to everyday citizens:
        </p>
        <ul class="space-y-2 list-disc list-inside bg-gray-50 p-4 rounded-xl border border-gray-200 text-sm">
          <li><strong>Smartphone apps were bloated:</strong> Full of gambling ads, video autoplay popups, and clickbait headlines designed to manufacture panic.</li>
          <li><strong>Forecasts were computerized hallucinations:</strong> Automated apps merely regurgitate global numerical models that run 12,000 km away in Europe or the US, with zero local calibration for Indian microclimates. That is why an app frequently shows "heavy rain" on a clear sunny day in Hyderabad, or misses a localized 60 mm thunderstorm in Chennai.</li>
          <li><strong>Raw physics fields were obscured:</strong> Everyday users and operators rarely got clean, commercial-safe access to raw numerical grids, satellite IR cloud tops, and airport METAR observations without paywalls or opaque black-box scores.</li>
        </ul>
        <p>
          I decided to build <strong>Weather Spectrum</strong> as an independent, transparent meteorological platform. Our production stack assimilates verified, commercially unrestricted open feeds—<strong>NOAA GFS 0.25°</strong>, <strong>NOAA GEFS 0.5°</strong>, <strong>MET Norway Locationforecast 2.0 (CC BY 4.0)</strong>, <strong>EUMETSAT Meteosat-9 IODC infrared satellite imagery</strong>, <strong>NASA GMAO GEOS-CF v2</strong> air quality chemistry forecasts (scored on India’s official CPCB NAQI scale), <strong>all active Indian ICAO airport METARs</strong> (<code>VA/VE/VI/VO</code>, ~68+ live via full-India bounding box) via WMO GTS / NOAA AviationWeather, and <strong>NOAA NHC / NASA EONET</strong> storm feeds—while cross-referencing official bulletins from the India Meteorological Department (IMD).
        </p>

        <h2 class="text-xl font-bold text-[#1f1f1f] pt-4">My Core Commitments to You</h2>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          <div class="p-4 rounded-xl border border-gray-200 bg-white shadow-sm space-y-2">
            <h3 class="font-bold text-[#003399]">1. Zero Clickbait Panic</h3>
            <p class="text-sm text-gray-600">We never write sensational headlines about routine depressions. When a storm is coming, we provide calibrated wind speeds, landfall coordinates, and storm surge estimates based on verified synoptic charts.</p>
          </div>
          <div class="p-4 rounded-xl border border-gray-200 bg-white shadow-sm space-y-2">
            <h3 class="font-bold text-[#003399]">2. Scientific &amp; Licensing Transparency</h3>
            <p class="text-sm text-gray-600">We distinguish clearly between numerical model forecasts, satellite imagery, and station observations—and publish the exact upstream license (Public Domain / CC BY 4.0 / EUMETSAT Open) behind every feed.</p>
          </div>
          <div class="p-4 rounded-xl border border-gray-200 bg-white shadow-sm space-y-2">
            <h3 class="font-bold text-[#003399]">3. Airport Ground-Truth Cross-Checking</h3>
            <p class="text-sm text-gray-600">We expose live WMO GTS airport METAR observations across active Indian aerodromes (VA/VE/VI/VO, ~68+ reporting live) alongside model grids, so users and operators can compare forecasts against real surface weather.</p>
          </div>
          <div class="p-4 rounded-xl border border-gray-200 bg-white shadow-sm space-y-2">
            <h3 class="font-bold text-[#003399]">4. Public Service Accessibility</h3>
            <p class="text-sm text-gray-600">Our core web tools—live NWP rain/wind maps, city forecasts, modelled AQI indices, and public-domain storm tracking—remain free and open without registration or ads.</p>
          </div>
        </div>
      </section>
    `
  },

  // ==========================================
  // 2. CONTACT OPERATIONS & OBSERVATORY
  // ==========================================
  {
    slug: 'contact',
    schemaType: 'ContactPage',
    title: 'Contact Weather Spectrum | Meteorological Operations',
    description: 'Get in touch directly with founder Seetaramjee Kethavarapu and the Weather Spectrum meteorological headquarters in Chennai, Tamil Nadu.',
    h1: 'Contact Weather Spectrum Operations',
    categoryBadge: 'Operational Inquiries & Support',
    publishedDate: 'November 2026',
    readTime: '2 min read',
    breadcrumbs: [
      { name: 'Home', url: `${HOST}/` },
      { name: 'Contact', url: `${HOST}/contact/` }
    ],
    contentHtml: `
      <section class="space-y-6 text-base text-[#2d3748] leading-relaxed">
        <p>
          Whether you are a researcher looking for historical radar comparisons, a farmer seeking seasonal precipitation clarity, an educator teaching atmospheric science, or a coastal resident with questions about a local storm, we welcome your message.
        </p>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
          <!-- Contact Details Card -->
          <div class="p-6 rounded-2xl bg-gray-50 border border-gray-200 space-y-4">
            <h2 class="text-lg font-bold text-[#1f1f1f] flex items-center gap-2">
              <span>📍</span> Headquarters & Physical Station
            </h2>
            <div class="space-y-2 text-sm text-gray-700">
              <p><strong>Weather Spectrum Meteorological Observatory</strong></p>
              <p>Station Lead: Seetaramjee Kethavarapu (Veteran IAF Meteorologist)</p>
              <p>Chennai, Tamil Nadu</p>
              <p>PIN: 600001, India</p>
              <p class="text-xs text-gray-500 font-mono">Geographic Coordinates: 13.0827° N, 80.2707° E</p>
            </div>

            <div class="pt-4 border-t border-gray-200 space-y-2 text-sm">
              <div class="flex items-center gap-2">
                <span class="font-bold text-[#003399]">Direct Operations Email:</span>
                <!--email_off--><a href="mailto:contact@weatherspectrum.in" class="text-[#1B4DE4] hover:underline font-mono">contact@weatherspectrum.in</a><!--/email_off-->
              </div>
              <div class="flex items-center gap-2">
                <span class="font-bold text-[#003399]">Founder Personal Email:</span>
                <!--email_off--><a href="mailto:seetaramjee@weatherspectrum.in" class="text-[#1B4DE4] hover:underline font-mono">seetaramjee@weatherspectrum.in</a><!--/email_off-->
              </div>
              <p class="text-xs text-gray-500">We personally review and reply to all legitimate meteorological and technical inquiries within 24 to 48 hours.</p>
            </div>
          </div>

          <!-- Inquiries Scope Card -->
          <div class="p-6 rounded-2xl bg-blue-50/60 border border-blue-200 space-y-4">
            <h2 class="text-lg font-bold text-[#003399] flex items-center gap-2">
              <span>✉️</span> What We Can Help With
            </h2>
            <ul class="text-sm space-y-2.5 text-gray-700 list-disc list-inside">
              <li><strong>Data Provenance &amp; Licensing Clarifications:</strong> Questions about upstream open feeds (NOAA GFS/GEFS, MET Norway CC BY 4.0, NASA GEOS-CF v2, EUMETSAT IODC, WMO GTS METARs).</li>
              <li><strong>Operational Inquiries:</strong> Renewable energy forecasting discussions, maritime/coastal briefings, and aviation weather lectures.</li>
              <li><strong>Technical Bug Reports:</strong> Noticing an issue with data loading or geolocation? Let us know the browser and city so we can patch it immediately.</li>
            </ul>
          </div>
        </div>

        <p class="text-sm text-gray-700 leading-relaxed">
          <strong>Reporting a Forecast or Station Discrepancy?</strong> Please include the city name, the page URL (weather, map, or AQI), the observation time in IST, and your browser or device details. This helps us cross-check against NOAA GFS, MET Norway, NASA GEOS-CF v2, EUMETSAT IODC, and WMO GTS METAR feeds and resolve issues faster.
        </p>
      </section>
    `
  },

  // ==========================================
  // 3. BLOG HUB: INSIGHTS & ARTICLES
  // ==========================================
  {
    slug: 'insights',
    schemaType: 'CollectionPage',
    title: 'Meteorological Insights & Guides | Weather Spectrum',
    description: 'Practical meteorological guides and atmospheric science essays written by veteran Indian Air Force Meteorologist Seetaramjee Kethavarapu.',
    h1: 'Meteorological Insights & Weather Science',
    categoryBadge: 'Expert Articles & Guides',
    publishedDate: 'November 2026',
    readTime: 'Overview Hub',
    breadcrumbs: [
      { name: 'Home', url: `${HOST}/` },
      { name: 'Insights', url: `${HOST}/insights/` }
    ],
    contentHtml: `
      <section class="space-y-6">
        <p class="text-base text-[#4a5568] leading-relaxed max-w-3xl">
          Clear, practical explanations of Indian weather, radar physics, cyclone tracking, and urban air quality—written from real operational forecasting experience, not automated boilerplate.
        </p>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4">
          <!-- Article 1 -->
          <article class="p-6 rounded-2xl border border-gray-200 bg-white hover:border-[#1B4DE4] transition-colors flex flex-col justify-between space-y-4">
            <div class="space-y-2">
              <div class="flex items-center gap-2 text-xs text-[#003399] font-bold">
                <span>POLAR &amp; JET DYNAMICS</span>
                <span>·</span>
                <span class="text-gray-500 font-normal">8 min read</span>
              </div>
              <h2 class="text-lg font-bold text-[#1f1f1f] hover:text-[#1B4DE4]">
                <a href="/insights/polar-vortex-global-weather/">The Polar Wind Vortex: Stratospheric Physics and Global Weather Effects</a>
              </h2>
              <p class="text-sm text-gray-600 leading-relaxed">
                Why a strong polar vortex actually traps Arctic cold at the poles—and how planetary Rossby waves and Sudden Stratospheric Warming trigger wavy jet streams, severe winter freezes, and Eurasian weather shifts.
              </p>
            </div>
            <a href="/insights/polar-vortex-global-weather/" class="text-xs font-bold text-[#003399] hover:text-[#1B4DE4] inline-flex items-center gap-1">
              Read Scientific Analysis →
            </a>
          </article>

          <!-- Article 2 -->
          <article class="p-6 rounded-2xl border border-gray-200 bg-white hover:border-[#1B4DE4] transition-colors flex flex-col justify-between space-y-4">
            <div class="space-y-2">
              <div class="flex items-center gap-2 text-xs text-[#003399] font-bold">
                <span>AIR QUALITY & PHYSICS</span>
                <span>·</span>
                <span class="text-gray-500 font-normal">8 min read</span>
              </div>
              <h2 class="text-lg font-bold text-[#1f1f1f] hover:text-[#1B4DE4]">
                <a href="/insights/why-delhi-air-turns-toxic/">Why North India's Air Turns Toxic Every November: The Inversion Chamber</a>
              </h2>
              <p class="text-sm text-gray-600 leading-relaxed">
                It isn't just farm fires. Explore the synoptic boundary layer physics: how winter temperature inversions and zero horizontal ventilation trap emissions in a sealed atmospheric room.
              </p>
            </div>
            <a href="/insights/why-delhi-air-turns-toxic/" class="text-xs font-bold text-[#003399] hover:text-[#1B4DE4] inline-flex items-center gap-1">
              Read Analysis →
            </a>
          </article>

          <!-- Article 4 -->
          <article class="p-6 rounded-2xl border border-gray-200 bg-white hover:border-[#1B4DE4] transition-colors flex flex-col justify-between space-y-4">
            <div class="space-y-2">
              <div class="flex items-center gap-2 text-xs text-[#003399] font-bold">
                <span>MONSOON SCIENCE</span>
                <span>·</span>
                <span class="text-gray-500 font-normal">6 min read</span>
              </div>
              <h2 class="text-lg font-bold text-[#1f1f1f] hover:text-[#1B4DE4]">
                <a href="/insights/monsoon-rainfall-forecasting/">Why Forecasting Tropical Monsoon Rain is So Difficult</a>
              </h2>
              <p class="text-sm text-gray-600 leading-relaxed">
                Global supercomputers excel at synoptic scale systems, but fail on 10-kilometer convective thunderstorms. Why localized sea breezes create surprise rain in coastal Indian cities.
              </p>
            </div>
            <a href="/insights/monsoon-rainfall-forecasting/" class="text-xs font-bold text-[#003399] hover:text-[#1B4DE4] inline-flex items-center gap-1">
              Read Article →
            </a>
          </article>
          <!-- Article 5 -->
          <article class="p-6 rounded-2xl border border-gray-200 bg-white hover:border-[#1B4DE4] transition-colors flex flex-col justify-between space-y-4">
            <div class="space-y-2">
              <div class="flex items-center gap-2 text-xs text-[#003399] font-bold">
                <span>COASTAL METEOROLOGY</span>
                <span>·</span>
                <span class="text-gray-500 font-normal">7 min read</span>
              </div>
              <h2 class="text-lg font-bold text-[#1f1f1f] hover:text-[#1B4DE4]">
                <a href="/insights/sea-breeze-coastal-thunderstorms/">How Sea-Breeze Fronts Trigger Rain in Chennai, Mumbai &amp; Vizag</a>
              </h2>
              <p class="text-sm text-gray-600 leading-relaxed">
                Why coastal afternoons heat up quickly, how land-sea pressure gradients push humid marine air inland, and why thunderstorms often ignite sharply between 2 PM and 8 PM IST.
              </p>
            </div>
            <a href="/insights/sea-breeze-coastal-thunderstorms/" class="text-xs font-bold text-[#003399] hover:text-[#1B4DE4] inline-flex items-center gap-1">
              Read Guide →
            </a>
          </article>

          <!-- Article 6 -->
          <article class="p-6 rounded-2xl border border-gray-200 bg-white hover:border-[#1B4DE4] transition-colors flex flex-col justify-between space-y-4">
            <div class="space-y-2">
              <div class="flex items-center gap-2 text-xs text-[#003399] font-bold">
                <span>AVIATION METEOROLOGY</span>
                <span>·</span>
                <span class="text-gray-500 font-normal">7 min read</span>
              </div>
              <h2 class="text-lg font-bold text-[#1f1f1f] hover:text-[#1B4DE4]">
                <a href="/insights/how-to-read-metar-aviation-weather/">How to Read Indian Airport METAR Reports (VIDP, VOMM, VABB, VOBL)</a>
              </h2>
              <p class="text-sm text-gray-600 leading-relaxed">
                Step-by-step plain-language decoder for ICAO station codes, UTC timestamps, wind direction and gusts, visibility, cloud bases, dewpoint spread, and QNH altimeter settings.
              </p>
            </div>
            <a href="/insights/how-to-read-metar-aviation-weather/" class="text-xs font-bold text-[#003399] hover:text-[#1B4DE4] inline-flex items-center gap-1">
              Read Decoder →
            </a>
          </article>

          <!-- Article 7 -->
          <article class="p-6 rounded-2xl border border-gray-200 bg-white hover:border-[#1B4DE4] transition-colors flex flex-col justify-between space-y-4">
            <div class="space-y-2">
              <div class="flex items-center gap-2 text-xs text-[#003399] font-bold">
                <span>THERMAL COMFORT</span>
                <span>·</span>
                <span class="text-gray-500 font-normal">6 min read</span>
              </div>
              <h2 class="text-lg font-bold text-[#1f1f1f] hover:text-[#1B4DE4]">
                <a href="/insights/heat-index-wet-bulb-india-summers/">Heat Index vs Wet-Bulb Temperature: Summer Heat Stress in India</a>
              </h2>
              <p class="text-sm text-gray-600 leading-relaxed">
                Why 36°C in humid coastal cities can stress the body more than 43°C in dry interiors, and how relative humidity controls evaporative cooling from skin.
              </p>
            </div>
            <a href="/insights/heat-index-wet-bulb-india-summers/" class="text-xs font-bold text-[#003399] hover:text-[#1B4DE4] inline-flex items-center gap-1">
              Read Article →
            </a>
          </article>

          <!-- Article 8 -->
          <article class="p-6 rounded-2xl border border-gray-200 bg-white hover:border-[#1B4DE4] transition-colors flex flex-col justify-between space-y-4">
            <div class="space-y-2">
              <div class="flex items-center gap-2 text-xs text-[#003399] font-bold">
                <span>AIR QUALITY</span>
                <span>·</span>
                <span class="text-gray-500 font-normal">7 min read</span>
              </div>
              <h2 class="text-lg font-bold text-[#1f1f1f] hover:text-[#1B4DE4]">
                <a href="/insights/understanding-cpcb-naqi-pm25/">Understanding India&rsquo;s CPCB NAQI Scale: PM2.5, PM10 &amp; Categories</a>
              </h2>
              <p class="text-sm text-gray-600 leading-relaxed">
                Reference guide to India&rsquo;s 0–500 National Air Quality Index breakpoints, why the worst single pollutant sets the final score, and modelled GEOS-CF v2 limits.
              </p>
            </div>
            <a href="/insights/understanding-cpcb-naqi-pm25/" class="text-xs font-bold text-[#003399] hover:text-[#1B4DE4] inline-flex items-center gap-1">
              Read Guide →
            </a>
          </article>

          <!-- Article 9 -->
          <article class="p-6 rounded-2xl border border-gray-200 bg-white hover:border-[#1B4DE4] transition-colors flex flex-col justify-between space-y-4">
            <div class="space-y-2">
              <div class="flex items-center gap-2 text-xs text-[#003399] font-bold">
                <span>TROPICAL CYCLONES</span>
                <span>·</span>
                <span class="text-gray-500 font-normal">7 min read</span>
              </div>
              <h2 class="text-lg font-bold text-[#1f1f1f] hover:text-[#1B4DE4]">
                <a href="/insights/tropical-cyclone-categories-imd-bay-of-bengal/">Bay of Bengal Cyclone Categories &amp; IMD Port Warning Signals</a>
              </h2>
              <p class="text-sm text-gray-600 leading-relaxed">
                How IMD classifies North Indian Ocean systems from Depression to Super Cyclonic Storm using 3-minute sustained winds, plus what port signal numbers mean along India&rsquo;s coast.
              </p>
            </div>
            <a href="/insights/tropical-cyclone-categories-imd-bay-of-bengal/" class="text-xs font-bold text-[#003399] hover:text-[#1B4DE4] inline-flex items-center gap-1">
              Read Guide →
            </a>
          </article>
        </div>
      </section>
    `
  },

  // ==========================================
  // 4. ARTICLE: POLAR WIND VORTEX & GLOBAL WEATHER
  // ==========================================
  {
    slug: 'insights/polar-vortex-global-weather',
    title: 'Polar Vortex & Global Weather Effects | Weather Spectrum',
    description: 'Physics of the Polar Vortex: stratospheric circulation, Sudden Stratospheric Warming (SSW), Rossby waves, and global cold-wave impacts.',
    h1: 'The Polar Wind Vortex: Stratospheric Physics and Global Weather Effects',
    categoryBadge: 'Atmospheric Dynamics & Global Climate',
    publishedDate: '17 December 2026',
    datePublishedIso: '2026-12-17T00:00:00+05:30',
    dateModifiedIso: '2026-12-17T00:00:00+05:30',
    readTime: '8 min read',
    breadcrumbs: [
      { name: 'Home', url: `${HOST}/` },
      { name: 'Insights', url: `${HOST}/insights/` },
      { name: 'Polar Wind Vortex & Global Weather', url: `${HOST}/insights/polar-vortex-global-weather/` }
    ],
    contentHtml: `
      <section class="space-y-6 text-base text-[#2d3748] leading-relaxed">
        <p class="text-lg font-serif italic text-gray-700">
          Every winter, headlines warn that "the Polar Vortex is coming" whenever a deep freeze strikes North America, Europe, or East Asia. In reality, the polar vortex does not suddenly materialize before a cold snap—it exists high above Earth's poles every winter, and the real weather disruption begins only when that vortex weakens, wobbles, or breaks apart.
        </p>
        <p>
          In operational synoptic forecasting, understanding upper-air circulation from 5 kilometers up to 50 kilometers is essential. Long before surface thermometers plunge in Chicago, London, or northern Eurasia, upper-level planetary waves signal a shift in how tightly polar air is contained. Here is the atmospheric physics behind the polar wind vortex and how its behavior ripples across global weather.
        </p>

        <!-- Featured Snippet Target Definition Box -->
        <div class="p-5 rounded-2xl bg-[#EEF2FF] border border-[#C7D2FE] my-4 space-y-2">
          <h2 class="text-base sm:text-lg font-bold text-[#1B4DE4]">What Is the Polar Wind Vortex?</h2>
          <p class="text-sm text-[#1f1f1f] leading-relaxed">
            The <strong>polar vortex</strong> is a planetary-scale, cyclonic (counterclockwise in the Northern Hemisphere) belt of fast westerly winds circling Earth's polar regions. Driven by the sharp temperature difference between frigid polar darkness and warmer sunlit mid-latitudes, it acts as a dynamic atmospheric barrier separating Arctic air from temperate regions.
          </p>
        </div>

        <h2 class="text-xl font-bold text-[#1f1f1f] pt-4">1. Two Stacked Vortices: Tropospheric vs. Stratospheric</h2>
        <p>
          Many public reports blur two distinct atmospheric systems that sit one above the other. Meteorologists separate them because they operate on different altitudes, timescales, and physics:
        </p>

        <div class="overflow-x-auto my-4">
          <table class="w-full text-left text-xs border border-gray-200 rounded-xl overflow-hidden">
            <thead class="bg-gray-100 font-bold text-gray-700">
              <tr>
                <th scope="col" class="p-3 border-b">Layer</th>
                <th scope="col" class="p-3 border-b">Altitude &amp; Pressure</th>
                <th scope="col" class="p-3 border-b">Seasonal Lifecycle</th>
                <th scope="col" class="p-3 border-b">Primary Weather Influence</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-gray-200">
              <tr>
                <td class="p-3 font-bold text-[#003399]">Tropospheric Polar Vortex</td>
                <td class="p-3 font-mono">5 – 12 km (500 – 250 hPa)</td>
                <td class="p-3">Present year-round; expands in winter</td>
                <td class="p-3">Its southern rim forms the <strong>Polar Jet Stream</strong>, steering mid-latitude storms, fronts, and daily cold outbreaks.</td>
              </tr>
              <tr>
                <td class="p-3 font-bold text-[#1B4DE4]">Stratospheric Polar Vortex</td>
                <td class="p-3 font-mono">15 – 50 km (50 – 10 hPa)</td>
                <td class="p-3">Forms each autumn in polar night; breaks down in spring</td>
                <td class="p-3">Tightly wound circumpolar winds exceeding 200 km/h; when disrupted, it destabilizes the jet stream below.</td>
              </tr>
            </tbody>
          </table>
        </div>

        <p>
          During polar winter, sunlight vanishes across the Arctic Circle, eliminating solar ultraviolet heating of stratospheric ozone. As the polar stratosphere cools sharply relative to the tropics, <strong>thermal wind balance</strong> accelerates westerly winds with height—spinning up the winter stratospheric polar vortex.
        </p>

        <h2 class="text-xl font-bold text-[#1f1f1f] pt-4">2. Why a Strong Vortex Locks Cold In—and a Weak Vortex Spills It South</h2>
        <p>
          Counterintuitively, a <strong>strong, intense polar vortex</strong> produces milder winter weather across populated mid-latitudes. When the pressure gradient between the pole and mid-latitudes is steep (a positive Arctic Oscillation phase), fast zonal west-to-east winds keep Arctic cold tightly fenced near the pole.
        </p>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          <div class="p-4 rounded-xl border border-gray-200 bg-white shadow-sm space-y-1.5">
            <h3 class="font-bold text-[#003399]">Strong &amp; Stable Vortex (Zonal Flow)</h3>
            <p class="text-sm text-gray-600">
              Circular, symmetrical flow at 10 hPa reinforces a fast, straight polar jet stream. Cold air remains trapped inside the Arctic basin while mid-latitudes experience brisk, mild westerly systems.
            </p>
          </div>
          <div class="p-4 rounded-xl border border-gray-200 bg-white shadow-sm space-y-1.5">
            <h3 class="font-bold text-[#003399]">Weak &amp; Disrupted Vortex (Meridional Flow)</h3>
            <p class="text-sm text-gray-600">
              Westerlies slow down and the jet stream buckles into huge north-south meanders (Rossby waves). Deep troughs plunge polar air southward while warm ridges surge northward into the Arctic.
            </p>
          </div>
        </div>

        <h2 class="text-xl font-bold text-[#1f1f1f] pt-4">3. Sudden Stratospheric Warming (SSW): How the Vortex Breaks</h2>
        <p>
          What forces a roaring 200+ km/h stratospheric vortex to stall or split in mid-winter? The trigger comes from below. Massive planetary-scale <strong>Rossby waves</strong>—generated when lower-level winds collide with mountain barriers like the Himalayas/Tibetan Plateau and Rockies, or cross sharp ocean-to-continent temperature contrasts—propagate upward into the stratosphere.
        </p>
        <p>
          When these upward-traveling waves reach the thin air of the stratosphere and break (much like ocean waves breaking against a shore), they dump easterly momentum into the westerly vortex:
        </p>
        <ol class="space-y-2 list-decimal list-inside bg-gray-50 p-4 rounded-xl border border-gray-200 text-sm text-gray-700">
          <li><strong>Wind Reversal at 10 hPa:</strong> The circumpolar westerly flow at ~30 km altitude rapidly decelerates and can reverse to blow from east to west.</li>
          <li><strong>Rapid Adiabatic Heating:</strong> Sinking air inside the disrupted vortex compresses and warms the polar stratosphere by <strong>30°C to 50°C within a few days</strong>—an event known as <em>Sudden Stratospheric Warming (SSW)</em>.</li>
          <li><strong>Displacement or Split:</strong> The vortex is either shoved off the North Pole toward one continent or split into two separate daughter lobes over North America and Eurasia.</li>
          <li><strong>Downward Coupling (1–3 Week Lag):</strong> Over the following 10 to 21 days, the weakened stratospheric wind anomaly works downward into the troposphere, locking in a negative Arctic Oscillation (AO) and high-latitude blocking highs.</li>
        </ol>

        <h2 class="text-xl font-bold text-[#1f1f1f] pt-4">4. Effects on Global Weather—and How It Reaches India</h2>
        <p>
          Because a disrupted polar vortex slows and amplifies planetary waves, extreme winter anomalies tend to stall over the same regions for weeks rather than passing in a single day:
        </p>
        <ul class="space-y-3 list-disc list-inside text-sm text-gray-700">
          <li><strong>North America &amp; Northern Europe:</strong> Deep meridional troughs funnel frigid Arctic air masses deep into temperate latitudes, triggering severe cold snaps, ice storms, and heavy snow corridors along stalled frontal boundaries.</li>
          <li><strong>"Warm Arctic, Cold Continents" Paradox:</strong> While mid-latitude cities freeze inside southward troughs, compensating atmospheric ridges push unusually warm air into Greenland, Alaska, or Siberia—raising polar temperatures even as continents shiver.</li>
          <li><strong>East Asia &amp; Siberian High Amplification:</strong> Split-vortex lobes over Eurasia strengthen the winter Siberian High, driving sharper cold surges across China, Korea, and Japan.</li>
          <li><strong>India &amp; the Subtropical Westerly Jet Connection:</strong> The colossal 6,000-to-8,000-meter wall of the Himalayas physically blocks direct surface Arctic air from spilling straight into the Indian plains. However, Eurasian blocking highs and polar-vortex wave trains reshape the southward dip and intensity of the <strong>Subtropical Westerly Jet (STJ)</strong>. That upper-air shift modulates <strong>Western Disturbances</strong>—governing heavy winter snowfall over Kashmir, Ladakh, and Himachal Pradesh, unseasonal northern rain, and prolonged cold-wave and fog episodes across the Indo-Gangetic Plain.</li>
        </ul>

        <h2 class="text-xl font-bold text-[#1f1f1f] pt-4">5. How Operational Meteorologists Track Vortex Breakdowns</h2>
        <p>
          Rather than waiting for surface frost alerts, operational forecasters monitor upper-air telemetry inside ensemble systems like <strong>ECMWF IFS</strong> and <strong>NOAA GFS</strong> (detailed on our <a href="/methodology/" class="text-[#003399] font-bold hover:underline">Forecasting Methodology</a> page):
        </p>
        <ul class="space-y-2 list-disc list-inside text-sm text-gray-700">
          <li><strong>60°N Zonal-Mean Wind at 10 hPa:</strong> Dropping below zero (westerly-to-easterly reversal) marks a major Sudden Stratospheric Warming event.</li>
          <li><strong>500 hPa Geopotential Height Anomalies:</strong> Persistent high-pressure ridges over Greenland, Scandinavia, or the Urals indicate where the jet stream is buckled.</li>
          <li><strong>Sub-Seasonal Ensemble Spread (10–21 Days):</strong> Stratospheric coupling gives numerical weather models valuable extra lead time for winter cold-wave and Western Disturbance outlooks.</li>
        </ul>

        <p class="pt-4 border-t border-gray-200 text-sm text-gray-500">
          Authored by <strong>Seetaramjee Kethavarapu</strong>, Chief Meteorologist at Weather Spectrum. Formerly 20+ years operational military weather forecasting with the Indian Air Force.
        </p>
      </section>
    `
  },

  // ==========================================
  // 5. ARTICLE: WHY DELHI AIR TURNS TOXIC
  // ==========================================
  {
    slug: 'insights/why-delhi-air-turns-toxic',
    title: 'North India Winter Air Inversion | Weather Spectrum',
    description: 'Explore the atmospheric physics behind North India and Delhi winter smog: boundary layer inversions, calm winds, and the Himalayan terrain trap.',
    h1: "Why North India's Air Turns Toxic Every Winter: The Inversion Chamber",
    categoryBadge: 'Atmospheric Physics & Air Quality',
    publishedDate: '18 November 2026',
    datePublishedIso: '2026-11-18T00:00:00+05:30',
    dateModifiedIso: '2026-11-18T00:00:00+05:30',
    readTime: '8 min read',
    breadcrumbs: [
      { name: 'Home', url: `${HOST}/` },
      { name: 'Insights', url: `${HOST}/insights/` },
      { name: 'Delhi Winter Air Pollution Physics', url: `${HOST}/insights/why-delhi-air-turns-toxic/` }
    ],
    contentHtml: `
      <section class="space-y-6 text-base text-[#2d3748] leading-relaxed">
        <p class="text-lg font-serif italic text-gray-700">
          Every November, like clockwork, the air across northern India turns from pleasant autumn coolness into an acrid, brownish-grey soup. School gates shut, airports issue low-visibility delays, and television channels erupt in furious debates about crop stubble burning and vehicular diesel bans.
        </p>
        <p>
          Yet, even when all stubble fires stop in December and construction is halted, the air quality index (AQI) stubbornly remains in the "Severe" and "Hazardous" categories (PM2.5 exceeding 350 to 500 µg/m³). Why?
        </p>
        <p>
          The answer lies not just in human emissions, but in an unforgiving law of <strong>atmospheric boundary layer meteorology</strong>: the winter temperature inversion.
        </p>

        <h2 class="text-xl font-bold text-[#1f1f1f] pt-4">1. The Summer Atmosphere: An Open Chimney</h2>
        <p>
          To understand why winter air becomes toxic, we must first look at why summer air stays relatively clean despite having the exact same millions of vehicles, power plants, and factories running every single day.
        </p>
        <p>
          In summer and monsoon months, intense solar radiation heats the land surface to 40°C or higher. Warm air is less dense than cold air, so it acts like a hot-air balloon: it rises vigorously through convective thermal updrafts. The atmospheric layer where daily weather mixes—known as the <strong>Planetary Boundary Layer (PBL)</strong>—expands upward to <strong>2,500 to 3,000 meters above ground</strong>.
        </p>
        <p>
          All the smoke, exhaust fumes, and road dust are sucked up into this massive 3-kilometer-high atmospheric mixing column, diluted by volume, and carried away by strong gradient winds.
        </p>

        <h2 class="text-xl font-bold text-[#1f1f1f] pt-4">2. The Winter Trap: Lowering the Ceiling to 100 Meters</h2>
        <p>
          Come November, three major meteorological changes occur simultaneously across the Indo-Gangetic Plain:
        </p>
        <div class="space-y-4 pt-2">
          <div class="p-4 rounded-xl bg-gray-50 border border-gray-200 space-y-1">
            <h3 class="font-bold text-[#003399]">1. Radiational Surface Cooling & Temperature Inversion</h3>
            <p class="text-sm text-gray-600">
              During long, clear winter nights, the Earth's surface rapidly radiates heat out to space. By 4:00 AM, the ground is much colder than the air a few hundred meters above it. Under normal conditions, air gets cooler as you go up. But in an inversion, warm air sits on top of cold air. Warm air above acts like an invisible concrete lid: it completely crushes all upward vertical mixing.
            </p>
          </div>

          <div class="p-4 rounded-xl bg-gray-50 border border-gray-200 space-y-1">
            <h3 class="font-bold text-[#003399]">2. The Boundary Layer Collapses</h3>
            <p class="text-sm text-gray-600">
              The mixing height plummets from 3,000 meters in summer down to <strong>barely 80 to 150 meters in winter mornings</strong>. The atmospheric volume available to dilute pollutants shrinks by more than 90%. If you burn the same cigarette in an open stadium versus a small unventilated bathroom, the pollution in the bathroom is exponentially higher.
            </p>
          </div>

          <div class="p-4 rounded-xl bg-gray-50 border border-gray-200 space-y-1">
            <h3 class="font-bold text-[#003399]">3. Calm Winds & Synoptic Anticyclone</h3>
            <p class="text-sm text-gray-600">
              During winter, a high-pressure ridge (anticyclone) settles over northwestern India. Sinking air suppresses wind movement. Surface wind speeds routinely drop below 3 km/h—essentially calm air. Without horizontal winds, pollutants cannot blow away. They simply accumulate hour after hour.
            </p>
          </div>
        </div>

        <h2 class="text-xl font-bold text-[#1f1f1f] pt-4">3. The Geography Trap of the Indo-Gangetic Basin</h2>
        <p>
          Look at a topographic map of India. To the north rises the colossal wall of the Himalayas (peaks exceeding 6,000 to 8,000 meters). To the south sit the Vindhya and Satpura ranges. The Indo-Gangetic Plain is essentially a bowl or river corridor. Cold, dense air slumping down from the Himalayas glides westward and eastward along this trough, carrying trapped emissions across Punjab, Haryana, Delhi, Uttar Pradesh, and Bihar all the way to West Bengal.
        </p>

        <h2 class="text-xl font-bold text-[#1f1f1f] pt-4">How to Interpret Diurnal Smog Using GEOS-CF v2 &amp; CPCB NAQI</h2>
        <p>
          On the <a href="/weather/delhi/?tab=aqi" class="text-[#003399] font-bold hover:underline">Weather Spectrum Delhi Air Quality Tracker</a> (modelled NASA GMAO GEOS-CF v2 0.25° hourly chemistry grid scored on India’s official CPCB NAQI scale), observe the diurnal cycle:
        </p>
        <ul class="space-y-2 list-disc list-inside text-sm text-gray-700">
          <li><strong>Peak Danger Hours (5:00 AM – 9:30 AM):</strong> This is when the surface inversion is strongest and the boundary layer is shallowest. Avoid morning jogs or outdoor exercise during this window.</li>
          <li><strong>Ventilation Window (1:00 PM – 4:00 PM):</strong> Afternoon solar heating breaks the surface inversion slightly, lifting the mixing layer to 500–800 meters. If you need to open windows for ventilation or run outdoor errands, this is the safest part of the day.</li>
          <li><strong>Watch the Wind Speed:</strong> When a Western Disturbance passes over northern India, bringing surface winds above 15–20 km/h, the stagnant inversion breaks instantly, clearing the smog within hours.</li>
        </ul>

        <p class="pt-4 border-t border-gray-200 text-sm text-gray-500">
          Authored by <strong>Seetaramjee Kethavarapu</strong>, Veteran Indian Air Force Meteorologist & Chief Systems Architect at Weather Spectrum.
        </p>
      </section>
    `
  },

  // ==========================================
  // 7. ARTICLE: MONSOON RAINFALL FORECASTING
  // ==========================================
  {
    slug: 'insights/monsoon-rainfall-forecasting',
    title: 'Why Monsoon Rain Is Hard to Forecast | Weather Spectrum',
    description: 'Why global models struggle with Indian monsoon rain: mesoscale convective systems, sea-breeze triggers, and Western Ghats topography explained.',
    h1: 'Why Forecasting Tropical Monsoon Rain is So Difficult',
    categoryBadge: 'Monsoon Meteorology',
    publishedDate: '05 November 2026',
    datePublishedIso: '2026-11-12T00:00:00+05:30',
    dateModifiedIso: '2026-11-12T00:00:00+05:30',
    readTime: '6 min read',
    breadcrumbs: [
      { name: 'Home', url: `${HOST}/` },
      { name: 'Insights', url: `${HOST}/insights/` },
      { name: 'Monsoon Rainfall Forecasting', url: `${HOST}/insights/monsoon-rainfall-forecasting/` }
    ],
    contentHtml: `
      <section class="space-y-6 text-base text-[#2d3748] leading-relaxed">
        <p class="text-lg font-serif italic text-gray-700">
          "The Indian Monsoon is not a single weather event. It is a continent-spanning thermodynamic pulse driven by the thermal contrast between the Tibetan Plateau and the Indian Ocean. Yet its daily reality is decided by clouds no larger than a neighborhood."
        </p>
        <p>
          In modern meteorological science, global supercomputing centers run colossal numerical models like ECMWF (Europe) and GFS (USA). They ingest billions of data points every day from orbiting satellites, weather buoys, commercial aircraft, and weather balloons. They are remarkably accurate at predicting 5-day synoptic features, such as monsoon depressions forming over the Head Bay or Western Disturbances traversing Kashmir.
        </p>
        <p>
          Yet, when it comes to answering the simple question: <em>"Will it rain in Anna Nagar, Chennai between 4 PM and 6 PM today?"</em>, these supercomputers frequently fail. Why is tropical precipitation so notoriously difficult to predict?
        </p>

        <h2 class="text-xl font-bold text-[#1f1f1f] pt-4">1. The Scale Problem: 25 km Grid vs. 5 km Thunderstorms</h2>
        <p>
          Global weather models divide the Earth into horizontal grid boxes. The state-of-the-art ECMWF IFS model uses roughly <strong>9 to 25 km grid spacing</strong>. That means an entire metropolis like Mumbai or Bengaluru is represented by just two or three mathematical grid squares.
        </p>
        <p>
          However, intense tropical rainfall in India is largely <strong>convective</strong>—driven by towering cumulonimbus clouds that are often only <strong>3 to 8 kilometers wide</strong>. The supercomputer cannot simulate the actual cloud; it has to "parameterize" (statistically guess) whether convection will trigger within that 25 km box.
        </p>
        <p>
          As a result, the model says: "There is an 80% chance of rain in this grid cell." The cloud bursts, dumps 50 mm of rain on one half of the city, while streets just 4 km away stay completely dry under sunshine.
        </p>

        <h2 class="text-xl font-bold text-[#1f1f1f] pt-4">2. The Sea-Breeze Trigger on Indian Coasts</h2>
        <p>
          Along India's 7,500 km coastline—from Mumbai and Mangalore on the west to Chennai, Anakapalle, and Visakhapatnam on the east—daily rainfall during transitional seasons is often governed by the <strong>sea-breeze front</strong>.
        </p>
        <p>
          By 2:00 PM, the land heats up much faster than the adjacent ocean. Low pressure forms over the heated land, and cool, humid marine air surges inland like a miniature cold front. When this cool marine air collides with hot inland air, it violently forces moisture upward into the freezing upper atmosphere. Within 45 minutes, a clear blue sky explodes into a 45 dBZ thunderstorm.
        </p>
        <p>
          Unless you have real-time coastal Doppler radar tracking that boundary convergence in real time, no static app forecast can time that trigger.
        </p>

        <h2 class="text-xl font-bold text-[#1f1f1f] pt-4">3. Topographic Rain Shadows: Western vs. Eastern Ghats</h2>
        <p>
          The geography of peninsular India creates extreme microclimatic contrasts within minutes of driving:
        </p>
        <ul class="space-y-2 list-disc list-inside text-sm text-gray-700">
          <li><strong>The Western Ghats Windward Surge:</strong> When the Southwest Monsoon winds strike the steep cliffs of the Western Ghats (Mahabaleshwar, Agumbe, Wayanad), the air is forced upward, dumping 4,000 to 6,000 mm of annual rain.</li>
          <li><strong>The Rain Shadow Leeward Void:</strong> Just 60 kilometers eastward into the Deccan plateau (Pune, Bellary, Rayalaseema), the air descends, warms adiabatically, and dries out, causing annual rainfall to drop below 600 mm.</li>
        </ul>

        <h2 class="text-xl font-bold text-[#1f1f1f] pt-4">The Solution: Combine NWP Outlooks with Satellite &amp; Official Radar</h2>
        <p>
          Do not rely on a single percentage number for your entire day. During the monsoon:
        </p>
        <ol class="space-y-2 list-decimal list-inside text-sm text-gray-700">
          <li>Use the 10-day numerical forecast (NOAA GFS / MET Norway) to understand the <em>general synoptic regime</em> (active monsoon vs. monsoon break).</li>
          <li>On the day itself, pair our <strong>interactive rain, wind, and EUMETSAT Meteosat-9 IR cloud-top overlay</strong> with official IMD Doppler Weather Radar scans at <a href="https://mausam.imd.gov.in/" class="text-[#003399] font-bold hover:underline" rel="noopener noreferrer">mausam.imd.gov.in</a> to monitor active convective cells.</li>
        </ol>

        <p class="pt-4 border-t border-gray-200 text-sm text-gray-500">
          Authored by <strong>Seetaramjee Kethavarapu</strong>, Veteran Indian Air Force Operational Meteorologist & Chief Systems Architect at Weather Spectrum.
        </p>
      </section>
    `
  },

  // ==========================================
  // 8. METHODOLOGY & DATA SOURCES
  // ==========================================
  {
    slug: 'methodology',
    title: 'Forecasting Methodology & Open NWP | Weather Spectrum',
    description: 'Production forecasting methodology: NOAA GFS 0.25°, GEFS 0.5°, MET Norway CC BY 4.0, NASA GEOS-CF v2 NAQI, EUMETSAT IR, and Indian ICAO METARs.',
    h1: 'Weather Spectrum Production Forecasting Methodology & Architecture',
    categoryBadge: 'Scientific Architecture & Transparency',
    publishedDate: 'December 2026',
    readTime: '6 min read',
    breadcrumbs: [
      { name: 'Home', url: `${HOST}/` },
      { name: 'Methodology', url: `${HOST}/methodology/` }
    ],
    contentHtml: `
      <section class="space-y-6 text-base text-[#2d3748] leading-relaxed">
        <div class="p-4 rounded-xl bg-blue-50 border border-blue-200 text-sm text-[#1a202c]">
          <strong>Production Accuracy Disclosure:</strong> This page describes <em>only</em> the algorithms and data pipelines actively running in Weather Spectrum today. Planned upgrades (such as automated forecast-vs-METAR verification archives and direct ECMWF Open Data ingestion) are labeled explicitly as roadmap items.
        </div>

        <h2 class="text-xl font-bold text-[#1f1f1f]">1. Numerical Weather Prediction (NWP) Ingestion Pipeline</h2>
        <p>
          Weather Spectrum runs automated 6-hourly ingestion workflows via GitHub Actions pulling GRIB2 subsets from <strong>NOAA NCEP NOMADS</strong> (US Government Public Domain):
        </p>
        <ul class="space-y-1.5 list-disc list-inside text-sm text-gray-700">
          <li><strong>NOAA GFS 0.25° Deterministic (~28 km):</strong> Live analysis (<code>f000</code>), hourly forecast steps <code>f001–f024</code>, and 6-hourly daily aggregations through Day 16 (<code>f030–f384</code>). Variables extracted: 2m temperature, 2m relative humidity, 10m U/V wind components, surface precipitation rate, total cloud cover, and surface CAPE.</li>
          <li><strong>NOAA GEFS 0.5° Ensemble Mean (00Z):</strong> Extended outlook for Days 17–30 (<code>f408–f720</code>) covering temperature extremes, max wind, and 6-hourly accumulated precipitation.</li>
          <li><strong>Atomic R2 Storage:</strong> Data is partitioned into 2°×2° JSON tiles plus RGBA rasters (<code>radar.png</code>, <code>layers.png</code>) and <code>india-summary.json</code> on Cloudflare R2, with <code>manifest.json</code> written last so clients never read half-updated cycles.</li>
          <li><strong>MET Norway Locationforecast 2.0 Fallback (CC BY 4.0):</strong> Queried through <code>/api/weather</code> with edge caching (3h TTL) to supply sea-level pressure, wind direction, and full fallback forecasts whenever an R2 tile is stale (&gt;24h) or unreachable.</li>
        </ul>

        <h2 class="text-xl font-bold text-[#1f1f1f] pt-2">2. Rain &amp; Cloud Map Rendering (Forecast Grid, Not Ground Radar)</h2>
        <p>
          The interactive map at <code>/weathermap/</code> renders <strong>NOAA GFS 0.25° numerical precipitation and wind fields</strong> using WebGL bicubic shaders and particle advection. The animated 8-frame forecast loop at <code>/api/radar</code> (+3h to +24h) performs inverse-distance-weighted (IDW) interpolation to a 0.625° grid from 28 strategic 2°×2° R2 tiles.
        </p>
        <p>
          <strong>Important distinction:</strong> These layers are <em>modelled NWP forecast grids</em>, not raw S-Band/C-Band Doppler radar reflectivity (dBZ) sweeps. Cloud opacity in the multi-frame forecast API is derived as a proxy from GFS relative humidity and forecast precipitation rate. For real-time geostationary infrared cloud tops, users can toggle the live <strong>EUMETSAT Meteosat-9 IODC IR WMS</strong> overlay (<code>msg_iodc:ir108</code>) inside the map.
        </p>

        <h2 class="text-xl font-bold text-[#1f1f1f] pt-2">3. Air Quality Chemistry Model (GEOS-CF v2 → Indian CPCB NAQI)</h2>
        <p>
          Air quality at <code>/api/aqi</code> is <strong>not</strong> scraped from CPCB ground monitoring sensors. Instead, a Cloudflare Pages Function directly decodes <strong>NASA GMAO GEOS-CF v2</strong> 0.25° global hourly atmospheric composition chunks from AWS S3 Zarr (custom Blosc/LZ4 byte decoder) with NASA NCCS OPeNDAP fallback. Raw molar concentrations of NO₂, O₃, SO₂, and CO are converted to mass concentration (µg/m³ or mg/m³) at standard dry-air molar density (40.874 mol/m³ at 298.15 K, 1 atm) and graded alongside PM2.5 and PM10 using India’s official <strong>CPCB National Air Quality Index (NAQI)</strong> sub-index breakpoints.
        </p>

        <h2 class="text-xl font-bold text-[#1f1f1f] pt-2">4. Aviation Surface Observations &amp; Storm Feeds</h2>
        <ul class="space-y-1.5 list-disc list-inside text-sm text-gray-700">
          <li><strong>Airport METARs (All Active Indian ICAO Stations):</strong> Proxied via <code>/api/metar</code> using a full-India bounding box (<code>6.5,68.0,35.5,97.5</code>, filtered to <code>VA/VE/VI/VO</code>; ~68+ active stations) from NOAA AviationWeather (with TGFTP raw failover for up to 5 requested IDs) and 5-minute edge caching.</li>
          <li><strong>Active Storm Feeds:</strong> <code>/api/cyclones</code> aggregates <strong>NOAA NHC CurrentStorms</strong> (Atlantic &amp; E/C Pacific) and <strong>NASA EONET v3 severeStorms</strong> with a strict 24-hour freshness filter and explicit upstream source attribution.</li>
        </ul>

        <h2 class="text-xl font-bold text-[#1f1f1f] pt-2">5. Engineering Roadmap (Not Yet Live in Production)</h2>
        <ul class="space-y-1.5 list-disc list-inside text-sm text-gray-700">
          <li>Append-only historical cycle archiving &amp; automated rolling MAE/RMSE/bias verification scorecard against all active Indian METAR airports.</li>
          <li>Additional GFS/GEFS variables: <code>DSWRF</code> solar irradiance, 80m/100m hub-height winds, <code>GUST</code>, <code>VIS</code>, <code>PRMSL</code>, and GEFS ensemble spread (P10/P50/P90).</li>
          <li>Direct North Indian Ocean cyclone advisory ingestion (JTWC / RSMC vortex tracking) and NOAA WaveWatch III / ECWAM marine wave feeds.</li>
          <li>Direct ECMWF Open Data (IFS / AIFS, CC BY 4.0) mirroring into R2 for multi-model blending and SLA resilience.</li>
        </ul>
      </section>
    `
  },
  {
    slug: 'data-sources',
    title: 'Data Sources & Open Licensing Matrix | Weather Spectrum',
    description: 'Verified production data sources and open licenses: NOAA GFS/GEFS, MET Norway CC BY 4.0, NASA GEOS-CF v2, EUMETSAT IODC, METAR, and NHC/EONET.',
    h1: 'Production Data Sources & Commercial Licensing Matrix',
    categoryBadge: 'Provenance & Open Data Compliance',
    publishedDate: 'December 2026',
    readTime: '5 min read',
    breadcrumbs: [
      { name: 'Home', url: `${HOST}/` },
      { name: 'Data Sources', url: `${HOST}/data-sources/` }
    ],
    contentHtml: `
      <section class="space-y-6 text-base text-[#2d3748] leading-relaxed">
        <p>
          Every runtime endpoint on Weather Spectrum relies exclusively on <strong>public-domain or permissive open-license meteorological sources</strong>. Restricted government radar/observation feeds are <strong>never</strong> scraped or redistributed commercially; official India Meteorological Department (IMD) portals are linked strictly as external references for statutory warnings.
        </p>

        <div class="overflow-x-auto my-4">
          <table class="w-full text-left text-xs border border-gray-200 rounded-xl overflow-hidden bg-white">
            <thead class="bg-gray-100 font-bold text-gray-800">
              <tr>
                <th scope="col" class="p-3 border-b">Dataset / Feed</th>
                <th scope="col" class="p-3 border-b">Upstream Provider</th>
                <th scope="col" class="p-3 border-b">License</th>
                <th scope="col" class="p-3 border-b">Where Used</th>
                <th scope="col" class="p-3 border-b">Known Limitation</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-gray-200 text-gray-700">
              <tr>
                <td class="p-3 font-bold text-[#003399]">NOAA GFS 0.25° &amp; GEFS 0.5° Mean</td>
                <td class="p-3">NOAA NCEP NOMADS</td>
                <td class="p-3">US Public Domain (17 USC §105)</td>
                <td class="p-3">R2 Tiles, <code>/api/radar</code>, <code>/weathermap/</code></td>
                <td class="p-3">~28 km grid (not raw Doppler radar); updated 6-hourly.</td>
              </tr>
              <tr>
                <td class="p-3 font-bold text-[#003399]">Locationforecast 2.0</td>
                <td class="p-3">MET Norway</td>
                <td class="p-3">CC BY 4.0 (attribution required)</td>
                <td class="p-3"><code>/api/weather</code> (pressure, wind dir, fallback)</td>
                <td class="p-3">Point forecast fallback; higher-volume scaling planned via direct ECMWF Open Data.</td>
              </tr>
              <tr>
                <td class="p-3 font-bold text-[#003399]">GEOS-CF v2 (0.25° Hourly)</td>
                <td class="p-3">NASA GMAO (AWS S3 Zarr / OPeNDAP)</td>
                <td class="p-3">US Public Domain (17 USC §105)</td>
                <td class="p-3"><code>/api/aqi</code></td>
                <td class="p-3">Global chemistry model scored on CPCB NAQI scale — not street-level CAAQMS sensors.</td>
              </tr>
              <tr>
                <td class="p-3 font-bold text-[#003399]">Meteosat-9 IODC IR (<code>ir108</code>)</td>
                <td class="p-3">EUMETSAT GeoServer WMS</td>
                <td class="p-3">EUMETSAT Open Data License</td>
                <td class="p-3"><code>/weathermap/</code> optional IR toggle</td>
                <td class="p-3">Client-side WMS overlay; cloud-top brightness temperature only.</td>
              </tr>
              <tr>
                <td class="p-3 font-bold text-[#003399]">Aviation METAR (Indian ICAO <code>VA/VE/VI/VO</code>)</td>
                <td class="p-3">WMO GTS via NOAA AviationWeather (+ TGFTP fallback)</td>
                <td class="p-3">Public Domain Aviation Broadcast</td>
                <td class="p-3"><code>/api/metar</code> &amp; Today View Card</td>
                <td class="p-3">~68+ active aerodromes reporting hourly (varies by operating hours); 30–60 min cycle.</td>
              </tr>
              <tr>
                <td class="p-3 font-bold text-[#003399]">CurrentStorms &amp; EONET v3</td>
                <td class="p-3">NOAA NHC &amp; NASA Earthdata</td>
                <td class="p-3">US Public Domain (17 USC §105)</td>
                <td class="p-3"><code>/api/cyclones</code></td>
                <td class="p-3">NHC covers Atlantic &amp; E/C Pacific; Indian Ocean coverage relies on EONET pending JTWC integration.</td>
              </tr>
            </tbody>
          </table>
        </div>

        <h2 class="text-xl font-bold text-[#1f1f1f] pt-2">External Official Reference Only (Not Redistributed)</h2>
        <p class="text-sm text-gray-700">
          For statutory cyclone warnings, S/C/X-band Doppler radar sweeps, and official disaster advisories in India, always consult the <strong>India Meteorological Department (IMD)</strong> at <a href="https://mausam.imd.gov.in/" class="text-[#003399] font-bold hover:underline" rel="noopener noreferrer">mausam.imd.gov.in</a>, <strong>RSMC New Delhi</strong> (<a href="https://rsmcnewdelhi.imd.gov.in/" class="text-[#003399] font-bold hover:underline" rel="noopener noreferrer">rsmcnewdelhi.imd.gov.in</a>), and <strong>CPCB</strong> (<a href="https://cpcb.nic.in/" class="text-[#003399] font-bold hover:underline" rel="noopener noreferrer">cpcb.nic.in</a>).
        </p>

        <h2 class="text-xl font-bold text-[#1f1f1f] pt-2">Feeds Marked Pending (Not Yet Live)</h2>
        <ul class="space-y-1.5 list-disc list-inside text-sm text-gray-700">
          <li><strong>Ocean Wave / Swell Telemetry:</strong> UI returns empty state (<code>Feed Pending</code>) until commercial-safe NOAA WW3 or ECMWF ECWAM feeds are ingested into R2.</li>
          <li><strong>Direct ECMWF Open Data (IFS / AIFS):</strong> Planned for direct R2 mirroring under CC BY 4.0.</li>
        </ul>
      </section>
    `
  },
  {
    slug: 'editorial-policy',
    title: 'Editorial Policy & Verification | Weather Spectrum',
    description: 'Weather Spectrum editorial standards: scientific objectivity, zero storm sensationalism, IMD guidelines, and veteran meteorologist review.',
    h1: 'Meteorological Editorial Integrity & Scientific Standards',
    categoryBadge: 'Journalistic & Scientific Integrity',
    publishedDate: 'November 2026',
    readTime: '4 min read',
    breadcrumbs: [
      { name: 'Home', url: `${HOST}/` },
      { name: 'Editorial Policy', url: `${HOST}/editorial-policy/` }
    ],
    contentHtml: `
      <section class="space-y-6 text-base text-[#2d3748] leading-relaxed">
        <h2 class="text-xl font-bold text-[#1f1f1f]">1. Scientific Objectivity & Anti-Sensationalism Mandate</h2>
        <p>
          Weather communication directly impacts life, property, agriculture, maritime operations, and aviation. Weather Spectrum strictly forbids clickbait headlines, exaggerated storm severity predictions, or speculative long-range cyclone panic. Every forecast, advisory, and radar interpretation adheres to verified meteorological principles and empirical observation.
        </p>

        <h2 class="text-xl font-bold text-[#1f1f1f] pt-2">2. North Indian Ocean Tropical Cyclone Classification Standards</h2>
        <p>
          Cyclone tracking in the Bay of Bengal and Arabian Sea strictly follows the official 3-minute sustained wind speed criteria defined by the India Meteorological Department (IMD) / WMO Regional Specialized Meteorological Centre (RSMC) New Delhi:
        </p>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
          <div class="p-3 rounded-lg bg-gray-50 border border-gray-200"><strong>Depression:</strong> 31–49 km/h (17–27 knots)</div>
          <div class="p-3 rounded-lg bg-gray-50 border border-gray-200"><strong>Deep Depression:</strong> 50–61 km/h (28–33 knots)</div>
          <div class="p-3 rounded-lg bg-gray-50 border border-gray-200"><strong>Cyclonic Storm:</strong> 62–88 km/h (34–47 knots)</div>
          <div class="p-3 rounded-lg bg-gray-50 border border-gray-200"><strong>Severe Cyclonic Storm:</strong> 89–117 km/h (48–63 knots)</div>
          <div class="p-3 rounded-lg bg-gray-50 border border-gray-200"><strong>Very Severe Cyclonic Storm:</strong> 118–166 km/h (64–89 knots)</div>
          <div class="p-3 rounded-lg bg-gray-50 border border-gray-200"><strong>Extremely Severe Cyclonic Storm:</strong> 167–221 km/h (90–119 knots)</div>
          <div class="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 font-bold"><strong>Super Cyclonic Storm:</strong> ≥ 222 km/h (≥ 120 knots)</div>
        </div>

        <h2 class="text-xl font-bold text-[#1f1f1f] pt-2">3. Veteran Meteorologist Operational Supervision</h2>
        <p>
          All algorithmic downscaling rules, weather models, threshold alerts, and radar interpretations are governed and supervised by Founder <strong>Seetaramjee Kethavarapu</strong>, a veteran Indian Air Force (IAF) Meteorologist with over 20 years of operational military aviation forecasting experience.
        </p>

        <h2 class="text-xl font-bold text-[#1f1f1f] pt-2">4. Corrections, Model Updates &amp; Source Attribution</h2>
        <p>
          Every guide and weather page clearly credits its underlying open scientific data feeds—including NOAA NCEP GFS/GEFS, MET Norway Locationforecast 2.0 (CC BY 4.0), NASA GMAO GEOS-CF v2 (scored on CPCB NAQI breakpoints), EUMETSAT Meteosat-9 IODC IR WMS, WMO GTS METARs, and NOAA NHC / NASA EONET v3. When a factual error, model change, or stale advisory is identified, we review it against official IMD bulletins and publish transparent corrections promptly.
        </p>
      </section>
    `
  },

  // ==========================================
  // 8. LIVE FORECAST VERIFICATION SCORECARD
  // ==========================================
  {
    slug: 'verification',
    schemaType: 'TechArticle',
    title: 'Live METAR Forecast Verification Scores | Weather Spectrum',
    description: 'Rolling MAE, RMSE, and bias comparing NOAA GFS 0.25° and ECMWF IFS 0.25° forecasts against archived Indian ICAO airport METAR observations.',
    h1: 'Forecast Verification Scorecard: GFS vs ECMWF vs Indian METARs',
    categoryBadge: 'Live Accuracy Audit',
    publishedDate: 'December 2026',
    readTime: 'Live data',
    breadcrumbs: [
      { name: 'Home', url: `${HOST}/` },
      { name: 'Verification', url: `${HOST}/verification/` }
    ],
    extraGraphNodes: [
      {
        '@type': 'Dataset',
        '@id': `${HOST}/verification/#dataset`,
        name: 'Weather Spectrum Indian METAR Forecast Verification Dataset',
        description: 'Rolling daily verification metrics (MAE, RMSE, bias) comparing NOAA GFS 0.25° and ECMWF IFS 0.25° cycles against Indian ICAO airport METAR observations.',
        url: `${HOST}/verification/`,
        license: `${HOST}/terms/`,
        isAccessibleForFree: true,
        variableMeasured: ['MAE', 'RMSE', 'Bias', 'Temperature', 'Wind Speed'],
        creator: { '@id': `${HOST}/#organization` }
      }
    ],
    contentHtml: `
      <section class="space-y-6 text-sm sm:text-base text-[#2d3748] leading-relaxed">
        <div class="p-4 sm:p-5 rounded-2xl bg-white border border-gray-200 shadow-sm space-y-2">
          <p class="text-sm text-gray-700">
            Weather Spectrum archives every <strong>NOAA GFS 0.25°</strong> cycle, every <strong>ECMWF IFS 0.25° (CC BY 4.0)</strong> cycle, and hourly <strong>Indian ICAO airport METARs</strong> (<code>VA/VE/VI/VO</code> via WMO GTS / NOAA AviationWeather) to Cloudflare R2, then scores forecast error daily with zero synthetic interpolation or manual cherry-picking.
          </p>
          <div id="ver-status" class="text-xs font-mono text-[#003399] bg-blue-50 border border-blue-200 rounded-lg px-3 py-2">
            Loading live verification scorecard from /api/verification...
          </div>
        </div>

        <div id="ver-root" class="space-y-6"></div>

        <div class="p-4 sm:p-5 rounded-2xl bg-white border border-gray-200 shadow-sm space-y-2">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h2 class="text-base sm:text-lg font-bold text-[#1f1f1f]">15-Min Solar ML Benchmark: Live External Pyranometer (NLR SRRL BMS, USA)</h2>
            <span class="text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-amber-50 border border-amber-300 text-amber-900">External US Benchmark &middot; Not Indian Plant SCADA</span>
          </div>
          <p class="text-xs sm:text-sm text-gray-700">
            Because no free, un-anonymized live Indian solar farm 15-min SCADA API exists publicly, our 15-min probabilistic solar pipeline uses <strong>100% US Government Public Domain (17 USC 105)</strong> inputs &mdash; <strong>NOAA HRRR 3 km sub-hourly (<code>wrfsubh</code>, <code>t12z f01&ndash;f14</code>)</strong> via anonymous AWS S3 &mdash; scored daily against the ventilated <strong>Global CMP22</strong> thermopile pyranometer at <strong>NLR (formerly NREL) SRRL BMS, Golden, Colorado</strong> (zero Open-Meteo dependency). Real Indian plant SCADA verification requires a private pilot feed.
          </p>
          <div id="solar-status" class="text-xs font-mono text-[#003399] bg-blue-50 border border-blue-200 rounded-lg px-3 py-2">
            Loading live 15-min solar pyranometer benchmark from /api/verification?dataset=solar...
          </div>
        </div>

        <div id="solar-root" class="space-y-6"></div>

        <div class="p-5 rounded-2xl bg-white border border-gray-200 shadow-sm space-y-3 text-xs sm:text-sm text-gray-700">
          <h2 class="text-base sm:text-lg font-bold text-[#1f1f1f]">Scoring Methodology &amp; Unit Conversions</h2>
          <ul class="list-disc list-inside space-y-1.5">
            <li><strong>Time Matching:</strong> Nearest unique METAR observation within <code>&plusmn;30 min</code> of the forecast valid UTC hour (deduplicated by ICAO + observation timestamp).</li>
            <li><strong>Bias Definition:</strong> <code>forecast &minus; observed</code> (<code>+</code> means model over-forecasts; <code>&minus;</code> means model under-forecasts).</li>
            <li><strong>Wind &amp; Gust:</strong> AviationWeather METAR <code>wspd</code>/<code>wgst</code> converted from knots to km/h (<code>&times; 1.852</code>).</li>
            <li><strong>Relative Humidity:</strong> Derived from METAR temperature and dewpoint via Magnus-Tetens saturation vapor pressure formula.</li>
            <li><strong>Pressure:</strong> Compared against METAR <code>slp</code> (or QNH <code>altim</code> when SLP absent) for stations with elevation <code>&le; 300 m</code> only, excluding high-altitude terrain reduction artifacts.</li>
            <li><strong>Visibility:</strong> Numeric METAR <code>visib</code> converted from statute miles to km (<code>&times; 1.60934</code>), with both forecast and observed values capped at <code>10.0 km</code> to avoid GFS clear-air ceiling (<code>24.13 km</code>) bias. Right-censored <code>"10+"</code> reports are excluded.</li>
            <li><strong>Sample-Size Caveat:</strong> Daily scoring runs automatically on a rolling 90-day window. Early archives have small <code>n</code>; treat metrics as statistically indicative only after 7&ndash;30+ days of paired cycles accumulate.</li>
          </ul>
          <p class="text-[11px] text-gray-500 pt-2 border-t border-gray-100">
            Sources: NOAA GFS &amp; AviationWeather.gov / WMO GTS (US Public Domain, 17 USC 105) &middot; Copyright &copy; 2026 ECMWF, Source: ECMWF Open Data (IFS 0.25&deg;), licensed under CC BY 4.0.
          </p>
        </div>

        <script>
        (function () {
          var statusEl = document.getElementById('ver-status');
          var rootEl = document.getElementById('ver-root');
          function esc(s) {
            return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
              return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
            });
          }
          function fmt(v, unit) {
            if (typeof v !== 'number' || !isFinite(v)) return '--';
            return v.toFixed(2) + (unit || '');
          }
          function fmtBias(v, unit) {
            if (typeof v !== 'number' || !isFinite(v)) return '--';
            return (v > 0 ? '+' : '') + v.toFixed(2) + (unit || '');
          }
          function renderCard(title, metric, unit) {
            var n = metric && typeof metric.n === 'number' ? metric.n : 0;
            return '<div class="p-4 rounded-xl bg-white border border-gray-200 shadow-sm space-y-1">' +
              '<div class="text-[11px] font-bold uppercase tracking-wider text-gray-500">' + esc(title) + '</div>' +
              '<div class="text-xl font-extrabold text-[#1f1f1f]">' + (n > 0 ? esc(fmt(metric.mae, ' ' + unit)) : '--') + '</div>' +
              '<div class="text-[11px] text-gray-600 font-mono">MAE &middot; RMSE ' + esc(n > 0 ? fmt(metric.rmse) : '--') + ' &middot; Bias ' + esc(n > 0 ? fmtBias(metric.bias) : '--') + '</div>' +
              '<div class="text-[11px] text-gray-500">Paired samples: <strong>' + n + '</strong></div>' +
            '</div>';
          }
          function renderBucketTable(modelLabel, buckets, vars) {
            var rows = '';
            Object.keys(buckets || {}).forEach(function (bk) {
              var b = buckets[bk] || {};
              var cells = vars.map(function (vr) {
                var m = b[vr.key];
                if (!m || !m.n) return '<td class="px-3 py-2 text-gray-400 font-mono text-xs">--</td>';
                return '<td class="px-3 py-2 font-mono text-xs text-gray-800 whitespace-nowrap">' +
                  '<strong>' + esc(fmt(m.mae)) + '</strong> <span class="text-gray-500">(' + esc(fmtBias(m.bias)) + ', n=' + m.n + ')</span></td>';
              }).join('');
              rows += '<tr class="border-t border-gray-100 hover:bg-gray-50"><td class="px-3 py-2 font-bold text-xs text-[#003399] whitespace-nowrap">' + esc(bk) + '</td>' + cells + '</tr>';
            });
            var head = vars.map(function (vr) {
              return '<th class="px-3 py-2 text-left text-[11px] font-bold uppercase tracking-wider text-gray-600">' + esc(vr.label) + '</th>';
            }).join('');
            return '<div class="rounded-2xl bg-white border border-gray-200 shadow-sm overflow-hidden">' +
              '<div class="px-4 py-3 bg-gray-50 border-b border-gray-200 font-bold text-sm text-[#1f1f1f]">' + esc(modelLabel) + ' &mdash; Lead-Time Error (MAE, Bias, n)</div>' +
              '<div class="overflow-x-auto"><table class="w-full text-left border-collapse">' +
                '<thead><tr class="bg-gray-50/70"><th class="px-3 py-2 text-left text-[11px] font-bold uppercase tracking-wider text-gray-600">Lead</th>' + head + '</tr></thead>' +
                '<tbody>' + rows + '</tbody>' +
              '</table></div>' +
            '</div>';
          }
          function renderStations(gfsRows, ecRows) {
            var ecMap = {};
            (ecRows || []).forEach(function (r) { ecMap[r.icaoId] = r; });
            var html = '<div class="rounded-2xl bg-white border border-gray-200 shadow-sm overflow-hidden">' +
              '<div class="px-4 py-3 bg-gray-50 border-b border-gray-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">' +
                '<div class="font-bold text-sm text-[#1f1f1f]">Per-Airport Verification (0&ndash;24h)</div>' +
                '<input id="ver-filter" type="text" placeholder="Filter ICAO (e.g. VOMM, VIDP)..." class="px-3 py-1.5 rounded-lg border border-gray-300 text-xs text-gray-900 bg-white w-full sm:w-56" />' +
              '</div>' +
              '<div class="overflow-x-auto"><table class="w-full text-left border-collapse text-xs">' +
                '<thead><tr class="bg-gray-50/70 text-[11px] uppercase tracking-wider text-gray-600">' +
                  '<th class="px-3 py-2">ICAO</th><th class="px-3 py-2">GFS T MAE (&deg;C)</th><th class="px-3 py-2">GFS Wind MAE (km/h)</th>' +
                  '<th class="px-3 py-2">GFS Press MAE (hPa)</th><th class="px-3 py-2">ECMWF T MAE (&deg;C)</th><th class="px-3 py-2">ECMWF Wind MAE (km/h)</th>' +
                '</tr></thead><tbody id="ver-st-body"></tbody>' +
              '</table></div></div>';
            setTimeout(function () {
              var body = document.getElementById('ver-st-body');
              var inp = document.getElementById('ver-filter');
              function paint(q) {
                var term = (q || '').trim().toUpperCase();
                var list = (gfsRows || []).filter(function (r) { return !term || r.icaoId.indexOf(term) !== -1; });
                if (!list.length) {
                  body.innerHTML = '<tr><td colspan="6" class="px-3 py-4 text-center text-gray-500">No paired airport observations yet for this filter.</td></tr>';
                  return;
                }
                body.innerHTML = list.map(function (r) {
                  var e = ecMap[r.icaoId] || {};
                  return '<tr class="border-t border-gray-100 hover:bg-gray-50 font-mono">' +
                    '<td class="px-3 py-2 font-bold text-[#003399]">' + esc(r.icaoId) + '</td>' +
                    '<td class="px-3 py-2 text-gray-800">' + esc(r.t && r.t.n ? fmt(r.t.mae) + ' (n=' + r.t.n + ')' : '--') + '</td>' +
                    '<td class="px-3 py-2 text-gray-800">' + esc(r.w && r.w.n ? fmt(r.w.mae) + ' (n=' + r.w.n + ')' : '--') + '</td>' +
                    '<td class="px-3 py-2 text-gray-800">' + esc(r.prmsl && r.prmsl.n ? fmt(r.prmsl.mae) + ' (n=' + r.prmsl.n + ')' : '--') + '</td>' +
                    '<td class="px-3 py-2 text-gray-800">' + esc(e.t && e.t.n ? fmt(e.t.mae) + ' (n=' + e.t.n + ')' : '--') + '</td>' +
                    '<td class="px-3 py-2 text-gray-800">' + esc(e.w && e.w.n ? fmt(e.w.mae) + ' (n=' + e.w.n + ')' : '--') + '</td>' +
                  '</tr>';
                }).join('');
              }
              paint('');
              if (inp) inp.addEventListener('input', function () { paint(inp.value); });
            }, 0);
            return html;
          }
          fetch('/api/verification', { cache: 'no-store' })
            .then(function (res) {
              if (!res.ok) throw new Error('HTTP ' + res.status);
              return res.json();
            })
            .then(function (data) {
              var c = data.counts || {};
              statusEl.textContent = 'Updated: ' + (data.generatedAt || '--') + ' | Window: ' + (data.windowStart || '--') + ' to ' + (data.windowEnd || '--') +
                ' | METAR snapshots: ' + (c.metarSnapshots || 0) + ' (' + (c.uniqueMetarObs || 0) + ' obs across ' + (c.airportsWithObs || 0) + ' airports)' +
                ' | GFS cycles: ' + (c.gfsCycles || 0) + ' | ECMWF cycles: ' + (c.ecmwfCycles || 0);
              var gfs = (data.models && data.models.gfs) || {};
              var ec = (data.models && data.models.ecmwf) || {};
              var g0 = (gfs.buckets && gfs.buckets['0-24h']) || {};
              var e0 = (ec.buckets && ec.buckets['0-24h']) || {};
              rootEl.innerHTML =
                '<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">' +
                  renderCard('GFS 0-24h Temp MAE', g0.t, '°C') +
                  renderCard('ECMWF 0-24h Temp MAE', e0.t, '°C') +
                  renderCard('GFS 0-24h Wind MAE', g0.w, 'km/h') +
                  renderCard('ECMWF 0-24h Wind MAE', e0.w, 'km/h') +
                '</div>' +
                renderBucketTable('NOAA GFS 0.25°', gfs.buckets, [
                  { key: 't', label: 'Temp (°C)' },
                  { key: 'rh', label: 'RH (%)' },
                  { key: 'w', label: 'Wind (km/h)' },
                  { key: 'prmsl', label: 'Press (hPa)' },
                  { key: 'vis_km', label: 'Vis (km)' }
                ]) +
                renderBucketTable('ECMWF IFS 0.25° (CC BY 4.0)', ec.buckets, [
                  { key: 't', label: 'Temp (°C)' },
                  { key: 'rh', label: 'RH (%)' },
                  { key: 'w', label: 'Wind (km/h)' },
                  { key: 'prmsl', label: 'Press (hPa)' }
                ]) +
                renderStations(gfs.by_station_0_24h, ec.by_station_0_24h);
            })
            .catch(function (err) {
              statusEl.textContent = 'Verification scorecard is awaiting its first scored archive run (' + (err && err.message ? err.message : 'unavailable') + ').';
              rootEl.innerHTML = '<div class="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">No synthetic fallback numbers are displayed. Scores populate automatically once <code>score-verification.yml</code> writes <code>verification/latest.json</code> to R2.</div>';
            });

          var sStatus = document.getElementById('solar-status');
          var sRoot = document.getElementById('solar-root');
          function sCard(title, val, sub) {
            return '<div class="p-4 rounded-xl bg-white border border-gray-200 shadow-sm space-y-1">' +
              '<div class="text-[11px] font-bold uppercase tracking-wider text-gray-500">' + esc(title) + '</div>' +
              '<div class="text-xl font-extrabold text-[#1f1f1f]">' + esc(val) + '</div>' +
              '<div class="text-[11px] text-gray-600 font-mono">' + esc(sub) + '</div>' +
            '</div>';
          }
          fetch('/api/verification?dataset=solar', { cache: 'no-store' })
            .then(function (res) {
              if (!res.ok) throw new Error('HTTP ' + res.status);
              return res.json();
            })
            .then(function (d) {
              var a = d.hrrr14d || {};
              var sh = d.sensorHealth || {};
              var m = d.model || {};
              if (!a.n) {
                sStatus.textContent = 'Solar BMS benchmark has 0 paired daytime blocks so far.';
                return;
              }
              var ml = a.ml || null;
              var nwp = a.nwp || {};
              sStatus.textContent = 'Updated: ' + (d.generatedAt || '--') + ' | NWP: NOAA HRRR 3 km wrfsubh (17 USC 105)' +
                ' | Model train: ' + (m.ready ? (m.trainRange || '--') : 'pending training') +
                ' | CMP22 vs SR20: ' + (sh.n ? fmt(sh.cmp22_vs_sr20_mae_wm2, ' W/m²') : '--') +
                ' | 14d blocks: ' + a.n + ' (' + (a.days || 0) + ' days)';

              var dailyRows = (d.daily14d || []).map(function (r) {
                return '<tr class="border-t border-gray-100 hover:bg-gray-50 font-mono text-xs">' +
                  '<td class="px-3 py-2 font-bold text-[#003399]">' + esc(r.date) + '</td>' +
                  '<td class="px-3 py-2">' + r.n + '</td>' +
                  '<td class="px-3 py-2">' + esc(fmt(r.actual_mean)) + ' / ' + esc(fmt(r.actual_max)) + '</td>' +
                  '<td class="px-3 py-2 font-bold">' + esc(r.ml_mae != null ? fmt(r.ml_mae) : '--') + '</td>' +
                  '<td class="px-3 py-2">' + esc(fmt(r.nwp_mae)) + '</td>' +
                  '<td class="px-3 py-2">' + esc(r.coverage_pct != null ? fmt(r.coverage_pct, '%') : '--') + '</td>' +
                  '<td class="px-3 py-2">' + esc(fmt(r.cloud_mean_pct, '%')) + '</td>' +
                '</tr>';
              }).join('');

              var sampRows = (d.sampleLatestDay || []).map(function (r) {
                var hasMl = typeof r.p50_ghi === 'number' && isFinite(r.p50_ghi);
                var err = hasMl ? (r.p50_ghi - r.actual_ghi) : null;
                return '<tr class="border-t border-gray-100 hover:bg-gray-50 font-mono text-xs">' +
                  '<td class="px-3 py-2 text-[#003399]">' + esc((r.ts || '').slice(11, 16)) + 'Z</td>' +
                  '<td class="px-3 py-2 font-bold">' + esc(fmt(r.actual_ghi)) + '</td>' +
                  '<td class="px-3 py-2">' + esc(fmt(r.nwp_ghi)) + '</td>' +
                  '<td class="px-3 py-2">' + esc(hasMl ? (fmt(r.p10_ghi) + '–' + fmt(r.p90_ghi)) : '--') + '</td>' +
                  '<td class="px-3 py-2 font-bold">' + esc(hasMl ? fmt(r.p50_ghi) : '--') + '</td>' +
                  '<td class="px-3 py-2">' + esc(hasMl ? fmtBias(err) : '--') + '</td>' +
                  '<td class="px-3 py-2">' + esc(String(r.cloud_pct)) + '%</td>' +
                '</tr>';
              }).join('');

              var mlDelta = (ml && a.mae_reduction_vs_nwp_pct != null)
                ? ((a.mae_reduction_vs_nwp_pct > 0 ? '-' : '+') + Math.abs(a.mae_reduction_vs_nwp_pct).toFixed(1) + '%')
                : '--';
              sRoot.innerHTML =
                '<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">' +
                  sCard('14d Solar ML P50 MAE', ml ? fmt(ml.mae, ' W/m²') : 'Pending', ml ? ('RMSE ' + fmt(ml.rmse) + ' · Bias ' + fmtBias(ml.bias) + ' · r=' + (ml.corr_r != null ? ml.corr_r.toFixed(3) : '--')) : 'HRRR ML model training') +
                  sCard('14d NOAA HRRR 3 km MAE', fmt(nwp.mae, ' W/m²'), 'RMSE ' + fmt(nwp.rmse) + ' · Bias ' + fmtBias(nwp.bias) + ' · ML Δ ' + mlDelta) +
                  sCard('Normalized Error (14d)', ml ? fmt(ml.nmae_pct, '% nMAE') : fmt(nwp.nmae_pct, '% nMAE'), ml ? ('100-nMAE ' + fmt(100 - ml.nmae_pct, '%') + ' · MAE/mean ' + fmt(ml.mae_over_mean_pct, '%')) : ('HRRR 100-nMAE ' + fmt(100 - nwp.nmae_pct, '%') + ' · MAE/mean ' + fmt(nwp.mae_over_mean_pct, '%'))) +
                  sCard('P10–P90 Coverage (80% tgt)', ml ? fmt(ml.coverage_p10_p90_pct, '%') : '--', ml ? ('Avg width ' + fmt(ml.mean_band_width_wm2, ' W/m²') + ' · ≤100 W/m²: ' + fmt(ml.hit_100_pct, '%')) : ('HRRR ≤100 W/m²: ' + fmt(nwp.hit_100_pct, '%'))) +
                '</div>' +
                '<div class="text-[11px] text-gray-600 bg-gray-50 border border-gray-200 rounded-lg px-3 py-2">' +
                  '<strong>True 1&ndash;14h forecast mode (100% Public Domain):</strong> Every row uses NOAA HRRR <code>t12z wrfsubh f01&ndash;f14</code> (issued at 12:00 UTC before peak daylight) cached daily in private R2. Cloud % column is a <code>TCOLW+TCOLI</code> condensate proxy (0.15 kg/m&sup2; = 100%).' +
                '</div>' +
                '<div class="rounded-2xl bg-white border border-gray-200 shadow-sm overflow-hidden">' +
                  '<div class="px-4 py-3 bg-gray-50 border-b border-gray-200 font-bold text-sm text-[#1f1f1f]">Daily 15-Min Daytime Breakdown (W/m&sup2;)</div>' +
                  '<div class="overflow-x-auto"><table class="w-full text-left border-collapse">' +
                    '<thead><tr class="bg-gray-50/70 text-[11px] uppercase tracking-wider text-gray-600"><th class="px-3 py-2">Date (UTC)</th><th class="px-3 py-2">n</th><th class="px-3 py-2">Actual Mean/Max</th><th class="px-3 py-2">ML MAE</th><th class="px-3 py-2">HRRR MAE</th><th class="px-3 py-2">P10–P90 Cov</th><th class="px-3 py-2">Cloud Proxy</th></tr></thead>' +
                    '<tbody>' + dailyRows + '</tbody>' +
                  '</table></div>' +
                '</div>' +
                (sampRows ? '<div class="rounded-2xl bg-white border border-gray-200 shadow-sm overflow-hidden">' +
                  '<div class="px-4 py-3 bg-gray-50 border-b border-gray-200 font-bold text-sm text-[#1f1f1f]">Latest Day Sample 15-Min Blocks (UTC, W/m&sup2;)</div>' +
                  '<div class="overflow-x-auto"><table class="w-full text-left border-collapse">' +
                    '<thead><tr class="bg-gray-50/70 text-[11px] uppercase tracking-wider text-gray-600"><th class="px-3 py-2">Time</th><th class="px-3 py-2">CMP22</th><th class="px-3 py-2">HRRR</th><th class="px-3 py-2">P10–P90</th><th class="px-3 py-2">ML P50</th><th class="px-3 py-2">ML Err</th><th class="px-3 py-2">Cloud</th></tr></thead>' +
                    '<tbody>' + sampRows + '</tbody>' +
                  '</table></div>' +
                '</div>' : '');
            })
            .catch(function (err) {
              sStatus.textContent = 'Live 15-min solar pyranometer benchmark is awaiting its first scored run (' + (err && err.message ? err.message : 'unavailable') + ').';
              sRoot.innerHTML = '<div class="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">No synthetic fallback numbers are displayed. Scores populate automatically once <code>score_solar_bms.py</code> writes <code>verification/solar_bms.json</code> to R2.</div>';
            });
        })();
        </script>
      </section>
    `
  },
  {
    slug: 'insights/sea-breeze-coastal-thunderstorms',
    title: 'Sea-Breeze Fronts & Coastal Rain in India | Weather Spectrum',
    description: 'How land-sea temperature contrasts create sea-breeze convergence fronts and trigger afternoon thunderstorms in Chennai, Mumbai, and Visakhapatnam.',
    h1: 'How Sea-Breeze Fronts Trigger Rain in Chennai, Mumbai & Vizag',
    categoryBadge: 'Coastal Meteorology',
    publishedDate: '02 January 2027',
    datePublishedIso: '2027-01-02T00:00:00+05:30',
    dateModifiedIso: '2027-01-02T00:00:00+05:30',
    readTime: '7 min read',
    breadcrumbs: [
      { name: 'Home', url: `${HOST}/` },
      { name: 'Insights', url: `${HOST}/insights/` },
      { name: 'Sea-Breeze Thunderstorms', url: `${HOST}/insights/sea-breeze-coastal-thunderstorms/` }
    ],
    contentHtml: `
      <section class="space-y-5 text-sm sm:text-base text-[#2d3748] leading-relaxed">
        <p>Anyone living along India&rsquo;s east or west coast has seen the same summer and pre-monsoon pattern: a bright, hot morning, a sudden cool gust off the ocean in the early afternoon, and then towering thunderclouds dumping localized rain across only a few neighbourhoods while dry heat lingers 15 kilometres away.</p>
        <h2 class="text-xl font-bold text-[#1f1f1f] pt-2">1. Why Land Heats Faster Than the Ocean</h2>
        <p>Soil, asphalt, and concrete have a much lower heat capacity than seawater. Under strong tropical sunshine after 9:00 AM IST, surface air over Chennai, Visakhapatnam, Kochi, or Mumbai warms rapidly, expands, and rises. Meanwhile, the adjacent Bay of Bengal or Arabian Sea stays nearly constant in temperature because sunlight penetrates deeper and mixes downward across water.</p>
        <p>This temperature difference establishes a shallow local pressure gradient: slightly lower surface pressure over the heated land and slightly higher surface pressure over the cooler sea. By late morning or early afternoon, cool, moisture-rich marine air pushes inland along the surface as the <strong>sea breeze</strong>.</p>
        <h2 class="text-xl font-bold text-[#1f1f1f] pt-2">2. The Sea-Breeze Front as a Lifting Trigger</h2>
        <p>The leading edge of that cooler ocean air behaves like a miniature cold front called a <strong>sea-breeze front</strong>. As dense marine air undercuts hot, buoyant inland air, the warm air is forced abruptly upward. If the atmosphere above has sufficient moisture and convective instability (high CAPE), those forced updrafts quickly condense into cumulus congestus and mature cumulonimbus storm cells.</p>
        <ul class="space-y-2 list-disc list-inside text-sm text-gray-700">
          <li><strong>Typical timing:</strong> Onshore onset between 12:30 PM and 2:30 PM IST; peak convective initiation between 3:00 PM and 7:30 PM IST.</li>
          <li><strong>East Coast nuance (Chennai &amp; Vizag):</strong> During May through September, prevailing westerly or southwesterly winds oppose the Bay of Bengal sea breeze. When the opposing wind holds the sea-breeze front nearly stationary 10–30 km inland, storms can anchor over the same belt for 1–2 hours.</li>
          <li><strong>West Coast nuance (Mumbai &amp; Kochi):</strong> Onshore flow combines with upslope forcing along the Western Ghats, sharpening rainfall rates along narrow coastal and foothill corridors.</li>
        </ul>
        <h2 class="text-xl font-bold text-[#1f1f1f] pt-2">3. Why Global Forecast Grids Miss Exact Neighbourhood Timing</h2>
        <p>Public global weather models such as NOAA GFS run at roughly 0.25° spacing (~28 km near the equator). A sharp sea-breeze convergence line is often only 2–5 km wide. As a result, a model can accurately signal the <em>afternoon rain window</em> and elevated CAPE while spreading rainfall smoothly over a broad coastal box rather than pinpointing one exact suburb.</p>
        <p>For practical planning along the coast, compare hourly precipitation probability and wind-direction shifts (a sudden veer toward onshore east/southeast on the Coromandel coast or west on the Konkan coast) alongside live satellite infrared cloud tops.</p>
        <h2 class="text-xl font-bold text-[#1f1f1f] pt-2">4. Land Breeze Overnight</h2>
        <p>After sunset, land cools rapidly by radiating heat to space while the ocean remains relatively warm. The pressure gradient reverses weakly overnight, producing a gentle offshore <strong>land breeze</strong> that occasionally ignites late-night or pre-dawn marine showers just off the coastline.</p>
      </section>
    `
  },
  {
    slug: 'insights/how-to-read-metar-aviation-weather',
    title: 'How to Read Indian Airport METAR Reports | Weather Spectrum',
    description: 'Plain-language guide to decoding Indian ICAO airport METAR observations: wind, gusts, visibility, clouds, dewpoint, QNH pressure, and trend groups.',
    h1: 'How to Read Indian Airport METAR Reports (VIDP, VOMM, VABB, VOBL)',
    categoryBadge: 'Aviation Meteorology',
    publishedDate: '02 January 2027',
    datePublishedIso: '2027-01-02T00:00:00+05:30',
    dateModifiedIso: '2027-01-02T00:00:00+05:30',
    readTime: '7 min read',
    breadcrumbs: [
      { name: 'Home', url: `${HOST}/` },
      { name: 'Insights', url: `${HOST}/insights/` },
      { name: 'How to Read METAR', url: `${HOST}/insights/how-to-read-metar-aviation-weather/` }
    ],
    contentHtml: `
      <section class="space-y-5 text-sm sm:text-base text-[#2d3748] leading-relaxed">
        <p><strong>METAR</strong> (Meteorological Aerodrome Report) is the standardized surface weather observation issued every 30 or 60 minutes by airports worldwide. Unlike numerical forecasts, a METAR records <em>measured ground conditions</em> directly at the airfield—making it one of the most trustworthy checkpoints for comparing forecast accuracy across India.</p>
        <h2 class="text-xl font-bold text-[#1f1f1f] pt-2">1. Indian ICAO Prefixes (VA, VE, VI, VO)</h2>
        <ul class="space-y-1.5 list-disc list-inside text-sm text-gray-700">
          <li><strong>VI</strong> — North India (Delhi <code>VIDP</code>, Jaipur <code>VIJP</code>, Lucknow <code>VILK</code>, Chandigarh <code>VICG</code>)</li>
          <li><strong>VA</strong> — West &amp; Central India (Mumbai <code>VABB</code>, Ahmedabad <code>VAAH</code>, Pune <code>VAPO</code>, Nagpur <code>VANP</code>)</li>
          <li><strong>VE</strong> — East &amp; Northeast India (Kolkata <code>VECC</code>, Bhubaneswar <code>VEBS</code>, Guwahati <code>VEGT</code>, Patna <code>VEPT</code>)</li>
          <li><strong>VO</strong> — South India (Chennai <code>VOMM</code>, Bengaluru <code>VOBL</code>, Hyderabad <code>VOHS</code>, Kochi <code>VOCI</code>, Visakhapatnam <code>VOVZ</code>)</li>
        </ul>
        <h2 class="text-xl font-bold text-[#1f1f1f] pt-2">2. Decoding a Sample Report Field by Field</h2>
        <p class="p-3 rounded-xl bg-gray-100 font-mono text-xs sm:text-sm text-gray-900">METAR VOMM 020630Z 11012G20KT 6000 HZ SCT025 31/24 Q1011 NOSIG</p>
        <div class="overflow-x-auto my-3">
          <table class="w-full text-left text-xs border border-gray-200 rounded-xl overflow-hidden bg-white">
            <thead class="bg-gray-100 font-bold text-gray-800">
              <tr><th class="p-2.5 border-b">Token</th><th class="p-2.5 border-b">Meaning</th></tr>
            </thead>
            <tbody class="divide-y divide-gray-200 text-gray-700">
              <tr><td class="p-2.5 font-mono">VOMM</td><td class="p-2.5">Chennai International Airport ICAO identifier.</td></tr>
              <tr><td class="p-2.5 font-mono">020630Z</td><td class="p-2.5">Day 02 of the month at 06:30 UTC (add 5h 30m for IST = 12:00 PM IST).</td></tr>
              <tr><td class="p-2.5 font-mono">11012G20KT</td><td class="p-2.5">Wind blowing from 110° (east-southeast) at 12 knots, gusting to 20 knots (1 kt ≈ 1.85 km/h).</td></tr>
              <tr><td class="p-2.5 font-mono">6000 HZ</td><td class="p-2.5">Prevailing horizontal visibility of 6,000 metres in haze (<code>HZ</code>); <code>9999</code> means 10 km or more.</td></tr>
              <tr><td class="p-2.5 font-mono">SCT025</td><td class="p-2.5">Scattered clouds (3–4 oktas) with base at 2,500 ft above aerodrome elevation.</td></tr>
              <tr><td class="p-2.5 font-mono">31/24</td><td class="p-2.5">Air temperature 31°C and dewpoint 24°C. A narrow spread (≤ 2°C) signals high humidity or fog potential.</td></tr>
              <tr><td class="p-2.5 font-mono">Q1011</td><td class="p-2.5">Sea-level altimeter pressure (QNH) of 1,011 hPa. Falling pressure often accompanies approaching lows or troughs.</td></tr>
              <tr><td class="p-2.5 font-mono">NOSIG</td><td class="p-2.5">No significant weather change expected over the next 2 hours.</td></tr>
            </tbody>
          </table>
        </div>
        <h2 class="text-xl font-bold text-[#1f1f1f] pt-2">3. Common Weather &amp; Cloud Abbreviations</h2>
        <p>Intensity markers use <code>-</code> (light), no prefix (moderate), or <code>+</code> (heavy): for example, <code>-RA</code> light rain, <code>+TSRA</code> heavy thunderstorm with rain, <code>FG</code> fog (visibility below 1,000 m), <code>BR</code> mist (1,000–5,000 m), and <code>DU</code> widespread dust. Cloud cover progresses from <code>FEW</code> (1–2 oktas) → <code>SCT</code> (3–4) → <code>BKN</code> (5–7) → <code>OVC</code> (8 oktas overcast). Suffixes <code>CB</code> (cumulonimbus) and <code>TCU</code> (towering cumulus) indicate deep convective cloud hazards.</p>
        <p>Weather Spectrum compares archived Indian METAR observations against NOAA GFS and ECMWF IFS cycles daily on our <a href="/verification/" class="text-[#003399] font-semibold underline">Forecast Verification Scorecard</a>.</p>
      </section>
    `
  },
  {
    slug: 'insights/heat-index-wet-bulb-india-summers',
    title: 'Heat Index vs Wet-Bulb Temperature in India | Weather Spectrum',
    description: 'Understand the difference between air temperature, Heat Index, and wet-bulb temperature during Indian summers—and why humidity drives heat stress.',
    h1: 'Heat Index vs Wet-Bulb Temperature: Measuring Summer Heat Stress in India',
    categoryBadge: 'Thermal Comfort & Climate',
    publishedDate: '02 January 2027',
    datePublishedIso: '2027-01-02T00:00:00+05:30',
    dateModifiedIso: '2027-01-02T00:00:00+05:30',
    readTime: '6 min read',
    breadcrumbs: [
      { name: 'Home', url: `${HOST}/` },
      { name: 'Insights', url: `${HOST}/insights/` },
      { name: 'Heat Index vs Wet-Bulb', url: `${HOST}/insights/heat-index-wet-bulb-india-summers/` }
    ],
    contentHtml: `
      <section class="space-y-5 text-sm sm:text-base text-[#2d3748] leading-relaxed">
        <p>A dry-bulb thermometer reading alone cannot capture how dangerous a summer afternoon feels. In India, two cities can report drastically different air temperatures—say 43°C in arid western Rajasthan versus 36°C in coastal Tamil Nadu or West Bengal—yet impose comparable physiological strain because of atmospheric moisture.</p>
        <h2 class="text-xl font-bold text-[#1f1f1f] pt-2">1. How the Human Body Cools Itself</h2>
        <p>When air temperature approaches or exceeds skin temperature (~35°C), conduction and radiation cannot dump body heat effectively. The human body relies primarily on <strong>evaporative cooling</strong>: secreting sweat and letting it evaporate into surrounding air. Each gram of evaporated sweat absorbs latent heat from the skin. When the air is already nearly saturated with water vapour, evaporation slows sharply, trapping heat internally.</p>
        <h2 class="text-xl font-bold text-[#1f1f1f] pt-2">2. What Heat Index Measures</h2>
        <p>The <strong>Heat Index</strong> (commonly displayed as &ldquo;Feels Like&rdquo; temperature in warm, humid weather) combines shaded dry-bulb temperature and relative humidity into an equivalent apparent temperature. It assumes light wind and shaded conditions—direct midday sun exposure adds substantial radiative load on top of the stated value.</p>
        <h2 class="text-xl font-bold text-[#1f1f1f] pt-2">3. What Wet-Bulb Temperature Measures</h2>
        <p><strong>Wet-bulb temperature</strong> is the lowest temperature a surface can reach through evaporation alone at constant air pressure—measured physically with a thermometer bulb wrapped in a wet wick exposed to airflow. Because humans cool via sweating, wet-bulb temperature serves as a direct thermodynamic ceiling for passive cooling.</p>
        <ul class="space-y-2 list-disc list-inside text-sm text-gray-700">
          <li><strong>Dry heat (Northwest India, April–May):</strong> High air temperature (42–46°C) paired with very low relative humidity (15–25%) yields lower wet-bulb values than humid coastal afternoons, though dehydration and sunstroke risk remain severe.</li>
          <li><strong>Humid heat (East Coast, Kerala, Gangetic Plains, May–July):</strong> Moderate air temperature (35–38°C) paired with high dewpoints (26–29°C) dramatically slows sweat evaporation—even at night, preventing bodily recovery.</li>
          <li><strong>Overnight minima matter:</strong> Warm nights above 28–30°C with high humidity elevate cumulative multi-day heat stress more than isolated afternoon peaks.</li>
        </ul>
        <h2 class="text-xl font-bold text-[#1f1f1f] pt-2">4. Practical Guidance</h2>
        <p>Monitor <strong>dewpoint</strong> alongside daytime highs: dewpoints above 24°C generally feel oppressive, and values near 27–28°C indicate heavy sultry conditions where strenuous outdoor work should shift toward early morning hours (before 10:00 AM IST). For official Indian heatwave declarations and health advisories, always follow India Meteorological Department (IMD) and NDMA bulletins.</p>
      </section>
    `
  },
  {
    slug: 'insights/understanding-cpcb-naqi-pm25',
    title: 'Understanding India CPCB NAQI & PM2.5 | Weather Spectrum',
    description: 'Reference guide to India’s 0–500 CPCB National Air Quality Index (NAQI) scale, PM2.5/PM10 breakpoints, sub-index rules, and modelled GEOS-CF v2 caveats.',
    h1: "Understanding India's CPCB NAQI Scale: PM2.5, PM10 & Health Categories",
    categoryBadge: 'Air Quality',
    publishedDate: '02 January 2027',
    datePublishedIso: '2027-01-02T00:00:00+05:30',
    dateModifiedIso: '2027-01-02T00:00:00+05:30',
    readTime: '7 min read',
    breadcrumbs: [
      { name: 'Home', url: `${HOST}/` },
      { name: 'Insights', url: `${HOST}/insights/` },
      { name: 'CPCB NAQI Guide', url: `${HOST}/insights/understanding-cpcb-naqi-pm25/` }
    ],
    contentHtml: `
      <section class="space-y-5 text-sm sm:text-base text-[#2d3748] leading-relaxed">
        <p>India uses its own <strong>National Air Quality Index (NAQI)</strong> developed by the Central Pollution Control Board (CPCB), which differs in both categories and breakpoint thresholds from the US EPA AQI. Reading a city&rsquo;s number without knowing which scale it uses frequently leads to confusion.</p>
        <h2 class="text-xl font-bold text-[#1f1f1f] pt-2">1. Six Official CPCB NAQI Categories</h2>
        <div class="overflow-x-auto my-3">
          <table class="w-full text-left text-xs border border-gray-200 rounded-xl overflow-hidden bg-white">
            <thead class="bg-gray-100 font-bold text-gray-800">
              <tr><th class="p-2.5 border-b">Category</th><th class="p-2.5 border-b">NAQI Range</th><th class="p-2.5 border-b">PM2.5 (µg/m³, 24h)</th><th class="p-2.5 border-b">PM10 (µg/m³, 24h)</th></tr>
            </thead>
            <tbody class="divide-y divide-gray-200 text-gray-700">
              <tr><td class="p-2.5 font-semibold">Good</td><td class="p-2.5">0–50</td><td class="p-2.5">0–30</td><td class="p-2.5">0–50</td></tr>
              <tr><td class="p-2.5 font-semibold">Satisfactory</td><td class="p-2.5">51–100</td><td class="p-2.5">31–60</td><td class="p-2.5">51–100</td></tr>
              <tr><td class="p-2.5 font-semibold">Moderate</td><td class="p-2.5">101–200</td><td class="p-2.5">61–90</td><td class="p-2.5">101–250</td></tr>
              <tr><td class="p-2.5 font-semibold">Poor</td><td class="p-2.5">201–300</td><td class="p-2.5">91–120</td><td class="p-2.5">251–350</td></tr>
              <tr><td class="p-2.5 font-semibold">Very Poor</td><td class="p-2.5">301–400</td><td class="p-2.5">121–250</td><td class="p-2.5">351–430</td></tr>
              <tr><td class="p-2.5 font-semibold">Severe</td><td class="p-2.5">401–500</td><td class="p-2.5">&gt; 250</td><td class="p-2.5">&gt; 430</td></tr>
            </tbody>
          </table>
        </div>
        <h2 class="text-xl font-bold text-[#1f1f1f] pt-2">2. How the Single Headline Score Is Chosen</h2>
        <p>CPCB computes an individual sub-index for each available pollutant—fine particulates (<code>PM2.5</code>), coarse dust (<code>PM10</code>), nitrogen dioxide (<code>NO2</code>), sulphur dioxide (<code>SO2</code>), carbon monoxide (<code>CO</code>), and ozone (<code>O3</code>). Rather than averaging them together, the <strong>maximum single sub-index</strong> becomes the headline NAQI score. During North Indian winter smog, <code>PM2.5</code> almost always dominates; during dry spring afternoons in western India, windblown <code>PM10</code> dust can take the lead.</p>
        <h2 class="text-xl font-bold text-[#1f1f1f] pt-2">3. Modelled Grids vs Ground CAAQMS Sensors</h2>
        <p>Weather Spectrum displays air-quality estimates from <strong>NASA GMAO GEOS-CF v2</strong> (0.25° global atmospheric chemistry model, hourly) converted and scored against India&rsquo;s CPCB NAQI breakpoints. Because each grid cell spans roughly 28 km, it captures regional haze episodes, synoptic wind flushing, and diurnal trends well—but it cannot resolve a single construction site, traffic junction, or localized fire. For official street-level ground monitoring, always consult CPCB&rsquo;s CAAQMS network at <a href="https://cpcb.nic.in/" rel="noopener noreferrer" class="text-[#003399] underline">cpcb.nic.in</a>.</p>
      </section>
    `
  },
  {
    slug: 'insights/tropical-cyclone-categories-imd-bay-of-bengal',
    title: 'IMD Cyclone Categories & Port Signals | Weather Spectrum',
    description: 'Reference guide to IMD tropical cyclone intensity classifications in the Bay of Bengal and Arabian Sea, wind speed scales, and coastal port warning signals.',
    h1: 'Bay of Bengal Cyclone Classification, Wind Scales & IMD Port Warning Signals',
    categoryBadge: 'Tropical Cyclones',
    publishedDate: '02 January 2027',
    datePublishedIso: '2027-01-02T00:00:00+05:30',
    dateModifiedIso: '2027-01-02T00:00:00+05:30',
    readTime: '7 min read',
    breadcrumbs: [
      { name: 'Home', url: `${HOST}/` },
      { name: 'Insights', url: `${HOST}/insights/` },
      { name: 'Cyclone Categories & Port Signals', url: `${HOST}/insights/tropical-cyclone-categories-imd-bay-of-bengal/` }
    ],
    contentHtml: `
      <section class="space-y-5 text-sm sm:text-base text-[#2d3748] leading-relaxed">
        <p>The Bay of Bengal and Arabian Sea follow the official intensity scale defined by the <strong>India Meteorological Department (IMD) — RSMC New Delhi</strong>, which uses <strong>3-minute sustained surface winds</strong> (unlike the US National Hurricane Center, which uses 1-minute sustained winds on the Saffir–Simpson scale). Knowing the difference prevents misreading headlines comparing basins.</p>
        <h2 class="text-xl font-bold text-[#1f1f1f] pt-2">1. IMD North Indian Ocean Cyclone Intensity Scale</h2>
        <div class="overflow-x-auto my-3">
          <table class="w-full text-left text-xs border border-gray-200 rounded-xl overflow-hidden bg-white">
            <thead class="bg-gray-100 font-bold text-gray-800">
              <tr><th class="p-2.5 border-b">IMD Classification</th><th class="p-2.5 border-b">3-min Wind (knots)</th><th class="p-2.5 border-b">Wind (km/h)</th></tr>
            </thead>
            <tbody class="divide-y divide-gray-200 text-gray-700">
              <tr><td class="p-2.5">Depression (D)</td><td class="p-2.5">17–27 kt</td><td class="p-2.5">31–49 km/h</td></tr>
              <tr><td class="p-2.5">Deep Depression (DD)</td><td class="p-2.5">28–33 kt</td><td class="p-2.5">50–61 km/h</td></tr>
              <tr><td class="p-2.5">Cyclonic Storm (CS)</td><td class="p-2.5">34–47 kt</td><td class="p-2.5">62–88 km/h</td></tr>
              <tr><td class="p-2.5">Severe Cyclonic Storm (SCS)</td><td class="p-2.5">48–63 kt</td><td class="p-2.5">89–117 km/h</td></tr>
              <tr><td class="p-2.5">Very Severe Cyclonic Storm (VSCS)</td><td class="p-2.5">64–89 kt</td><td class="p-2.5">118–166 km/h</td></tr>
              <tr><td class="p-2.5">Extremely Severe Cyclonic Storm (ESCS)</td><td class="p-2.5">90–119 kt</td><td class="p-2.5">167–221 km/h</td></tr>
              <tr><td class="p-2.5">Super Cyclonic Storm (SuCS)</td><td class="p-2.5">&ge; 120 kt</td><td class="p-2.5">&ge; 222 km/h</td></tr>
            </tbody>
          </table>
        </div>
        <h2 class="text-xl font-bold text-[#1f1f1f] pt-2">2. Why the Bay of Bengal Sees Two Peak Seasons</h2>
        <p>Tropical cyclogenesis peaks twice per year: <strong>pre-monsoon (April–May)</strong> and <strong>post-monsoon (October–December)</strong>. During the core southwest monsoon (June–September), strong vertical wind shear between lower-level westerly flow and upper-level easterly jets usually tears nascent storms apart before tight eyewalls can form, though monsoon depressions still bring heavy rain over central and eastern India.</p>
        <h2 class="text-xl font-bold text-[#1f1f1f] pt-2">3. IMD Coastal Port Warning Signals (Quick Reference)</h2>
        <ul class="space-y-1.5 list-disc list-inside text-sm text-gray-700">
          <li><strong>Signal 1 (Distant Cautionary):</strong> Low-pressure system developing far at sea; squally weather not yet immediate at the port.</li>
          <li><strong>Signal 2 (Distant Warning):</strong> Storm has formed offshore; vessels leaving port should exercise caution.</li>
          <li><strong>Signals 3–4 (Local Cautionary):</strong> Squally winds or storm threat affecting the port and nearby sea lanes.</li>
          <li><strong>Signals 5–7 (Danger):</strong> Severe weather expected to strike the coast to the left (5), right (6), or directly across the port (7).</li>
          <li><strong>Signals 8–10 (Great Danger):</strong> Very severe storm threat to the left (8), right (9), or over the port (10).</li>
          <li><strong>Signal 11:</strong> Failure of communications with the cyclone warning office.</li>
        </ul>
        <p>Always rely on official <a href="https://rsmcnewdelhi.imd.gov.in/" rel="noopener noreferrer" class="text-[#003399] font-semibold underline">IMD RSMC New Delhi</a> advisories and local disaster management authorities for evacuation, port, and marine safety decisions.</p>
      </section>
    `
  }
];

function buildFullHtml(cfg: EeatPageConfig): string {
  const canonicalUrl = `${HOST}/${cfg.slug}/`;
  const publishedIso = cfg.datePublishedIso || '2026-11-01T00:00:00+05:30';
  const modifiedIso = cfg.dateModifiedIso || '2026-11-21T10:00:00+05:30';
  const breadcrumbElements = cfg.breadcrumbs.map((b, idx) => ({
    '@type': 'ListItem',
    position: idx + 1,
    name: b.name,
    item: b.url
  }));

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=5.0" />
  <title>${cfg.title}</title>
  <meta name="description" content="${cfg.description}" />
  <meta name="author" content="Seetaramjee Kethavarapu (Veteran IAF Meteorologist, M.Sc. Physics)" />
  <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />
  <meta name="theme-color" content="#020712" />
  <link rel="canonical" href="${canonicalUrl}" />
  <link rel="alternate" hreflang="en-IN" href="${canonicalUrl}" />
  <link rel="alternate" hreflang="x-default" href="${canonicalUrl}" />

  <!-- Open Graph -->
  <meta property="og:type" content="article" />
  <meta property="article:published_time" content="${publishedIso}" />
  <meta property="article:modified_time" content="${modifiedIso}" />
  <meta property="og:url" content="${canonicalUrl}" />
  <meta property="og:title" content="${cfg.title}" />
  <meta property="og:description" content="${cfg.description}" />
  <meta property="og:image" content="${HOST}/og-cover.png" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:site_name" content="Weather Spectrum" />
  <meta property="og:locale" content="en_IN" />

  <!-- Twitter Card -->
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:url" content="${canonicalUrl}" />
  <meta name="twitter:title" content="${cfg.title}" />
  <meta name="twitter:description" content="${cfg.description}" />
  <meta name="twitter:image" content="${HOST}/og-cover.png" />

  <link rel="icon" type="image/svg+xml" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>⚡</text></svg>" />
  <link rel="icon" type="image/png" sizes="48x48" href="/favicon-48x48.png?v=2" />
  <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
  <link rel="alternate" type="application/rss+xml" title="Weather Spectrum RSS Feed" href="${HOST}/rss.xml" />

  <!-- Performance Single Inter Font Hint -->
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link rel="preload" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" as="style" />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet" media="print" onload="this.media='all'" />
  <noscript><link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet" /></noscript>

  <!-- JSON-LD Structured Data Graph with Strict E-E-A-T and Standardized NAP -->
  <script type="application/ld+json">
  {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "${cfg.schemaType || 'Article'}",
        "@id": "${canonicalUrl}#article",
        "url": "${canonicalUrl}",
        "headline": "${cfg.h1}",
        "description": "${cfg.description}",
        "image": "${HOST}/og-cover.png",
        "inLanguage": "en-IN",
        "datePublished": "${publishedIso}",
        "dateModified": "${modifiedIso}",
        "author": {
          "@type": "Person",
          "@id": "${HOST}/about/#founder",
          "name": "Seetaramjee Kethavarapu",
          "jobTitle": "Founder & Chief Meteorological Systems Architect",
          "description": "Veteran Indian Air Force (IAF) Meteorologist with over 20 years of operational military weather forecasting experience, M.Sc. in Physics.",
          "url": "${HOST}/about/"
        },
        "publisher": {
          "@type": "Organization",
          "@id": "${HOST}/#organization",
          "name": "Weather Spectrum",
          "url": "${HOST}/"
        },
        "isPartOf": {
          "@type": "WebSite",
          "@id": "${HOST}/#website",
          "name": "Weather Spectrum",
          "url": "${HOST}/"
        }
      },
      {
        "@type": "BreadcrumbList",
        "itemListElement": ${JSON.stringify(breadcrumbElements, null, 2)}
      }${cfg.extraGraphNodes && cfg.extraGraphNodes.length > 0 ? `,\n${cfg.extraGraphNodes.map(n => JSON.stringify(n, null, 2)).join(',\n')}` : ''}
    ]
  }
  </script>
  <style>
    body { font-family: 'Inter', system-ui, -apple-system, sans-serif; }
  </style>
  <!-- BLOG_MAIN_CSS -->
</head>
<body class="bg-[#020712] text-[#f8fafc] selection:bg-[#10b981] selection:text-white antialiased">
  <div id="root" class="min-h-screen flex flex-col justify-between">
    <!-- Top Navigation Bar -->
    <header class="border-b border-gray-200 bg-white sticky top-0 z-30 shadow-xs py-3.5 px-4">
      <div class="max-w-[1120px] mx-auto flex items-center justify-between gap-4">
        <a href="/" class="flex items-center gap-2.5 font-bold text-base text-[#1f1f1f]">
          <img src="/logo-mark.svg" alt="Weather Spectrum logo" width="32" height="32" class="w-8 h-8 rounded-lg shrink-0" />
          <span class="tracking-tight">Weather Spectrum</span>
        </a>
        <nav class="flex items-center gap-3 sm:gap-6 text-xs sm:text-sm font-semibold text-[#5f6368]">
          <a href="/about/" class="hover:text-[#1B4DE4] transition-colors">About</a>
          <a href="/contact/" class="hover:text-[#1B4DE4] transition-colors">Contact</a>
        </nav>
      </div>
    </header>

    <!-- Main Article Body -->
    <main class="max-w-[880px] w-full mx-auto px-4 py-8 sm:py-12 space-y-8 flex-1">
      <!-- Breadcrumb Bar -->
      <nav aria-label="Breadcrumb" class="text-xs text-[#5f6368] flex items-center gap-1.5 flex-wrap">
        <a href="/" class="hover:text-[#1B4DE4]">Home</a>
        ${cfg.breadcrumbs.slice(1).map(b => `<span>/</span><a href="${b.url}" class="hover:text-[#1B4DE4]">${b.name}</a>`).join('')}
      </nav>

      <!-- Page Header -->
      <header class="space-y-4 pb-6 border-b border-gray-200">
        ${cfg.categoryBadge ? `
          <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-xs font-bold text-[#003399]">
            <span>📖</span>
            <span>${cfg.categoryBadge}</span>
            ${cfg.readTime ? `<span>·</span><span class="text-gray-500 font-normal">${cfg.readTime}</span>` : ''}
          </div>
        ` : ''}
        <h1 class="text-2xl sm:text-4xl font-extrabold text-[#1a202c] tracking-tight leading-tight">
          ${cfg.h1}
        </h1>
        <div class="flex flex-wrap items-center gap-3 text-xs text-gray-500 pt-1">
          <span class="font-semibold text-gray-800">By Seetaramjee Kethavarapu</span>
          <span>·</span>
          <span>Veteran IAF Meteorologist (20+ Yrs)</span>
          <span>·</span>
          <span>Chennai, Tamil Nadu</span>
          <span>·</span>
          <time datetime="${modifiedIso}">${cfg.publishedDate || 'December 2026'}</time>
        </div>
      </header>

      <!-- Body Content -->
      <article class="prose max-w-none space-y-6">
        ${cfg.contentHtml}
      </article>

      <!-- Author Bio Footer Card -->
      <section class="mt-12 p-6 rounded-2xl bg-white border border-gray-200 shadow-sm flex flex-col sm:flex-row items-center gap-5">
        <div class="w-16 h-16 rounded-full bg-gradient-to-br from-[#003399] to-[#1B4DE4] text-white flex items-center justify-center font-bold text-xl shrink-0 shadow-sm">
          SK
        </div>
        <div class="space-y-1 text-center sm:text-left flex-1">
          <div class="text-xs font-bold uppercase tracking-wider text-[#003399]">Chief Meteorological Systems Architect</div>
          <h3 class="text-base font-bold text-[#1f1f1f]">Seetaramjee Kethavarapu (IAF Retd.)</h3>
          <p class="text-xs text-gray-600 leading-relaxed">
            M.Sc. in Physics. 20+ years operational military weather forecasting across the Indian Air Force. Founded Weather Spectrum (headquartered in Chennai, Tamil Nadu) to deliver transparent, commercial-safe meteorological telemetry and forecast rain/wind maps across India.
          </p>
        </div>
        <div class="flex sm:flex-col gap-2 shrink-0">
          <a href="/about/" class="px-4 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-xs font-semibold text-gray-800 text-center">Full Bio</a>
          <a href="/contact/" class="px-4 py-2 rounded-xl bg-[#003399] hover:bg-blue-800 text-xs font-semibold text-white text-center">Contact</a>
        </div>
      </section>

      <!-- Quick Nav Hubs -->
      <section class="p-6 rounded-2xl bg-[#F4F5F7] space-y-3">
        <h2 class="text-xs sm:text-sm font-bold uppercase tracking-wider text-gray-700">Explore Meteorological Library &amp; Tools</h2>
        <div class="flex flex-wrap gap-2 text-xs">
          <a href="/" class="px-3.5 py-1.5 rounded-full bg-white border border-gray-200 text-[#1f1f1f] hover:border-[#1B4DE4]">Live India Rain Map</a>
          <a href="/insights/" class="px-3.5 py-1.5 rounded-full bg-white border border-gray-200 text-[#1f1f1f] hover:border-[#1B4DE4]">All Insights &amp; Articles</a>
          <a href="/insights/polar-vortex-global-weather/" class="px-3.5 py-1.5 rounded-full bg-white border border-gray-200 text-[#1f1f1f] hover:border-[#1B4DE4]">Polar Vortex &amp; Global Weather</a>
          <a href="/insights/why-delhi-air-turns-toxic/" class="px-3.5 py-1.5 rounded-full bg-white border border-gray-200 text-[#1f1f1f] hover:border-[#1B4DE4]">Delhi Smog Inversion</a>
          <a href="/insights/monsoon-rainfall-forecasting/" class="px-3.5 py-1.5 rounded-full bg-white border border-gray-200 text-[#1f1f1f] hover:border-[#1B4DE4]">Monsoon Convective Rain</a>
          <a href="/methodology/" class="px-3.5 py-1.5 rounded-full bg-white border border-gray-200 text-[#1f1f1f] hover:border-[#1B4DE4]">Forecasting Methodology</a>
          <a href="/data-sources/" class="px-3.5 py-1.5 rounded-full bg-white border border-gray-200 text-[#1f1f1f] hover:border-[#1B4DE4]">Data Sources</a>
          <a href="/editorial-policy/" class="px-3.5 py-1.5 rounded-full bg-white border border-gray-200 text-[#1f1f1f] hover:border-[#1B4DE4]">Editorial Policy</a>
          <a href="/verification/" class="px-3.5 py-1.5 rounded-full bg-white border border-gray-200 text-[#1f1f1f] hover:border-[#1B4DE4]">Live Verification</a>
          <a href="/bay-of-bengal-cyclone-tracker/" class="px-3.5 py-1.5 rounded-full bg-white border border-gray-200 text-[#1f1f1f] hover:border-[#1B4DE4]">Cyclone Tracker</a>
        </div>
      </section>
    </main>

    <!-- Global Footer -->
    <footer class="border-t border-gray-200 bg-white py-8 px-4 text-xs text-[#5f6368]">
      <div class="max-w-[1120px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <p class="font-bold text-[#1f1f1f]">Weather Spectrum (weatherspectrum.in)</p>
          <p class="mt-0.5">Founded by Seetaramjee Kethavarapu (IAF Retd.) · Chennai, Tamil Nadu (600001)</p>
        </div>
        <div class="flex flex-wrap items-center gap-4">
          <a href="/about/" class="hover:underline">About</a>
          <a href="/verification/" class="hover:underline">Verification</a>
          <a href="/contact/" class="hover:underline">Contact</a>
          <a href="/privacy/" class="hover:underline">Privacy Policy</a>
          <a href="/terms/" class="hover:underline">Terms of Service</a>
          <a href="/sitemap.xml" class="hover:underline">Sitemap</a>
        </div>
      </div>
      <div class="max-w-[1120px] mx-auto mt-4 pt-4 border-t border-gray-100 text-[11px] leading-relaxed text-[#5f6368]">
        Open data sources:
        <a href="https://www.ncep.noaa.gov/" class="underline hover:text-[#1B4DE4]" rel="noopener noreferrer">NOAA NCEP GFS/GEFS</a> ·
        <a href="https://api.met.no/" class="underline hover:text-[#1B4DE4]" rel="noopener noreferrer">MET Norway (CC BY 4.0)</a> ·
        <a href="https://gmao.gsfc.nasa.gov/weather_prediction/GEOS-CF/" class="underline hover:text-[#1B4DE4]" rel="noopener noreferrer">NASA GEOS-CF v2</a> ·
        <a href="https://www.eumetsat.int/" class="underline hover:text-[#1B4DE4]" rel="noopener noreferrer">EUMETSAT IODC</a> ·
        <a href="https://aviationweather.gov/" class="underline hover:text-[#1B4DE4]" rel="noopener noreferrer">WMO GTS METAR (Indian ICAO Airports)</a> ·
        Official advisories: <a href="https://mausam.imd.gov.in/" class="underline hover:text-[#1B4DE4]" rel="noopener noreferrer">India Meteorological Department (IMD)</a>.
        Covers 350+ Indian city forecasts and 0.25° gridded NAQI air quality modelling.
      </div>
    </footer>
  </div>
</body>
</html>
`;
}

// Generate all configured pages
for (const p of pages) {
  const dirPath = path.join(PUBLIC_DIR, p.slug);
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
  const filePath = path.join(dirPath, 'index.html');
  const html = buildFullHtml(p);
  fs.writeFileSync(filePath, html, 'utf8');
  console.log(`✅ Generated Human Meteorological Page: /${p.slug}/ (${html.length} bytes)`);
}

console.log(`\n🎉 Successfully generated ${pages.length} rich, human-authored meteorological pages!`);
