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
  categoryBadge?: string;
  publishedDate?: string;
  readTime?: string;
  breadcrumbs: { name: string; url: string }[];
  contentHtml: string;
}

const pages: EeatPageConfig[] = [
  // ==========================================
  // 1. ABOUT FOUNDER & MISSION (HUMAN STORY)
  // ==========================================
  {
    slug: 'about',
    title: 'About Seetaramjee Kethavarapu | Weather Spectrum',
    description: 'The personal story behind Weather Spectrum: 20+ years of operational military weather forecasting in the Indian Air Force and why I built an independent radar portal.',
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

        <h2 class="text-xl font-bold text-[#1f1f1f] pt-4">Why I Built Weather Spectrum from Anakapalle</h2>
        <p>
          After completing my military service, I returned to my hometown of <strong>Anakapalle, in the Visakhapatnam district of Andhra Pradesh</strong>. Being situated along the storm-prone east coast of India, weather is a daily reality here. Every year, coastal farmers, fishermen, small business owners, and school parents face intense monsoonal depressions, flash cloudbursts, and Bay of Bengal tropical cyclones.
        </p>
        <p>
          I noticed a glaring problem with the weather information available to everyday citizens:
        </p>
        <ul class="space-y-2 list-disc list-inside bg-gray-50 p-4 rounded-xl border border-gray-200 text-sm">
          <li><strong>Smartphone apps were bloated:</strong> Full of gambling ads, video autoplay popups, and clickbait headlines designed to manufacture panic.</li>
          <li><strong>Forecasts were computerized hallucinations:</strong> Automated apps merely regurgitate global numerical models that run 12,000 km away in Europe or the US, with zero local calibration for Indian microclimates. That is why an app frequently shows "heavy rain" on a clear sunny day in Hyderabad, or misses a localized 60 mm thunderstorm in Chennai.</li>
          <li><strong>Raw radar was hidden:</strong> Ordinary people were never taught how to look at an actual Doppler radar screen, which can show the exact position and movement of rain clouds in real time.</li>
        </ul>
        <p>
          I decided to build <strong>Weather Spectrum</strong> as an independent, transparent meteorological service. My goal was simple: combine authoritative government sensor feeds (IMD Doppler radars, CPCB air quality monitors, INSAT-3D satellites) with calibrated numerical weather prediction models (ECMWF and GFS), and present the data clearly without clutter or panic.
        </p>

        <h2 class="text-xl font-bold text-[#1f1f1f] pt-4">My Core Commitments to You</h2>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          <div class="p-4 rounded-xl border border-gray-200 bg-white shadow-sm space-y-2">
            <h3 class="font-bold text-[#003399]">1. Zero Clickbait Panic</h3>
            <p class="text-sm text-gray-600">We never write sensational headlines about routine depressions. When a storm is coming, we provide calibrated wind speeds, landfall coordinates, and storm surge estimates based on verified synoptic charts.</p>
          </div>
          <div class="p-4 rounded-xl border border-gray-200 bg-white shadow-sm space-y-2">
            <h3 class="font-bold text-[#003399]">2. Scientific Transparency</h3>
            <p class="text-sm text-gray-600">We explain where the numbers come from. When you see radar reflectivity (dBZ) or PM2.5 levels, we cite the exact sensors and mathematical equations used to convert radar echoes into rainfall rates.</p>
          </div>
          <div class="p-4 rounded-xl border border-gray-200 bg-white shadow-sm space-y-2">
            <h3 class="font-bold text-[#003399]">3. Local Microclimate Ground-Truthing</h3>
            <p class="text-sm text-gray-600">We continuously cross-reference our forecasts against real-time aviation METAR reports from 97 Indian airports to verify barometric pressure, surface winds, and dew points.</p>
          </div>
          <div class="p-4 rounded-xl border border-gray-200 bg-white shadow-sm space-y-2">
            <h3 class="font-bold text-[#003399]">4. Public Service Accessibility</h3>
            <p class="text-sm text-gray-600">The core tools—Doppler radar scans, 10-day city forecasts, CPCB AQI readings, and cyclone tracking—remain free and accessible to students, farmers, travelers, and coastal communities.</p>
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
    title: 'Contact Weather Spectrum | Meteorological Operations',
    description: 'Get in touch directly with founder Seetaramjee Kethavarapu and the Weather Spectrum meteorological station in Anakapalle, Andhra Pradesh.',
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
              <p>Anakapalle, Visakhapatnam District</p>
              <p>Andhra Pradesh, PIN: 531001, India</p>
              <p class="text-xs text-gray-500 font-mono">Geographic Coordinates: 17.6896° N, 83.0024° E</p>
            </div>

            <div class="pt-4 border-t border-gray-200 space-y-2 text-sm">
              <div class="flex items-center gap-2">
                <span class="font-bold text-[#003399]">Direct Operations Email:</span>
                <a href="mailto:contact@weatherspectrum.in" class="text-[#1B4DE4] hover:underline font-mono">contact@weatherspectrum.in</a>
              </div>
              <div class="flex items-center gap-2">
                <span class="font-bold text-[#003399]">Founder Personal Email:</span>
                <a href="mailto:seetaramjee@weatherspectrum.in" class="text-[#1B4DE4] hover:underline font-mono">seetaramjee@weatherspectrum.in</a>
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
              <li><strong>Doppler Radar & Data Clarifications:</strong> Questions about reflectivity interpretations, anomalies, or ground clutter artifacts.</li>
              <li><strong>Severe Weather & Cyclone Data:</strong> Inquiries regarding Bay of Bengal depressions, storm tracks, and seasonal monsoonal trends.</li>
              <li><strong>Aviation & Educational Talks:</strong> Guest lectures for universities, flight clubs, or high schools on synoptic meteorology and physics.</li>
              <li><strong>Technical Bug Reports:</strong> Noticing an issue with data loading or geolocation? Let us know the browser and city so we can patch it immediately.</li>
            </ul>
          </div>
        </div>
      </section>
    `
  },

  // ==========================================
  // 3. BLOG HUB: INSIGHTS & ARTICLES
  // ==========================================
  {
    slug: 'insights',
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
                <span>RADAR PHYSICS</span>
                <span>·</span>
                <span class="text-gray-500 font-normal">7 min read</span>
              </div>
              <h2 class="text-lg font-bold text-[#1f1f1f] hover:text-[#1B4DE4]">
                <a href="/insights/how-to-read-doppler-radar/">How to Read a Doppler Weather Radar Like a Meteorologist</a>
              </h2>
              <p class="text-sm text-gray-600 leading-relaxed">
                Why your smartphone weather app predicts "40% rain" when it is bone dry, and how a 60-second glance at radar reflectivity (dBZ) gives you the exact minute rain will hit your street.
              </p>
            </div>
            <a href="/insights/how-to-read-doppler-radar/" class="text-xs font-bold text-[#003399] hover:text-[#1B4DE4] inline-flex items-center gap-1">
              Read Complete Guide →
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

          <!-- Article 3 -->
          <article class="p-6 rounded-2xl border border-gray-200 bg-white hover:border-[#1B4DE4] transition-colors flex flex-col justify-between space-y-4">
            <div class="space-y-2">
              <div class="flex items-center gap-2 text-xs text-[#003399] font-bold">
                <span>CYCLONE DYNAMICS</span>
                <span>·</span>
                <span class="text-gray-500 font-normal">9 min read</span>
              </div>
              <h2 class="text-lg font-bold text-[#1f1f1f] hover:text-[#1B4DE4]">
                <a href="/insights/tracking-bay-of-bengal-cyclones/">Inside the Eye: Tracking Bay of Bengal Cyclones from Land and Sky</a>
              </h2>
              <p class="text-sm text-gray-600 leading-relaxed">
                How operational meteorologists identify cyclone formation using satellite Dvorak techniques, calculate eyewall replacement cycles on coastal radar, and predict storm surges.
              </p>
            </div>
            <a href="/insights/tracking-bay-of-bengal-cyclones/" class="text-xs font-bold text-[#003399] hover:text-[#1B4DE4] inline-flex items-center gap-1">
              Read Operational Guide →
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
        </div>
      </section>
    `
  },

  // ==========================================
  // 4. ARTICLE: HOW TO READ DOPPLER RADAR
  // ==========================================
  {
    slug: 'insights/how-to-read-doppler-radar',
    title: 'How to Read Doppler Weather Radar | Weather Spectrum',
    description: 'Learn how to interpret Doppler weather radar reflectivity (dBZ), calculate storm speeds, identify cloudbursts, and predict rain down to your neighborhood.',
    h1: 'How to Read a Doppler Weather Radar Like a Meteorologist',
    categoryBadge: 'Meteorological Guide',
    publishedDate: '15 November 2026',
    readTime: '7 min read',
    breadcrumbs: [
      { name: 'Home', url: `${HOST}/` },
      { name: 'Insights', url: `${HOST}/insights/` },
      { name: 'How to Read Doppler Radar', url: `${HOST}/insights/how-to-read-doppler-radar/` }
    ],
    contentHtml: `
      <section class="space-y-6 text-base text-[#2d3748] leading-relaxed">
        <p class="text-lg font-serif italic text-gray-700">
          Have you ever cancelled weekend plans because your smartphone weather app showed an umbrella icon and "80% chance of thunderstorms," only to spend the afternoon sitting under clear blue skies? Or stepped out for milk on a "0% chance of precipitation" afternoon and gotten drenched in a torrential 20-minute downpour?
        </p>
        <p>
          You are not alone. Most weather apps do not forecast what is happening in the sky above your roof right now. They show the output of automated global mathematical models that run twice a day in computer clusters thousands of kilometers away. These models average weather across 20-to-25-kilometer grid boxes. A single thunderstorm cloud, however, is often only 4 to 8 kilometers wide. The model simply cannot see it.
        </p>
        <p>
          There is a much better way: <strong>Doppler Weather Radar</strong>. Once you know how to read a live radar scan, you can predict with 90% certainty whether rain will hit your street within the next 45 minutes. Here is how I taught pilots to read radar, simplified for your everyday life.
        </p>

        <!-- Featured Snippet Target Definition Box -->
        <div class="p-5 rounded-2xl bg-[#EEF2FF] border border-[#C7D2FE] my-4 space-y-2">
          <h2 class="text-base sm:text-lg font-bold text-[#1B4DE4]">What is Doppler Weather Radar and How Does It Work?</h2>
          <p class="text-sm text-[#1f1f1f] leading-relaxed">
            <strong>Doppler weather radar</strong> is an active meteorological remote-sensing instrument that emits directional microwave pulses into the atmosphere and measures returned echo power (reflectivity in dBZ) and frequency shifts (Doppler effect) to track real-time precipitation intensity, storm cell trajectories, and radial wind velocities.
          </p>
        </div>

        <h2 class="text-xl font-bold text-[#1f1f1f] pt-4">1. What Doppler Radar Actually Measures: The dBZ Scale</h2>
        <p>
          A Doppler radar station (like those operated by the India Meteorological Department in Chennai, Vizag, Mumbai, or Delhi) sends out pulses of microwave energy into the atmosphere. When these waves strike water droplets, ice particles, or hailstones, a fraction of that energy bounces back to the radar antenna.
        </p>
        <p>
          The strength of this returned echo is called <strong>reflectivity</strong>, measured in decibels of reflectivity, or <strong>dBZ</strong>. Because the amount of reflected energy increases exponentially with raindrop size (specifically, proportional to the sixth power of the droplet diameter, D<sup>6</sup>), we use colors to represent different intensities:
        </p>

        <div class="overflow-x-auto my-4">
          <table class="w-full text-left text-xs border border-gray-200 rounded-xl overflow-hidden">
            <thead class="bg-gray-100 font-bold text-gray-700">
              <tr>
                <th class="p-3 border-b">Radar Color</th>
                <th class="p-3 border-b">Reflectivity</th>
                <th class="p-3 border-b">Rainfall Rate</th>
                <th class="p-3 border-b">What You Experience On The Ground</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-gray-200">
              <tr>
                <td class="p-3 font-bold text-cyan-600">Light Blue / Cyan</td>
                <td class="p-3 font-mono">15 – 20 dBZ</td>
                <td class="p-3">0.2 – 1.0 mm/h</td>
                <td class="p-3">Fine mist, drizzle, or high humidity. Roads get slightly slick, but no puddles form.</td>
              </tr>
              <tr>
                <td class="p-3 font-bold text-emerald-600">Green</td>
                <td class="p-3 font-mono">20 – 30 dBZ</td>
                <td class="p-3">1.0 – 4.0 mm/h</td>
                <td class="p-3">Light, steady rainfall. Windshield wipers on low; pleasant monsoon showers.</td>
              </tr>
              <tr>
                <td class="p-3 font-bold text-amber-600">Yellow</td>
                <td class="p-3 font-mono">30 – 40 dBZ</td>
                <td class="p-3">4.0 – 12.0 mm/h</td>
                <td class="p-3">Moderate to heavy driving rain. Umbrellas required; gutters start filling.</td>
              </tr>
              <tr>
                <td class="p-3 font-bold text-orange-600">Orange / Bright Red</td>
                <td class="p-3 font-mono">40 – 50 dBZ</td>
                <td class="p-3">12.0 – 45.0 mm/h</td>
                <td class="p-3">Intense convective thunderstorm. Low driving visibility, rapid street waterlogging, gusty winds.</td>
              </tr>
              <tr>
                <td class="p-3 font-bold text-rose-700">Deep Crimson / Magenta</td>
                <td class="p-3 font-mono">55 – 65+ dBZ</td>
                <td class="p-3">50.0 – 100+ mm/h</td>
                <td class="p-3">Severe cloudburst threat or hail core. Extreme updrafts, high risk of flash flooding, flying debris.</td>
              </tr>
            </tbody>
          </table>
        </div>

        <h2 class="text-xl font-bold text-[#1f1f1f] pt-4">2. The 3-Step Routine to Predict Your Rain</h2>
        <p>When you open the <a href="/" class="text-[#003399] font-bold hover:underline">Weather Spectrum Live Radar Scanner</a>, do these three things:</p>
        <ol class="space-y-3 list-decimal list-inside pl-2">
          <li><strong>Find your location marker:</strong> Check if there are colored echoes within 30 to 50 kilometers of your town.</li>
          <li><strong>Play the 1-hour time loop:</strong> Watch the direction the storm cluster is drifting. In India during the Southwest Monsoon (June–Sept), storms generally move from West to East or Southwest to Northeast. During the Northeast Monsoon (Oct–Dec) on the Coromandel coast, storms move from the Bay of Bengal Westward onto land.</li>
          <li><strong>Check if the core is growing or dying:</strong> If the yellow/red patches are expanding between frames, the convective updraft is strengthening. If the reds are fading into green and spreading out, the storm is collapsing and running out of fuel.</li>
        </ol>

        <h2 class="text-xl font-bold text-[#1f1f1f] pt-4">3. Two Common Radar Traps to Watch Out For</h2>
        <div class="space-y-4">
          <div class="p-4 rounded-xl bg-gray-50 border border-gray-200">
            <h3 class="font-bold text-[#1f1f1f]">Virga: "Rain on Radar, Dry on the Ground"</h3>
            <p class="text-sm text-gray-600 mt-1">
              Occasionally, radar shows green or yellow over your city, but not a single drop hits your roof. This happens when the lower atmospheric layer (surface to 1,500 meters) is bone-dry. Rain leaves the cloud base, but evaporates completely in mid-air before reaching the ground. Meteorologists call this <em>virga</em>. If surface humidity is below 35%, beware of virga echoes.
            </p>
          </div>
          <div class="p-4 rounded-xl bg-gray-50 border border-gray-200">
            <h3 class="font-bold text-[#1f1f1f]">Ground Clutter & Mountain Shadows</h3>
            <p class="text-sm text-gray-600 mt-1">
              Radar beams travel straight while the Earth curves. Additionally, hills (like the Eastern Ghats near Visakhapatnam or Western Ghats near Mumbai) block microwave beams, creating "radar shadows" behind peaks where storms hide. Look for persistent stationary blotches near hills that don't move with the wind—that is ground clutter, not rain.
            </p>
          </div>
        </div>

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

        <h2 class="text-xl font-bold text-[#1f1f1f] pt-4">How to Protect Yourself Using Live CPCB Telemetry</h2>
        <p>
          On the <a href="/aqi/delhi/" class="text-[#003399] font-bold hover:underline">Weather Spectrum Delhi CPCB AQI Tracker</a>, observe the diurnal cycle:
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
  // 6. ARTICLE: TRACKING BAY OF BENGAL CYCLONES
  // ==========================================
  {
    slug: 'insights/tracking-bay-of-bengal-cyclones',
    title: 'Tracking Bay of Bengal Cyclones | Weather Spectrum',
    description: 'An operational meteorologist explains how tropical cyclones are tracked in the Bay of Bengal: Dvorak satellite technique, eyewall replacement cycles, and storm surge.',
    h1: 'Inside the Eye: Tracking Bay of Bengal Cyclones from Land and Sky',
    categoryBadge: 'Severe Storm Meteorology',
    publishedDate: '10 November 2026',
    readTime: '9 min read',
    breadcrumbs: [
      { name: 'Home', url: `${HOST}/` },
      { name: 'Insights', url: `${HOST}/insights/` },
      { name: 'Tracking Bay of Bengal Cyclones', url: `${HOST}/insights/tracking-bay-of-bengal-cyclones/` }
    ],
    contentHtml: `
      <section class="space-y-6 text-base text-[#2d3748] leading-relaxed">
        <p class="text-lg font-serif italic text-gray-700">
          The Bay of Bengal is one of the most prolific breeding grounds for tropical cyclones on Earth. Because of its shallow funnel-shaped northern coastline, high sea surface temperatures, and dense coastal population, cyclones striking Andhra Pradesh, Odisha, West Bengal, and Bangladesh have historically been among the deadliest natural disasters in human history.
        </p>
        <p>
          During my years forecasting weather for coastal defense operations, tracking a developing depression over the warm waters of the Andaman Sea was always a test of vigilance. Here is how operational meteorologists track these immense atmospheric heat engines from birth to landfall.
        </p>

        <h2 class="text-xl font-bold text-[#1f1f1f] pt-4">1. The Fuel: Oceanic Thermal Energy & Low Shear</h2>
        <p>
          A tropical cyclone does not form out of thin air. It is a giant thermodynamic engine that converts latent heat released by condensing oceanic moisture into kinetic wind energy. For a cyclone to form, three key conditions must align:
        </p>
        <ul class="space-y-2 list-disc list-inside bg-gray-50 p-4 rounded-xl border border-gray-200 text-sm">
          <li><strong>Sea Surface Temperature (SST) &gt; 28°C:</strong> Warm water provides the evaporation energy. The Bay of Bengal routinely reaches 29°C to 31°C in pre-monsoon (April–May) and post-monsoon (October–November) periods.</li>
          <li><strong>High Ocean Heat Content (OHC):</strong> It is not enough for just the surface to be warm; warm water must extend down to 50–70 meters so that wave turbulence does not churn up cold water that would choke the storm.</li>
          <li><strong>Low Vertical Wind Shear (&lt; 10–15 knots):</strong> If high-altitude jet streams are blowing strong in the opposite direction of surface winds, they tilt and rip apart the vertical thunderstorm chimneys before a circulation center can organize.</li>
        </ul>

        <h2 class="text-xl font-bold text-[#1f1f1f] pt-4">2. The Dvorak Technique: Deciphering the Eye from Satellite</h2>
        <p>
          When a storm is hundreds of kilometers out at sea, there are no weather stations or airplanes flying into it. Meteorologists rely on geostationary satellite imagery (like India's <strong>INSAT-3D and INSAT-3DR</strong>, stationed at 74°E and 82°E).
        </p>
        <p>
          We use the <strong>Dvorak Technique</strong>, invented by American meteorologist Vernon Dvorak. By analyzing thermal infrared cloud temperatures, we measure:
        </p>
        <ul class="space-y-2 list-disc list-inside text-sm">
          <li><strong>T-Numbers (T1.0 to T8.0):</strong> How tightly convective curved bands spiral around the low-pressure center.</li>
          <li><strong>Eye Temperature vs. Eyewall Temperature:</strong> In intense cyclones (T4.5 and above), sinking air inside the eye warms it, while the surrounding eyewall clouds reach cryogenic temperatures colder than -75°C to -85°C. The sharper the temperature contrast between the warm eye and the frozen eyewall, the more powerful the storm.</li>
        </ul>

        <h2 class="text-xl font-bold text-[#1f1f1f] pt-4">3. Coastal Radar Interception: The Final 400 Kilometers</h2>
        <p>
          When the outer rainbands move within 400 km of the Indian coastline, ground Doppler weather radars (like those in Karaikal, Chennai, Machilipatnam, Visakhapatnam, Paradip, and Gopalpur) lock onto the system.
        </p>
        <p>
          Radar gives us two critical data streams that satellites cannot:
        </p>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          <div class="p-4 rounded-xl border border-gray-200 bg-white shadow-sm space-y-1">
            <h3 class="font-bold text-[#003399]">Radial Wind Velocity</h3>
            <p class="text-sm text-gray-600">The radar measures the actual speed of raindrops moving toward or away from the antenna, allowing us to pinpoint the exact radius of maximum winds (RMW).</p>
          </div>
          <div class="p-4 rounded-xl border border-gray-200 bg-white shadow-sm space-y-1">
            <h3 class="font-bold text-[#003399]">Eyewall Replacement Cycles (ERC)</h3>
            <p class="text-sm text-gray-600">In very severe storms, an outer ring of thunderstorms can choke the inner eye, temporarily weakening peak winds before the storm re-organizes and broadens its destructive wind field.</p>
          </div>
        </div>

        <h2 class="text-xl font-bold text-[#1f1f1f] pt-4">4. Storm Surge: The Real Coastal Killer</h2>
        <p>
          Most people fear high winds during a cyclone, but historically, 90% of fatalities in the Bay of Bengal have been caused by <strong>storm surge</strong>—the abnormal rise of sea water above astronomical tides.
        </p>
        <p>
          Two forces create the surge:
        </p>
        <ol class="space-y-2 list-decimal list-inside text-sm text-gray-700">
          <li><strong>The Inverse Barometer Effect:</strong> The extreme low pressure at the cyclone core (often dropping below 960 hPa) pulls the ocean surface upward like a straw (roughly 1 cm rise for every 1 hPa pressure drop).</li>
          <li><strong>Wind Stress Piling Water Onshore:</strong> Sustained 120–180 km/h winds dragging across shallow continental shelves push immense masses of ocean water directly into coastal deltas, inundating areas several kilometers inland.</li>
        </ol>

        <p class="pt-4 border-t border-gray-200 text-sm text-gray-500">
          Authored by <strong>Seetaramjee Kethavarapu</strong>, Chief Systems Architect at Weather Spectrum. Monitor live coastal tracking on the <a href="/bay-of-bengal-cyclone-tracker/" class="text-[#003399] font-bold hover:underline">Bay of Bengal Cyclone Tracker</a>.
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
    description: 'Why do global numerical models struggle with Indian monsoon rain? A military meteorologist explains mesoscale convective systems, sea breezes, and topography.',
    h1: 'Why Forecasting Tropical Monsoon Rain is So Difficult',
    categoryBadge: 'Monsoon Meteorology',
    publishedDate: '05 November 2026',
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

        <h2 class="text-xl font-bold text-[#1f1f1f] pt-4">The Solution: Look at Radar Nowcasts</h2>
        <p>
          Do not rely on a single percentage number for your entire day. During the monsoon:
        </p>
        <ol class="space-y-2 list-decimal list-inside text-sm text-gray-700">
          <li>Use the 10-day numerical forecast to know the <em>general atmospheric mood</em> (active monsoon vs monsoon break).</li>
          <li>On the day itself, switch to the <strong>live Doppler radar scanner</strong> to see the exact convective cells forming, their speed, and their heading.</li>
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
    title: 'Forecasting Methodology & NWP | Weather Spectrum',
    description: 'Explore the scientific methodology behind Weather Spectrum: ECMWF IFS 0.25°, GFS numerical models, Marshall-Palmer radar reflectivity calibration, and aviation METAR downscaling.',
    h1: 'Weather Spectrum Meteorological Forecasting Methodology & NWP Architecture',
    categoryBadge: 'Scientific Architecture',
    publishedDate: 'November 2026',
    readTime: '6 min read',
    breadcrumbs: [
      { name: 'Home', url: `${HOST}/` },
      { name: 'Methodology', url: `${HOST}/methodology/` }
    ],
    contentHtml: `
      <section class="space-y-6 text-base text-[#2d3748] leading-relaxed">
        <h2 class="text-xl font-bold text-[#1f1f1f]">1. Numerical Weather Prediction (NWP) Model Ingestion</h2>
        <p>
          Weather Spectrum operates on a multi-model ensemble framework that ingests continuous gridded binary (GRIB2) telemetry from the world's premier operational meteorological supercomputing centers. The primary synoptic foundation is provided by the European Centre for Medium-Range Weather Forecasts (ECMWF) Integrated Forecasting System (IFS) at 0.25° resolution (~28 km grid spacing), cross-referenced with NOAA's National Centers for Environmental Prediction (NCEP) Global Forecast System (GFS) 0.25° deterministic run.
        </p>
        <p>
          Model cycles (00Z, 06Z, 12Z, and 18Z) are ingested via high-throughput edge workers, unpackaging geopotential height fields (500 hPa and 850 hPa levels), convective available potential energy (CAPE), lifted index (LI), vertical wind shear, and multi-layer relative humidity.
        </p>

        <h2 class="text-xl font-bold text-[#1f1f1f] pt-2">2. Doppler Radar Reflectivity & Marshall-Palmer Equation</h2>
        <p>
          Real-time precipitation surveillance utilizes calibrated Doppler weather radar mosaics. Raw radar reflectivity factor (Z) measured in decibels (dBZ) is converted into instantaneous rainfall rate (R in mm/h) using empirical Z-R relationships derived from droplet size distributions (DSD).
        </p>
        <div class="p-4 rounded-xl bg-gray-50 border border-gray-200 text-xs font-mono text-gray-800 space-y-1">
          <div class="font-bold text-[#003399]">Standard Stratiform Convective Equation:</div>
          <div>Z = 200 · R<sup>1.6</sup> &nbsp;⟺&nbsp; R = (10<sup>dBZ / 10</sup> / 200)<sup>(1 / 1.6)</sup></div>
          <div class="text-gray-500 text-[11px] mt-1">Tropical Monsoon Convective Regimes: Z = 300 · R<sup>1.4</sup> applied during active monsoon depressions and tropical cyclones.</div>
        </div>
        <p>
          Doppler nowcasting employs high-speed advection vector cross-correlation across consecutive 10-minute radar frames, projecting storm cell displacement, rotation signatures, and precipitation centroids up to 60 minutes into the future with zero artificial hallucination.
        </p>

        <h2 class="text-xl font-bold text-[#1f1f1f] pt-2">3. Ground-Truth Calibration & Spatial Downscaling</h2>
        <p>
          Global NWP output cannot be consumed directly for local microclimates. Weather Spectrum applies bilinear spatial downscaling with topographically sensitive lapse-rate adjustments (-6.5°C per 1,000 meters elevation gain) across India's complex terrain, including the Western Ghats, Eastern Ghats, Deccan Plateau, and Indo-Gangetic Plain.
        </p>
        <p>
          Continuous ground-truth validation is performed against automated weather stations (AWS) and international aviation METAR aerodrome observations across 97 Indian airports, dynamically correcting local barometric pressure, dewpoint depression, and surface friction wind speeds.
        </p>
      </section>
    `
  },
  {
    slug: 'data-sources',
    title: 'Data Sources & Sensor Networks | Weather Spectrum',
    description: 'Verified scientific data sources of Weather Spectrum: IMD S-band radar, CPCB CAAQMS air quality telemetry, ECMWF IFS, NOAA GFS, and JTWC cyclone advisories.',
    h1: 'Authoritative Meteorological Data Sources & Sensor Networks',
    categoryBadge: 'Open Data & Sensor Networks',
    publishedDate: 'November 2026',
    readTime: '5 min read',
    breadcrumbs: [
      { name: 'Home', url: `${HOST}/` },
      { name: 'Data Sources', url: `${HOST}/data-sources/` }
    ],
    contentHtml: `
      <section class="space-y-6 text-base text-[#2d3748] leading-relaxed">
        <h2 class="text-xl font-bold text-[#1f1f1f]">1. India Meteorological Department (IMD) Ground Radars & Satellites</h2>
        <p>
          Weather Spectrum benchmarks operational storm warnings, cyclone genesis bulletins, and coastal rainfall against official bulletins issued by the India Meteorological Department (Ministry of Earth Sciences, Government of India). Our Doppler rain scanner integrates regional coverage from IMD S-Band (10 cm wavelength) and C-Band (5 cm wavelength) radar stations stationed along the Coromandel, Konkan, Malabar, and Northern Circars coastlines.
        </p>
        <p>
          Cloud-top infrared and visible surveillance is synchronized with geostationary meteorological satellites INSAT-3D and INSAT-3DR stationed at 74°E and 82°E orbital longitudes.
        </p>

        <h2 class="text-xl font-bold text-[#1f1f1f] pt-2">2. Central Pollution Control Board (CPCB) CAAQMS Telemetry</h2>
        <p>
          All air quality index (AQI) metrics, particulate matter (PM2.5 and PM10), nitrogen dioxide (NO2), sulphur dioxide (SO2), and carbon monoxide (CO) concentrations are derived directly from Continuous Ambient Air Quality Monitoring Stations (CAAQMS) deployed under the Central Pollution Control Board (CPCB) and State Pollution Control Boards. Sub-index calculations follow India's official National Air Quality Index (NAQI) breakpoints.
        </p>

        <h2 class="text-xl font-bold text-[#1f1f1f] pt-2">3. Global Numerical Weather Prediction (NWP) Consortia</h2>
        <ul class="space-y-2 list-disc list-inside text-sm text-gray-700">
          <li><strong>ECMWF (European Centre for Medium-Range Weather Forecasts):</strong> Atmospheric high-resolution (HRES) deterministic forecast (0.25° horizontal grid, CC-BY 4.0 permissive open data).</li>
          <li><strong>NOAA NCEP (National Centers for Environmental Prediction):</strong> Global Forecast System (GFS) and Global Ensemble Forecast System (GEFS) convective parameters.</li>
          <li><strong>JTWC (Joint Typhoon Warning Center):</strong> Tropical cyclone track guidance, Dvorak current intensity (CI) numbers, and 1-minute sustained wind conversions for the North Indian Ocean basin.</li>
          <li><strong>Aviation METAR/SPECI Network:</strong> Official ICAO aerodrome reports from Indian airports (e.g. VOMM Chennai, VOBZ Vijayawada, VIDP Delhi, VABB Mumbai) distributed via WMO GTS under Resolution 1 unrestricted commercial open policy.</li>
        </ul>

        <h2 class="text-xl font-bold text-[#1f1f1f] pt-2">4. RainViewer Doppler Radar Mosaics</h2>
        <p>
          Global precipitation radar reflectivity mosaics and historical loop tiles are provided under attribution by <a href="https://www.rainviewer.com/" target="_blank" rel="noopener noreferrer" class="text-[#1B4DE4] hover:underline font-semibold">RainViewer</a>, synthesizing Doppler radar installations across India and worldwide.
        </p>
      </section>
    `
  },
  {
    slug: 'editorial-policy',
    title: 'Editorial Policy & Verification | Weather Spectrum',
    description: 'Weather Spectrum editorial standards: strict scientific objectivity, zero storm sensationalism, IMD cyclone classification adherence, and veteran meteorologist oversight.',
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
      </section>
    `
  }
];

function buildFullHtml(cfg: EeatPageConfig): string {
  const canonicalUrl = `${HOST}/${cfg.slug}/`;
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
  <meta name="theme-color" content="#ffffff" />
  <link rel="canonical" href="${canonicalUrl}" />

  <!-- Google AdSense Account & Verification -->
  <meta name="google-adsense-account" content="ca-pub-3302864442716795" />
  <script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-3302864442716795" crossorigin="anonymous"></script>

  <!-- Open Graph -->
  <meta property="og:type" content="article" />
  <meta property="og:url" content="${canonicalUrl}" />
  <meta property="og:title" content="${cfg.title}" />
  <meta property="og:description" content="${cfg.description}" />
  <meta property="og:image" content="${HOST}/og-radar-preview.png" />
  <meta property="og:site_name" content="Weather Spectrum" />
  <meta property="og:locale" content="en_IN" />

  <!-- Twitter Card -->
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:url" content="${canonicalUrl}" />
  <meta name="twitter:title" content="${cfg.title}" />
  <meta name="twitter:description" content="${cfg.description}" />
  <meta name="twitter:image" content="${HOST}/og-radar-preview.png" />

  <link rel="icon" type="image/svg+xml" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>⚡</text></svg>" />

  <!-- Performance Single Inter Font Hint -->
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link rel="preload" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" as="style" />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet" />

  <!-- JSON-LD Structured Data Graph with Strict E-E-A-T and Standardized NAP -->
  <script type="application/ld+json">
  {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Article",
        "@id": "${canonicalUrl}#article",
        "url": "${canonicalUrl}",
        "headline": "${cfg.h1}",
        "description": "${cfg.description}",
        "inLanguage": "en-IN",
        "datePublished": "2026-11-01T00:00:00+05:30",
        "dateModified": "2026-11-21T10:00:00+05:30",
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
          "url": "${HOST}/",
          "logo": {
            "@type": "ImageObject",
            "url": "${HOST}/og-radar-preview.png"
          }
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
      }
    ]
  }
  </script>
  <style>
    body { font-family: 'Inter', system-ui, -apple-system, sans-serif; }
  </style>
  <script src="https://cdn.tailwindcss.com"></script>
</head>
<body class="bg-[#F8F9FA] text-[#1f1f1f] selection:bg-[#1B4DE4] selection:text-white antialiased">
  <div id="root" class="min-h-screen flex flex-col justify-between">
    <!-- Top Navigation Bar -->
    <header class="border-b border-gray-200 bg-white sticky top-0 z-30 shadow-xs py-3.5 px-4">
      <div class="max-w-[1120px] mx-auto flex items-center justify-between gap-4">
        <a href="/" class="flex items-center gap-2.5 font-bold text-base text-[#1f1f1f]">
          <span class="w-8 h-8 rounded-lg bg-gradient-to-br from-[#003399] to-[#1B4DE4] flex items-center justify-center text-white text-xs font-black shadow-xs">WS</span>
          <span class="tracking-tight">Weather Spectrum</span>
        </a>
        <nav class="flex items-center gap-3 sm:gap-6 text-xs sm:text-sm font-semibold text-[#5f6368]">
          <a href="/" class="hover:text-[#1B4DE4] transition-colors">Radar Scanner</a>
          <a href="/weather/chennai/" class="hover:text-[#1B4DE4] transition-colors hidden sm:inline">Forecasts</a>
          <a href="/bay-of-bengal-cyclone-tracker/" class="hover:text-[#1B4DE4] transition-colors hidden md:inline">Cyclone Tracker</a>
          <a href="/insights/" class="text-[#003399] font-bold hover:text-[#1B4DE4] transition-colors">Insights &amp; Guides</a>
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
        <div class="flex items-center gap-3 text-xs text-gray-500 pt-1">
          <span class="font-semibold text-gray-800">By Seetaramjee Kethavarapu</span>
          <span>·</span>
          <span>Veteran IAF Meteorologist (20+ Yrs)</span>
          <span>·</span>
          <span>Anakapalle, Andhra Pradesh</span>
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
            M.Sc. in Physics. 20+ years operational military weather forecasting across the Indian Air Force. Founded Weather Spectrum from Anakapalle, Andhra Pradesh, to bring uncompromised, unbloated Doppler radar and meteorological telemetry to everyone in India.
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
          <a href="/" class="px-3.5 py-1.5 rounded-full bg-white border border-gray-200 text-[#1f1f1f] hover:border-[#1B4DE4]">Live All-India Radar</a>
          <a href="/insights/" class="px-3.5 py-1.5 rounded-full bg-white border border-gray-200 text-[#1f1f1f] hover:border-[#1B4DE4]">All Insights &amp; Articles</a>
          <a href="/insights/how-to-read-doppler-radar/" class="px-3.5 py-1.5 rounded-full bg-white border border-gray-200 text-[#1f1f1f] hover:border-[#1B4DE4]">Reading Radar Guide</a>
          <a href="/insights/why-delhi-air-turns-toxic/" class="px-3.5 py-1.5 rounded-full bg-white border border-gray-200 text-[#1f1f1f] hover:border-[#1B4DE4]">Delhi Smog Inversion</a>
          <a href="/insights/tracking-bay-of-bengal-cyclones/" class="px-3.5 py-1.5 rounded-full bg-white border border-gray-200 text-[#1f1f1f] hover:border-[#1B4DE4]">Bay of Bengal Cyclones</a>
          <a href="/insights/monsoon-rainfall-forecasting/" class="px-3.5 py-1.5 rounded-full bg-white border border-gray-200 text-[#1f1f1f] hover:border-[#1B4DE4]">Monsoon Convective Rain</a>
          <a href="/methodology/" class="px-3.5 py-1.5 rounded-full bg-white border border-gray-200 text-[#1f1f1f] hover:border-[#1B4DE4]">Forecasting Methodology</a>
          <a href="/data-sources/" class="px-3.5 py-1.5 rounded-full bg-white border border-gray-200 text-[#1f1f1f] hover:border-[#1B4DE4]">Data Sources</a>
          <a href="/editorial-policy/" class="px-3.5 py-1.5 rounded-full bg-white border border-gray-200 text-[#1f1f1f] hover:border-[#1B4DE4]">Editorial Policy</a>
          <a href="/bay-of-bengal-cyclone-tracker/" class="px-3.5 py-1.5 rounded-full bg-white border border-gray-200 text-[#1f1f1f] hover:border-[#1B4DE4]">Cyclone Tracker</a>
        </div>
      </section>
    </main>

    <!-- Global Footer -->
    <footer class="border-t border-gray-200 bg-white py-8 px-4 text-xs text-[#5f6368]">
      <div class="max-w-[1120px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <p class="font-bold text-[#1f1f1f]">Weather Spectrum (weatherspectrum.in)</p>
          <p class="mt-0.5">Founded by Seetaramjee Kethavarapu (IAF Retd.) · Anakapalle, Andhra Pradesh (531001)</p>
        </div>
        <div class="flex items-center gap-4">
          <a href="/about/" class="hover:underline">About</a>
          <a href="/contact/" class="hover:underline">Contact</a>
          <a href="/privacy/" class="hover:underline">Privacy Policy</a>
          <a href="/terms/" class="hover:underline">Terms of Service</a>
          <a href="/sitemap.xml" class="hover:underline">Sitemap</a>
        </div>
      </div>
    </footer>
  </div>
  <!-- Adsterra Global Ad Script -->
  <script data-cfasync="false" src="https://bauval.org/14/2c88d11f98e90693e9d2415b691e7a61"></script>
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
