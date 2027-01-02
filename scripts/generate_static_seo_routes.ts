import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';
import { CITIES } from '../src/data/cities';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const HOST = 'https://weatherspectrum.in';
const PUBLIC_DIR = path.resolve(__dirname, '../public');

const NOW = new Date();
const NOW_ISO = NOW.toISOString();
const TODAY_STR = NOW_ISO.split('T')[0];
const FORMATTED_DATE = NOW.toLocaleDateString('en-IN', {
  timeZone: 'Asia/Kolkata',
  weekday: 'long',
  year: 'numeric',
  month: 'long',
  day: 'numeric'
});

interface BreadcrumbItem {
  name: string;
  url: string;
}

export interface FaqItem {
  question: string;
  answer: string;
}

function fitTitle(base: string, brand = ' | Weather Spectrum'): string {
  if (`${base}${brand}`.length <= 60) return `${base}${brand}`;
  const compactReplacements: Array<[string, string]> = [
    [' Weather & 10-Day Forecast', ' Weather Forecast'],
    [' AQI Today & Live PM2.5', ' AQI & PM2.5'],
    [' Rain & Weather Map', ' Weather Map'],
  ];
  let current = base;
  for (const [from, to] of compactReplacements) {
    if (current.includes(from)) {
      current = current.replace(from, to);
      if (`${current}${brand}`.length <= 60) return `${current}${brand}`;
    }
  }
  const shortBrand = ' | WeatherSpectrum';
  if (`${current}${shortBrand}`.length <= 60) return `${current}${shortBrand}`;
  const maxBase = 60 - brand.length;
  const wordTrimmed = current.slice(0, maxBase).replace(/\s+\S*$/, '').trimEnd();
  return `${wordTrimmed || current.slice(0, maxBase).trimEnd()}${brand}`;
}

function getNearbyCities(
  target: (typeof CITIES)[number],
  pool: typeof CITIES,
  count = 4
): typeof CITIES {
  return pool
    .filter(c => c.id !== target.id && c.id !== 'all-india' && c.id !== 'india')
    .map(c => ({
      city: c,
      distSq: Math.pow(c.lat - target.lat, 2) + Math.pow(c.lon - target.lon, 2)
    }))
    .sort((a, b) => a.distSq - b.distSq)
    .slice(0, count)
    .map(item => item.city);
}

function calcSunTimesIST(lat: number, lon: number, date: Date = new Date()): { sunrise: string; sunset: string } {
  const start = Date.UTC(date.getUTCFullYear(), 0, 0);
  const dayOfYear = Math.floor((date.getTime() - start) / 86400000);
  const rad = Math.PI / 180;
  const gamma = ((2 * Math.PI) / 365) * (dayOfYear - 1);
  const eqtime = 229.18 * (0.000075 + 0.001868 * Math.cos(gamma) - 0.032077 * Math.sin(gamma) - 0.014615 * Math.cos(2 * gamma) - 0.040849 * Math.sin(2 * gamma));
  const decl = 0.006918 - 0.399912 * Math.cos(gamma) + 0.070257 * Math.sin(gamma) - 0.006758 * Math.cos(2 * gamma) + 0.000907 * Math.sin(2 * gamma);
  const latRad = lat * rad;
  const cosHa = Math.max(-1, Math.min(1, (Math.cos(90.833 * rad) / (Math.cos(latRad) * Math.cos(decl))) - Math.tan(latRad) * Math.tan(decl)));
  const haDeg = Math.acos(cosHa) / rad;
  const fmt = (utcMin: number) => {
    const m = ((utcMin + 330) % 1440 + 1440) % 1440;
    return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(Math.round(m % 60)).padStart(2, '0')}`;
  };
  return { sunrise: fmt(720 - 4 * (lon + haDeg) - eqtime), sunset: fmt(720 - 4 * (lon - haDeg) - eqtime) };
}

function renderPageHtml({
  route,
  title,
  description,
  h1,
  h2,
  cityName,
  stateName,
  lat,
  lon,
  cityId = '',
  nearbyCities = [],
  schemaType = 'WeatherForecast',
  breadcrumbs = [],
  extraContent = '',
  faqs = [],
  imageObject = null,
  noindex = false,
  cityCacheJson = ''
}: {
  route: string;
  title: string;
  description: string;
  h1: string;
  h2: string;
  cityName: string;
  stateName: string;
  lat: number;
  lon: number;
  cityId?: string;
  nearbyCities?: typeof CITIES;
  schemaType?: string;
  breadcrumbs?: BreadcrumbItem[];
  extraContent?: string;
  faqs?: FaqItem[];
  imageObject?: {
    name: string;
    caption: string;
    description: string;
    contentUrl: string;
  } | null;
  noindex?: boolean;
  cityCacheJson?: string;
}) {
  const cleanRoute = route.startsWith('/') ? route : `/${route}`;
  const canonicalUrl = `${HOST}${cleanRoute.endsWith('/') ? cleanRoute : `${cleanRoute}/`}`;

  const defaultBreadcrumbs: BreadcrumbItem[] = [
    { name: 'Home', url: `${HOST}/` },
    ...(breadcrumbs.length > 0 ? breadcrumbs : [{ name: `${cityName} Weather`, url: canonicalUrl }])
  ];

  const breadcrumbElements = defaultBreadcrumbs.map((b, idx) => ({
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
  <title>${title}</title>
  <meta name="description" content="${description}" />
  <meta name="author" content="Seetaramjee Kethavarapu (IAF Retd. Meteorologist)" />
  <meta name="robots" content="${noindex ? 'noindex, follow' : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'}" />
  <meta name="theme-color" content="#020712" />
  <link rel="canonical" href="${canonicalUrl}" />

  <!-- Open Graph / Social -->
  <meta property="og:type" content="website" />
  <meta property="og:url" content="${canonicalUrl}" />
  <meta property="og:title" content="${title}" />
  <meta property="og:description" content="${description}" />
  <meta property="og:image" content="${HOST}/og-cover.png" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:site_name" content="Weather Spectrum" />
  <meta property="og:locale" content="en_IN" />

  <!-- Twitter Card -->
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:url" content="${canonicalUrl}" />
  <meta name="twitter:title" content="${title}" />
  <meta name="twitter:description" content="${description}" />
  <meta name="twitter:image" content="${HOST}/og-cover.png" />

  <link rel="icon" type="image/svg+xml" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>⚡</text></svg>" />
  <link rel="icon" type="image/png" sizes="48x48" href="/favicon-48x48.png?v=2" />
  <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
  <link rel="alternate" type="application/rss+xml" title="Weather Spectrum RSS Feed" href="${HOST}/rss.xml" />

  <!-- Performance Preconnect Hints -->
  <link rel="preconnect" href="https://radar-data.weatherspectrum.in" crossorigin />
  <link rel="dns-prefetch" href="https://radar-data.weatherspectrum.in" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link rel="preload" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" as="style" />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet" media="print" onload="this.media='all'" />
  <noscript><link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet" /></noscript>
  <script type="speculationrules">
  {
    "prefetch": [
      {
        "source": "list",
        "urls": ${JSON.stringify(
          cityId
            ? [`/weather/${cityId}/`, ...nearbyCities.slice(0, 3).map(c => `/weather/${c.id}/`)]
            : ['/weather/chennai/', '/weather/delhi/', '/weather/vizag/', '/radar/']
        )},
        "eagerness": "moderate"
      }
    ]
  }
  </script>

  <!-- JSON-LD Structured Data Graph with Strict E-E-A-T and Standardized NAP -->
  <script type="application/ld+json" id="dynamic-route-schema">
  {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": "${canonicalUrl}#webpage",
        "url": "${canonicalUrl}",
        "name": "${title}",
        "description": "${description}",
        "inLanguage": "en-IN",
        "dateModified": "${NOW_ISO}",
        "isPartOf": {
          "@type": "WebSite",
          "@id": "${HOST}/#website",
          "name": "Weather Spectrum",
          "url": "${HOST}/"
        }
      },
      {
        "@type": "${schemaType}",
        "@id": "${canonicalUrl}#feature",
        "name": "${h1}",
        "url": "${canonicalUrl}",
        ${schemaType === 'Dataset' ? `
        "license": "${HOST}/terms/",
        "isAccessibleForFree": true,
        "temporalCoverage": "P1D",
        "variableMeasured": ${JSON.stringify(
          cleanRoute.startsWith('/aqi/')
            ? ['PM2.5', 'PM10', 'NO2', 'O3', 'Air Quality Index']
            : ['Temperature', 'Precipitation', 'Wind Speed', 'Relative Humidity', 'Precipitation Map']
        )},
        "distribution": [
          {
            "@type": "DataDownload",
            "encodingFormat": "text/html",
            "contentUrl": "${canonicalUrl}"
          }
        ],` : ''}
        "spatialCoverage": {
          "@type": "Place",
          "name": "${cityName}, ${stateName}",
          "geo": {
            "@type": "GeoCoordinates",
            "latitude": ${lat},
            "longitude": ${lon}
          }
        },
        "provider": {
          "@type": "Organization",
          "@id": "${HOST}/#organization",
          "name": "Weather Spectrum",
          "url": "${HOST}/",
          "address": {
            "@type": "PostalAddress",
            "streetAddress": "Meteorological Observatory & Research Station",
            "addressLocality": "Chennai",
            "addressRegion": "Tamil Nadu",
            "postalCode": "600001",
            "addressCountry": "IN"
          },
          "founder": {
            "@type": "Person",
            "@id": "${HOST}/about/#founder",
            "name": "Seetaramjee Kethavarapu",
            "jobTitle": "Founder & Chief Meteorological Systems Architect",
            "description": "20 Years Indian Air Force (IAF) Operational Meteorologist, M.Sc. in Physics. Headquartered in Chennai, Tamil Nadu.",
            "url": "${HOST}/about/"
          }
        }
      },
      {
        "@type": "BreadcrumbList",
        "itemListElement": ${JSON.stringify(breadcrumbElements, null, 2)}
      }${faqs && faqs.length > 0 ? `,
      {
        "@type": "FAQPage",
        "@id": "${canonicalUrl}#faq",
        "mainEntity": ${JSON.stringify(faqs.map(f => ({
          "@type": "Question",
          "name": f.question,
          "acceptedAnswer": {
            "@type": "Answer",
            "text": f.answer
          }
        })), null, 2)}
      }` : ''}
    ]
  }
  </script>
  <!-- BLOG_MAIN_CSS -->
</head>
<body class="bg-[#020712] text-[#f8fafc] selection:bg-[#10b981] selection:text-white font-sans antialiased">
  ${cityCacheJson ? `<script id="ws-city-cache" type="application/json">${cityCacheJson}</script>` : ''}
  <div id="root"></div>
  <div id="static-seo-content">
    <main class="max-w-[1120px] mx-auto px-4 py-8 space-y-6">
      <section class="space-y-2.5">
        <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#EEF2FF] text-[#1B4DE4] text-xs font-semibold">
          <span>● Live Meteorological Telemetry</span>
          <span>·</span>
          <span>GPS: ${lat.toFixed(4)}°N, ${lon.toFixed(4)}°E</span>
          <span>·</span>
          <time datetime="${NOW_ISO}" class="text-[#5f6368]">${FORMATTED_DATE}</time>
        </div>
        <h1 class="text-2xl sm:text-3xl font-bold text-[#1f1f1f] tracking-tight">
          ${h1}
        </h1>
        <h2 class="text-base text-[#5f6368] font-medium">
          ${h2}
        </h2>
        <p class="text-sm text-[#5f6368] max-w-3xl leading-relaxed">
          ${description} Real-time meteorological telemetry assimilated by Weather Spectrum, founded by 
          veteran Indian Air Force (IAF) Meteorologist <strong class="text-[#1f1f1f]">Seetaramjee Kethavarapu</strong>.
        </p>
      </section>

      ${extraContent}

      ${faqs && faqs.length > 0 ? `
      <!-- FAQ Section (Schema-Backed Accordions) -->
      <section class="bg-white border border-gray-200 rounded-2xl p-6 space-y-4">
        <div class="flex items-center gap-2 border-b border-gray-200 pb-3">
          <span class="text-base font-bold text-[#1B4DE4]">●</span>
          <h2 class="text-base sm:text-lg font-bold text-[#1f1f1f]">Frequently Asked Questions & Expert Guidance</h2>
        </div>
        <div class="space-y-3">
          ${faqs.map(f => `
            <details class="group border border-gray-200 rounded-xl p-4 bg-[#F8F9FA] transition">
              <summary class="flex items-center justify-between cursor-pointer font-semibold text-sm text-[#1f1f1f]">
                <span>${f.question}</span>
                <span class="ml-2 text-[#1B4DE4] transition-transform group-open:rotate-180">▼</span>
              </summary>
              <div class="mt-3 text-xs sm:text-sm text-[#5f6368] leading-relaxed border-t border-gray-200 pt-3">
                ${f.answer}
              </div>
            </details>
          `).join('')}
        </div>
      </section>
      ` : ''}

      <!-- Quick Nav Hubs (Sibling City Links + Nearest Regional Stations) -->
      <section class="p-6 rounded-2xl bg-[#F4F5F7] space-y-3">
        <h2 class="text-sm sm:text-base font-bold text-[#1f1f1f]">${cityId ? `${cityName} Telemetry & Nearby Regional Stations` : 'Explore Regional Weather Stations & Intelligence Hubs'}</h2>
        <div class="flex flex-wrap gap-2 text-xs">
          ${cityId ? `
            <a href="/weather/${cityId}/" class="px-3.5 py-1.5 rounded-full bg-white border border-gray-200 text-[#1f1f1f] hover:border-[#1B4DE4]">${cityName} Weather Forecast</a>
            <a href="/radar/${cityId}/" class="px-3.5 py-1.5 rounded-full bg-white border border-gray-200 text-[#1f1f1f] hover:border-[#1B4DE4]">${cityName} Live Weather Map</a>
            <a href="/aqi/${cityId}/" class="px-3.5 py-1.5 rounded-full bg-white border border-gray-200 text-[#1f1f1f] hover:border-[#1B4DE4]">${cityName} Air Quality</a>
            ${nearbyCities.map(nc => `
              <a href="/weather/${nc.id}/" class="px-3.5 py-1.5 rounded-full bg-white border border-gray-200 text-[#1f1f1f] hover:border-[#1B4DE4]">${nc.name} Weather</a>
              <a href="/radar/${nc.id}/" class="px-3.5 py-1.5 rounded-full bg-white border border-gray-200 text-[#1f1f1f] hover:border-[#1B4DE4]">${nc.name} Weather Map</a>
            `).join('')}
            <a href="/bay-of-bengal-cyclone-tracker/" class="px-3.5 py-1.5 rounded-full bg-white border border-gray-200 text-[#1f1f1f] hover:border-[#1B4DE4]">Cyclone Tracker</a>
            <a href="/radar-status/" class="px-3.5 py-1.5 rounded-full bg-white border border-gray-200 text-[#1f1f1f] hover:border-[#1B4DE4]">Station Status</a>
          ` : `
            <a href="/weather/chennai/" class="px-3.5 py-1.5 rounded-full bg-white border border-gray-200 text-[#1f1f1f] hover:border-[#1B4DE4]">Chennai HQ Forecast</a>
            <a href="/weather/chennai/?tab=radar" class="px-3.5 py-1.5 rounded-full bg-white border border-gray-200 text-[#1f1f1f] hover:border-[#1B4DE4]">Chennai Weather Map</a>
            <a href="/weather/delhi/" class="px-3.5 py-1.5 rounded-full bg-white border border-gray-200 text-[#1f1f1f] hover:border-[#1B4DE4]">Delhi Forecast</a>
            <a href="/weather/delhi/?tab=aqi" class="px-3.5 py-1.5 rounded-full bg-white border border-gray-200 text-[#1f1f1f] hover:border-[#1B4DE4]">Delhi Air Quality</a>
            <a href="/weather/vizag/" class="px-3.5 py-1.5 rounded-full bg-white border border-gray-200 text-[#1f1f1f] hover:border-[#1B4DE4]">Vizag Forecast</a>
            <a href="/weather/vizag/?tab=radar" class="px-3.5 py-1.5 rounded-full bg-white border border-gray-200 text-[#1f1f1f] hover:border-[#1B4DE4]">Vizag Weather Map</a>
            <a href="/weather/bangalore/" class="px-3.5 py-1.5 rounded-full bg-white border border-gray-200 text-[#1f1f1f] hover:border-[#1B4DE4]">Bengaluru Forecast</a>
            <a href="/weather/mumbai/" class="px-3.5 py-1.5 rounded-full bg-white border border-gray-200 text-[#1f1f1f] hover:border-[#1B4DE4]">Mumbai Forecast</a>
            <a href="/weather/kolkata/" class="px-3.5 py-1.5 rounded-full bg-white border border-gray-200 text-[#1f1f1f] hover:border-[#1B4DE4]">Kolkata Forecast</a>
            <a href="/weather/anakapalle/" class="px-3.5 py-1.5 rounded-full bg-white border border-gray-200 text-[#1f1f1f] hover:border-[#1B4DE4]">Anakapalle Forecast</a>
            <a href="/bay-of-bengal-cyclone-tracker/" class="px-3.5 py-1.5 rounded-full bg-white border border-gray-200 text-[#1f1f1f] hover:border-[#1B4DE4]">Cyclone Tracker</a>
            <a href="/radar-status/" class="px-3.5 py-1.5 rounded-full bg-white border border-gray-200 text-[#1f1f1f] hover:border-[#1B4DE4]">Station Status</a>
          `}
        </div>
      </section>

      <!-- Founder E-E-A-T Card with Standardized NAP -->
      <section class="p-5 rounded-2xl bg-white border border-gray-200 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <div class="text-xs text-[#1B4DE4] font-semibold uppercase">Chief Meteorological Systems Architect</div>
          <div class="text-base font-bold text-[#1f1f1f]">Seetaramjee Kethavarapu — Veteran IAF Meteorologist</div>
          <div class="text-xs text-[#5f6368] mt-0.5">20+ Years Military Synoptic Meteorology · Headquarters: Chennai, Tamil Nadu (600001)</div>
        </div>
        <div class="flex gap-2">
          <a href="/insights/" class="px-4 py-2 rounded-lg bg-[#003399] text-xs font-semibold text-white hover:bg-blue-800">Meteorological Guides</a>
          <a href="/about/" class="px-4 py-2 rounded-lg bg-[#F4F5F7] text-xs font-semibold text-[#1f1f1f] hover:bg-gray-200">About Founder</a>
          <a href="/contact/" class="px-4 py-2 rounded-lg bg-[#F4F5F7] text-xs font-semibold text-[#1f1f1f] hover:bg-gray-200">Contact</a>
        </div>
      </section>

      <!-- Authoritative Open Data Sources & Methodology Summary -->
      <section class="p-5 rounded-2xl bg-[#F4F5F7] border border-gray-200 space-y-2 text-xs text-[#4B5563] leading-relaxed">
        <h2 class="text-sm font-bold text-[#1f1f1f]">Open Meteorological Data Sources &amp; Attribution</h2>
        <p>
          Forecasts and atmospheric data on this page are derived from public-domain numerical models and permissive open-license feeds:
          <a href="https://www.ncep.noaa.gov/" class="underline hover:text-[#1B4DE4]" rel="noopener noreferrer">NOAA NCEP GFS 0.25° &amp; GEFS 0.5°</a> (US Public Domain — 6-hourly rain, wind, cloud, CAPE &amp; extended mean),
          <a href="https://api.met.no/" class="underline hover:text-[#1B4DE4]" rel="noopener noreferrer">MET Norway Locationforecast 2.0</a> (CC BY 4.0 — point forecast fallback, pressure &amp; wind direction),
          <a href="https://www.eumetsat.int/" class="underline hover:text-[#1B4DE4]" rel="noopener noreferrer">EUMETSAT Meteosat-9 IODC IR WMS</a> (optional live satellite cloud-top overlay),
          <a href="https://gmao.gsfc.nasa.gov/weather_prediction/GEOS-CF/" class="underline hover:text-[#1B4DE4]" rel="noopener noreferrer">NASA GMAO GEOS-CF v2</a> (US Public Domain — 0.25° hourly chemistry model scored on India’s official CPCB NAQI scale),
          <a href="https://aviationweather.gov/" class="underline hover:text-[#1B4DE4]" rel="noopener noreferrer">WMO GTS Aviation METAR</a> (active Indian ICAO airports, ~68+ live), and
          NOAA NHC / NASA EONET v3 storm feeds.
          For official severe weather warnings, Doppler radar sweeps, and disaster advisories, always consult the
          <a href="https://mausam.imd.gov.in/" class="underline hover:text-[#1B4DE4]" rel="noopener noreferrer">India Meteorological Department (IMD)</a>
          and <a href="https://rsmcnewdelhi.imd.gov.in/" class="underline hover:text-[#1B4DE4]" rel="noopener noreferrer">RSMC New Delhi</a>.
          Headquartered in Chennai, Tamil Nadu · Coverage spans 350+ Indian cities.
        </p>
      </section>
    </main>
  </div>
</body>
</html>
`;
}

// Dedicated High-Value Delhi CPCB Telemetry & Station Breakdown Content
const delhiAqiContent = `
  <section class="space-y-6">
    <!-- Live Telemetry Station Card -->
    <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
      <div class="md:col-span-1 p-6 rounded-2xl bg-[#F4F5F7] border border-gray-200 flex flex-col justify-between">
        <div>
          <div class="flex items-center justify-between text-xs text-[#5f6368] font-semibold mb-2">
            <span>LIVE CPCB TELEMETRY</span>
            <span class="inline-flex items-center gap-1.5 text-emerald-700">
              <span class="w-2 h-2 rounded-full bg-emerald-500"></span> LIVE SENSORS
            </span>
          </div>
          <div class="text-sm text-[#1f1f1f] font-semibold">Delhi Composite Air Quality Index</div>
          <div class="flex items-baseline gap-3 my-3">
            <div id="aqi-val" class="text-5xl sm:text-6xl font-bold text-[#1f1f1f] tabular-nums">--</div>
            <span id="aqi-category" class="px-2.5 py-1 rounded-full text-xs font-bold border bg-gray-100 border-gray-200 text-gray-700">Awaiting Telemetry</span>
          </div>
          <p id="aqi-advisory" class="text-xs text-[#5f6368] leading-relaxed">
            CPCB National Air Quality Index thresholds and pollutant risk bands (no simulated or hardcoded AQI estimates are shown when commercial-safe live feeds are offline).
          </p>
        </div>
        <div class="mt-4 pt-3 border-t border-gray-200 text-[11px] text-[#5f6368] flex justify-between">
          <span>Station: CPCB Delhi NCR Grid</span>
          <span>Standard: Indian NAAQS</span>
        </div>
      </div>

      <!-- Pollutant Breakdown Grid -->
      <div class="md:col-span-2 grid grid-cols-2 sm:grid-cols-3 gap-3">
        <div class="p-4 rounded-2xl bg-white border border-gray-200">
          <div class="text-[11px] text-[#5f6368] font-medium">PM2.5 (Fine Particulate)</div>
          <div id="pm25-val" class="text-2xl font-bold text-[#1f1f1f] mt-1">--</div>
          <div class="text-[10px] text-[#5f6368] mt-1">CPCB Standard: 60 µg/m³</div>
        </div>
        <div class="p-4 rounded-2xl bg-white border border-gray-200">
          <div class="text-[11px] text-[#5f6368] font-medium">PM10 (Coarse Particulate)</div>
          <div id="pm10-val" class="text-2xl font-bold text-[#1f1f1f] mt-1">--</div>
          <div class="text-[10px] text-[#5f6368] mt-1">CPCB Standard: 100 µg/m³</div>
        </div>
        <div class="p-4 rounded-2xl bg-white border border-gray-200">
          <div class="text-[11px] text-[#5f6368] font-medium">Nitrogen Dioxide (NO₂)</div>
          <div id="no2-val" class="text-2xl font-bold text-[#1f1f1f] mt-1">--</div>
          <div class="text-[10px] text-[#5f6368] mt-1">CPCB Standard: 80 µg/m³</div>
        </div>
        <div class="p-4 rounded-2xl bg-white border border-gray-200">
          <div class="text-[11px] text-[#5f6368] font-medium">Ozone (O₃)</div>
          <div id="o3-val" class="text-2xl font-bold text-[#1f1f1f] mt-1">--</div>
          <div class="text-[10px] text-[#5f6368] mt-1">CPCB Standard: 100 µg/m³</div>
        </div>
        <div class="p-4 rounded-2xl bg-white border border-gray-200">
          <div class="text-[11px] text-[#5f6368] font-medium">Carbon Monoxide (CO)</div>
          <div id="co-val" class="text-2xl font-bold text-[#1f1f1f] mt-1">--</div>
          <div class="text-[10px] text-[#5f6368] mt-1">CPCB Standard: 2.0 mg/m³</div>
        </div>
        <div class="p-4 rounded-2xl bg-white border border-gray-200">
          <div class="text-[11px] text-[#5f6368] font-medium">Sulphur Dioxide (SO₂)</div>
          <div id="so2-val" class="text-2xl font-bold text-[#1f1f1f] mt-1">--</div>
          <div class="text-[10px] text-[#5f6368] mt-1">CPCB Standard: 80 µg/m³</div>
        </div>
      </div>
    </div>

    <!-- Delhi CPCB Active CAAQMS Monitoring Stations -->
    <section class="bg-white border border-gray-200 rounded-2xl p-6 space-y-4">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gray-200 pb-3">
        <div>
          <h2 class="text-base sm:text-lg font-bold text-[#1f1f1f]">Delhi NCR Continuous Ambient Air Quality Monitoring Stations (CAAQMS)</h2>
          <p class="text-xs text-[#5f6368]">Live monitoring network administered by Central Pollution Control Board (CPCB) and DPCC</p>
        </div>
        <span class="text-[11px] font-semibold text-[#1B4DE4] bg-[#EEF2FF] px-3 py-1 rounded-full self-start sm:self-auto">10 Active Hubs</span>
      </div>
      <div class="overflow-x-auto">
        <table class="w-full text-left text-sm text-[#1f1f1f]">
          <thead class="bg-[#F4F5F7] text-xs uppercase text-[#5f6368] border-b border-gray-200">
            <tr>
              <th class="py-3 px-4">Station Name</th>
              <th class="py-3 px-4">Region</th>
              <th class="py-3 px-4">Prominent Pollutant</th>
              <th class="py-3 px-4">Monitoring Zone</th>
              <th class="py-3 px-4">Typical Exposure Context</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-100 text-xs">
            <tr><td class="py-3 px-4 font-bold">Anand Vihar</td><td class="py-3 px-4 text-[#5f6368]">East Delhi</td><td class="py-3 px-4">PM2.5 / PM10</td><td class="py-3 px-4"><span class="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#F4F5F7] text-[#1f1f1f]">Transit Corridor</span></td><td class="py-3 px-4 text-[#5f6368]">High highway diesel &amp; regional plume corridor</td></tr>
            <tr><td class="py-3 px-4 font-bold">ITO Crossing</td><td class="py-3 px-4 text-[#5f6368]">Central Delhi</td><td class="py-3 px-4">PM2.5 / NO₂</td><td class="py-3 px-4"><span class="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#F4F5F7] text-[#1f1f1f]">Traffic Junction</span></td><td class="py-3 px-4 text-[#5f6368]">Peak commuter vehicular emissions zone</td></tr>
            <tr><td class="py-3 px-4 font-bold">R.K. Puram</td><td class="py-3 px-4 text-[#5f6368]">South Delhi</td><td class="py-3 px-4">PM2.5</td><td class="py-3 px-4"><span class="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#F4F5F7] text-[#1f1f1f]">Urban Residential</span></td><td class="py-3 px-4 text-[#5f6368]">Sensitive during nocturnal winter inversions</td></tr>
            <tr><td class="py-3 px-4 font-bold">Punjabi Bagh</td><td class="py-3 px-4 text-[#5f6368]">West Delhi</td><td class="py-3 px-4">PM2.5</td><td class="py-3 px-4"><span class="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#F4F5F7] text-[#1f1f1f]">Ring Road Urban</span></td><td class="py-3 px-4 text-[#5f6368]">Follow live NASA GEOS-CF v2 hourly index above</td></tr>
            <tr><td class="py-3 px-4 font-bold">Jahangirpuri</td><td class="py-3 px-4 text-[#5f6368]">North Delhi</td><td class="py-3 px-4">PM2.5 / PM10</td><td class="py-3 px-4"><span class="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#F4F5F7] text-[#1f1f1f]">Outer Industrial / Ring</span></td><td class="py-3 px-4 text-[#5f6368]">Regional dust and biomass advection belt</td></tr>
            <tr><td class="py-3 px-4 font-bold">IGI Airport (Terminal 3)</td><td class="py-3 px-4 text-[#5f6368]">South-West Delhi</td><td class="py-3 px-4">PM2.5</td><td class="py-3 px-4"><span class="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#F4F5F7] text-[#1f1f1f]">Aviation Hub</span></td><td class="py-3 px-4 text-[#5f6368]">Open runway terrain &amp; boundary-layer visibility</td></tr>
            <tr><td class="py-3 px-4 font-bold">Mandir Marg</td><td class="py-3 px-4 text-[#5f6368]">Central Delhi</td><td class="py-3 px-4">PM2.5 / O₃</td><td class="py-3 px-4"><span class="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#F4F5F7] text-[#1f1f1f]">Ridge Adjacent</span></td><td class="py-3 px-4 text-[#5f6368]">Representative urban background monitoring site</td></tr>
            <tr><td class="py-3 px-4 font-bold">Lodhi Road</td><td class="py-3 px-4 text-[#5f6368]">South Delhi</td><td class="py-3 px-4">PM2.5</td><td class="py-3 px-4"><span class="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#F4F5F7] text-[#1f1f1f]">Vegetated Urban</span></td><td class="py-3 px-4 text-[#5f6368]">Parkland buffer around Mausam Bhawan campus</td></tr>
            <tr><td class="py-3 px-4 font-bold">Okhla Phase 2</td><td class="py-3 px-4 text-[#5f6368]">South-East Delhi</td><td class="py-3 px-4">PM10 / SO₂</td><td class="py-3 px-4"><span class="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#F4F5F7] text-[#1f1f1f]">Industrial Estate</span></td><td class="py-3 px-4 text-[#5f6368]">Industrial aerosol and road dust influence</td></tr>
            <tr><td class="py-3 px-4 font-bold">Bawana</td><td class="py-3 px-4 text-[#5f6368]">North-West Delhi</td><td class="py-3 px-4">PM2.5 / PM10</td><td class="py-3 px-4"><span class="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#F4F5F7] text-[#1f1f1f]">North-West Perimeter</span></td><td class="py-3 px-4 text-[#5f6368]">Upwind inflow boundary for Indo-Gangetic plumes</td></tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- Meteorological Dynamics & Inversion Insights -->
    <section class="p-6 rounded-2xl bg-[#F4F5F7] space-y-3">
      <div class="flex items-center gap-2 text-[#1B4DE4] font-semibold text-xs uppercase tracking-wider">
        <span>Operational Synoptic Insight</span>
        <span>·</span>
        <span>IAF Meteorological Division</span>
      </div>
      <h3 class="text-base sm:text-lg font-bold text-[#1f1f1f]">Atmospheric Boundary Layer Inversion &amp; Winter Smog Mechanics</h3>
      <p class="text-xs sm:text-sm text-[#5f6368] leading-relaxed">
        During winter and transitional seasons, the Delhi National Capital Region experiences nocturnal radiation temperature inversion. Clear nighttime skies allow surface heat to rapidly radiate into space, restricting the planetary boundary layer (PBL) mixing height to less than 200–400 meters until solar insolation breaks the inversion during midday.
      </p>
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-xs">
        <div class="p-3 rounded-xl bg-white border border-gray-200">
          <span class="text-[#5f6368] block text-[10px] uppercase font-bold">Typical Winter PBL</span>
          <span class="text-[#1f1f1f] font-bold text-sm">Shallow Night Inversion</span>
        </div>
        <div class="p-3 rounded-xl bg-white border border-gray-200">
          <span class="text-[#5f6368] block text-[10px] uppercase font-bold">Dispersion Driver</span>
          <span class="text-[#1B4DE4] font-bold text-sm">Daytime Solar Mixing &amp; Wind</span>
        </div>
        <div class="p-3 rounded-xl bg-white border border-gray-200">
          <span class="text-[#5f6368] block text-[10px] uppercase font-bold">Standard Reference</span>
          <span class="text-emerald-700 font-bold text-sm">CPCB Indian NAQI</span>
        </div>
      </div>
    </section>
  </section>
`;

// 1a. Bay of Bengal Cyclone Tracker Content & FAQs
const cycloneTrackerContent = `
  <section class="space-y-6">
    <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
      <div class="md:col-span-1 p-6 rounded-2xl bg-[#020712] border border-[#00f2fe]/30 text-white flex flex-col justify-between shadow-xl">
        <div>
          <div class="flex items-center justify-between text-xs text-[#00f2fe] font-semibold mb-2">
            <span>PUBLIC-DOMAIN STORM FEED</span>
            <span id="cyclone-feed-badge" class="inline-flex items-center gap-1.5 text-slate-300">
              <span class="w-2 h-2 rounded-full bg-slate-400"></span> CHECKING
            </span>
          </div>
          <div class="text-lg font-bold text-white">Active Tropical Storm Feed (NHC &amp; EONET)</div>
          <div class="my-4 p-3 rounded-xl bg-white/5 border border-white/10 space-y-1.5 text-xs">
            <div class="flex justify-between"><span class="text-gray-400">Basin Scope:</span><span class="font-semibold text-white">Global / Indian Ocean Reference</span></div>
            <div class="flex justify-between"><span class="text-gray-400">Active Sources:</span><span class="font-semibold text-cyan-300">NOAA NHC &amp; NASA EONET v3</span></div>
            <div class="flex justify-between"><span class="text-gray-400">Freshness Cutoff:</span><span class="font-semibold text-emerald-400">24h Max Age</span></div>
            <div class="flex justify-between"><span class="text-gray-400">Reported Systems:</span><span id="cyclone-count-val" class="font-semibold text-white">--</span></div>
          </div>
          <p id="cyclone-status-note" class="text-xs text-gray-300 leading-relaxed">
            Loading live status from <code>/api/cyclones</code>. Note: NOAA NHC covers Atlantic &amp; E/C Pacific only; North Indian Ocean coverage relies on NASA EONET v3 event reports pending direct JTWC / RSMC ingestion. Always cross-check <a href="https://rsmcnewdelhi.imd.gov.in/" class="underline text-cyan-300" rel="noopener noreferrer">IMD RSMC New Delhi</a>.
          </p>
        </div>
        <div class="mt-4 pt-3 border-t border-white/10 flex gap-2">
          <a href="/weather/chennai/?tab=radar" class="w-full py-2.5 px-3 rounded-xl bg-[#1B4DE4] hover:bg-blue-600 text-white text-xs font-bold text-center transition">Chennai Rain/Wind Map</a>
          <a href="/weather/vizag/?tab=radar" class="w-full py-2.5 px-3 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold text-center transition">Vizag Map</a>
        </div>
      </div>

      <div class="md:col-span-2 p-6 rounded-2xl bg-white border border-gray-200 space-y-4">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gray-200 pb-3">
          <div>
            <h3 class="text-base font-bold text-[#1f1f1f]">East Coast Port Reference &amp; Weather Map Links</h3>
            <p class="text-xs text-[#5f6368]">Direct links to NOAA GFS 0.25° wind/rain maps and optional EUMETSAT IR overlay for key Bay of Bengal corridors</p>
          </div>
          <span class="text-[11px] font-semibold text-[#1B4DE4] bg-[#EEF2FF] px-3 py-1 rounded-full self-start sm:self-auto">5 Coastal Ports</span>
        </div>
        <div class="overflow-x-auto">
          <table class="w-full text-left text-sm text-[#1f1f1f]">
            <thead class="bg-[#F4F5F7] text-xs uppercase text-[#5f6368] border-b border-gray-200">
              <tr>
                <th class="py-2.5 px-3">Port / Coastal Hub</th>
                <th class="py-2.5 px-3">State</th>
                <th class="py-2.5 px-3">Synoptic Corridor</th>
                <th class="py-2.5 px-3">Direct Weather Map</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-gray-100 text-xs">
              <tr>
                <td class="py-2.5 px-3 font-bold">Chennai Port</td>
                <td class="py-2.5 px-3 text-[#5f6368]">Tamil Nadu</td>
                <td class="py-2.5 px-3">Coromandel Basin</td>
                <td class="py-2.5 px-3"><a href="/weather/chennai/?tab=radar" class="text-[#1B4DE4] font-semibold hover:underline">View Weather Map →</a></td>
              </tr>
              <tr>
                <td class="py-2.5 px-3 font-bold">Visakhapatnam (Vizag)</td>
                <td class="py-2.5 px-3 text-[#5f6368]">Andhra Pradesh</td>
                <td class="py-2.5 px-3">Northern Circars</td>
                <td class="py-2.5 px-3"><a href="/weather/vizag/?tab=radar" class="text-[#1B4DE4] font-semibold hover:underline">View Weather Map →</a></td>
              </tr>
              <tr>
                <td class="py-2.5 px-3 font-bold">Paradip Port</td>
                <td class="py-2.5 px-3 text-[#5f6368]">Odisha</td>
                <td class="py-2.5 px-3">North Odisha Coast</td>
                <td class="py-2.5 px-3"><a href="/weather/bhubaneswar/?tab=radar" class="text-[#1B4DE4] font-semibold hover:underline">View Weather Map →</a></td>
              </tr>
              <tr>
                <td class="py-2.5 px-3 font-bold">Machilipatnam</td>
                <td class="py-2.5 px-3 text-[#5f6368]">Andhra Pradesh</td>
                <td class="py-2.5 px-3">Krishna-Godavari Coast</td>
                <td class="py-2.5 px-3"><a href="/weather/vijayawada/?tab=radar" class="text-[#1B4DE4] font-semibold hover:underline">View Weather Map →</a></td>
              </tr>
              <tr>
                <td class="py-2.5 px-3 font-bold">Kolkata / Haldia</td>
                <td class="py-2.5 px-3 text-[#5f6368]">West Bengal</td>
                <td class="py-2.5 px-3">Head Bay of Bengal</td>
                <td class="py-2.5 px-3"><a href="/weather/kolkata/?tab=radar" class="text-[#1B4DE4] font-semibold hover:underline">View Weather Map →</a></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <div id="cyclone-live-list" class="p-4 rounded-2xl bg-white border border-gray-200 text-xs text-[#5f6368]">
      Querying live public-domain storm feeds (<code>/api/cyclones</code>)...
    </div>

    <section class="p-6 rounded-2xl bg-[#F4F5F7] space-y-3">
      <div class="flex items-center gap-2 text-[#1B4DE4] font-semibold text-xs uppercase tracking-wider">
        <span>Meteorological Field Notes</span>
        <span>·</span>
        <span>Educational Reference</span>
      </div>
      <h3 class="text-base sm:text-lg font-bold text-[#1f1f1f]">Bay of Bengal Cyclogenesis &amp; Official Monitoring</h3>
      <p class="text-xs sm:text-sm text-[#5f6368] leading-relaxed">
        The Bay of Bengal is prone to intense cyclonic storms due to warm sea surface temperatures (often exceeding 28°C–29°C), high upper-level divergence, and periods of low vertical wind shear (&lt;10 knots). Official operational tracks, coastal S-band Doppler radar sweeps, and statutory landfall warnings for the North Indian Ocean are issued by <strong>IMD / RSMC New Delhi</strong> (<a href="https://rsmcnewdelhi.imd.gov.in/" class="text-[#1B4DE4] underline" rel="noopener noreferrer">rsmcnewdelhi.imd.gov.in</a>).
      </p>
    </section>
  </section>
  <script>
    (function() {
      fetch('/api/cyclones', { headers: { Accept: 'application/json' } })
        .then(function(r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
        .then(function(d) {
          var badge = document.getElementById('cyclone-feed-badge');
          var countEl = document.getElementById('cyclone-count-val');
          var noteEl = document.getElementById('cyclone-status-note');
          var listEl = document.getElementById('cyclone-live-list');
          var count = typeof d.count === 'number' ? d.count : 0;
          if (badge) badge.textContent = count > 0 ? '● ' + count + ' ACTIVE' : '● LIVE (0 REPORTED)';
          if (countEl) countEl.textContent = String(count);
          if (noteEl && d.status) noteEl.textContent = d.status;
          if (listEl) {
            if (!Array.isArray(d.cyclones) || d.cyclones.length === 0) {
              listEl.textContent = 'No active tropical storms reported by NOAA NHC or NASA EONET v3 within the past 24 hours. Cross-check IMD RSMC New Delhi for official Bay of Bengal / Arabian Sea depressions.';
            } else {
              listEl.innerHTML = d.cyclones.map(function(c) {
                return '<div class="py-2 border-b border-gray-100 last:border-0"><strong>' + c.name + '</strong> (' + c.basin + ' · ' + c.category + ') — Source: ' + (c.source || 'Unknown') + ' · Lat ' + c.currentLat + ', Lon ' + c.currentLon + '</div>';
              }).join('');
            }
          }
        })
        .catch(function() {
          var badge = document.getElementById('cyclone-feed-badge');
          var listEl = document.getElementById('cyclone-live-list');
          if (badge) badge.textContent = '● UNAVAILABLE';
          if (listEl) listEl.textContent = 'Live storm feed temporarily unreachable. Check official bulletins at rsmcnewdelhi.imd.gov.in.';
        });
    })();
  </script>
`;

const cycloneTrackerFaqs = [
  {
    question: "Which live data sources power Weather Spectrum's storm tracker today?",
    answer: "Our /api/cyclones endpoint currently aggregates two US Government public-domain feeds with a 24-hour freshness filter: NOAA NHC CurrentStorms (covering Atlantic and Eastern/Central Pacific) and NASA EONET v3 severeStorms (global event geometry). Direct JTWC and RSMC New Delhi ingestion for the North Indian Ocean is planned; always cross-check IMD RSMC New Delhi for official Bay of Bengal and Arabian Sea bulletins."
  },
  {
    question: "What is the difference between a Depression, Deep Depression, and Cyclonic Storm?",
    answer: "The India Meteorological Department (IMD) classifies tropical disturbances by 3-minute sustained wind speeds: Low Pressure Area (<17 knots), Depression (17–27 knots / 31–49 km/h), Deep Depression (28–33 knots / 50–61 km/h), Cyclonic Storm (34–47 knots / 62–88 km/h), and Severe Cyclonic Storm (48–63 knots / 89–117 km/h)."
  },
  {
    question: "What do Indian port warning signals (Signal 1 to 11) mean?",
    answer: "Port signals inform maritime vessels of danger: Signal 1 means a distant storm system has formed; Signal 2 indicates a cyclonic storm has formed with winds offshore; Signals 3 and 4 warn of squally weather and threatening conditions; Signals 8 to 10 indicate a severe or very severe cyclone will cross over or near the port."
  }
];

// 1b. Live Feed & Network Status Content & FAQs
const radarStatusContent = `
  <section class="space-y-6">
    <div class="p-6 rounded-2xl bg-[#020712] border border-cyan-500/30 text-white flex flex-col md:flex-row items-center justify-between gap-6 shadow-xl">
      <div class="space-y-2 max-w-2xl">
        <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-950 text-cyan-400 text-xs font-semibold">
          <span>● Live Endpoint Probes</span>
          <span>·</span>
          <span>Honest Status Monitoring</span>
        </div>
        <h2 class="text-xl sm:text-2xl font-bold text-white">Weather Spectrum Feed &amp; API Endpoint Status</h2>
        <p class="text-xs sm:text-sm text-gray-300 leading-relaxed">
          This page checks Weather Spectrum’s actual runtime endpoints directly from your browser. We do <strong>not</strong> fabricate or redistribute live IMD Doppler Weather Radar (DWR) station uptime; for official IMD DWR status, visit <a href="https://mausam.imd.gov.in/" class="underline text-cyan-300" rel="noopener noreferrer">mausam.imd.gov.in</a>.
        </p>
      </div>
      <a href="/weathermap/" class="px-5 py-3 rounded-xl bg-[#1B4DE4] hover:bg-blue-600 text-white font-bold text-xs uppercase tracking-wider shrink-0 transition">
        Open Forecast Weather Map →
      </a>
    </div>

    <!-- Live Weather Spectrum Endpoint Probes -->
    <section class="bg-white border border-gray-200 rounded-2xl p-6 space-y-4">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gray-200 pb-3">
        <div>
          <h3 class="text-base font-bold text-[#1f1f1f]">Live Runtime Feed Diagnostics</h3>
          <p class="text-xs text-[#5f6368]">Real HTTP probe status, measured round-trip latency, and R2 GFS cycle age</p>
        </div>
        <span id="status-probe-summary" class="text-[11px] font-semibold text-gray-600 bg-gray-100 px-3 py-1 rounded-full border border-gray-200">Probing endpoints…</span>
      </div>
      <div class="overflow-x-auto">
        <table class="w-full text-left text-sm text-[#1f1f1f]">
          <thead class="bg-[#F4F5F7] text-xs uppercase text-[#5f6368] border-b border-gray-200">
            <tr>
              <th class="py-2.5 px-3">Feed / Endpoint</th>
              <th class="py-2.5 px-3">Upstream &amp; License</th>
              <th class="py-2.5 px-3">Live Status</th>
              <th class="py-2.5 px-3">Latency</th>
              <th class="py-2.5 px-3">Details</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-100 text-xs">
            <tr data-probe-id="r2">
              <td class="py-2.5 px-3 font-bold">R2 GFS/GEFS Manifest</td>
              <td class="py-2.5 px-3 text-[#5f6368]">NOAA NCEP (Public Domain)</td>
              <td class="py-2.5 px-3"><span class="probe-badge px-2 py-0.5 rounded-full text-[11px] font-semibold bg-gray-100 text-gray-700">Checking…</span></td>
              <td class="probe-lat py-2.5 px-3 font-mono">--</td>
              <td class="probe-note py-2.5 px-3 text-[#5f6368]">manifest.json</td>
            </tr>
            <tr data-probe-id="radar">
              <td class="py-2.5 px-3 font-bold">/api/radar (GFS Grid)</td>
              <td class="py-2.5 px-3 text-[#5f6368]">NOAA GFS 0.25° IDW Forecast</td>
              <td class="py-2.5 px-3"><span class="probe-badge px-2 py-0.5 rounded-full text-[11px] font-semibold bg-gray-100 text-gray-700">Checking…</span></td>
              <td class="probe-lat py-2.5 px-3 font-mono">--</td>
              <td class="probe-note py-2.5 px-3 text-[#5f6368]">+3h to +24h forecast grid</td>
            </tr>
            <tr data-probe-id="weather">
              <td class="py-2.5 px-3 font-bold">/api/weather (Fallback)</td>
              <td class="py-2.5 px-3 text-[#5f6368]">MET Norway 2.0 (CC BY 4.0)</td>
              <td class="py-2.5 px-3"><span class="probe-badge px-2 py-0.5 rounded-full text-[11px] font-semibold bg-gray-100 text-gray-700">Checking…</span></td>
              <td class="probe-lat py-2.5 px-3 font-mono">--</td>
              <td class="probe-note py-2.5 px-3 text-[#5f6368]">Chennai point probe</td>
            </tr>
            <tr data-probe-id="aqi">
              <td class="py-2.5 px-3 font-bold">/api/aqi (NAQI Model)</td>
              <td class="py-2.5 px-3 text-[#5f6368]">NASA GEOS-CF v2 (Public Domain)</td>
              <td class="py-2.5 px-3"><span class="probe-badge px-2 py-0.5 rounded-full text-[11px] font-semibold bg-gray-100 text-gray-700">Checking…</span></td>
              <td class="probe-lat py-2.5 px-3 font-mono">--</td>
              <td class="probe-note py-2.5 px-3 text-[#5f6368]">Delhi grid point probe</td>
            </tr>
            <tr data-probe-id="metar">
              <td class="py-2.5 px-3 font-bold">/api/metar (India BBox)</td>
              <td class="py-2.5 px-3 text-[#5f6368]">WMO GTS / NOAA AviationWeather</td>
              <td class="py-2.5 px-3"><span class="probe-badge px-2 py-0.5 rounded-full text-[11px] font-semibold bg-gray-100 text-gray-700">Checking…</span></td>
              <td class="probe-lat py-2.5 px-3 font-mono">--</td>
              <td class="probe-note py-2.5 px-3 text-[#5f6368]">All active VA/VE/VI/VO airports</td>
            </tr>
            <tr data-probe-id="cyclones">
              <td class="py-2.5 px-3 font-bold">/api/cyclones</td>
              <td class="py-2.5 px-3 text-[#5f6368]">NOAA NHC &amp; NASA EONET v3</td>
              <td class="py-2.5 px-3"><span class="probe-badge px-2 py-0.5 rounded-full text-[11px] font-semibold bg-gray-100 text-gray-700">Checking…</span></td>
              <td class="probe-lat py-2.5 px-3 font-mono">--</td>
              <td class="probe-note py-2.5 px-3 text-[#5f6368]">24h active storm filter</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- Official IMD DWR External Reference -->
    <section class="p-6 rounded-2xl bg-[#F4F5F7] space-y-3">
      <div class="flex items-center gap-2 text-[#1B4DE4] font-semibold text-xs uppercase tracking-wider">
        <span>Official External Reference</span>
        <span>·</span>
        <span>Not Redistributed</span>
      </div>
      <h3 class="text-base sm:text-lg font-bold text-[#1f1f1f]">Checking Official IMD Doppler Weather Radars</h3>
      <p class="text-xs sm:text-sm text-[#5f6368] leading-relaxed">
        Live operational status and raw S/C/X-band reflectivity sweeps for India’s national Doppler Weather Radar stations (Chennai, Mumbai, Kolkata, Delhi, Visakhapatnam, Machilipatnam, Paradip, Hyderabad, Bengaluru, Srinagar, and others) are published exclusively by the India Meteorological Department at <a href="https://mausam.imd.gov.in/" class="text-[#1B4DE4] font-semibold underline" rel="noopener noreferrer">mausam.imd.gov.in</a>. Weather Spectrum does not scrape or mirror restricted IMD radar feeds.
      </p>
    </section>
  </section>
  <script>
    (function() {
      var probes = [
        { id: 'r2', url: 'https://radar-data.weatherspectrum.in/manifest.json', isManifest: true },
        { id: 'radar', url: '/api/radar' },
        { id: 'weather', url: '/api/weather?lat=13.0827&lon=80.2707' },
        { id: 'aqi', url: '/api/aqi?lat=28.6139&lon=77.2090' },
        { id: 'metar', url: '/api/metar', isMetar: true },
        { id: 'cyclones', url: '/api/cyclones' }
      ];
      var okCount = 0;
      Promise.all(probes.map(function(p) {
        var row = document.querySelector('[data-probe-id="' + p.id + '"]');
        var badge = row && row.querySelector('.probe-badge');
        var latEl = row && row.querySelector('.probe-lat');
        var noteEl = row && row.querySelector('.probe-note');
        var t0 = performance.now();
        return fetch(p.url, { headers: { Accept: 'application/json' } })
          .then(function(r) {
            var ms = Math.round(performance.now() - t0);
            if (latEl) latEl.textContent = ms + ' ms';
            if (!r.ok) {
              if (badge) { badge.textContent = 'Unavailable'; badge.className = 'probe-badge px-2 py-0.5 rounded-full text-[11px] font-semibold bg-rose-100 text-rose-800'; }
              if (noteEl) noteEl.textContent = 'HTTP ' + r.status;
              return;
            }
            return r.json().then(function(d) {
              var status = 'Live';
              var cls = 'bg-emerald-100 text-emerald-800';
              if (p.isManifest && d && d.cycle) {
                var m = String(d.cycle).match(/^(\\d{4})(\\d{2})(\\d{2})_(\\d{2})Z$/i);
                var note = 'Cycle ' + d.cycle;
                if (m) {
                  var msCycle = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], 0, 0);
                  var ageH = Math.max(0, (Date.now() - msCycle) / 3600000);
                  note += ' (' + ageH.toFixed(1) + 'h old)';
                  if (ageH > 18) { status = 'Stale'; cls = 'bg-amber-100 text-amber-800'; }
                }
                if (noteEl) noteEl.textContent = note;
              } else if (p.isMetar && d && typeof d.count === 'number') {
                if (noteEl) noteEl.textContent = d.count + ' active Indian airports reporting';
              } else if (noteEl) {
                noteEl.textContent = 'HTTP 200 OK';
              }
              if (status === 'Live') okCount += 1;
              if (badge) { badge.textContent = status; badge.className = 'probe-badge px-2 py-0.5 rounded-full text-[11px] font-semibold ' + cls; }
            });
          })
          .catch(function() {
            var ms = Math.round(performance.now() - t0);
            if (latEl) latEl.textContent = ms + ' ms';
            if (badge) { badge.textContent = 'Unreachable'; badge.className = 'probe-badge px-2 py-0.5 rounded-full text-[11px] font-semibold bg-rose-100 text-rose-800'; }
            if (noteEl) noteEl.textContent = 'Network error';
          });
      })).then(function() {
        var sum = document.getElementById('status-probe-summary');
        if (sum) sum.textContent = okCount + '/' + probes.length + ' Endpoints Live';
      });
    })();
  </script>
`;

const radarStatusFaqs = [
  {
    question: "Why does Weather Spectrum not display live status badges for IMD DWR antennas?",
    answer: "Weather Spectrum uses strictly public-domain and permissive open-license feeds and does not scrape or redistribute restricted IMD radar telemetry. To avoid misleading users with static badges, this page probes only our live operational endpoints and links directly to IMD at mausam.imd.gov.in for official DWR status."
  },
  {
    question: "What does Weather Spectrum show when an upstream feed is offline?",
    answer: "Endpoints return honest HTTP error codes (such as 503 Service Unavailable) instead of synthetic fallback weather. For the forecast map, clients can fail over between Cloudflare R2 NOAA GFS tiles, /api/weather (MET Norway CC BY 4.0), and the optional EUMETSAT Meteosat-9 IR satellite WMS overlay."
  },
  {
    question: "What is the difference between S-Band, C-Band, and X-Band radars?",
    answer: "As an educational reference: S-Band radars (10 cm wavelength) penetrate heavy tropical rain and cyclones with lower attenuation, making them standard for coastal stations. C-Band radars (5 cm) balance cost and range for inland plains, while X-Band radars (3 cm) provide high local resolution for complex mountainous terrain."
  }
];

// 1c. Delhi Fog & Highway Visibility Content & FAQs
const delhiFogContent = `
  <section class="space-y-6">
    <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
      <div class="md:col-span-1 p-6 rounded-2xl bg-[#020712] border border-cyan-500/30 text-white flex flex-col justify-between shadow-xl">
        <div>
          <div class="flex items-center justify-between text-xs text-cyan-400 font-semibold mb-2">
            <span>IGI AIRPORT (DEL / VIDP)</span>
            <span id="vidp-cat-badge" class="inline-flex items-center gap-1.5 text-slate-300">
              <span class="w-2 h-2 rounded-full bg-slate-400"></span> LOADING METAR
            </span>
          </div>
          <div class="text-lg font-bold text-white">Live VIDP Airport METAR Observation</div>
          <div class="my-4 p-3 rounded-xl bg-white/5 border border-white/10 space-y-2 text-xs">
            <div class="flex justify-between"><span class="text-gray-400">Visibility:</span><span id="vidp-vis" class="font-semibold text-white">--</span></div>
            <div class="flex justify-between"><span class="text-gray-400">Temp / Dewpoint:</span><span id="vidp-temp" class="font-semibold text-white">--</span></div>
            <div class="flex justify-between"><span class="text-gray-400">Wind:</span><span id="vidp-wind" class="font-semibold text-white">--</span></div>
            <div class="flex justify-between"><span class="text-gray-400">QNH Altimeter:</span><span id="vidp-qnh" class="font-semibold text-white">--</span></div>
            <div class="flex justify-between"><span class="text-gray-400">Weather Code:</span><span id="vidp-wx" class="font-semibold text-cyan-300">--</span></div>
          </div>
          <p id="vidp-raw" class="text-[11px] font-mono text-emerald-300 bg-black/40 p-2 rounded-lg break-words">Fetching /api/metar?ids=VIDP…</p>
          <p class="text-[11px] text-gray-400 mt-2 leading-relaxed">
            Source: WMO GTS / NOAA AviationWeather METAR. Note: Live runway-specific transmissometer RVR values (TDZ/MID/RO) are not ingested here; check official aviation/IMD briefings for active CAT-III RVR operations.
          </p>
        </div>
        <div class="mt-4 pt-3 border-t border-white/10">
          <a href="/weather/delhi/" class="w-full block py-2.5 px-3 rounded-xl bg-[#1B4DE4] hover:bg-blue-600 text-white text-xs font-bold text-center transition">View Delhi Weather &amp; NAQI</a>
        </div>
      </div>

      <!-- Highway Visibility Reference Matrix (Static Educational Guide) -->
      <div class="md:col-span-2 p-6 rounded-2xl bg-white border border-gray-200 space-y-4">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gray-200 pb-3">
          <div>
            <h3 class="text-base font-bold text-[#1f1f1f]">Typical Winter Fog Hazard Reference (Not Live Road Sensor Data)</h3>
            <p class="text-xs text-[#5f6368]">Static IMD/safety visibility category thresholds for northern expressway corridors — verify live airport conditions on the VIDP METAR card</p>
          </div>
          <span class="text-[11px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-3 py-1 rounded-full self-start sm:self-auto">Reference Only</span>
        </div>
        <div class="overflow-x-auto">
          <table class="w-full text-left text-sm text-[#1f1f1f]">
            <thead class="bg-[#F4F5F7] text-xs uppercase text-[#5f6368] border-b border-gray-200">
              <tr>
                <th class="py-2.5 px-3">Fog Category (IMD)</th>
                <th class="py-2.5 px-3">Visibility Range</th>
                <th class="py-2.5 px-3">Commonly Affected Corridors</th>
                <th class="py-2.5 px-3">Driving Precaution</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-gray-100 text-xs">
              <tr>
                <td class="py-2.5 px-3 font-bold">Shallow Fog</td>
                <td class="py-2.5 px-3 font-mono">500m – 999m</td>
                <td class="py-2.5 px-3 text-[#5f6368]">Delhi – Meerut, NH-48 (Gurugram–Jaipur)</td>
                <td class="py-2.5 px-3 text-emerald-700 font-semibold">Low-beam lights; reduce speed</td>
              </tr>
              <tr>
                <td class="py-2.5 px-3 font-bold">Moderate Fog</td>
                <td class="py-2.5 px-3 font-mono">200m – 499m</td>
                <td class="py-2.5 px-3 text-[#5f6368]">NH-44, Yamuna Expressway, EPE</td>
                <td class="py-2.5 px-3 text-amber-800 font-semibold">Keep generous following distance</td>
              </tr>
              <tr>
                <td class="py-2.5 px-3 font-bold">Dense Fog</td>
                <td class="py-2.5 px-3 font-mono">50m – 199m</td>
                <td class="py-2.5 px-3 text-[#5f6368]">Open plains &amp; river-basin stretches</td>
                <td class="py-2.5 px-3 text-[#E86C1F] font-semibold">Use fog lamps; avoid overtaking</td>
              </tr>
              <tr>
                <td class="py-2.5 px-3 font-bold">Very Dense Fog</td>
                <td class="py-2.5 px-3 font-mono">&lt; 50m</td>
                <td class="py-2.5 px-3 text-[#5f6368]">Nocturnal radiation-inversion pockets</td>
                <td class="py-2.5 px-3 text-rose-700 font-semibold">Delay non-essential highway travel</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- Atmospheric Boundary Inversion Guide -->
    <section class="p-6 rounded-2xl bg-[#F4F5F7] space-y-3">
      <div class="flex items-center gap-2 text-[#1B4DE4] font-semibold text-xs uppercase tracking-wider">
        <span>Aviation &amp; Highway Synoptic Notes</span>
        <span>·</span>
        <span>IAF Boundary Layer Physics</span>
      </div>
      <h3 class="text-base sm:text-lg font-bold text-[#1f1f1f]">Radiation Fog Physics &amp; Nocturnal Boundary Layer Inversion</h3>
      <p class="text-xs sm:text-sm text-[#5f6368] leading-relaxed">
        Northern Indian winter fog is primarily radiation fog combined with particulate matter (smog). On clear winter nights, rapid terrestrial radiation cools the ground surface, chilling adjacent moist air below its dew point. When calm winds (&lt;5 km/h) prevent vertical mixing, a dense fog blanket forms within the lowest 50–150 meters of the atmosphere, persisting until solar insolation elevates surface temperatures past the inversion break point.
      </p>
    </section>
  </section>
  <script>
    (function() {
      fetch('/api/metar?ids=VIDP', { headers: { Accept: 'application/json' } })
        .then(function(r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
        .then(function(d) {
          var st = d && Array.isArray(d.stations) ? d.stations[0] : null;
          if (!st) throw new Error('No VIDP report');
          var badge = document.getElementById('vidp-cat-badge');
          if (badge) badge.textContent = '● ' + (st.fltCat || 'METAR LIVE');
          var visKm = typeof st.visib === 'number' ? (st.visib * 1.60934).toFixed(1) + ' km' : 'Not reported';
          document.getElementById('vidp-vis').textContent = visKm;
          document.getElementById('vidp-temp').textContent =
            (typeof st.temp === 'number' ? st.temp + '°C' : '--') + ' / ' +
            (typeof st.dewp === 'number' ? st.dewp + '°C' : '--');
          document.getElementById('vidp-wind').textContent =
            typeof st.wspd === 'number' ? Math.round(st.wspd * 1.852) + ' km/h (' + (st.wdir != null ? st.wdir + '°' : 'VRB') + ')' : 'Not reported';
          document.getElementById('vidp-qnh').textContent = typeof st.altim === 'number' ? Math.round(st.altim) + ' hPa' : 'Not reported';
          document.getElementById('vidp-wx').textContent = st.wxString || st.cover || 'NSW';
          document.getElementById('vidp-raw').textContent = st.rawOb || 'Raw telegram unavailable';
        })
        .catch(function() {
          var badge = document.getElementById('vidp-cat-badge');
          if (badge) badge.textContent = '● FEED UNAVAILABLE';
          document.getElementById('vidp-raw').textContent = 'Live VIDP METAR temporarily unavailable. Check official aviation/IMD briefings.';
        });
    })();
  </script>
`;

const delhiFogFaqs = [
  {
    question: "Does this page show live runway-specific RVR transmissometer values?",
    answer: "No. This page loads live surface METAR observations for Delhi IGI Airport (VIDP) via WMO GTS / NOAA AviationWeather. Runway-specific transmissometer RVR values (touchdown, midpoint, rollout) and highway fog sensors are not ingested; always consult official IMD/DGCA aviation briefings."
  },
  {
    question: "At what visibility level do flights get delayed or cancelled in Delhi?",
    answer: "Delhi Airport is CAT-III compliant, meaning specially equipped aircraft and trained pilots can land in low visibility down to 50 meters RVR. When RVR drops below 50m, landings halt, leading to diversions and extensive flight delays."
  },
  {
    question: "What are safe driving rules on Yamuna Expressway during dense winter fog?",
    answer: "Reduce speed below 40–50 km/h, maintain at least 6 car-lengths of following distance, use low-beam headlights and dedicated yellow fog lamps, and never use hazard flashers while driving (hazard lights should only be used when fully stopped on the hard shoulder)."
  }
];

// 1e. Metro Waterlogging & Commuter Flash Flood Risk Reference (/waterlogging-risk/)
const waterloggingRiskContent = `
  <section class="space-y-6">
    <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
      <div class="md:col-span-1 p-6 rounded-2xl bg-[#020712] border border-cyan-500/30 text-white flex flex-col justify-between shadow-xl">
        <div>
          <div class="flex items-center justify-between text-xs text-cyan-400 font-semibold mb-2">
            <span>RAIN-RATE THRESHOLD GUIDE</span>
            <span class="inline-flex items-center gap-1.5 text-amber-300">
              <span class="w-2 h-2 rounded-full bg-amber-300"></span> REFERENCE ONLY
            </span>
          </div>
          <div class="text-lg font-bold text-white">Metro Waterlogging Risk Reference</div>
          <div class="my-4 p-3 rounded-xl bg-white/5 border border-white/10 space-y-2 text-xs">
            <div class="flex justify-between"><span class="text-gray-400">Reference Metros:</span><span class="font-semibold text-white">BLR, BOM, DEL/GGN, MAA, HYD</span></div>
            <div class="flex justify-between"><span class="text-gray-400">Indicative Rain Rate:</span><span class="font-semibold text-amber-300">&gt; 25–30 mm/hr</span></div>
            <div class="flex justify-between"><span class="text-gray-400">Live Forecast Check:</span><span class="font-semibold text-cyan-300">NOAA GFS 0.25° Map</span></div>
          </div>
          <p class="text-xs text-gray-300 leading-relaxed">
            Conceptual urban runoff thresholds based on known drainage bottlenecks. Check forecast rain rates on our NOAA GFS map and verify active convective cells on official IMD Doppler radar (<a href="https://mausam.imd.gov.in/" class="underline text-cyan-300" rel="noopener noreferrer">mausam.imd.gov.in</a>).
          </p>
        </div>
        <div class="mt-4 pt-3 border-t border-white/10">
          <a href="/weathermap/" class="w-full block py-2.5 px-3 rounded-xl bg-[#1B4DE4] hover:bg-blue-600 text-white text-xs font-bold text-center transition">Open Forecast Rain Map</a>
        </div>
      </div>

      <!-- Critical Metro Chokepoints Table -->
      <div class="md:col-span-2 p-6 rounded-2xl bg-white border border-gray-200 space-y-4">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gray-200 pb-3">
          <div>
            <h3 class="text-base font-bold text-[#1f1f1f]">Historical Metro Waterlogging Chokepoints (Reference Guide)</h3>
            <p class="text-xs text-[#5f6368]">Indicative rainfall rates where low-lying underpasses often accumulate water — not live street-sensor alerts</p>
          </div>
          <span class="text-[11px] font-semibold text-[#1B4DE4] bg-[#EEF2FF] px-3 py-1 rounded-full self-start sm:self-auto">5 Metro Hubs</span>
        </div>
        <div class="overflow-x-auto">
          <table class="w-full text-left text-sm text-[#1f1f1f]">
            <thead class="bg-[#F4F5F7] text-xs uppercase text-[#5f6368] border-b border-gray-200">
              <tr>
                <th class="py-2.5 px-3">City</th>
                <th class="py-2.5 px-3">High-Risk Transit Corridor</th>
                <th class="py-2.5 px-3">Indicative Rain Rate</th>
                <th class="py-2.5 px-3">Typical Response Window</th>
                <th class="py-2.5 px-3">Forecast Map</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-gray-100 text-xs">
              <tr>
                <td class="py-2.5 px-3 font-bold">Bengaluru</td>
                <td class="py-2.5 px-3 text-[#5f6368]">Silk Board, Bellandur ORR, Hebbal Flyover</td>
                <td class="py-2.5 px-3">&gt; 25 mm/hr</td>
                <td class="py-2.5 px-3 font-semibold text-rose-600">20–30 Minutes</td>
                <td class="py-2.5 px-3"><a href="/weather/bangalore/?tab=radar" class="text-[#1B4DE4] font-semibold hover:underline">BLR Map →</a></td>
              </tr>
              <tr>
                <td class="py-2.5 px-3 font-bold">Gurgaon (NCR)</td>
                <td class="py-2.5 px-3 text-[#5f6368]">Cyber City Underpass, Subhash Chowk, IFFCO</td>
                <td class="py-2.5 px-3">&gt; 20 mm/hr</td>
                <td class="py-2.5 px-3 font-semibold text-rose-600">15–25 Minutes</td>
                <td class="py-2.5 px-3"><a href="/weather/delhi/?tab=radar" class="text-[#1B4DE4] font-semibold hover:underline">Delhi Map →</a></td>
              </tr>
              <tr>
                <td class="py-2.5 px-3 font-bold">Mumbai</td>
                <td class="py-2.5 px-3 text-[#5f6368]">Hindmata (Dadar), Milan Subway, Andheri Subway</td>
                <td class="py-2.5 px-3">&gt; 30 mm/hr</td>
                <td class="py-2.5 px-3 font-semibold text-rose-600">15–20 Minutes</td>
                <td class="py-2.5 px-3"><a href="/weather/mumbai/?tab=radar" class="text-[#1B4DE4] font-semibold hover:underline">BOM Map →</a></td>
              </tr>
              <tr>
                <td class="py-2.5 px-3 font-bold">Chennai</td>
                <td class="py-2.5 px-3 text-[#5f6368]">Velachery MRTS, Kathipara Junction, Vyasarpadi</td>
                <td class="py-2.5 px-3">&gt; 30 mm/hr</td>
                <td class="py-2.5 px-3 font-semibold text-rose-600">30–45 Minutes</td>
                <td class="py-2.5 px-3"><a href="/weather/chennai/?tab=radar" class="text-[#1B4DE4] font-semibold hover:underline">MAA Map →</a></td>
              </tr>
              <tr>
                <td class="py-2.5 px-3 font-bold">Hyderabad</td>
                <td class="py-2.5 px-3 text-[#5f6368]">Gachibowli Bio-Diversity, Tolichowki, Ameerpet</td>
                <td class="py-2.5 px-3">&gt; 25 mm/hr</td>
                <td class="py-2.5 px-3 font-semibold text-rose-600">25–35 Minutes</td>
                <td class="py-2.5 px-3"><a href="/weather/hyderabad/?tab=radar" class="text-[#1B4DE4] font-semibold hover:underline">HYD Map →</a></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- Educational Context -->
    <section class="p-6 rounded-2xl bg-[#F4F5F7] space-y-3">
      <div class="flex items-center gap-2 text-[#1B4DE4] font-semibold text-xs uppercase tracking-wider">
        <span>Urban Hydrology Reference</span>
        <span>·</span>
        <span>Commuter Safety Guide</span>
      </div>
      <h3 class="text-base sm:text-lg font-bold text-[#1f1f1f]">Why Short Cloudbursts Trigger Urban Waterlogging</h3>
      <p class="text-xs sm:text-sm text-[#5f6368] leading-relaxed">
        When rainfall intensity exceeds 25–30 mm/hr over largely impervious urban surfaces, storm drains can fill rapidly within 15–30 minutes. Note that global 0.25° NWP grids smooth out neighborhood-scale cloudburst peaks—always pair forecast rain maps with official IMD radar scans and local municipal advisories during heavy monsoon spells.
      </p>
    </section>
  </section>
`;

const waterloggingRiskFaqs = [
  {
    question: "Does this page provide live street-level flood alerts?",
    answer: "No. This page is a static rain-rate threshold reference guide covering well-known metro drainage chokepoints. Use the interactive NOAA GFS forecast rain map for broad synoptic rain risk and verify active storm cells on official IMD radar and municipal bulletins."
  },
  {
    question: "What should you do if your car gets trapped in an urban underpass flood?",
    answer: "Never attempt to drive through water of unknown depth. If water reaches the bottom of the doors or above the exhaust pipe, immediately unbuckle, unlock the doors, lower the windows before electronic systems fail, and evacuate to higher ground."
  },
  {
    question: "Why do Bengaluru and Gurgaon flood so quickly during short rain bursts?",
    answer: "Rapid urbanization has concretized natural catchment basins, encroached on interconnected lake systems, and created extensive non-porous surfaces. High runoff velocity overwhelms municipal stormwater drains even during relatively brief 30-minute convective downpours."
  }
];

// 1d. Core National Weather Map Hub Content & FAQs (/radar/)
const radarMainHubContent = `
  <section class="space-y-6">
    <!-- Interactive Map Launcher Card -->
    <div class="p-6 rounded-2xl bg-[#020712] border border-cyan-500/30 text-white flex flex-col md:flex-row items-center justify-between gap-6 shadow-xl">
      <div class="space-y-2 max-w-2xl">
        <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-950 text-cyan-400 text-xs font-semibold">
          <span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
          <span>WebGL Forecast Map</span>
          <span>·</span>
          <span>NOAA GFS 0.25° + EUMETSAT IR</span>
        </div>
        <h2 class="text-xl sm:text-2xl font-bold text-white">Interactive India Rain, Wind &amp; Satellite IR Map</h2>
        <p class="text-xs sm:text-sm text-gray-300 leading-relaxed">
          GPU-accelerated <strong>NOAA GFS 0.25°</strong> forecast precipitation, cloud proxy, CAPE, and animated 10m wind streamlines with an optional live <strong>EUMETSAT Meteosat-9 IODC IR</strong> satellite overlay. Note: this is a numerical forecast grid and geostationary IR overlay—not raw ground Doppler radar reflectivity (dBZ).
        </p>
      </div>
      <a href="/weathermap/" class="px-6 py-3.5 rounded-xl bg-[#1B4DE4] hover:bg-blue-600 text-white font-bold text-xs uppercase tracking-wider shrink-0 transition shadow-lg shadow-blue-900/30">
        Open Interactive Weather Map →
      </a>
    </div>

    <!-- Major City Weather Map Quick-Select Grid -->
    <section class="bg-white border border-gray-200 rounded-2xl p-6 space-y-4">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gray-200 pb-3">
        <div>
          <h3 class="text-base font-bold text-[#1f1f1f]">Regional Weather Map Shortcuts</h3>
          <p class="text-xs text-[#5f6368]">Zoom directly into NOAA GFS 0.25° rain/wind forecast layers over major Indian regions</p>
        </div>
        <span class="text-[11px] font-semibold text-[#1B4DE4] bg-[#EEF2FF] px-3 py-1 rounded-full self-start sm:self-auto">6-Hourly GFS Cycles</span>
      </div>
      <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 text-xs">
        <a href="/weather/chennai/?tab=radar" class="p-3 rounded-xl border border-gray-200 hover:border-[#1B4DE4] hover:bg-[#EEF2FF]/40 transition group">
          <span class="font-bold text-[#1f1f1f] group-hover:text-[#1B4DE4] block">Chennai Map</span>
          <span class="text-[#5f6368] text-[11px]">Coromandel Coast</span>
        </a>
        <a href="/weather/mumbai/?tab=radar" class="p-3 rounded-xl border border-gray-200 hover:border-[#1B4DE4] hover:bg-[#EEF2FF]/40 transition group">
          <span class="font-bold text-[#1f1f1f] group-hover:text-[#1B4DE4] block">Mumbai Map</span>
          <span class="text-[#5f6368] text-[11px]">Konkan Coast</span>
        </a>
        <a href="/weather/kolkata/?tab=radar" class="p-3 rounded-xl border border-gray-200 hover:border-[#1B4DE4] hover:bg-[#EEF2FF]/40 transition group">
          <span class="font-bold text-[#1f1f1f] group-hover:text-[#1B4DE4] block">Kolkata Map</span>
          <span class="text-[#5f6368] text-[11px]">Gangetic Delta</span>
        </a>
        <a href="/weather/delhi/?tab=radar" class="p-3 rounded-xl border border-gray-200 hover:border-[#1B4DE4] hover:bg-[#EEF2FF]/40 transition group">
          <span class="font-bold text-[#1f1f1f] group-hover:text-[#1B4DE4] block">Delhi NCR Map</span>
          <span class="text-[#5f6368] text-[11px]">Northern Plains</span>
        </a>
        <a href="/weather/vizag/?tab=radar" class="p-3 rounded-xl border border-gray-200 hover:border-[#1B4DE4] hover:bg-[#EEF2FF]/40 transition group">
          <span class="font-bold text-[#1f1f1f] group-hover:text-[#1B4DE4] block">Visakhapatnam Map</span>
          <span class="text-[#5f6368] text-[11px]">Coastal Andhra</span>
        </a>
        <a href="/weather/bangalore/?tab=radar" class="p-3 rounded-xl border border-gray-200 hover:border-[#1B4DE4] hover:bg-[#EEF2FF]/40 transition group">
          <span class="font-bold text-[#1f1f1f] group-hover:text-[#1B4DE4] block">Bengaluru Map</span>
          <span class="text-[#5f6368] text-[11px]">Deccan Plateau</span>
        </a>
        <a href="/weather/hyderabad/?tab=radar" class="p-3 rounded-xl border border-gray-200 hover:border-[#1B4DE4] hover:bg-[#EEF2FF]/40 transition group">
          <span class="font-bold text-[#1f1f1f] group-hover:text-[#1B4DE4] block">Hyderabad Map</span>
          <span class="text-[#5f6368] text-[11px]">Telangana</span>
        </a>
        <a href="/weather/ahmedabad/?tab=radar" class="p-3 rounded-xl border border-gray-200 hover:border-[#1B4DE4] hover:bg-[#EEF2FF]/40 transition group">
          <span class="font-bold text-[#1f1f1f] group-hover:text-[#1B4DE4] block">Ahmedabad Map</span>
          <span class="text-[#5f6368] text-[11px]">Gujarat</span>
        </a>
        <a href="/weather/pune/?tab=radar" class="p-3 rounded-xl border border-gray-200 hover:border-[#1B4DE4] hover:bg-[#EEF2FF]/40 transition group">
          <span class="font-bold text-[#1f1f1f] group-hover:text-[#1B4DE4] block">Pune Map</span>
          <span class="text-[#5f6368] text-[11px]">Western Ghats Lee</span>
        </a>
        <a href="/weather/srinagar/?tab=radar" class="p-3 rounded-xl border border-gray-200 hover:border-[#1B4DE4] hover:bg-[#EEF2FF]/40 transition group">
          <span class="font-bold text-[#1f1f1f] group-hover:text-[#1B4DE4] block">Srinagar Map</span>
          <span class="text-[#5f6368] text-[11px]">Western Himalaya</span>
        </a>
        <a href="/weather/lucknow/?tab=radar" class="p-3 rounded-xl border border-gray-200 hover:border-[#1B4DE4] hover:bg-[#EEF2FF]/40 transition group">
          <span class="font-bold text-[#1f1f1f] group-hover:text-[#1B4DE4] block">Lucknow Map</span>
          <span class="text-[#5f6368] text-[11px]">Central UP</span>
        </a>
        <a href="/weather/jaipur/?tab=radar" class="p-3 rounded-xl border border-gray-200 hover:border-[#1B4DE4] hover:bg-[#EEF2FF]/40 transition group">
          <span class="font-bold text-[#1f1f1f] group-hover:text-[#1B4DE4] block">Jaipur Map</span>
          <span class="text-[#5f6368] text-[11px]">Rajasthan</span>
        </a>
      </div>
    </section>

    <!-- Rain Intensity Legend (Model mm/h vs Educational dBZ Reference) -->
    <section class="bg-white border border-gray-200 rounded-2xl p-6 space-y-4">
      <div class="border-b border-gray-200 pb-3">
        <h3 class="text-base font-bold text-[#1f1f1f]">Rain Rate Scale (mm/h) &amp; Educational Radar Reference</h3>
        <p class="text-xs text-[#5f6368]">Weather Spectrum’s interactive map plots model precipitation directly in mm/h from NOAA GFS 0.25°. Equivalent radar reflectivity (dBZ) bands are shown strictly for educational comparison.</p>
      </div>
      <div class="overflow-x-auto">
        <table class="w-full text-left text-xs border border-gray-200 rounded-xl overflow-hidden">
          <thead class="bg-[#F4F5F7] font-bold text-[#1f1f1f]">
            <tr>
              <th class="p-3 border-b">Rain Intensity</th>
              <th class="p-3 border-b">Model Rate (mm/h)</th>
              <th class="p-3 border-b">Approx. dBZ (Ref.)</th>
              <th class="p-3 border-b">Typical Ground Impact</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-100">
            <tr>
              <td class="p-3 font-bold text-cyan-600">Drizzle / Light</td>
              <td class="p-3 font-mono">0.2 – 1.0 mm/h</td>
              <td class="p-3 font-mono">~15 – 20 dBZ</td>
              <td class="p-3 text-[#5f6368]">Damp pavements; minimal accumulation.</td>
            </tr>
            <tr>
              <td class="p-3 font-bold text-emerald-600">Light Rain</td>
              <td class="p-3 font-mono">1.0 – 4.0 mm/h</td>
              <td class="p-3 font-mono">~20 – 30 dBZ</td>
              <td class="p-3 text-[#5f6368]">Steady showers; normal drainage.</td>
            </tr>
            <tr>
              <td class="p-3 font-bold text-amber-600">Moderate Rain</td>
              <td class="p-3 font-mono">4.0 – 12.0 mm/h</td>
              <td class="p-3 font-mono">~30 – 40 dBZ</td>
              <td class="p-3 text-[#5f6368]">Umbrellas required; gutters flowing.</td>
            </tr>
            <tr>
              <td class="p-3 font-bold text-orange-600">Heavy Rain</td>
              <td class="p-3 font-mono">12.0 – 18+ mm/h</td>
              <td class="p-3 font-mono">~40+ dBZ</td>
              <td class="p-3 text-[#5f6368]">Reduced visibility; localized ponding risk (map scale saturates at 18 mm/h).</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </section>
`;

const radarMainHubFaqs = [
  {
    question: "Is Weather Spectrum's interactive rain map a ground Doppler radar feed?",
    answer: "No. It renders public-domain NOAA GFS 0.25° numerical precipitation, wind, and cloud/CAPE forecast fields on WebGL—plus an optional live EUMETSAT Meteosat-9 IODC infrared satellite WMS overlay. For official ground S/C/X-band Doppler radar sweeps in India, visit mausam.imd.gov.in."
  },
  {
    question: "How often does the forecast map update?",
    answer: "NOAA GFS 0.25° tiles sync every 6 hours (following the 00Z, 06Z, 12Z, and 18Z cycles) via GitHub Actions to Cloudflare R2. The multi-frame API (/api/radar) exposes +3h to +24h forecast steps interpolated to a 0.625° display grid."
  },
  {
    question: "Why does the model rain map sometimes miss a localized city thunderstorm?",
    answer: "Global 0.25° (~28 km) numerical weather models parameterize convection instead of resolving individual 3–8 km thunderclouds. Always cross-check active localized cells with satellite IR imagery and official IMD radar."
  }
];

// 1e. National Weather Forecast Hub Content & FAQs (/weather/)
const escCityHtml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const allIndexedCities = CITIES.filter(c => c.id !== 'india' && c.id !== 'all-india');
const citiesByState = new Map<string, typeof allIndexedCities>();
for (const c of allIndexedCities) {
  const st = c.state || 'India';
  const arr = citiesByState.get(st) || [];
  arr.push(c);
  citiesByState.set(st, arr);
}
const allIndiaCityDirectoryHtml = [...citiesByState.entries()]
  .sort((a, b) => a[0].localeCompare(b[0]))
  .map(([st, list]) => {
    const links = list
      .slice()
      .sort((a, b) => a.name.localeCompare(b.name))
      .map(c => `<a href="/weather/${c.id}/" class="px-2.5 py-1 rounded-full bg-[#F4F5F7] hover:bg-[#EEF2FF] text-[#1f1f1f] border border-gray-200">${escCityHtml(c.name)}</a>`)
      .join('\n            ');
    return `        <div>
          <h4 class="font-bold text-[#1B4DE4] text-xs uppercase tracking-wider mb-2">${escCityHtml(st)} (${list.length})</h4>
          <div class="flex flex-wrap gap-1.5">
            ${links}
          </div>
        </div>`;
  })
  .join('\n\n');

const weatherMainHubContent = `
  <section class="space-y-6">
    <div class="p-6 rounded-2xl bg-[#020712] border border-blue-500/30 text-white flex flex-col md:flex-row items-center justify-between gap-6 shadow-xl">
      <div class="space-y-2 max-w-2xl">
        <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-950 text-blue-400 text-xs font-semibold">
          <span>● Numerical Weather Prediction (NWP)</span>
          <span>·</span>
          <span>NOAA GFS / GEFS &amp; MET Norway</span>
        </div>
        <h2 class="text-xl sm:text-2xl font-bold text-white">India 10-Day Forecasts &amp; 30-Day Extended Outlook</h2>
        <p class="text-xs sm:text-sm text-gray-300 leading-relaxed">
          Open-data forecasts across 350+ Indian cities powered by NOAA GFS 0.25° (R2 tiles), GEFS 0.5° mean (days 17–30), and MET Norway Locationforecast 2.0 (CC BY 4.0 fallback, pressure &amp; wind direction).
        </p>
      </div>
      <a href="/weather/delhi/" class="px-6 py-3.5 rounded-xl bg-[#1B4DE4] hover:bg-blue-600 text-white font-bold text-xs uppercase tracking-wider shrink-0 transition">
        Explore Delhi Weather →
      </a>
    </div>

    <!-- Regional City Forecast Directories -->
    <section class="bg-white border border-gray-200 rounded-2xl p-6 space-y-4">
      <div class="border-b border-gray-200 pb-3">
        <h3 class="text-base font-bold text-[#1f1f1f]">Explore City Forecasts by Geographic Region</h3>
        <p class="text-xs text-[#5f6368]">Select any Indian city to inspect high-resolution 10-day forecasts, hourly telemetry, and local radar overlays</p>
      </div>
      
      <div class="space-y-4 text-xs">
        <div>
          <h4 class="font-bold text-[#1B4DE4] text-xs uppercase tracking-wider mb-2">North India</h4>
          <div class="flex flex-wrap gap-2">
            <a href="/weather/delhi/" class="px-3 py-1.5 rounded-full bg-[#F4F5F7] hover:bg-[#EEF2FF] text-[#1f1f1f] border border-gray-200">Delhi NCR</a>
            <a href="/weather/lucknow/" class="px-3 py-1.5 rounded-full bg-[#F4F5F7] hover:bg-[#EEF2FF] text-[#1f1f1f] border border-gray-200">Lucknow</a>
            <a href="/weather/jaipur/" class="px-3 py-1.5 rounded-full bg-[#F4F5F7] hover:bg-[#EEF2FF] text-[#1f1f1f] border border-gray-200">Jaipur</a>
            <a href="/weather/chandigarh/" class="px-3 py-1.5 rounded-full bg-[#F4F5F7] hover:bg-[#EEF2FF] text-[#1f1f1f] border border-gray-200">Chandigarh</a>
            <a href="/weather/srinagar/" class="px-3 py-1.5 rounded-full bg-[#F4F5F7] hover:bg-[#EEF2FF] text-[#1f1f1f] border border-gray-200">Srinagar</a>
            <a href="/weather/dehradun/" class="px-3 py-1.5 rounded-full bg-[#F4F5F7] hover:bg-[#EEF2FF] text-[#1f1f1f] border border-gray-200">Dehradun</a>
            <a href="/weather/varanasi/" class="px-3 py-1.5 rounded-full bg-[#F4F5F7] hover:bg-[#EEF2FF] text-[#1f1f1f] border border-gray-200">Varanasi</a>
            <a href="/weather/agra/" class="px-3 py-1.5 rounded-full bg-[#F4F5F7] hover:bg-[#EEF2FF] text-[#1f1f1f] border border-gray-200">Agra</a>
          </div>
        </div>

        <div>
          <h4 class="font-bold text-[#1B4DE4] text-xs uppercase tracking-wider mb-2">South India</h4>
          <div class="flex flex-wrap gap-2">
            <a href="/weather/chennai/" class="px-3 py-1.5 rounded-full bg-[#F4F5F7] hover:bg-[#EEF2FF] border border-gray-200 font-bold text-[#1B4DE4]">Chennai HQ</a>
            <a href="/weather/bangalore/" class="px-3 py-1.5 rounded-full bg-[#F4F5F7] hover:bg-[#EEF2FF] text-[#1f1f1f] border border-gray-200">Bengaluru</a>
            <a href="/weather/hyderabad/" class="px-3 py-1.5 rounded-full bg-[#F4F5F7] hover:bg-[#EEF2FF] text-[#1f1f1f] border border-gray-200">Hyderabad</a>
            <a href="/weather/vizag/" class="px-3 py-1.5 rounded-full bg-[#F4F5F7] hover:bg-[#EEF2FF] text-[#1f1f1f] border border-gray-200">Visakhapatnam</a>
            <a href="/weather/kochi/" class="px-3 py-1.5 rounded-full bg-[#F4F5F7] hover:bg-[#EEF2FF] text-[#1f1f1f] border border-gray-200">Kochi</a>
            <a href="/weather/thiruvananthapuram/" class="px-3 py-1.5 rounded-full bg-[#F4F5F7] hover:bg-[#EEF2FF] text-[#1f1f1f] border border-gray-200">Thiruvananthapuram</a>
            <a href="/weather/coimbatore/" class="px-3 py-1.5 rounded-full bg-[#F4F5F7] hover:bg-[#EEF2FF] text-[#1f1f1f] border border-gray-200">Coimbatore</a>
            <a href="/weather/vijayawada/" class="px-3 py-1.5 rounded-full bg-[#F4F5F7] hover:bg-[#EEF2FF] text-[#1f1f1f] border border-gray-200">Vijayawada</a>
            <a href="/weather/madurai/" class="px-3 py-1.5 rounded-full bg-[#F4F5F7] hover:bg-[#EEF2FF] text-[#1f1f1f] border border-gray-200">Madurai</a>
            <a href="/weather/anakapalle/" class="px-3 py-1.5 rounded-full bg-[#F4F5F7] hover:bg-[#EEF2FF] text-[#1f1f1f] border border-gray-200">Anakapalle</a>
          </div>
        </div>

        <div>
          <h4 class="font-bold text-[#1B4DE4] text-xs uppercase tracking-wider mb-2">West &amp; Central India</h4>
          <div class="flex flex-wrap gap-2">
            <a href="/weather/mumbai/" class="px-3 py-1.5 rounded-full bg-[#F4F5F7] hover:bg-[#EEF2FF] text-[#1f1f1f] border border-gray-200">Mumbai</a>
            <a href="/weather/pune/" class="px-3 py-1.5 rounded-full bg-[#F4F5F7] hover:bg-[#EEF2FF] text-[#1f1f1f] border border-gray-200">Pune</a>
            <a href="/weather/ahmedabad/" class="px-3 py-1.5 rounded-full bg-[#F4F5F7] hover:bg-[#EEF2FF] text-[#1f1f1f] border border-gray-200">Ahmedabad</a>
            <a href="/weather/surat/" class="px-3 py-1.5 rounded-full bg-[#F4F5F7] hover:bg-[#EEF2FF] text-[#1f1f1f] border border-gray-200">Surat</a>
            <a href="/weather/nagpur/" class="px-3 py-1.5 rounded-full bg-[#F4F5F7] hover:bg-[#EEF2FF] text-[#1f1f1f] border border-gray-200">Nagpur</a>
            <a href="/weather/bhopal/" class="px-3 py-1.5 rounded-full bg-[#F4F5F7] hover:bg-[#EEF2FF] text-[#1f1f1f] border border-gray-200">Bhopal</a>
            <a href="/weather/indore/" class="px-3 py-1.5 rounded-full bg-[#F4F5F7] hover:bg-[#EEF2FF] text-[#1f1f1f] border border-gray-200">Indore</a>
            <a href="/weather/panaji/" class="px-3 py-1.5 rounded-full bg-[#F4F5F7] hover:bg-[#EEF2FF] text-[#1f1f1f] border border-gray-200">Goa (Panaji)</a>
          </div>
        </div>

        <div>
          <h4 class="font-bold text-[#1B4DE4] text-xs uppercase tracking-wider mb-2">East &amp; Northeast India</h4>
          <div class="flex flex-wrap gap-2">
            <a href="/weather/kolkata/" class="px-3 py-1.5 rounded-full bg-[#F4F5F7] hover:bg-[#EEF2FF] text-[#1f1f1f] border border-gray-200">Kolkata</a>
            <a href="/weather/patna/" class="px-3 py-1.5 rounded-full bg-[#F4F5F7] hover:bg-[#EEF2FF] text-[#1f1f1f] border border-gray-200">Patna</a>
            <a href="/weather/bhubaneswar/" class="px-3 py-1.5 rounded-full bg-[#F4F5F7] hover:bg-[#EEF2FF] text-[#1f1f1f] border border-gray-200">Bhubaneswar</a>
            <a href="/weather/guwahati/" class="px-3 py-1.5 rounded-full bg-[#F4F5F7] hover:bg-[#EEF2FF] text-[#1f1f1f] border border-gray-200">Guwahati</a>
            <a href="/weather/ranchi/" class="px-3 py-1.5 rounded-full bg-[#F4F5F7] hover:bg-[#EEF2FF] text-[#1f1f1f] border border-gray-200">Ranchi</a>
            <a href="/weather/raipur/" class="px-3 py-1.5 rounded-full bg-[#F4F5F7] hover:bg-[#EEF2FF] text-[#1f1f1f] border border-gray-200">Raipur</a>
          </div>
        </div>
      </div>
    </section>

    <!-- Complete State-Wise City Directory (${allIndexedCities.length} Cities) -->
    <section class="bg-white border border-gray-200 rounded-2xl p-6 space-y-4">
      <div class="border-b border-gray-200 pb-3">
        <h3 class="text-base font-bold text-[#1f1f1f]">Complete India City Forecast Directory (${allIndexedCities.length} Cities)</h3>
        <p class="text-xs text-[#5f6368]">Browse every indexed Indian city by state or union territory for live 10-day numerical forecasts and NASA GEOS-CF v2 NAQI air quality.</p>
      </div>
      <div class="space-y-4 text-xs">
${allIndiaCityDirectoryHtml}
      </div>
    </section>
  </section>
`;

const weatherMainHubFaqs = [
  {
    question: "Where does Weather Spectrum get its forecast data?",
    answer: "Weather Spectrum serves public-domain NOAA GFS 0.25° (days 1–16) and GEFS 0.5° mean (days 17–30) tiles stored on Cloudflare R2, paired with MET Norway Locationforecast 2.0 (CC BY 4.0) for pressure, wind direction, and automatic fallback. Direct ECMWF Open Data ingestion and live METAR verification scorecards are planned."
  },
  {
    question: "How reliable are 10-day weather forecasts in India?",
    answer: "Days 1 to 3 generally capture synoptic-scale weather patterns well, while Days 4 to 7 indicate broader troughs, ridges, and depression trends. Beyond Day 7, atmospheric chaos limits exact hourly or street-level precision. Weather Spectrum is preparing an automated verification scorecard against active Indian airport METARs."
  },
  {
    question: "Why do forecasts differ between Indian cities and coastal regions?",
    answer: "Coastal cities like Chennai, Mumbai, and Visakhapatnam are strongly influenced by diurnal sea-breeze convergence and marine boundary layer moisture, whereas inland plains like Delhi or Nagpur experience continental thermal extremes and low humidity."
  }
];

// 1f. National Air Quality Index Hub Content & FAQs (/aqi/)
const aqiMainHubContent = `
  <section class="space-y-6">
    <div class="p-6 rounded-2xl bg-[#020712] border border-amber-500/30 text-white flex flex-col md:flex-row items-center justify-between gap-6 shadow-xl">
      <div class="space-y-2 max-w-2xl">
        <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-950 text-amber-400 text-xs font-semibold">
          <span>● NASA GMAO GEOS-CF v2</span>
          <span>·</span>
          <span>Indian CPCB NAQI Scale</span>
        </div>
        <h2 class="text-xl sm:text-2xl font-bold text-white">India Air Quality Index (Modelled GEOS-CF v2)</h2>
        <p class="text-xs sm:text-sm text-gray-300 leading-relaxed">
          Hourly 0.25° global atmospheric chemistry forecasts from NASA GMAO GEOS-CF v2 (US Public Domain), scored on India’s official CPCB NAQI breakpoints for PM2.5, PM10, NO2, SO2, O3, and CO. <strong>Note:</strong> These are modelled gridded estimates, not direct CAAQMS ground sensor readings.
        </p>
      </div>
      <a href="/weather/delhi/?tab=aqi" class="px-6 py-3.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-black font-bold text-xs uppercase tracking-wider shrink-0 transition">
        Inspect Delhi Air Quality →
      </a>
    </div>

    <!-- CAAQMS Categories Guide -->
    <section class="bg-white border border-gray-200 rounded-2xl p-6 space-y-4">
      <div class="border-b border-gray-200 pb-3">
        <h3 class="text-base font-bold text-[#1f1f1f]">National Air Quality Index (NAAQS) Health Categories</h3>
        <p class="text-xs text-[#5f6368]">CPCB standard classification system and associated health impacts</p>
      </div>
      <div class="overflow-x-auto">
        <table class="w-full text-left text-xs border border-gray-200 rounded-xl overflow-hidden">
          <thead class="bg-[#F4F5F7] font-bold text-[#1f1f1f]">
            <tr>
              <th class="p-3 border-b">AQI Range</th>
              <th class="p-3 border-b">Category</th>
              <th class="p-3 border-b">Color</th>
              <th class="p-3 border-b">Associated Health Impacts</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-100">
            <tr>
              <td class="p-3 font-mono font-bold">0 – 50</td>
              <td class="p-3 font-bold text-emerald-700">Good</td>
              <td class="p-3"><span class="px-2 py-0.5 rounded-full text-[10px] bg-emerald-100 text-emerald-800 font-bold">Green</span></td>
              <td class="p-3 text-[#5f6368]">Minimal health impact. Air quality is considered satisfactory.</td>
            </tr>
            <tr>
              <td class="p-3 font-mono font-bold">51 – 100</td>
              <td class="p-3 font-bold text-lime-700">Satisfactory</td>
              <td class="p-3"><span class="px-2 py-0.5 rounded-full text-[10px] bg-lime-100 text-lime-800 font-bold">Light Green</span></td>
              <td class="p-3 text-[#5f6368]">Minor breathing discomfort to sensitive individuals with respiratory allergies.</td>
            </tr>
            <tr>
              <td class="p-3 font-mono font-bold">101 – 200</td>
              <td class="p-3 font-bold text-amber-700">Moderate</td>
              <td class="p-3"><span class="px-2 py-0.5 rounded-full text-[10px] bg-amber-100 text-amber-800 font-bold">Yellow</span></td>
              <td class="p-3 text-[#5f6368]">Breathing discomfort to people with lungs, asthma, and heart diseases.</td>
            </tr>
            <tr>
              <td class="p-3 font-mono font-bold">201 – 300</td>
              <td class="p-3 font-bold text-orange-700">Poor</td>
              <td class="p-3"><span class="px-2 py-0.5 rounded-full text-[10px] bg-orange-100 text-orange-800 font-bold">Orange</span></td>
              <td class="p-3 text-[#5f6368]">Breathing discomfort to most people on prolonged outdoor exposure.</td>
            </tr>
            <tr>
              <td class="p-3 font-mono font-bold">301 – 400</td>
              <td class="p-3 font-bold text-rose-700">Very Poor</td>
              <td class="p-3"><span class="px-2 py-0.5 rounded-full text-[10px] bg-rose-100 text-rose-800 font-bold">Red</span></td>
              <td class="p-3 text-[#5f6368]">Respiratory illness on prolonged exposure. Pronounced effect on people with lung conditions.</td>
            </tr>
            <tr>
              <td class="p-3 font-mono font-bold">401 – 500+</td>
              <td class="p-3 font-bold text-purple-700">Severe</td>
              <td class="p-3"><span class="px-2 py-0.5 rounded-full text-[10px] bg-purple-100 text-purple-800 font-bold">Maroon</span></td>
              <td class="p-3 text-[#5f6368]">Affects healthy people and seriously impacts those with existing diseases. Outdoor physical activity restricted.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- City AQI Hub Quick Links -->
    <section class="bg-white border border-gray-200 rounded-2xl p-6 space-y-4">
      <div class="border-b border-gray-200 pb-3">
        <h3 class="text-base font-bold text-[#1f1f1f]">Major City NAQI Model Views (0.25° GEOS-CF v2 Grid)</h3>
        <p class="text-xs text-[#5f6368]">Select a city to view modelled PM2.5, PM10, and gas sub-indices graded on CPCB NAQI breakpoints</p>
      </div>
      <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 text-xs">
        <a href="/weather/delhi/?tab=aqi" class="p-3 rounded-xl border border-gray-200 hover:border-amber-500 hover:bg-amber-50/30 transition group">
          <span class="font-bold text-[#1f1f1f] group-hover:text-amber-700 block">Delhi NCR AQI</span>
          <span class="text-[#5f6368] text-[11px]">Indo-Gangetic Airshed</span>
        </a>
        <a href="/weather/mumbai/?tab=aqi" class="p-3 rounded-xl border border-gray-200 hover:border-amber-500 hover:bg-amber-50/30 transition group">
          <span class="font-bold text-[#1f1f1f] group-hover:text-amber-700 block">Mumbai AQI</span>
          <span class="text-[#5f6368] text-[11px]">Coastal Urban Grid</span>
        </a>
        <a href="/weather/kolkata/?tab=aqi" class="p-3 rounded-xl border border-gray-200 hover:border-amber-500 hover:bg-amber-50/30 transition group">
          <span class="font-bold text-[#1f1f1f] group-hover:text-amber-700 block">Kolkata AQI</span>
          <span class="text-[#5f6368] text-[11px]">Gangetic Delta Grid</span>
        </a>
        <a href="/weather/lucknow/?tab=aqi" class="p-3 rounded-xl border border-gray-200 hover:border-amber-500 hover:bg-amber-50/30 transition group">
          <span class="font-bold text-[#1f1f1f] group-hover:text-amber-700 block">Lucknow AQI</span>
          <span class="text-[#5f6368] text-[11px]">Central UP Grid</span>
        </a>
        <a href="/weather/patna/?tab=aqi" class="p-3 rounded-xl border border-gray-200 hover:border-amber-500 hover:bg-amber-50/30 transition group">
          <span class="font-bold text-[#1f1f1f] group-hover:text-amber-700 block">Patna AQI</span>
          <span class="text-[#5f6368] text-[11px]">Bihar Valley Grid</span>
        </a>
        <a href="/weather/bangalore/?tab=aqi" class="p-3 rounded-xl border border-gray-200 hover:border-amber-500 hover:bg-amber-50/30 transition group">
          <span class="font-bold text-[#1f1f1f] group-hover:text-amber-700 block">Bengaluru AQI</span>
          <span class="text-[#5f6368] text-[11px]">Deccan Plateau Grid</span>
        </a>
        <a href="/weather/hyderabad/?tab=aqi" class="p-3 rounded-xl border border-gray-200 hover:border-amber-500 hover:bg-amber-50/30 transition group">
          <span class="font-bold text-[#1f1f1f] group-hover:text-amber-700 block">Hyderabad AQI</span>
          <span class="text-[#5f6368] text-[11px]">Telangana Grid</span>
        </a>
        <a href="/weather/chennai/?tab=aqi" class="p-3 rounded-xl border border-gray-200 hover:border-amber-500 hover:bg-amber-50/30 transition group">
          <span class="font-bold text-[#1f1f1f] group-hover:text-amber-700 block">Chennai AQI</span>
          <span class="text-[#5f6368] text-[11px]">Coromandel Coast Grid</span>
        </a>
      </div>
    </section>
  </section>
`;

const aqiMainHubFaqs = [
  {
    question: "What is the difference between PM2.5 and PM10?",
    answer: "PM2.5 particles are fine inhalable particles with diameters 2.5 micrometers and smaller (30 times smaller than a strand of human hair), capable of penetrating deep into the lungs and entering the bloodstream. PM10 refers to coarser particles under 10 micrometers, primarily dust and pollen, which irritate the upper respiratory tract."
  },
  {
    question: "Why does North India experience severe smog every winter?",
    answer: "During winter (November to February), meteorological radiation inversions trap cool surface air beneath a warm upper layer. Combined with weak horizontal surface winds (<5 km/h) in the Indo-Gangetic basin and local agricultural/industrial emissions, pollutants become trapped in a sealed atmospheric chamber."
  },
  {
    question: "How is Weather Spectrum's AQI produced?",
    answer: "Our /api/aqi endpoint decodes NASA GMAO GEOS-CF v2 0.25° hourly global atmospheric chemistry forecasts (AWS S3 Zarr with OPeNDAP fallback) and grades them using India's official CPCB NAQI sub-index breakpoints. For official ground station CAAQMS measurements, visit cpcb.nic.in."
  }
];

// 1. Core High-Intent Pages & Compliance Hubs
const priorityHubs = [
  {
    route: '/radar/',
    title: 'India Rain & Wind Forecast Map | Weather Spectrum',
    description: 'Interactive NOAA GFS 0.25° rain, cloud, CAPE, and wind streamline forecast map across India with optional EUMETSAT Meteosat-9 IR satellite overlay.',
    h1: 'India Live Rain & Wind Forecast Map — NOAA GFS & EUMETSAT IR',
    h2: 'WebGL Numerical Precipitation & Wind Streamlines (Not Ground Doppler Radar)',
    cityName: 'All-India Network',
    stateName: 'National Forecast Grid',
    lat: 20.5937,
    lon: 78.9629,
    schemaType: 'WebApplication',
    breadcrumbs: [
      { name: 'Rain & Wind Map', url: `${HOST}/radar/` }
    ],
    extraContent: radarMainHubContent,
    faqs: radarMainHubFaqs
  },
  {
    route: '/weather/',
    title: 'India Weather & 10-Day Forecast | Weather Spectrum',
    description: 'Open-data India weather forecasts: 10-day outlook, hourly guidance, and 30-day GEFS mean across 350+ cities (NOAA GFS/GEFS & MET Norway CC BY 4.0).',
    h1: 'India Weather Forecast Today: 10-Day Regional Outlooks',
    h2: 'NOAA GFS 0.25°, GEFS 0.5° Mean & MET Norway Locationforecast 2.0 (CC BY 4.0)',
    cityName: 'All-India Cities',
    stateName: 'National Forecast',
    lat: 20.5937,
    lon: 78.9629,
    schemaType: 'WebApplication',
    breadcrumbs: [
      { name: 'Weather Forecasts', url: `${HOST}/weather/` }
    ],
    extraContent: weatherMainHubContent,
    faqs: weatherMainHubFaqs
  },
  {
    route: '/aqi/',
    title: 'India Air Quality (GEOS-CF / NAQI) | Weather Spectrum',
    description: 'Hourly NASA GMAO GEOS-CF v2 0.25° atmospheric chemistry forecasts scored on India CPCB NAQI breakpoints across PM2.5, PM10, NO2, SO2, O3, and CO.',
    h1: 'India Air Quality Index (NAQI Scale): NASA GEOS-CF v2 Model',
    h2: 'Modelled 0.25° Gridded PM2.5, PM10 & Trace Gases (Not Direct CAAQMS Sensors)',
    cityName: 'All-India Grid',
    stateName: '0.25° Chemistry Model',
    lat: 20.5937,
    lon: 78.9629,
    schemaType: 'Dataset',
    breadcrumbs: [
      { name: 'Air Quality Index', url: `${HOST}/aqi/` }
    ],
    extraContent: aqiMainHubContent,
    faqs: aqiMainHubFaqs
  },
  {
    route: '/bay-of-bengal-cyclone-tracker/',
    title: 'Bay of Bengal Storm & Cyclone Feed | Weather Spectrum',
    description: 'Active public-domain tropical storm feeds (NOAA NHC & NASA EONET v3) with IMD port signal reference. Cross-check IMD RSMC New Delhi for official Indian Ocean bulletins.',
    h1: 'Bay of Bengal Cyclone & Active Storm Feed',
    h2: 'NOAA NHC & NASA EONET v3 Public-Domain Feeds · IMD RSMC Reference',
    cityName: 'Bay of Bengal Basin',
    stateName: 'Indian Ocean',
    lat: 15.0,
    lon: 88.0,
    schemaType: 'WebApplication',
    breadcrumbs: [
      { name: 'Cyclone Tracker', url: `${HOST}/bay-of-bengal-cyclone-tracker/` }
    ],
    extraContent: cycloneTrackerContent,
    faqs: cycloneTrackerFaqs
  },
  {
    route: '/radar-status/',
    title: 'Weather Spectrum Feed & API Status | Weather Spectrum',
    description: 'Live browser probes of Weather Spectrum runtime endpoints (R2 manifest, /api/radar, /api/weather, /api/aqi, /api/metar, /api/cyclones) plus official IMD radar links.',
    h1: 'Weather Spectrum Live Feed & Endpoint Status',
    h2: 'Real-Time HTTP Probe Diagnostics & Measured Latency (IMD DWR Reference Links)',
    cityName: 'All-India Network',
    stateName: 'Runtime Diagnostics',
    lat: 20.5937,
    lon: 78.9629,
    schemaType: 'WebApplication',
    breadcrumbs: [
      { name: 'Feed Status', url: `${HOST}/radar-status/` }
    ],
    extraContent: radarStatusContent,
    faqs: radarStatusFaqs
  },
  {
    route: '/delhi-fog/',
    title: 'Delhi VIDP METAR & Fog Reference | Weather Spectrum',
    description: 'Live Delhi IGI Airport (VIDP) METAR observations via WMO GTS / NOAA AviationWeather plus static IMD winter fog visibility threshold reference.',
    h1: 'Delhi IGI Airport (VIDP) Live METAR & Fog Reference',
    h2: 'Live Airport Visibility Observations & Static Highway Fog Thresholds',
    cityName: 'Delhi NCR',
    stateName: 'Delhi & Northern Plains',
    lat: 28.6139,
    lon: 77.2090,
    schemaType: 'WebApplication',
    breadcrumbs: [
      { name: 'Delhi Fog Reference', url: `${HOST}/delhi-fog/` }
    ],
    extraContent: delhiFogContent,
    faqs: delhiFogFaqs
  },
  {
    route: '/waterlogging-risk/',
    title: 'Metro Waterlogging Risk Reference | Weather Spectrum',
    description: 'Static indicative rain-rate threshold guide for waterlogging-prone metro transit corridors in Bengaluru, Mumbai, Gurgaon, Chennai, and Hyderabad.',
    h1: 'Metro Waterlogging Rain-Rate Reference Guide',
    h2: 'Historical Transit Chokepoints & Indicative Rainfall Thresholds (Not Live Sensors)',
    cityName: 'Metro Transit Corridors',
    stateName: 'Bangalore, Mumbai, Gurgaon, Chennai, Hyderabad',
    lat: 12.9716,
    lon: 77.5946,
    schemaType: 'WebApplication',
    breadcrumbs: [
      { name: 'Waterlogging Risk Reference', url: `${HOST}/waterlogging-risk/` }
    ],
    extraContent: waterloggingRiskContent,
    faqs: waterloggingRiskFaqs
  },
  {
    route: '/privacy/',
    title: 'Privacy Policy & Data Handling Notice | Weather Spectrum',
    description: 'Privacy Policy and data protection terms for Weather Spectrum open-data meteorological services headquartered in Chennai, Tamil Nadu.',
    h1: 'Privacy Policy — Weather Spectrum',
    h2: 'User Privacy, GPS Geolocation Safeguards & Data Ethics (Chennai HQ)',
    cityName: 'India',
    stateName: 'India',
    lat: 20.5937,
    lon: 78.9629,
    schemaType: 'WebPage',
    breadcrumbs: [
      { name: 'Privacy Policy', url: `${HOST}/privacy/` }
    ],
    extraContent: '<section class="space-y-3 text-sm text-[#5f6368] leading-relaxed mt-4"><h3 class="text-base font-bold text-[#1f1f1f]">Browser Storage &amp; Optional Location Access</h3><p>Weather Spectrum works without requiring an account or sign-in. Saved city preferences and display settings stay inside your own browser storage. Optional GPS geolocation is requested strictly when you click the locate button, is processed to match the nearest city forecast, and is never sold to third-party brokers.</p><h3 class="text-base font-bold text-[#1f1f1f]">Edge Logging &amp; Security Controls</h3><p>Static pages and API requests are served through Cloudflare edge infrastructure. Basic operational logs (such as HTTP status codes and metered B2B API key usage counters hashed with SHA-256) support reliability, abuse prevention, and quota enforcement.</p><h3 class="text-base font-bold text-[#1f1f1f]">Inquiries &amp; Policy Updates</h3><p>If you have questions about how Weather Spectrum (headquartered in Chennai, Tamil Nadu) handles browser-side preferences, optional geolocation requests, or server logs, please reach out through our <a href="/contact/" class="text-[#003399] underline">Contact page</a>. We review and update this policy whenever platform capabilities or applicable Indian data protection standards evolve.</p></section>'
  },
  {
    route: '/terms/',
    title: 'Terms of Service & Open Data Licensing | Weather Spectrum',
    description: 'Terms of Service, commercial-safe open-data attribution (NOAA GFS/GEFS, MET Norway CC BY 4.0, NASA GEOS-CF v2, EUMETSAT IODC, WMO GTS METAR, NHC/EONET), and disclaimers.',
    h1: 'Terms of Service — Weather Spectrum',
    h2: 'Open-Data Attribution, Operational Limitations & Guidelines (Chennai HQ)',
    cityName: 'India',
    stateName: 'India',
    lat: 20.5937,
    lon: 78.9629,
    schemaType: 'WebPage',
    breadcrumbs: [
      { name: 'Terms of Service', url: `${HOST}/terms/` }
    ],
    extraContent: '<section class="space-y-3 text-sm text-[#5f6368] leading-relaxed mt-4"><h3 class="text-base font-bold text-[#1f1f1f]">Permissible Use &amp; Attribution</h3><p>Weather Spectrum (headquartered in Chennai, Tamil Nadu) distributes information adapted from public-domain and permissive open-license sources: NOAA NCEP GFS/GEFS, MET Norway Locationforecast 2.0 (CC BY 4.0), NASA GMAO GEOS-CF v2 (scored on Indian CPCB NAQI breakpoints), EUMETSAT Meteosat-9 IODC IR WMS, WMO GTS Aviation METARs (all active Indian ICAO airports, ~68+ live), and NOAA NHC / NASA EONET v3. Automated B2B access requires an issued API key submitted via HTTP header.</p><h3 class="text-base font-bold text-[#1f1f1f]">Operational Limitations &amp; Official Advisories</h3><p>Numerical weather prediction grids and modelled air-quality indices carry inherent uncertainty, especially for localized convective storms and coastal sea-breeze cells, and are not statutory warnings. For critical aviation, maritime, or emergency decisions, always consult official India Meteorological Department (IMD) bulletins and local disaster management authorities.</p><h3 class="text-base font-bold text-[#1f1f1f]">Service Availability</h3><p>Upstream public-domain feeds are mirrored on a best-effort basis. Endpoints may be throttled, updated, or temporarily unavailable during upstream agency maintenance or severe network disruption.</p></section>'
  }
];

// Write priority hubs
for (const hub of priorityHubs) {
  const dirName = hub.route.replace(/^\//, '').replace(/\/$/, '');
  const targetDir = path.join(PUBLIC_DIR, dirName);
  if (!fs.existsSync(targetDir)) {
    fs.mkdirSync(targetDir, { recursive: true });
  }

  const html = renderPageHtml(hub);
  fs.writeFileSync(path.join(targetDir, 'index.html'), html, 'utf-8');
}

function buildCachedCityWeatherHtml(city: (typeof CITIES)[number], cached: any): { html: string; cacheJson: string; hasTelemetry: boolean } {
  const sun = calcSunTimesIST(city.lat, city.lon);
  if (!cached || !cached.live || typeof cached.live.t !== 'number') {
    return {
      hasTelemetry: false,
      cacheJson: JSON.stringify({ cityId: city.id, hasTelemetry: false, sunrise: sun.sunrise, sunset: sun.sunset }),
      html: `
        <section class="bg-white border border-amber-200 rounded-2xl p-6 space-y-2">
          <h2 class="text-base sm:text-lg font-bold text-[#1f1f1f]">Live Telemetry Pending — ${city.name}, ${city.state}</h2>
          <p class="text-xs sm:text-sm text-[#5f6368]">No verified upstream R2 NOAA GFS cell was available at build time for ${city.name} (${city.lat.toFixed(2)}°N, ${city.lon.toFixed(2)}°E). Synthetic fallback estimates are disabled.</p>
          <p class="text-xs text-[#5f6368]">Astronomical Sunrise: <strong>${sun.sunrise} IST</strong> · Sunset: <strong>${sun.sunset} IST</strong></p>
        </section>
      `,
    };
  }

  const temp = Math.round(cached.live.t);
  const humidity = Math.round(cached.live.rh ?? 0);
  const windSpeed = Math.round(cached.live.w ?? 0);
  const hourlyRaw: any[] = Array.isArray(cached.hourly_24h) ? cached.hourly_24h : [];
  const dailyRaw: any[] = Array.isArray(cached.daily_16d) ? cached.daily_16d : [];
  const hourly = hourlyRaw.slice(0, 12).map((h: any, idx: number) => {
    const d = new Date(NOW.getTime() + idx * 3600000);
    const hh = d.toLocaleTimeString('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit' });
    const pMm = Number(h.p ?? 0);
    return {
      time: d.toISOString(),
      hourLabel: idx === 0 ? 'Now' : `${hh}:00`,
      temp: Math.round(Number(h.t ?? temp)),
      humidity: Math.round(Number(h.rh ?? humidity)),
      windSpeed: Math.round(Number(h.w ?? windSpeed)),
      precipitation: Number(pMm.toFixed(1)),
      rainChance: pMm > 0.4 ? 80 : pMm > 0 ? 45 : 15,
      condition: pMm >= 0.4 ? 'Showers' : Number(h.rh ?? humidity) > 78 ? 'Partly Cloudy' : 'Clear',
      weatherCode: pMm >= 0.4 ? 61 : Number(h.rh ?? humidity) > 78 ? 2 : 0,
    };
  });

  const daily = dailyRaw.slice(0, 10).map((dItem: any, idx: number) => {
    const pSum = Number((dItem.p_sum ?? 0).toFixed(1));
    return {
      date: String(dItem.date),
      dayLabel: idx === 0 ? 'Tomorrow' : String(dItem.date),
      minTemp: Math.round(Number(dItem.t_min)),
      maxTemp: Math.round(Number(dItem.t_max)),
      precipitation: pSum,
      rainChance: pSum > 1 ? 80 : pSum > 0 ? 45 : 15,
      windSpeed: Math.round(Number(dItem.w_max ?? windSpeed)),
      humidity: Math.round(Number(dItem.rh_avg ?? humidity)),
      weatherCode: pSum >= 0.4 ? 61 : 2,
      condition: pSum >= 0.4 ? 'Showers' : 'Partly Cloudy',
    };
  });

  const cacheObj = {
    cityId: city.id,
    hasTelemetry: true,
    updatedAtLabel: FORMATTED_DATE,
    sunrise: sun.sunrise,
    sunset: sun.sunset,
    current: {
      temperature: temp,
      humidity,
      windSpeed,
      precipitation: hourly[0]?.precipitation ?? 0,
      rainChance: hourly[0]?.rainChance ?? 15,
      weatherCode: hourly[0]?.weatherCode ?? 2,
      condition: hourly[0]?.condition ?? 'Partly Cloudy',
    },
    hourly,
    daily,
  };

  const rows = hourly.slice(0, 6).map((row) => `
    <tr>
      <td class="py-2.5 px-3 font-medium">${row.hourLabel}</td>
      <td class="py-2.5 px-3">${row.condition}</td>
      <td class="py-2.5 px-3 font-semibold">${row.temp}°C</td>
      <td class="py-2.5 px-3 text-[#1B4DE4] font-medium">${row.precipitation} mm</td>
      <td class="py-2.5 px-3">${row.windSpeed} km/h</td>
    </tr>
  `).join('');

  const html = `
    <section class="bg-white border border-gray-200 rounded-2xl p-6 space-y-4">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gray-200 pb-3">
        <h2 class="text-base sm:text-lg font-bold text-[#1f1f1f]">Cached NOAA GFS Weather Telemetry — ${city.name}, ${city.state}</h2>
        <span class="text-xs text-[#5f6368]">Sunrise: ${sun.sunrise} IST · Sunset: ${sun.sunset} IST</span>
      </div>
      <div class="grid grid-cols-3 gap-3 text-center text-xs">
        <div class="p-3 rounded-xl bg-[#F4F5F7]"><span class="text-[#5f6368] block">Temp (2m)</span><strong class="text-base text-[#1f1f1f]">${temp}°C</strong></div>
        <div class="p-3 rounded-xl bg-[#F4F5F7]"><span class="text-[#5f6368] block">Humidity</span><strong class="text-base text-[#1f1f1f]">${humidity}%</strong></div>
        <div class="p-3 rounded-xl bg-[#F4F5F7]"><span class="text-[#5f6368] block">Wind (10m)</span><strong class="text-base text-[#1f1f1f]">${windSpeed} km/h</strong></div>
      </div>
      <div class="overflow-x-auto">
        <table class="w-full text-left text-sm text-[#1f1f1f]">
          <thead class="bg-[#F4F5F7] text-xs uppercase text-[#5f6368] border-b border-gray-200">
            <tr>
              <th class="py-2.5 px-3">Time (IST)</th>
              <th class="py-2.5 px-3">Condition</th>
              <th class="py-2.5 px-3">Temp</th>
              <th class="py-2.5 px-3">Rain</th>
              <th class="py-2.5 px-3">Wind Speed</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-100 text-xs">
            ${rows}
          </tbody>
        </table>
      </div>
    </section>
  `;
  return { html, cacheJson: JSON.stringify(cacheObj), hasTelemetry: true };
}

// 2. Generate Pre-rendered Canonical Static Routes for All Indian Cities:
// - /weather/[city]/
// - /aqi/[city]/
// - /radar/[city]/

function generateRadarSeoContent(city: any): string {
  // Approximate nearest DWR station based on coordinates
  const isSouth = city.lat < 16;
  const isEast = city.lon > 82;
  const isWest = city.lon < 75;
  const isNorth = city.lat > 25;

  let stationName = 'Chennai Port Trust DWR';
  let band = 'S-band (2.8 GHz)';
  let rangeKm = 250;
  if (isNorth) {
    stationName = 'Delhi IGI Palam DWR';
    band = 'C-band (5.6 GHz)';
  } else if (isWest) {
    stationName = 'Mumbai Colaba DWR';
    band = 'S-band (2.8 GHz)';
  } else if (isEast) {
    stationName = 'Kolkata Subhasgram DWR';
    band = 'S-band (2.8 GHz)';
  } else if (!isSouth) {
    stationName = 'Hyderabad Begumpet DWR';
    band = 'C-band (5.6 GHz)';
  }

  return `
    <article class="space-y-6 text-[#1f1f1f] text-sm leading-relaxed mt-6">
      <!-- Section 1: Real-Time Radar Overview -->
      <section class="p-6 rounded-2xl bg-white border border-gray-200 space-y-3">
        <h2 class="text-lg sm:text-xl font-bold text-[#1f1f1f] flex items-center gap-2">
          <span>Operational Doppler Radar Surveillance for ${city.name}, ${city.state}</span>
        </h2>
        <p class="text-xs sm:text-sm text-[#5f6368] leading-relaxed">
          Welcome to the Weather Spectrum scientific Doppler radar intelligence portal for <strong class="text-[#1f1f1f]">${city.name}</strong> (${city.lat.toFixed(4)}°N, ${city.lon.toFixed(4)}°E). 
          Our high-resolution radar processor ingests, filters, and renders calibrated microwave reflectivity (dBZ), radial velocity, and dual-polarization hydrometeor data assimilated from the India Meteorological Department (IMD) national radar network and global remote-sensing telemetry.
        </p>
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 text-xs">
          <div class="p-3 rounded-xl bg-[#F4F5F7]">
            <span class="text-[#5f6368] block text-[10px] uppercase font-bold">Primary DWR Station</span>
            <span class="text-[#1f1f1f] font-bold text-sm truncate block">${stationName}</span>
          </div>
          <div class="p-3 rounded-xl bg-[#F4F5F7]">
            <span class="text-[#5f6368] block text-[10px] uppercase font-bold">Operating Band</span>
            <span class="text-[#1B4DE4] font-bold text-sm">${band}</span>
          </div>
          <div class="p-3 rounded-xl bg-[#F4F5F7]">
            <span class="text-[#5f6368] block text-[10px] uppercase font-bold">Surveillance Radius</span>
            <span class="text-[#1f1f1f] font-bold text-sm">${rangeKm} km</span>
          </div>
          <div class="p-3 rounded-xl bg-[#F4F5F7]">
            <span class="text-[#5f6368] block text-[10px] uppercase font-bold">Temporal Refresh</span>
            <span class="text-emerald-700 font-bold text-sm">10 Minutes</span>
          </div>
        </div>
      </section>

      <!-- Section 2: Atmospheric Beam Geometry & 4/3 Earth Radius Model -->
      <section class="p-6 rounded-2xl bg-[#F4F5F7] space-y-3">
        <h2 class="text-base sm:text-lg font-bold text-[#1f1f1f]">Atmospheric Radar Beam Physics &amp; Earth Curvature Over ${city.name}</h2>
        <p class="text-xs sm:text-sm text-[#5f6368] leading-relaxed">
          Radar electromagnetic waves propagate in straight trajectories while the surface of the Earth curves beneath them. Standard atmospheric temperature and humidity gradients cause refractivity (N-gradient) that curves the beam gently downwards, mathematically modeled using an effective Earth radius multiplier of <strong>k = 4/3</strong> (k·R ≈ 8,495 km).
        </p>
        <p class="text-xs sm:text-sm text-[#5f6368] leading-relaxed">
          The beam centerline altitude <em>h</em> at slant range <em>r</em> with elevation angle <em>θ</em> is computed using the WMO standard equation:
        </p>
        <div class="p-3 rounded-xl bg-white border border-gray-200 font-mono text-center text-xs text-[#1B4DE4]">
          h = √( r² + (kR)² + 2r·kR·sin(θ) ) - kR + h_antenna
        </div>
        <p class="text-xs text-[#5f6368]">
          At a 50 km distance, the 0.5° surveillance tilt interrogates the atmosphere at ~0.65 km above ground level (AGL). At 150 km, the beam ascends to ~2.6 km AGL. Understanding this beam altitude is critical for meteorologists to distinguish boundary-layer drizzle from elevated thunderstorm anvil cores.
        </p>
      </section>

      <!-- Section 3: Dual-Polarization Signatures & Hydrometeor Classification -->
      <section class="p-6 rounded-2xl bg-white border border-gray-200 space-y-3">
        <h2 class="text-base sm:text-lg font-bold text-[#1f1f1f]">Dual-Polarization Products (ZDR, CC, KDP) for ${city.name} Weather Hazards</h2>
        <p class="text-xs sm:text-sm text-[#5f6368] leading-relaxed">
          Conventional radar measures only returned energy power. Modern dual-polarization systems transmit alternating horizontal and vertical electromagnetic wave pulses, enabling fuzzy-logic hydrometeor classification across ${city.name}:
        </p>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div class="p-3 rounded-xl bg-[#F4F5F7] border border-gray-200 space-y-1">
            <span class="font-bold text-[#1B4DE4]">Differential Reflectivity (ZDR)</span>
            <p class="text-[#5f6368] leading-relaxed">
              ZDR measures the ratio of horizontal to vertical backscatter. Falling raindrops flatten aerodynamically into oblate spheroids with positive ZDR (+1.0 to +3.5 dB). Tumbling hailstones are isotropic, returning near 0 dB.
            </p>
          </div>
          <div class="p-3 rounded-xl bg-[#F4F5F7] border border-gray-200 space-y-1">
            <span class="font-bold text-purple-700">Correlation Coefficient (CC)</span>
            <p class="text-[#5f6368] leading-relaxed">
              CC measures scatterer consistency within each pulse volume. Meteorological rain and snow yield CC &gt; 0.95. Biological echoes (birds, insects) and non-meteorological ground clutter drop below 0.80.
            </p>
          </div>
          <div class="p-3 rounded-xl bg-[#F4F5F7] border border-gray-200 space-y-1">
            <span class="font-bold text-amber-700">Specific Differential Phase (KDP)</span>
            <p class="text-[#5f6368] leading-relaxed">
              KDP represents the phase shift per kilometer caused by liquid water content. Because KDP is immune to signal attenuation and radar calibration drift, it delivers superior tropical rain rate estimates.
            </p>
          </div>
        </div>
      </section>

      <!-- Section 4: Calibrated 8-Band dBZ Reflectivity Scale & Rain Rate Table -->
      <section class="p-6 rounded-2xl bg-white border border-gray-200 space-y-3">
        <h2 class="text-base sm:text-lg font-bold text-[#1f1f1f]">Calibrated 8-Band dBZ Intensity Scale &amp; Marshall-Palmer Rainfall Rates</h2>
        <p class="text-xs sm:text-sm text-[#5f6368] leading-relaxed">
          Precipitation rates are computed using the empirical Marshall-Palmer Z-R relation (Z = 200·R^1.6) optimized for maritime and continental convection over the Indian subcontinent:
        </p>
        <div class="overflow-x-auto">
          <table class="w-full text-left text-xs border border-gray-200 rounded-xl overflow-hidden">
            <thead class="bg-[#F4F5F7] text-[#5f6368] uppercase text-[10px] font-bold">
              <tr>
                <th class="py-2.5 px-3">dBZ Band</th>
                <th class="py-2.5 px-3">Precipitation Type</th>
                <th class="py-2.5 px-3">Rainfall Rate (mm/h)</th>
                <th class="py-2.5 px-3">Severity Category</th>
                <th class="py-2.5 px-3">Ground Impact in ${city.name}</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-gray-100 text-xs">
              <tr><td class="py-2 px-3 font-mono font-bold text-sky-600">0–15 dBZ</td><td class="py-2 px-3">Virga / Particulate</td><td class="py-2 px-3 font-mono">&lt; 0.1 mm/h</td><td class="py-2 px-3"><span class="px-2 py-0.5 rounded-full text-[10px] bg-gray-100 text-gray-700 font-semibold">Trace</span></td><td class="py-2 px-3 text-[#5f6368]">No surface rain; light haze or sub-cloud evaporation</td></tr>
              <tr><td class="py-2 px-3 font-mono font-bold text-blue-600">15–25 dBZ</td><td class="py-2 px-3">Light Drizzle / Mist</td><td class="py-2 px-3 font-mono">0.1–1.5 mm/h</td><td class="py-2 px-3"><span class="px-2 py-0.5 rounded-full text-[10px] bg-blue-100 text-blue-700 font-semibold">Light</span></td><td class="py-2 px-3 text-[#5f6368]">Damp pavements; wipers on intermittent interval</td></tr>
              <tr><td class="py-2 px-3 font-mono font-bold text-emerald-600">25–35 dBZ</td><td class="py-2 px-3">Moderate Stratiform</td><td class="py-2 px-3 font-mono">1.5–5.5 mm/h</td><td class="py-2 px-3"><span class="px-2 py-0.5 rounded-full text-[10px] bg-emerald-100 text-emerald-700 font-semibold">Moderate</span></td><td class="py-2 px-3 text-[#5f6368]">Steady wetting rain; normal municipal storm drainage</td></tr>
              <tr><td class="py-2 px-3 font-mono font-bold text-amber-600">35–45 dBZ</td><td class="py-2 px-3">Heavy Convective Rain</td><td class="py-2 px-3 font-mono">5.5–18.0 mm/h</td><td class="py-2 px-3"><span class="px-2 py-0.5 rounded-full text-[10px] bg-amber-100 text-amber-700 font-semibold">Heavy</span></td><td class="py-2 px-3 text-[#5f6368]">Surface water ponding; reduced highway visibility</td></tr>
              <tr><td class="py-2 px-3 font-mono font-bold text-orange-600">45–55 dBZ</td><td class="py-2 px-3">Tropical Downpour / Squall</td><td class="py-2 px-3 font-mono">18.0–45.0 mm/h</td><td class="py-2 px-3"><span class="px-2 py-0.5 rounded-full text-[10px] bg-orange-100 text-orange-700 font-semibold">Very Heavy</span></td><td class="py-2 px-3 text-[#5f6368]">Waterlogging in underpasses; strong downdraft gusts</td></tr>
              <tr><td class="py-2 px-3 font-mono font-bold text-rose-600">55–65 dBZ</td><td class="py-2 px-3">Severe Storm / Cloudburst</td><td class="py-2 px-3 font-mono">45.0–100.0 mm/h</td><td class="py-2 px-3"><span class="px-2 py-0.5 rounded-full text-[10px] bg-rose-100 text-rose-700 font-semibold">Severe</span></td><td class="py-2 px-3 text-[#5f6368]">Flash flooding imminent; dangerous lightning frequency</td></tr>
              <tr><td class="py-2 px-3 font-mono font-bold text-purple-600">&gt; 65 dBZ</td><td class="py-2 px-3">Hail Core / Supercell</td><td class="py-2 px-3 font-mono">&gt; 100.0 mm/h</td><td class="py-2 px-3"><span class="px-2 py-0.5 rounded-full text-[10px] bg-purple-100 text-purple-700 font-semibold">Extreme</span></td><td class="py-2 px-3 text-[#5f6368]">Hail damage risk to vehicles and crops; take immediate shelter</td></tr>
            </tbody>
          </table>
        </div>
      </section>

      <!-- Section 5: Radar Meteorology Frequently Asked Questions (FAQ) -->
      <section class="p-6 rounded-2xl bg-[#F4F5F7] space-y-4">
        <h2 class="text-base sm:text-lg font-bold text-[#1f1f1f]">Frequently Asked Questions: ${city.name} Doppler Weather Radar</h2>
        <div class="space-y-3 text-xs">
          <div class="p-4 rounded-xl bg-white border border-gray-200">
            <h3 class="font-bold text-[#1f1f1f] text-sm mb-1">How often does the ${city.name} Doppler radar update?</h3>
            <p class="text-[#5f6368] leading-relaxed">
              Standard IMD operational volumetric volume scan patterns (VCP) complete a full 360-degree sweep across 8 to 12 elevation tilts every 10 minutes. During severe convective storm or cyclone alerts, update cadence increases to rapid 5-minute rapid-scan cycles.
            </p>
          </div>
          <div class="p-4 rounded-xl bg-white border border-gray-200">
            <h3 class="font-bold text-[#1f1f1f] text-sm mb-1">Why does radar show colors when it is not raining at my street?</h3>
            <p class="text-[#5f6368] leading-relaxed">
              Radar beams sample the atmosphere at several hundred meters to kilometers above ground level due to Earth curvature and antenna tilt. Rain droplets detected aloft may evaporate before hitting the surface (a phenomenon called <em>virga</em>), or low-level horizontal winds may displace the rain downwind before it reaches the ground.
            </p>
          </div>
          <div class="p-4 rounded-xl bg-white border border-gray-200">
            <h3 class="font-bold text-[#1f1f1f] text-sm mb-1">What is the difference between Base Reflectivity and Composite Reflectivity?</h3>
            <p class="text-[#5f6368] leading-relaxed">
              Base Reflectivity displays backscatter from the lowest antenna tilt (0.5°), reflecting precipitation closest to ground level. Composite Reflectivity combines the maximum returned power across all vertical elevation scans (up to 19.5°), highlighting deep convective storm updrafts, hail cores, and cloud tops even if the rain has not yet fallen to the surface.
            </p>
          </div>
          <div class="p-4 rounded-xl bg-white border border-gray-200">
            <h3 class="font-bold text-[#1f1f1f] text-sm mb-1">What are the 100 km and 250 km coverage rings shown on the map?</h3>
            <p class="text-[#5f6368] leading-relaxed">
              The 100 km inner ring represents the high-confidence boundary layer surveillance domain where the radar beam remains below 1.5 km MSL. The 250 km outer circle defines the standard operational perimeter; beyond 250 km, the beam ascends above 4.7 km MSL, and beam broadening reduces spatial resolution.
            </p>
          </div>
          <div class="p-4 rounded-xl bg-white border border-gray-200">
            <h3 class="font-bold text-[#1f1f1f] text-sm mb-1">Who oversees meteorological data quality on Weather Spectrum?</h3>
            <p class="text-[#5f6368] leading-relaxed">
              Weather Spectrum is founded and guided by <strong>Seetaramjee Kethavarapu</strong>, a veteran Indian Air Force (IAF) Meteorologist with 20+ years of military synoptic forecasting, tropical cyclone tracking, and Doppler radar analysis experience (M.Sc Physics).
            </p>
          </div>
        </div>
      </section>
    </article>
  `;
}

function generateAqiSeoContent(city: (typeof CITIES)[number], nearbyCities: typeof CITIES): string {
  const isCoastal = city.lat < 21.5 && (city.lon < 74.5 || city.lon > 79.5);
  const isNorthernPlains = city.lat >= 25.0 && city.lon >= 73.0 && city.lon <= 88.0;
  const climatePattern = isNorthernPlains
    ? `Located in the Indo-Gangetic airshed (${city.lat.toFixed(2)}°N, ${city.lon.toFixed(2)}°E), ${city.name} experiences pronounced winter boundary-layer temperature inversions between November and February that trap PM2.5 and PM10 particulates near the surface, while pre-monsoon dust transport (April–June) elevates coarse particulate fractions.`
    : isCoastal
    ? `Situated along a coastal/maritime dispersion corridor (${city.lat.toFixed(2)}°N, ${city.lon.toFixed(2)}°E) in ${city.state}, ${city.name} benefits from diurnal land-sea breeze ventilation that disperses urban vehicular and industrial emissions, though high relative humidity during monsoon transitions can amplify secondary aerosol formation.`
    : `Positioned at ${city.lat.toFixed(2)}°N, ${city.lon.toFixed(2)}°E in ${city.state}, ${city.name}'s ambient air quality is governed by seasonal wind shear, monsoon washout efficiency (June–September), and calm-wind nocturnal boundary layers during winter mornings.`;

  return `
    <article class="space-y-6">
      <section class="p-6 rounded-2xl bg-white border border-gray-200 space-y-3">
        <h2 class="text-base sm:text-lg font-bold text-[#1f1f1f]">${city.name}, ${city.state} CPCB Air Quality Telemetry &amp; Dispersion Profile</h2>
        <p class="text-xs sm:text-sm text-[#5f6368] leading-relaxed">
          ${climatePattern} Weather Spectrum tracks continuous PM2.5, PM10, Nitrogen Dioxide (NO2), and Surface Ozone (O3) telemetry for ${city.name} using the Central Pollution Control Board (CPCB) National Air Quality Index (NAQI) 24-hour sub-index scale.
        </p>
        <p class="text-xs sm:text-sm text-[#5f6368] leading-relaxed">
          For real-time storm washout and wind dispersion vectors affecting ${city.name}'s particulate levels, cross-reference the <a href="/radar/${city.id}/" class="text-[#1B4DE4] font-semibold hover:underline">${city.name} Live Weather Map</a> and <a href="/weather/${city.id}/" class="text-[#1B4DE4] font-semibold hover:underline">${city.name} 10-Day Weather Forecast</a>.
        </p>
      </section>

      <section class="p-6 rounded-2xl bg-white border border-gray-200 space-y-3">
        <h2 class="text-base sm:text-lg font-bold text-[#1f1f1f]">CPCB NAQI Pollutant Thresholds &amp; Health Advisory Scale for ${city.name}</h2>
        <div class="overflow-x-auto">
          <table class="w-full text-left text-xs border border-gray-200 rounded-xl overflow-hidden">
            <thead class="bg-[#F4F5F7] text-[#5f6368] uppercase text-[10px] font-bold">
              <tr>
                <th class="py-2.5 px-3">AQI Band</th>
                <th class="py-2.5 px-3">Category</th>
                <th class="py-2.5 px-3">PM2.5 (24h µg/m³)</th>
                <th class="py-2.5 px-3">PM10 (24h µg/m³)</th>
                <th class="py-2.5 px-3">Recommended Action in ${city.name}</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-gray-100 text-xs">
              <tr><td class="py-2 px-3 font-mono font-bold text-emerald-700">0–50</td><td class="py-2 px-3">Good</td><td class="py-2 px-3 font-mono">0–30</td><td class="py-2 px-3 font-mono">0–50</td><td class="py-2 px-3 text-[#5f6368]">Minimal impact; ideal for outdoor exercise.</td></tr>
              <tr><td class="py-2 px-3 font-mono font-bold text-lime-700">51–100</td><td class="py-2 px-3">Satisfactory</td><td class="py-2 px-3 font-mono">31–60</td><td class="py-2 px-3 font-mono">51–100</td><td class="py-2 px-3 text-[#5f6368]">Minor breathing discomfort to sensitive people.</td></tr>
              <tr><td class="py-2 px-3 font-mono font-bold text-amber-700">101–200</td><td class="py-2 px-3">Moderate</td><td class="py-2 px-3 font-mono">61–90</td><td class="py-2 px-3 font-mono">101–250</td><td class="py-2 px-3 text-[#5f6368]">Limit prolonged exertion for asthma &amp; heart patients.</td></tr>
              <tr><td class="py-2 px-3 font-mono font-bold text-orange-700">201–300</td><td class="py-2 px-3">Poor</td><td class="py-2 px-3 font-mono">91–120</td><td class="py-2 px-3 font-mono">251–350</td><td class="py-2 px-3 text-[#5f6368]">Breathing discomfort on prolonged exposure; consider N95 mask.</td></tr>
              <tr><td class="py-2 px-3 font-mono font-bold text-rose-700">301–400</td><td class="py-2 px-3">Very Poor</td><td class="py-2 px-3 font-mono">121–250</td><td class="py-2 px-3 font-mono">351–430</td><td class="py-2 px-3 text-[#5f6368]">Respiratory illness risk; avoid outdoor morning/night runs.</td></tr>
              <tr><td class="py-2 px-3 font-mono font-bold text-purple-700">401–500</td><td class="py-2 px-3">Severe</td><td class="py-2 px-3 font-mono">&gt; 250</td><td class="py-2 px-3 font-mono">&gt; 430</td><td class="py-2 px-3 text-[#5f6368]">Affects healthy people; stay indoors with air filtration.</td></tr>
            </tbody>
          </table>
        </div>
      </section>
    </article>
  `;
}

const allCities = CITIES.filter(c => c.id !== 'all-india' && c.id !== 'india');

async function fetchR2TilesForCities(cities: typeof allCities): Promise<Map<string, any>> {
  const uniqueTiles = Array.from(
    new Set(cities.map(c => `${Math.floor(c.lat / 2) * 2}_${Math.floor(c.lon / 2) * 2}`))
  );
  const tileCache = new Map<string, any>();
  const concurrency = 12;
  for (let i = 0; i < uniqueTiles.length; i += concurrency) {
    const batch = uniqueTiles.slice(i, i + concurrency);
    await Promise.all(
      batch.map(async (key) => {
        try {
          const res = await fetch(`https://radar-data.weatherspectrum.in/v1/tiles/${key}.json`, {
            headers: { Accept: 'application/json' },
            signal: AbortSignal.timeout(4000),
          });
          if (res.ok) {
            const data = await res.json();
            if (data?.cells) tileCache.set(key, data.cells);
          }
        } catch {
          // Handled per-city below via unavailable / noindex state
        }
      })
    );
  }
  return tileCache;
}

// Hybrid Single-Shell architecture: per-city pages (/weather/{city}/) are served from the single
// edge-cached SPA shell with unique HTMLRewriter metadata in functions/_middleware.js.
// Legacy /radar/{city}/ and /aqi/{city}/ 301-redirect to /weather/{city}/?tab=radar|aqi.
console.log(`✅ Pre-rendered ${priorityHubs.length} core static hub routes in ${PUBLIC_DIR} (single-shell mode for ${allCities.length} cities)`);
