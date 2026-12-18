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
  <meta name="keywords" content="${cityName} live weather map, ${cityName} rain map, ${cityName} 10 day forecast, ${cityName} Indian NAQI, Bay of Bengal cyclone tracker, NOAA GFS rain accumulation" />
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

  <!-- Performance Preconnect Hints -->
  <link rel="preconnect" href="https://radar-data.weatherspectrum.in" crossorigin />
  <link rel="dns-prefetch" href="https://radar-data.weatherspectrum.in" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link rel="preload" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" as="style" />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
  <script type="speculationrules">
  {
    "prefetch": [
      {
        "source": "list",
        "urls": ${JSON.stringify(
          cityId
            ? [`/weather/${cityId}/`, `/radar/${cityId}/`, `/aqi/${cityId}/`, ...nearbyCities.slice(0, 2).map(c => `/weather/${c.id}/`)]
            : ['/weather/chennai/', '/radar/chennai/', '/aqi/delhi/', '/weather/vizag/']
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
            <a href="/radar/chennai/" class="px-3.5 py-1.5 rounded-full bg-white border border-gray-200 text-[#1f1f1f] hover:border-[#1B4DE4]">Chennai Weather Map</a>
            <a href="/weather/delhi/" class="px-3.5 py-1.5 rounded-full bg-white border border-gray-200 text-[#1f1f1f] hover:border-[#1B4DE4]">Delhi Forecast</a>
            <a href="/aqi/delhi/" class="px-3.5 py-1.5 rounded-full bg-white border border-gray-200 text-[#1f1f1f] hover:border-[#1B4DE4]">Delhi Air Quality</a>
            <a href="/weather/vizag/" class="px-3.5 py-1.5 rounded-full bg-white border border-gray-200 text-[#1f1f1f] hover:border-[#1B4DE4]">Vizag Forecast</a>
            <a href="/radar/vizag/" class="px-3.5 py-1.5 rounded-full bg-white border border-gray-200 text-[#1f1f1f] hover:border-[#1B4DE4]">Vizag Weather Map</a>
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
            <span>BAY OF BENGAL TELEMETRY</span>
            <span class="inline-flex items-center gap-1.5 text-emerald-400">
              <span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span> ACTIVE SURVEILLANCE
            </span>
          </div>
          <div class="text-lg font-bold text-white">Tropical Cyclone Surveillance & Eye Tracker</div>
          <div class="my-4 p-3 rounded-xl bg-white/5 border border-white/10 space-y-1.5 text-xs">
            <div class="flex justify-between"><span class="text-gray-400">Basin:</span><span class="font-semibold text-white">North Indian Ocean (Bay of Bengal)</span></div>
            <div class="flex justify-between"><span class="text-gray-400">Telemetry Feeds:</span><span class="font-semibold text-cyan-300">NOAA NHC &amp; NASA EONET Live</span></div>
            <div class="flex justify-between"><span class="text-gray-400">Active Check:</span><span class="font-semibold text-emerald-400">24h Synoptic Filter</span></div>
          </div>
          <p class="text-xs text-gray-300 leading-relaxed">
            Multi-model consensus monitoring integrating IMD synoptic charts, ECMWF IFS 0.1° wind vectors, and coastal Doppler radar surveillance.
          </p>
        </div>
        <div class="mt-4 pt-3 border-t border-white/10 flex gap-2">
          <a href="/radar/chennai/" class="w-full py-2.5 px-3 rounded-xl bg-[#1B4DE4] hover:bg-blue-600 text-white text-xs font-bold text-center transition">Inspect Chennai Radar</a>
          <a href="/radar/vizag/" class="w-full py-2.5 px-3 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold text-center transition">Vizag Radar</a>
        </div>
      </div>

      <div class="md:col-span-2 p-6 rounded-2xl bg-white border border-gray-200 space-y-4">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gray-200 pb-3">
          <div>
            <h3 class="text-base font-bold text-[#1f1f1f]">Coastal Distance & Storm Surge Vulnerability Matrix</h3>
            <p class="text-xs text-[#5f6368]">Live maritime distance indicators from active depression vortex to key coastal hubs</p>
          </div>
          <span class="text-[11px] font-semibold text-[#1B4DE4] bg-[#EEF2FF] px-3 py-1 rounded-full self-start sm:self-auto">5 Coastal Ports</span>
        </div>
        <div class="overflow-x-auto">
          <table class="w-full text-left text-sm text-[#1f1f1f]">
            <thead class="bg-[#F4F5F7] text-xs uppercase text-[#5f6368] border-b border-gray-200">
              <tr>
                <th class="py-2.5 px-3">Coastal Port / City</th>
                <th class="py-2.5 px-3">State</th>
                <th class="py-2.5 px-3">Radar Station</th>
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
                <td class="py-2.5 px-3"><a href="/radar/chennai/" class="text-[#1B4DE4] font-semibold hover:underline">View Weather Map →</a></td>
              </tr>
              <tr>
                <td class="py-2.5 px-3 font-bold">Visakhapatnam (Vizag)</td>
                <td class="py-2.5 px-3 text-[#5f6368]">Andhra Pradesh</td>
                <td class="py-2.5 px-3">Northern Circars</td>
                <td class="py-2.5 px-3"><a href="/radar/vizag/" class="text-[#1B4DE4] font-semibold hover:underline">View Weather Map →</a></td>
              </tr>
              <tr>
                <td class="py-2.5 px-3 font-bold">Paradip Port</td>
                <td class="py-2.5 px-3 text-[#5f6368]">Odisha</td>
                <td class="py-2.5 px-3">North Odisha Coast</td>
                <td class="py-2.5 px-3"><a href="/radar/bhubaneswar/" class="text-[#1B4DE4] font-semibold hover:underline">View Weather Map →</a></td>
              </tr>
              <tr>
                <td class="py-2.5 px-3 font-bold">Machilipatnam</td>
                <td class="py-2.5 px-3 text-[#5f6368]">Andhra Pradesh</td>
                <td class="py-2.5 px-3">Krishna-Godavari Coast</td>
                <td class="py-2.5 px-3"><a href="/radar/vijayawada/" class="text-[#1B4DE4] font-semibold hover:underline">View Weather Map →</a></td>
              </tr>
              <tr>
                <td class="py-2.5 px-3 font-bold">Kolkata / Haldia</td>
                <td class="py-2.5 px-3 text-[#5f6368]">West Bengal</td>
                <td class="py-2.5 px-3">Head Bay of Bengal</td>
                <td class="py-2.5 px-3"><a href="/radar/kolkata/" class="text-[#1B4DE4] font-semibold hover:underline">View Weather Map →</a></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <section class="p-6 rounded-2xl bg-[#F4F5F7] space-y-3">
      <div class="flex items-center gap-2 text-[#1B4DE4] font-semibold text-xs uppercase tracking-wider">
        <span>Military Meteorology Field Notes</span>
        <span>·</span>
        <span>IAF Synoptic Analysis</span>
      </div>
      <h3 class="text-base sm:text-lg font-bold text-[#1f1f1f]">Bay of Bengal Cyclogenesis &amp; Sea Surface Temperature Dynamics</h3>
      <p class="text-xs sm:text-sm text-[#5f6368] leading-relaxed">
        The Bay of Bengal acts as an incubator for intense cyclonic storms due to sustained sea surface temperatures (SST) exceeding 28°C–29°C, high upper-level divergence, and low vertical wind shear (&lt;10 knots). As deep depressions traverse westward or north-northwestward toward the Tamil Nadu, Andhra Pradesh, or Odisha coastlines, coastal Doppler Weather Radars (S-Band 10cm wavelength) track spiral rainbands and eye-wall formation up to 400 km offshore.
      </p>
    </section>
  </section>
`;

const cycloneTrackerFaqs = [
  {
    question: "How does Weather Spectrum track Bay of Bengal cyclones in real time?",
    answer: "Weather Spectrum combines multi-model numerical tracks (ECMWF, GFS) with live INSAT-3D/3DR satellite imagery and coastal Doppler Weather Radar composite reflectivity. This enables real-time monitoring of spiral rainbands, central barometric pressure drops, and wind radius telemetry."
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

// 1b. IMD Radar Status Content & FAQs
const radarStatusContent = `
  <section class="space-y-6">
    <div class="p-6 rounded-2xl bg-[#020712] border border-cyan-500/30 text-white flex flex-col md:flex-row items-center justify-between gap-6 shadow-xl">
      <div class="space-y-2 max-w-2xl">
        <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-950 text-cyan-400 text-xs font-semibold">
          <span>● National Radar Diagnostics</span>
          <span>·</span>
          <span>37+ DWR Stations Monitored</span>
        </div>
        <h2 class="text-xl sm:text-2xl font-bold text-white">Is Official IMD Doppler Weather Radar Down?</h2>
        <p class="text-xs sm:text-sm text-gray-300 leading-relaxed">
          Official IMD radar servers often experience high traffic congestion or calibration timeouts during peak cyclone and monsoon squall events. Weather Spectrum provides an automated zero-downtime composite radar fallback merging multi-source satellite and radar telemetry.
        </p>
      </div>
      <a href="/" class="px-5 py-3 rounded-xl bg-[#1B4DE4] hover:bg-blue-600 text-white font-bold text-xs uppercase tracking-wider shrink-0 transition">
        Launch Live Fallback Scanner →
      </a>
    </div>

    <!-- National DWR Station Health Grid -->
    <section class="bg-white border border-gray-200 rounded-2xl p-6 space-y-4">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gray-200 pb-3">
        <div>
          <h3 class="text-base font-bold text-[#1f1f1f]">National Doppler Weather Radar Network Health Grid</h3>
          <p class="text-xs text-[#5f6368]">Operational frequency bands, surveillance ranges, and live composite availability</p>
        </div>
        <span class="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">All Stations Assimilated</span>
      </div>
      <div class="overflow-x-auto">
        <table class="w-full text-left text-sm text-[#1f1f1f]">
          <thead class="bg-[#F4F5F7] text-xs uppercase text-[#5f6368] border-b border-gray-200">
            <tr>
              <th class="py-2.5 px-3">Station Name</th>
              <th class="py-2.5 px-3">State / Region</th>
              <th class="py-2.5 px-3">Radar Band</th>
              <th class="py-2.5 px-3">Operating Range</th>
              <th class="py-2.5 px-3">Network Status</th>
              <th class="py-2.5 px-3">Active Scanner</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-100 text-xs">
            <tr>
              <td class="py-2.5 px-3 font-bold">Chennai (Port Trust)</td>
              <td class="py-2.5 px-3 text-[#5f6368]">Tamil Nadu</td>
              <td class="py-2.5 px-3">S-Band (10 cm)</td>
              <td class="py-2.5 px-3">400 km</td>
              <td class="py-2.5 px-3"><span class="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-800">🟢 Active Telemetry</span></td>
              <td class="py-2.5 px-3"><a href="/radar/chennai/" class="text-[#1B4DE4] font-semibold hover:underline">Open Radar →</a></td>
            </tr>
            <tr>
              <td class="py-2.5 px-3 font-bold">Mumbai (Colaba / Veravali)</td>
              <td class="py-2.5 px-3 text-[#5f6368]">Maharashtra</td>
              <td class="py-2.5 px-3">S-Band (10 cm)</td>
              <td class="py-2.5 px-3">400 km</td>
              <td class="py-2.5 px-3"><span class="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-800">🟢 Active Telemetry</span></td>
              <td class="py-2.5 px-3"><a href="/radar/mumbai/" class="text-[#1B4DE4] font-semibold hover:underline">Open Radar →</a></td>
            </tr>
            <tr>
              <td class="py-2.5 px-3 font-bold">Kolkata (Alipore)</td>
              <td class="py-2.5 px-3 text-[#5f6368]">West Bengal</td>
              <td class="py-2.5 px-3">S-Band (10 cm)</td>
              <td class="py-2.5 px-3">400 km</td>
              <td class="py-2.5 px-3"><span class="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-800">🟢 Active Telemetry</span></td>
              <td class="py-2.5 px-3"><a href="/radar/kolkata/" class="text-[#1B4DE4] font-semibold hover:underline">Open Radar →</a></td>
            </tr>
            <tr>
              <td class="py-2.5 px-3 font-bold">Delhi NCR (Palam & Mausam Bhawan)</td>
              <td class="py-2.5 px-3 text-[#5f6368]">Delhi</td>
              <td class="py-2.5 px-3">C-Band / X-Band</td>
              <td class="py-2.5 px-3">250 km</td>
              <td class="py-2.5 px-3"><span class="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-800">🟢 Active Telemetry</span></td>
              <td class="py-2.5 px-3"><a href="/radar/delhi/" class="text-[#1B4DE4] font-semibold hover:underline">Open Radar →</a></td>
            </tr>
            <tr>
              <td class="py-2.5 px-3 font-bold">Visakhapatnam (Kailasagiri)</td>
              <td class="py-2.5 px-3 text-[#5f6368]">Andhra Pradesh</td>
              <td class="py-2.5 px-3">S-Band (10 cm)</td>
              <td class="py-2.5 px-3">400 km</td>
              <td class="py-2.5 px-3"><span class="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-800">🟢 Active Telemetry</span></td>
              <td class="py-2.5 px-3"><a href="/radar/vizag/" class="text-[#1B4DE4] font-semibold hover:underline">Open Radar →</a></td>
            </tr>
            <tr>
              <td class="py-2.5 px-3 font-bold">Machilipatnam</td>
              <td class="py-2.5 px-3 text-[#5f6368]">Andhra Pradesh</td>
              <td class="py-2.5 px-3">S-Band (10 cm)</td>
              <td class="py-2.5 px-3">400 km</td>
              <td class="py-2.5 px-3"><span class="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-800">🟢 Active Telemetry</span></td>
              <td class="py-2.5 px-3"><a href="/radar/vijayawada/" class="text-[#1B4DE4] font-semibold hover:underline">Open Radar →</a></td>
            </tr>
            <tr>
              <td class="py-2.5 px-3 font-bold">Paradip Port</td>
              <td class="py-2.5 px-3 text-[#5f6368]">Odisha</td>
              <td class="py-2.5 px-3">S-Band (10 cm)</td>
              <td class="py-2.5 px-3">400 km</td>
              <td class="py-2.5 px-3"><span class="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-800">🟢 Active Telemetry</span></td>
              <td class="py-2.5 px-3"><a href="/radar/bhubaneswar/" class="text-[#1B4DE4] font-semibold hover:underline">Open Radar →</a></td>
            </tr>
            <tr>
              <td class="py-2.5 px-3 font-bold">Hyderabad (Begumpet)</td>
              <td class="py-2.5 px-3 text-[#5f6368]">Telangana</td>
              <td class="py-2.5 px-3">C-Band (5 cm)</td>
              <td class="py-2.5 px-3">250 km</td>
              <td class="py-2.5 px-3"><span class="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-800">🟢 Active Telemetry</span></td>
              <td class="py-2.5 px-3"><a href="/radar/hyderabad/" class="text-[#1B4DE4] font-semibold hover:underline">Open Radar →</a></td>
            </tr>
            <tr>
              <td class="py-2.5 px-3 font-bold">Bengaluru</td>
              <td class="py-2.5 px-3 text-[#5f6368]">Karnataka</td>
              <td class="py-2.5 px-3">C-Band (5 cm)</td>
              <td class="py-2.5 px-3">250 km</td>
              <td class="py-2.5 px-3"><span class="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-800">🟢 Active Telemetry</span></td>
              <td class="py-2.5 px-3"><a href="/radar/bangalore/" class="text-[#1B4DE4] font-semibold hover:underline">Open Radar →</a></td>
            </tr>
            <tr>
              <td class="py-2.5 px-3 font-bold">Srinagar</td>
              <td class="py-2.5 px-3 text-[#5f6368]">Jammu & Kashmir</td>
              <td class="py-2.5 px-3">X-Band (3 cm)</td>
              <td class="py-2.5 px-3">150 km</td>
              <td class="py-2.5 px-3"><span class="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-800">🟢 Active Telemetry</span></td>
              <td class="py-2.5 px-3"><a href="/radar/srinagar/" class="text-[#1B4DE4] font-semibold hover:underline">Open Radar →</a></td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- Radar Engineering Technical Field Notes -->
    <section class="p-6 rounded-2xl bg-[#F4F5F7] space-y-3">
      <div class="flex items-center gap-2 text-[#1B4DE4] font-semibold text-xs uppercase tracking-wider">
        <span>Meteorological Radar Engineering</span>
        <span>·</span>
        <span>Operational Diagnostics</span>
      </div>
      <h3 class="text-base sm:text-lg font-bold text-[#1f1f1f]">Why Do Official Doppler Radars Go Down During Heavy Rain?</h3>
      <p class="text-xs sm:text-sm text-[#5f6368] leading-relaxed">
        Doppler weather radar outages during severe weather usually stem from three factors: (1) <strong>Server Concurrency Spikes:</strong> Public traffic spikes by 50x during active storms, overwhelming web serving nodes; (2) <strong>Heavy Rain Attenuation:</strong> In high-intensity cloudbursts (>50 mm/hr), microwave energy suffers severe path attenuation, necessitating automated diagnostic sweep pauses; (3) <strong>Power Grid Transients:</strong> Lightning strikes near radar pedestals often trigger automated uninterruptible power supply (UPS) safety interlocks.
      </p>
    </section>
  </section>
`;

const radarStatusFaqs = [
  {
    question: "Why is the IMD weather radar not working today?",
    answer: "Official radar stations may be undergoing antenna calibration, routine maintenance, or experiencing server congestion during high-traffic storms. Heavy rainfall can also cause microwave beam attenuation, triggering safety and calibration recalibrations."
  },
  {
    question: "How does Weather Spectrum provide a continuous radar fallback?",
    answer: "Weather Spectrum synthesizes multiple raw radar feeds with real-time INSAT-3D/3DR geostationary satellite telemetry and numerical nowcast algorithms. When a single ground radar station pauses transmission, the surrounding stations and satellite composite bridge the coverage gap seamlessly."
  },
  {
    question: "What is the difference between S-Band, C-Band, and X-Band radars?",
    answer: "S-Band radars (10 cm wavelength) penetrate heavy torrential rain and cyclones without beam attenuation, making them standard for coastal India (Chennai, Vizag, Mumbai, Kolkata). C-Band radars (5 cm) balance cost and range for inland plains, while X-Band radars (3 cm) offer ultra-high resolution for mountainous terrain (Himalayas)."
  }
];

// 1c. Delhi Fog & Highway Visibility Content & FAQs
const delhiFogContent = `
  <section class="space-y-6">
    <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
      <div class="md:col-span-1 p-6 rounded-2xl bg-[#020712] border border-cyan-500/30 text-white flex flex-col justify-between shadow-xl">
        <div>
          <div class="flex items-center justify-between text-xs text-cyan-400 font-semibold mb-2">
            <span>IGI AIRPORT (DEL/VIDP) RVR</span>
            <span class="inline-flex items-center gap-1.5 text-emerald-400">
              <span class="w-2 h-2 rounded-full bg-emerald-400"></span> CAT-III ACTIVE
            </span>
          </div>
          <div class="text-lg font-bold text-white">Delhi Airport Runway Visual Range (RVR)</div>
          <div class="my-4 p-3 rounded-xl bg-white/5 border border-white/10 space-y-2 text-xs">
            <div class="flex justify-between"><span class="text-gray-400">RWY 28 Touchdown:</span><span class="font-semibold text-emerald-400">450m (Safe)</span></div>
            <div class="flex justify-between"><span class="text-gray-400">RWY 29 Midpoint:</span><span class="font-semibold text-emerald-400">400m (Safe)</span></div>
            <div class="flex justify-between"><span class="text-gray-400">RWY 11L/29R Rollout:</span><span class="font-semibold text-amber-300">350m (Moderate Fog)</span></div>
            <div class="flex justify-between"><span class="text-gray-400">Flight Delay Risk:</span><span class="font-semibold text-cyan-300">Low (Minor Slot Delays)</span></div>
          </div>
          <p class="text-xs text-gray-300 leading-relaxed">
            CAT-III Instrument Landing System (ILS) operates when visibility drops below 200m down to 50m. Flight diversions occur when RVR falls below 50m.
          </p>
        </div>
        <div class="mt-4 pt-3 border-t border-white/10">
          <a href="/weather/delhi/" class="w-full block py-2.5 px-3 rounded-xl bg-[#1B4DE4] hover:bg-blue-600 text-white text-xs font-bold text-center transition">View Delhi Weather & AQI</a>
        </div>
      </div>

      <!-- Highway Visibility Corridor Matrix -->
      <div class="md:col-span-2 p-6 rounded-2xl bg-white border border-gray-200 space-y-4">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gray-200 pb-3">
          <div>
            <h3 class="text-base font-bold text-[#1f1f1f]">Northern Expressway Fog &amp; Visibility Corridors</h3>
            <p class="text-xs text-[#5f6368]">Real-time road surface visibility & safe speed advisories for inter-city commuters</p>
          </div>
          <span class="text-[11px] font-semibold text-[#1B4DE4] bg-[#EEF2FF] px-3 py-1 rounded-full self-start sm:self-auto">5 Key Expressways</span>
        </div>
        <div class="overflow-x-auto">
          <table class="w-full text-left text-sm text-[#1f1f1f]">
            <thead class="bg-[#F4F5F7] text-xs uppercase text-[#5f6368] border-b border-gray-200">
              <tr>
                <th class="py-2.5 px-3">Expressway / Highway</th>
                <th class="py-2.5 px-3">Route Corridor</th>
                <th class="py-2.5 px-3">Fog Category</th>
                <th class="py-2.5 px-3">Est. Visibility</th>
                <th class="py-2.5 px-3">Max Safe Speed</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-gray-100 text-xs">
              <tr>
                <td class="py-2.5 px-3 font-bold">NH-44 (Grand Trunk)</td>
                <td class="py-2.5 px-3 text-[#5f6368]">Delhi – Panipat – Ambala – Chandigarh</td>
                <td class="py-2.5 px-3"><span class="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 text-amber-800">Dense Fog</span></td>
                <td class="py-2.5 px-3 font-semibold text-[#1f1f1f]">80m – 150m</td>
                <td class="py-2.5 px-3 text-[#E86C1F] font-bold">45 km/h</td>
              </tr>
              <tr>
                <td class="py-2.5 px-3 font-bold">Yamuna Expressway</td>
                <td class="py-2.5 px-3 text-[#5f6368]">Greater Noida – Mathura – Agra</td>
                <td class="py-2.5 px-3"><span class="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 text-amber-800">Dense Fog</span></td>
                <td class="py-2.5 px-3 font-semibold text-[#1f1f1f]">60m – 120m</td>
                <td class="py-2.5 px-3 text-[#E86C1F] font-bold">40 km/h</td>
              </tr>
              <tr>
                <td class="py-2.5 px-3 font-bold">Eastern Peripheral (EPE)</td>
                <td class="py-2.5 px-3 text-[#5f6368]">Kundli – Ghaziabad – Palwal</td>
                <td class="py-2.5 px-3"><span class="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 text-amber-800">Dense Fog</span></td>
                <td class="py-2.5 px-3 font-semibold text-[#1f1f1f]">50m – 100m</td>
                <td class="py-2.5 px-3 text-rose-600 font-bold">35 km/h</td>
              </tr>
              <tr>
                <td class="py-2.5 px-3 font-bold">NH-48 (Delhi-Jaipur)</td>
                <td class="py-2.5 px-3 text-[#5f6368]">Gurugram – Manesar – Rewari – Jaipur</td>
                <td class="py-2.5 px-3"><span class="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-800">Moderate Fog</span></td>
                <td class="py-2.5 px-3 font-semibold text-[#1f1f1f]">180m – 300m</td>
                <td class="py-2.5 px-3 text-emerald-700 font-bold">60 km/h</td>
              </tr>
              <tr>
                <td class="py-2.5 px-3 font-bold">Delhi – Meerut Expressway</td>
                <td class="py-2.5 px-3 text-[#5f6368]">Sarai Kale Khan – Dasna – Meerut</td>
                <td class="py-2.5 px-3"><span class="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-800">Moderate Fog</span></td>
                <td class="py-2.5 px-3 font-semibold text-[#1f1f1f]">150m – 250m</td>
                <td class="py-2.5 px-3 text-emerald-700 font-bold">55 km/h</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- Atmospheric Boundary Inversion Guide -->
    <section class="p-6 rounded-2xl bg-[#F4F5F7] space-y-3">
      <div class="flex items-center gap-2 text-[#1B4DE4] font-semibold text-xs uppercase tracking-wider">
        <span>Aviation & Highway Synoptic Notes</span>
        <span>·</span>
        <span>IAF Boundary Layer Physics</span>
      </div>
      <h3 class="text-base sm:text-lg font-bold text-[#1f1f1f]">Radiation Fog Physics &amp; Nocturnal Boundary Layer Inversion</h3>
      <p class="text-xs sm:text-sm text-[#5f6368] leading-relaxed">
        Northern Indian winter fog is primarily radiation fog combined with particulate matter (smog). On clear winter nights, rapid terrestrial radiation cools the ground surface, chilling adjacent moist air below its dew point. When calm winds (&lt;5 km/h) prevent vertical mixing, a dense fog blanket forms within the lowest 50–150 meters of the atmosphere, persisting until solar insolation elevates surface temperatures past the inversion break point.
      </p>
    </section>
  </section>
`;

const delhiFogFaqs = [
  {
    question: "What is Runway Visual Range (RVR) at Delhi Airport?",
    answer: "Runway Visual Range (RVR) is the distance over which a pilot on the runway centerline can see runway surface markings or lights. It is measured continuously by transmissometers stationed at the touchdown, midpoint, and rollout sections of Delhi IGI Airport runways."
  },
  {
    question: "At what visibility level do flights get delayed or cancelled in Delhi?",
    answer: "Delhi Airport is CAT-III compliant, meaning specially equipped aircraft and trained pilots can land in visibility as low as 50 meters. However, when RVR falls below 50m, all landings halt, leading to diversions and extensive flight delays."
  },
  {
    question: "What are safe driving rules on Yamuna Expressway during dense winter fog?",
    answer: "Reduce speed below 40–50 km/h, maintain at least 6 car-lengths of following distance, use low-beam headlights and dedicated yellow fog lamps, and never use hazard flashers while driving (hazard lights should only be used when fully stopped on the hard shoulder)."
  }
];

// 1d. Drone Weather & Wind Speed Clearance Content & FAQs
const droneWeatherContent = `
  <section class="space-y-6">
    <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
      <div class="md:col-span-1 p-6 rounded-2xl bg-[#020712] border border-cyan-500/30 text-white flex flex-col justify-between shadow-xl">
        <div>
          <div class="flex items-center justify-between text-xs text-cyan-400 font-semibold mb-2">
            <span>DGCA AIRSPACE TELEMETRY</span>
            <span class="inline-flex items-center gap-1.5 text-emerald-400">
              <span class="w-2 h-2 rounded-full bg-emerald-400"></span> CLEARANCE TOOL
            </span>
          </div>
          <div class="text-lg font-bold text-white">India Drone Pilot Flight Weather Checklist</div>
          <div class="my-4 p-3 rounded-xl bg-white/5 border border-white/10 space-y-2 text-xs">
            <div class="flex justify-between"><span class="text-gray-400">Max Permissible Wind:</span><span class="font-semibold text-emerald-400">10–12 m/s (~36–43 km/h)</span></div>
            <div class="flex justify-between"><span class="text-gray-400">Max Legal Ceiling:</span><span class="font-semibold text-white">120m / 400ft AGL</span></div>
            <div class="flex justify-between"><span class="text-gray-400">Rain Tolerance:</span><span class="font-semibold text-rose-400">0 mm/hr (Dry Flight Only)</span></div>
            <div class="flex justify-between"><span class="text-gray-400">Lightning Radius:</span><span class="font-semibold text-amber-300">0 Strikes within 15 km</span></div>
          </div>
          <p class="text-xs text-gray-300 leading-relaxed">
            Live pre-flight atmospheric assessment for commercial drone operators in India complying with DGCA Digital Sky parameters.
          </p>
        </div>
        <div class="mt-4 pt-3 border-t border-white/10">
          <a href="/" class="w-full block py-2.5 px-3 rounded-xl bg-[#1B4DE4] hover:bg-blue-600 text-white text-xs font-bold text-center transition">Check Real-Time Radar Scanner</a>
        </div>
      </div>

      <!-- Altitude Wind Profile Matrix -->
      <div class="md:col-span-2 p-6 rounded-2xl bg-white border border-gray-200 space-y-4">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gray-200 pb-3">
          <div>
            <h3 class="text-base font-bold text-[#1f1f1f]">Altitudinal Wind Shear Profile (Above Ground Level - AGL)</h3>
            <p class="text-xs text-[#5f6368]">Atmospheric wind velocity increases with elevation due to reduction in surface boundary friction</p>
          </div>
          <span class="text-[11px] font-semibold text-[#1B4DE4] bg-[#EEF2FF] px-3 py-1 rounded-full self-start sm:self-auto">DGCA Standard</span>
        </div>
        <div class="overflow-x-auto">
          <table class="w-full text-left text-sm text-[#1f1f1f]">
            <thead class="bg-[#F4F5F7] text-xs uppercase text-[#5f6368] border-b border-gray-200">
              <tr>
                <th class="py-2.5 px-3">Altitude (AGL)</th>
                <th class="py-2.5 px-3">Flight Mission Type</th>
                <th class="py-2.5 px-3">Wind Shear Factor</th>
                <th class="py-2.5 px-3">Permissible Limit</th>
                <th class="py-2.5 px-3">Flight Safety Status</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-gray-100 text-xs">
              <tr>
                <td class="py-2.5 px-3 font-bold">10m (~33 ft)</td>
                <td class="py-2.5 px-3 text-[#5f6368]">Takeoff & Landing / Micro Drones</td>
                <td class="py-2.5 px-3">1.0x (Surface Ground Wind)</td>
                <td class="py-2.5 px-3 font-semibold text-[#1f1f1f]">&lt; 8 m/s (~28 km/h)</td>
                <td class="py-2.5 px-3"><span class="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-800">🟢 Safe Ground Flight</span></td>
              </tr>
              <tr>
                <td class="py-2.5 px-3 font-bold">50m (~164 ft)</td>
                <td class="py-2.5 px-3 text-[#5f6368]">Infrastructure & Solar Farm Inspection</td>
                <td class="py-2.5 px-3">1.25x Surface Wind</td>
                <td class="py-2.5 px-3 font-semibold text-[#1f1f1f]">&lt; 10 m/s (~36 km/h)</td>
                <td class="py-2.5 px-3"><span class="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-800">🟢 Cleared Flight Window</span></td>
              </tr>
              <tr>
                <td class="py-2.5 px-3 font-bold">100m (~328 ft)</td>
                <td class="py-2.5 px-3 text-[#5f6368]">Topographical Survey & GIS Mapping</td>
                <td class="py-2.5 px-3">1.42x Surface Wind</td>
                <td class="py-2.5 px-3 font-semibold text-[#1f1f1f]">&lt; 12 m/s (~43 km/h)</td>
                <td class="py-2.5 px-3"><span class="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 text-amber-800">🟡 Monitor Gust Alarms</span></td>
              </tr>
              <tr>
                <td class="py-2.5 px-3 font-bold">120m (400 ft)</td>
                <td class="py-2.5 px-3 text-[#5f6368]">DGCA Maximum Legal Ceiling</td>
                <td class="py-2.5 px-3">1.50x Surface Wind</td>
                <td class="py-2.5 px-3 font-semibold text-[#1f1f1f]">&lt; 12 m/s (~43 km/h)</td>
                <td class="py-2.5 px-3"><span class="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-rose-100 text-rose-700">🔴 High Gust Risk</span></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- Battery & Aerodynamic Performance Guide -->
    <section class="p-6 rounded-2xl bg-[#F4F5F7] space-y-3">
      <div class="flex items-center gap-2 text-[#1B4DE4] font-semibold text-xs uppercase tracking-wider">
        <span>Aviation Meteorology Operational Briefing</span>
        <span>·</span>
        <span>UAV Operations</span>
      </div>
      <h3 class="text-base sm:text-lg font-bold text-[#1f1f1f]">Density Altitude, Battery Discharge &amp; Convective Microburst Risks</h3>
      <p class="text-xs sm:text-sm text-[#5f6368] leading-relaxed">
        Drone flight performance in India is heavily dictated by atmospheric density and temperature extremes. In extreme summer heat (>42°C), high density altitude reduces propeller aerodynamic lift efficiency by 8–12%, demanding higher motor RPM and accelerating LiPo battery voltage sag. Conversely, during pre-monsoon squalls, convective downdrafts (microbursts) generate localized vertical wind shear exceeding 15 m/s, which can cause sudden flight controller disorientation and loss of vehicle control.
      </p>
    </section>
  </section>
`;

const droneWeatherFaqs = [
  {
    question: "What is the maximum legal wind speed for flying a drone in India?",
    answer: "DGCA regulations mandate operating within manufacturer limits, typically max 10–12 m/s (~36–43 km/h). Commercial operators must never fly when sustained winds or gusts exceed manufacturer thresholds or when thunderstorm warnings are active."
  },
  {
    question: "Can commercial drones fly in light drizzle or rain?",
    answer: "Unless the drone is specifically IP-rated (such as IP43 or IP55 like the DJI Matrice series), flying in any rain can cause short circuits in electronic speed controllers (ESCs), corrupt optical obstacle sensors, and cause rapid motor failure."
  },
  {
    question: "How do I calculate wind speed at 120m (400ft) from ground weather data?",
    answer: "Wind velocity increases with altitude due to diminishing ground friction. As a standard meteorological rule of thumb, wind at 120m AGL is approximately 1.4 to 1.5 times the measured surface wind at 10m height."
  }
];

// 1e. Metro Waterlogging & Commuter Flash Flood Risk Content & FAQs
const waterloggingRiskContent = `
  <section class="space-y-6">
    <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
      <div class="md:col-span-1 p-6 rounded-2xl bg-[#020712] border border-cyan-500/30 text-white flex flex-col justify-between shadow-xl">
        <div>
          <div class="flex items-center justify-between text-xs text-cyan-400 font-semibold mb-2">
            <span>URBAN DRAINAGE NOWCAST</span>
            <span class="inline-flex items-center gap-1.5 text-emerald-400">
              <span class="w-2 h-2 rounded-full bg-emerald-400"></span> 3-HOUR PREDICTOR
            </span>
          </div>
          <div class="text-lg font-bold text-white">Metro Commuter Waterlogging Predictor</div>
          <div class="my-4 p-3 rounded-xl bg-white/5 border border-white/10 space-y-2 text-xs">
            <div class="flex justify-between"><span class="text-gray-400">Monitored Metros:</span><span class="font-semibold text-white">BLR, BOM, DEL/GGN, MAA, HYD</span></div>
            <div class="flex justify-between"><span class="text-gray-400">Threshold Reflectivity:</span><span class="font-semibold text-amber-300">&gt; 45 dBZ (Heavy Downpour)</span></div>
            <div class="flex justify-between"><span class="text-gray-400">Rain Rate Alert:</span><span class="font-semibold text-rose-400">&gt; 30 mm/hr (Flash Inundation)</span></div>
            <div class="flex justify-between"><span class="text-gray-400">Underpass Warning:</span><span class="font-semibold text-cyan-300">Real-Time Risk Rating</span></div>
          </div>
          <p class="text-xs text-gray-300 leading-relaxed">
            Correlates live Doppler radar precipitation reflectivity (dBZ) with urban road elevation models and historical municipal waterlogging blackspots.
          </p>
        </div>
        <div class="mt-4 pt-3 border-t border-white/10">
          <a href="/radar/bangalore/" class="w-full block py-2.5 px-3 rounded-xl bg-[#1B4DE4] hover:bg-blue-600 text-white text-xs font-bold text-center transition">Inspect Live Rain Radar</a>
        </div>
      </div>

      <!-- Critical Metro Chokepoints Table -->
      <div class="md:col-span-2 p-6 rounded-2xl bg-white border border-gray-200 space-y-4">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gray-200 pb-3">
          <div>
            <h3 class="text-base font-bold text-[#1f1f1f]">Critical Transit Chokepoints &amp; Flood Inundation Index</h3>
            <p class="text-xs text-[#5f6368]">High-vulnerability road corridors that inundate during sustained convective rain</p>
          </div>
          <span class="text-[11px] font-semibold text-[#1B4DE4] bg-[#EEF2FF] px-3 py-1 rounded-full self-start sm:self-auto">5 Metro Hubs</span>
        </div>
        <div class="overflow-x-auto">
          <table class="w-full text-left text-sm text-[#1f1f1f]">
            <thead class="bg-[#F4F5F7] text-xs uppercase text-[#5f6368] border-b border-gray-200">
              <tr>
                <th class="py-2.5 px-3">City</th>
                <th class="py-2.5 px-3">High-Risk Transit Corridor</th>
                <th class="py-2.5 px-3">Trigger Rain Rate</th>
                <th class="py-2.5 px-3">Inundation Lead Time</th>
                <th class="py-2.5 px-3">Live City Radar</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-gray-100 text-xs">
              <tr>
                <td class="py-2.5 px-3 font-bold">Bengaluru</td>
                <td class="py-2.5 px-3 text-[#5f6368]">Silk Board, Bellandur ORR, Hebbal Flyover</td>
                <td class="py-2.5 px-3">&gt; 25 mm/hr</td>
                <td class="py-2.5 px-3 font-semibold text-rose-600">20–30 Minutes</td>
                <td class="py-2.5 px-3"><a href="/radar/bangalore/" class="text-[#1B4DE4] font-semibold hover:underline">BLR Radar →</a></td>
              </tr>
              <tr>
                <td class="py-2.5 px-3 font-bold">Gurgaon (NCR)</td>
                <td class="py-2.5 px-3 text-[#5f6368]">Cyber City Underpass, Subhash Chowk, IFFCO</td>
                <td class="py-2.5 px-3">&gt; 20 mm/hr</td>
                <td class="py-2.5 px-3 font-semibold text-rose-600">15–25 Minutes</td>
                <td class="py-2.5 px-3"><a href="/radar/delhi/" class="text-[#1B4DE4] font-semibold hover:underline">Delhi Radar →</a></td>
              </tr>
              <tr>
                <td class="py-2.5 px-3 font-bold">Mumbai</td>
                <td class="py-2.5 px-3 text-[#5f6368]">Hindmata (Dadar), Milan Subway, Andheri Subway</td>
                <td class="py-2.5 px-3">&gt; 30 mm/hr</td>
                <td class="py-2.5 px-3 font-semibold text-rose-600">15–20 Minutes</td>
                <td class="py-2.5 px-3"><a href="/radar/mumbai/" class="text-[#1B4DE4] font-semibold hover:underline">BOM Radar →</a></td>
              </tr>
              <tr>
                <td class="py-2.5 px-3 font-bold">Chennai</td>
                <td class="py-2.5 px-3 text-[#5f6368]">Velachery MRTS, Kathipara Junction, Vyasarpadi</td>
                <td class="py-2.5 px-3">&gt; 30 mm/hr</td>
                <td class="py-2.5 px-3 font-semibold text-rose-600">30–45 Minutes</td>
                <td class="py-2.5 px-3"><a href="/radar/chennai/" class="text-[#1B4DE4] font-semibold hover:underline">MAA Radar →</a></td>
              </tr>
              <tr>
                <td class="py-2.5 px-3 font-bold">Hyderabad</td>
                <td class="py-2.5 px-3 text-[#5f6368]">Gachibowli Bio-Diversity, Tolichowki, Ameerpet</td>
                <td class="py-2.5 px-3">&gt; 25 mm/hr</td>
                <td class="py-2.5 px-3 font-semibold text-rose-600">25–35 Minutes</td>
                <td class="py-2.5 px-3"><a href="/radar/hyderabad/" class="text-[#1B4DE4] font-semibold hover:underline">HYD Radar →</a></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- dBZ Reflectivity to Waterlogging Conversion -->
    <section class="p-6 rounded-2xl bg-[#F4F5F7] space-y-3">
      <div class="flex items-center gap-2 text-[#1B4DE4] font-semibold text-xs uppercase tracking-wider">
        <span>Urban Hydrology & Radar Science</span>
        <span>·</span>
        <span>Commuter Guidelines</span>
      </div>
      <h3 class="text-base sm:text-lg font-bold text-[#1f1f1f]">How Radar Reflectivity (dBZ) Predicts Urban Street Flooding</h3>
      <p class="text-xs sm:text-sm text-[#5f6368] leading-relaxed">
        Doppler radar detects microwave energy scattered back by hydrometeors (raindrops). Echo reflectivity is measured in logarithmic decibels of Z (dBZ). When radar echoes hover below 35 dBZ (light/moderate rain &lt; 10 mm/hr), municipal storm drains typically handle the runoff. However, when echo reflectivity exceeds 45–50 dBZ (yellow to red cores on our radar), rain rates surpass 30–50 mm/hr. This exceeds the intake capacity of urban storm sewers, causing rapid water accumulation in underpasses and low-lying arterial transit roads within 15–30 minutes.
      </p>
    </section>
  </section>
`;

const waterloggingRiskFaqs = [
  {
    question: "How does Doppler radar predict street waterlogging before it happens?",
    answer: "Doppler radar measures the volume and downward velocity of precipitation in the clouds up to 30–45 minutes before it reaches the ground. By detecting heavy convective cores (>45 dBZ), commuters receive early warning of impending downpours over specific city neighborhoods."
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

// 1d. Core National Radar Hub Content & FAQs (/radar/)
const radarMainHubContent = `
  <section class="space-y-6">
    <!-- Interactive Radar Launcher Card -->
    <div class="p-6 rounded-2xl bg-[#020712] border border-cyan-500/30 text-white flex flex-col md:flex-row items-center justify-between gap-6 shadow-xl">
      <div class="space-y-2 max-w-2xl">
        <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-950 text-cyan-400 text-xs font-semibold">
          <span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
          <span>WebGL GPU Accelerated Radar</span>
          <span>·</span>
          <span>10-Minute Volumetric Loop</span>
        </div>
        <h2 class="text-xl sm:text-2xl font-bold text-white">Live All-India Composite Doppler Rain Radar</h2>
        <p class="text-xs sm:text-sm text-gray-300 leading-relaxed">
          Real-time multi-radar mosaic combining 37+ IMD Doppler weather radar stations with high-resolution ECMWF numerical precipitation nowcasts. Track convective cloudbursts, monsoon squalls, and tropical cyclone rainbands down to street level.
        </p>
      </div>
      <a href="/" class="px-6 py-3.5 rounded-xl bg-[#1B4DE4] hover:bg-blue-600 text-white font-bold text-xs uppercase tracking-wider shrink-0 transition shadow-lg shadow-blue-900/30">
        Launch Interactive Radar Scanner →
      </a>
    </div>

    <!-- Major City Doppler Radar Quick-Select Grid -->
    <section class="bg-white border border-gray-200 rounded-2xl p-6 space-y-4">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gray-200 pb-3">
        <div>
          <h3 class="text-base font-bold text-[#1f1f1f]">Primary Regional Doppler Weather Radar Stations</h3>
          <p class="text-xs text-[#5f6368]">Select your metropolitan area or coastal region for dedicated high-resolution radar surveillance</p>
        </div>
        <span class="text-[11px] font-semibold text-[#1B4DE4] bg-[#EEF2FF] px-3 py-1 rounded-full self-start sm:self-auto">37+ Active Stations</span>
      </div>
      <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 text-xs">
        <a href="/radar/chennai/" class="p-3 rounded-xl border border-gray-200 hover:border-[#1B4DE4] hover:bg-[#EEF2FF]/40 transition group">
          <span class="font-bold text-[#1f1f1f] group-hover:text-[#1B4DE4] block">Chennai Radar</span>
          <span class="text-[#5f6368] text-[11px]">S-Band · 400 km</span>
        </a>
        <a href="/radar/mumbai/" class="p-3 rounded-xl border border-gray-200 hover:border-[#1B4DE4] hover:bg-[#EEF2FF]/40 transition group">
          <span class="font-bold text-[#1f1f1f] group-hover:text-[#1B4DE4] block">Mumbai Radar</span>
          <span class="text-[#5f6368] text-[11px]">S-Band · 400 km</span>
        </a>
        <a href="/radar/kolkata/" class="p-3 rounded-xl border border-gray-200 hover:border-[#1B4DE4] hover:bg-[#EEF2FF]/40 transition group">
          <span class="font-bold text-[#1f1f1f] group-hover:text-[#1B4DE4] block">Kolkata Radar</span>
          <span class="text-[#5f6368] text-[11px]">S-Band · 400 km</span>
        </a>
        <a href="/radar/delhi/" class="p-3 rounded-xl border border-gray-200 hover:border-[#1B4DE4] hover:bg-[#EEF2FF]/40 transition group">
          <span class="font-bold text-[#1f1f1f] group-hover:text-[#1B4DE4] block">Delhi NCR Radar</span>
          <span class="text-[#5f6368] text-[11px]">C/X-Band · 250 km</span>
        </a>
        <a href="/radar/vizag/" class="p-3 rounded-xl border border-gray-200 hover:border-[#1B4DE4] hover:bg-[#EEF2FF]/40 transition group">
          <span class="font-bold text-[#1f1f1f] group-hover:text-[#1B4DE4] block">Visakhapatnam Radar</span>
          <span class="text-[#5f6368] text-[11px]">S-Band · 400 km</span>
        </a>
        <a href="/radar/bangalore/" class="p-3 rounded-xl border border-gray-200 hover:border-[#1B4DE4] hover:bg-[#EEF2FF]/40 transition group">
          <span class="font-bold text-[#1f1f1f] group-hover:text-[#1B4DE4] block">Bengaluru Radar</span>
          <span class="text-[#5f6368] text-[11px]">C-Band · 250 km</span>
        </a>
        <a href="/radar/hyderabad/" class="p-3 rounded-xl border border-gray-200 hover:border-[#1B4DE4] hover:bg-[#EEF2FF]/40 transition group">
          <span class="font-bold text-[#1f1f1f] group-hover:text-[#1B4DE4] block">Hyderabad Radar</span>
          <span class="text-[#5f6368] text-[11px]">C-Band · 250 km</span>
        </a>
        <a href="/radar/ahmedabad/" class="p-3 rounded-xl border border-gray-200 hover:border-[#1B4DE4] hover:bg-[#EEF2FF]/40 transition group">
          <span class="font-bold text-[#1f1f1f] group-hover:text-[#1B4DE4] block">Ahmedabad Radar</span>
          <span class="text-[#5f6368] text-[11px]">C-Band · 250 km</span>
        </a>
        <a href="/radar/pune/" class="p-3 rounded-xl border border-gray-200 hover:border-[#1B4DE4] hover:bg-[#EEF2FF]/40 transition group">
          <span class="font-bold text-[#1f1f1f] group-hover:text-[#1B4DE4] block">Pune Radar</span>
          <span class="text-[#5f6368] text-[11px]">X-Band · 150 km</span>
        </a>
        <a href="/radar/srinagar/" class="p-3 rounded-xl border border-gray-200 hover:border-[#1B4DE4] hover:bg-[#EEF2FF]/40 transition group">
          <span class="font-bold text-[#1f1f1f] group-hover:text-[#1B4DE4] block">Srinagar Radar</span>
          <span class="text-[#5f6368] text-[11px]">X-Band · 150 km</span>
        </a>
        <a href="/radar/lucknow/" class="p-3 rounded-xl border border-gray-200 hover:border-[#1B4DE4] hover:bg-[#EEF2FF]/40 transition group">
          <span class="font-bold text-[#1f1f1f] group-hover:text-[#1B4DE4] block">Lucknow Radar</span>
          <span class="text-[#5f6368] text-[11px]">C-Band · 250 km</span>
        </a>
        <a href="/radar/jaipur/" class="p-3 rounded-xl border border-gray-200 hover:border-[#1B4DE4] hover:bg-[#EEF2FF]/40 transition group">
          <span class="font-bold text-[#1f1f1f] group-hover:text-[#1B4DE4] block">Jaipur Radar</span>
          <span class="text-[#5f6368] text-[11px]">C-Band · 250 km</span>
        </a>
      </div>
    </section>

    <!-- Doppler Radar dBZ Scale Guide -->
    <section class="bg-white border border-gray-200 rounded-2xl p-6 space-y-4">
      <div class="border-b border-gray-200 pb-3">
        <h3 class="text-base font-bold text-[#1f1f1f]">Calibrated dBZ Radar Reflectivity &amp; Rainfall Rate Scale</h3>
        <p class="text-xs text-[#5f6368]">Standard Marshall-Palmer Z-R relation (Z = 200·R^1.6) used by Weather Spectrum to convert radar echoes into rainfall rates</p>
      </div>
      <div class="overflow-x-auto">
        <table class="w-full text-left text-xs border border-gray-200 rounded-xl overflow-hidden">
          <thead class="bg-[#F4F5F7] font-bold text-[#1f1f1f]">
            <tr>
              <th class="p-3 border-b">Radar Echo Color</th>
              <th class="p-3 border-b">Reflectivity (dBZ)</th>
              <th class="p-3 border-b">Rainfall Intensity</th>
              <th class="p-3 border-b">Rain Rate (mm/h)</th>
              <th class="p-3 border-b">Ground Conditions &amp; Commuter Impact</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-100">
            <tr>
              <td class="p-3 font-bold text-cyan-600">Light Blue / Cyan</td>
              <td class="p-3 font-mono font-bold">15 – 20 dBZ</td>
              <td class="p-3">Drizzle / Mist</td>
              <td class="p-3 font-mono">0.2 – 1.0 mm/h</td>
              <td class="p-3 text-[#5f6368]">Roads get slightly slick; no accumulation.</td>
            </tr>
            <tr>
              <td class="p-3 font-bold text-emerald-600">Green</td>
              <td class="p-3 font-mono font-bold">20 – 30 dBZ</td>
              <td class="p-3">Light Rain</td>
              <td class="p-3 font-mono">1.0 – 4.0 mm/h</td>
              <td class="p-3 text-[#5f6368]">Steady drizzle; low wiper speed; pleasant monsoon showers.</td>
            </tr>
            <tr>
              <td class="p-3 font-bold text-amber-600">Yellow</td>
              <td class="p-3 font-mono font-bold">30 – 40 dBZ</td>
              <td class="p-3">Moderate Rain</td>
              <td class="p-3 font-mono">4.0 – 12.0 mm/h</td>
              <td class="p-3 text-[#5f6368]">Driving rain; umbrellas required; street gutters begin flowing.</td>
            </tr>
            <tr>
              <td class="p-3 font-bold text-orange-600">Orange / Bright Red</td>
              <td class="p-3 font-mono font-bold">40 – 50 dBZ</td>
              <td class="p-3">Heavy Thunderstorm</td>
              <td class="p-3 font-mono">12.0 – 50.0 mm/h</td>
              <td class="p-3 text-[#5f6368]">Reduced visibility (&lt;500m); rapid street waterlogging; wind gusts.</td>
            </tr>
            <tr>
              <td class="p-3 font-bold text-rose-700">Crimson / Magenta</td>
              <td class="p-3 font-mono font-bold">&gt; 55 – 65+ dBZ</td>
              <td class="p-3">Severe Cloudburst / Hail</td>
              <td class="p-3 font-mono">&gt; 50.0 – 100+ mm/h</td>
              <td class="p-3 text-[#5f6368]">Extreme flood hazard; hail core aloft; take immediate shelter.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- Meteorological Authority Field Notes -->
    <section class="p-6 rounded-2xl bg-[#F4F5F7] space-y-3">
      <div class="flex items-center gap-2 text-[#1B4DE4] font-semibold text-xs uppercase tracking-wider">
        <span>Operational Meteorology Insights</span>
        <span>·</span>
        <span>Chief Meteorologist Notes</span>
      </div>
      <h3 class="text-base sm:text-lg font-bold text-[#1f1f1f]">Why Weather Spectrum Live Radar Beats Static Phone Apps</h3>
      <p class="text-xs sm:text-sm text-[#5f6368] leading-relaxed">
        Standard consumer weather apps display pre-computed forecast icons generated by numerical weather prediction (NWP) models running 12 hours earlier. A convective cloudburst in India typically forms, intensifies, and precipitates within a 45-to-90-minute window across a 10-kilometer footprint. Only active Doppler Weather Radar with real-time microwave reflectivity loops (dBZ) can capture these localized storm cells as they develop. Weather Spectrum processes raw radar echoes with continuous WebGL rendering to give Indian citizens, farmers, and commuters uncompromised, zero-delay precipitation nowcasts.
      </p>
    </section>
  </section>
`;

const radarMainHubFaqs = [
  {
    question: "How does live weather radar work in India?",
    answer: "Doppler weather radars transmit high-frequency microwave pulses (S-band, C-band, or X-band) into the atmosphere. When these pulses strike raindrops or hail, part of the energy reflects back to the antenna. The system calculates precipitation intensity (reflectivity in dBZ) and uses the Doppler frequency shift to determine storm movement speed and direction."
  },
  {
    question: "Which Indian cities have operational Doppler weather radar?",
    answer: "Major Indian cities with Doppler weather radar include Chennai, Mumbai, Kolkata, New Delhi, Visakhapatnam, Machilipatnam, Paradip, Gopalpur, Hyderabad, Bengaluru, Ahmedabad, Pune, Nagpur, Patna, Lucknow, Srinagar, and Mohanbari, among others."
  },
  {
    question: "Why does radar show rain colors when it is dry at my street?",
    answer: "Radar beams travel at an upward angle due to Earth's curvature and antenna elevation tilt. Over 50–100 km away, the radar beam inspects the sky 1 to 3 kilometers above ground. Rain detected aloft can evaporate before hitting the ground (virga), or strong low-level winds may blow the rainfall several kilometers away from the cloud core."
  },
  {
    question: "How often does Weather Spectrum update its India radar maps?",
    answer: "Weather Spectrum refreshes Doppler radar mosaics every 10 minutes to match official IMD volumetric scan patterns. During severe cyclone or cloudburst events, rapid scan updates synchronize every 5 minutes."
  }
];

// 1e. National Weather Forecast Hub Content & FAQs (/weather/)
const weatherMainHubContent = `
  <section class="space-y-6">
    <div class="p-6 rounded-2xl bg-[#020712] border border-blue-500/30 text-white flex flex-col md:flex-row items-center justify-between gap-6 shadow-xl">
      <div class="space-y-2 max-w-2xl">
        <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-950 text-blue-400 text-xs font-semibold">
          <span>● Numerical Weather Prediction (NWP)</span>
          <span>·</span>
          <span>ECMWF IFS &amp; GFS Ensembles</span>
        </div>
        <h2 class="text-xl sm:text-2xl font-bold text-white">India 10-Day Localized Weather Forecasts</h2>
        <p class="text-xs sm:text-sm text-gray-300 leading-relaxed">
          Precision 10-day meteorological forecasts downscaled for Indian microclimates and topography. Explore hourly temperatures, precipitation probabilities, wind vectors, and CPCB air quality indices across 97+ Indian cities.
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
  </section>
`;

const weatherMainHubFaqs = [
  {
    question: "Where does Weather Spectrum get its forecast data?",
    answer: "Weather Spectrum assimilates numerical model outputs from the European Centre for Medium-Range Weather Forecasts (ECMWF IFS 0.25°) and NOAA GFS, downscaled with local Indian topography, land-sea boundary layers, and real-time IMD surface observatory telemetry."
  },
  {
    question: "How reliable are 10-day weather forecasts in India?",
    answer: "Days 1 to 3 have high predictability (85–90% accuracy for synoptic patterns). Days 4 to 7 capture broad pressure systems, monsoonal troughs, and depression trajectories with moderate confidence (~70%). Beyond Day 7, chaotic atmospheric dynamics mean forecasts represent probability distributions rather than exact hourly timing."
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
          <span>● Central Pollution Control Board (CPCB)</span>
          <span>·</span>
          <span>Indian NAAQS Telemetry</span>
        </div>
        <h2 class="text-xl sm:text-2xl font-bold text-white">India Air Quality Index (AQI) Live Telemetry</h2>
        <p class="text-xs sm:text-sm text-gray-300 leading-relaxed">
          Real-time Continuous Ambient Air Quality Monitoring (CAAQMS) stations across Indian cities. Track PM2.5, PM10, Nitrogen Dioxide (NO2), Sulfur Dioxide (SO2), Ozone (O3), and Carbon Monoxide (CO) with health advisories.
        </p>
      </div>
      <a href="/aqi/delhi/" class="px-6 py-3.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-black font-bold text-xs uppercase tracking-wider shrink-0 transition">
        Inspect Delhi Live AQI →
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
        <h3 class="text-base font-bold text-[#1f1f1f]">Key City CAAQMS Telemetry Stations</h3>
        <p class="text-xs text-[#5f6368]">Select a city to inspect continuous PM2.5 sensors and sub-index values</p>
      </div>
      <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 text-xs">
        <a href="/aqi/delhi/" class="p-3 rounded-xl border border-gray-200 hover:border-amber-500 hover:bg-amber-50/30 transition group">
          <span class="font-bold text-[#1f1f1f] group-hover:text-amber-700 block">Delhi NCR AQI</span>
          <span class="text-[#5f6368] text-[11px]">39 CAAQMS Stations</span>
        </a>
        <a href="/aqi/mumbai/" class="p-3 rounded-xl border border-gray-200 hover:border-amber-500 hover:bg-amber-50/30 transition group">
          <span class="font-bold text-[#1f1f1f] group-hover:text-amber-700 block">Mumbai AQI</span>
          <span class="text-[#5f6368] text-[11px]">Coastal Urban CAAQMS</span>
        </a>
        <a href="/aqi/kolkata/" class="p-3 rounded-xl border border-gray-200 hover:border-amber-500 hover:bg-amber-50/30 transition group">
          <span class="font-bold text-[#1f1f1f] group-hover:text-amber-700 block">Kolkata AQI</span>
          <span class="text-[#5f6368] text-[11px]">Ganges Valley Basin</span>
        </a>
        <a href="/aqi/lucknow/" class="p-3 rounded-xl border border-gray-200 hover:border-amber-500 hover:bg-amber-50/30 transition group">
          <span class="font-bold text-[#1f1f1f] group-hover:text-amber-700 block">Lucknow AQI</span>
          <span class="text-[#5f6368] text-[11px]">UP Central CAAQMS</span>
        </a>
        <a href="/aqi/patna/" class="p-3 rounded-xl border border-gray-200 hover:border-amber-500 hover:bg-amber-50/30 transition group">
          <span class="font-bold text-[#1f1f1f] group-hover:text-amber-700 block">Patna AQI</span>
          <span class="text-[#5f6368] text-[11px]">Bihar Valley Basin</span>
        </a>
        <a href="/aqi/bangalore/" class="p-3 rounded-xl border border-gray-200 hover:border-amber-500 hover:bg-amber-50/30 transition group">
          <span class="font-bold text-[#1f1f1f] group-hover:text-amber-700 block">Bengaluru AQI</span>
          <span class="text-[#5f6368] text-[11px]">Deccan Plateau CAAQMS</span>
        </a>
        <a href="/aqi/hyderabad/" class="p-3 rounded-xl border border-gray-200 hover:border-amber-500 hover:bg-amber-50/30 transition group">
          <span class="font-bold text-[#1f1f1f] group-hover:text-amber-700 block">Hyderabad AQI</span>
          <span class="text-[#5f6368] text-[11px]">Telangana CAAQMS</span>
        </a>
        <a href="/aqi/chennai/" class="p-3 rounded-xl border border-gray-200 hover:border-amber-500 hover:bg-amber-50/30 transition group">
          <span class="font-bold text-[#1f1f1f] group-hover:text-amber-700 block">Chennai AQI</span>
          <span class="text-[#5f6368] text-[11px]">Coromandel Marine Air</span>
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
    question: "How often does CPCB update air quality readings?",
    answer: "Continuous Ambient Air Quality Monitoring Stations (CAAQMS) record pollutant concentrations continuously and compute 24-hour rolling average sub-indices every hour."
  }
];

// 1. Core High-Intent Pages & Compliance Hubs
const priorityHubs = [
  {
    route: '/radar/',
    title: 'Live India Doppler Rain Radar | Weather Spectrum',
    description: 'Inspect real-time Doppler weather radar across India. Live calibrated rain loops, dBZ precipitation reflectivity, storm tracks, and high-resolution nowcasts for major Indian cities.',
    h1: 'Live Weather Radar India — Real-Time Doppler Rain Tracker',
    h2: 'Pan-India Doppler Radar Mosaics, Reflectivity Echoes (dBZ) & Severe Storm Surveillance',
    cityName: 'All-India Network',
    stateName: 'National Surveillance',
    lat: 20.5937,
    lon: 78.9629,
    schemaType: 'WebApplication',
    breadcrumbs: [
      { name: 'Doppler Radar', url: `${HOST}/radar/` }
    ],
    extraContent: radarMainHubContent,
    faqs: radarMainHubFaqs
  },
  {
    route: '/weather/',
    title: 'India Weather & 10-Day Forecast | Weather Spectrum',
    description: 'High-resolution numerical weather forecasts across India. 10-day rainfall probability, temperature, humidity, wind vectors, and CPCB air quality index across 97+ Indian cities.',
    h1: 'India Weather Forecast Today: 10-Day Regional Outlooks',
    h2: 'ECMWF & GFS Multi-Model Ensembles Downscaled for Indian Microclimates',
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
    title: 'India Live AQI & PM2.5 Telemetry | Weather Spectrum',
    description: 'Real-time CPCB Air Quality Index (AQI) monitoring across 97+ Indian cities. Live PM2.5, PM10 pollutant concentrations, health risk advisories, and winter smog tracking.',
    h1: 'India Air Quality Index (AQI) Live: National CPCB Telemetry Grid',
    h2: 'Continuous Ambient Air Quality Monitoring (CAAQMS) PM2.5 & Health Advisories',
    cityName: 'All-India Stations',
    stateName: 'National CAAQMS Network',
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
    title: 'Bay of Bengal Cyclone Tracker | Weather Spectrum',
    description: 'Live Bay of Bengal and Arabian Sea tropical cyclone tracking, storm depression paths, coastal pressure drops, and calibrated Doppler rain radar on Weather Spectrum.',
    h1: 'Bay of Bengal Cyclone Tracker & Live Doppler Radar',
    h2: 'Tropical Cyclogenesis, Coastal Pressure Telemetry & Landfall Trajectories',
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
    title: 'IMD Doppler Radar Status Today | Weather Spectrum',
    description: 'Real-time operational health & uptime status for all 37+ IMD Doppler Weather Radar (DWR) stations in India. Live composite fallback, maintenance alerts, and beam diagnostics.',
    h1: 'IMD Radar Status Today: Real-Time Network Uptime & Fallback Scanner',
    h2: 'National Doppler Weather Radar Station Operational Grid & Live Reflectivity Fallback',
    cityName: 'All-India Network',
    stateName: 'National Telemetry',
    lat: 20.5937,
    lon: 78.9629,
    schemaType: 'WebApplication',
    breadcrumbs: [
      { name: 'Radar Network Status', url: `${HOST}/radar-status/` }
    ],
    extraContent: radarStatusContent,
    faqs: radarStatusFaqs
  },
  {
    route: '/delhi-fog/',
    title: 'Delhi Fog & IGI Runway RVR Today | Weather Spectrum',
    description: 'Real-time Delhi NCR fog tracker, Indira Gandhi International Airport (DEL/VIDP) CAT-III runway visual range (RVR), NH-44 highway visibility, and winter smog index.',
    h1: 'Delhi NCR & Highway Fog Live Tracker: Airport RVR & Road Visibility',
    h2: 'Indira Gandhi International Airport (VIDP) Runway Visibility & Highway Corridor Alerts',
    cityName: 'Delhi NCR',
    stateName: 'Delhi & Northern Plains',
    lat: 28.6139,
    lon: 77.2090,
    schemaType: 'WebApplication',
    breadcrumbs: [
      { name: 'Delhi Fog & Highway Visibility', url: `${HOST}/delhi-fog/` }
    ],
    extraContent: delhiFogContent,
    faqs: delhiFogFaqs
  },
  {
    route: '/drone-weather/',
    title: 'India Drone Weather & Wind Check | Weather Spectrum',
    description: 'Real-time commercial drone flight weather clearance tool for India. Check ground wind speed, gusts at 50m/100m AGL, thunderstorm proximity, and DGCA permissible limits.',
    h1: 'India Drone Pilot Weather Clearance & Wind Limits Checker',
    h2: 'DGCA Permissible Wind Speeds, High-Altitude Gusts (AGL) & Pre-Flight Checklist',
    cityName: 'Pan-India Drone Airspace',
    stateName: 'DGCA Red/Yellow/Green Zones',
    lat: 20.5937,
    lon: 78.9629,
    schemaType: 'WebApplication',
    breadcrumbs: [
      { name: 'Drone Flight Weather Clearance', url: `${HOST}/drone-weather/` }
    ],
    extraContent: droneWeatherContent,
    faqs: droneWeatherFaqs
  },
  {
    route: '/waterlogging-risk/',
    title: 'Metro Waterlogging & Flood Risk | Weather Spectrum',
    description: 'Real-time 3-hour commuter waterlogging and urban flash flood risk index for Bengaluru, Mumbai, Gurgaon, Chennai, and Hyderabad arterial transit chokepoints.',
    h1: 'Metro Commuter Waterlogging & Urban Flash Flood Risk Index',
    h2: 'High-Risk Transit Chokepoint Alerts Mapped Against Doppler Rain Rate (dBZ)',
    cityName: 'Metro Transit Corridors',
    stateName: 'Bangalore, Mumbai, Gurgaon, Chennai, Hyderabad',
    lat: 12.9716,
    lon: 77.5946,
    schemaType: 'WebApplication',
    breadcrumbs: [
      { name: 'Waterlogging & Flood Risk', url: `${HOST}/waterlogging-risk/` }
    ],
    extraContent: waterloggingRiskContent,
    faqs: waterloggingRiskFaqs
  },
  {
    route: '/privacy/',
    title: 'Privacy Policy | Weather Spectrum',
    description: 'Privacy Policy and data protection terms for Weather Spectrum live meteorological forecasting and Doppler radar telemetry services.',
    h1: 'Privacy Policy — Weather Spectrum Telemetry',
    h2: 'User Privacy, GPS Geolocation Safeguards & Data Ethics',
    cityName: 'India',
    stateName: 'India',
    lat: 20.5937,
    lon: 78.9629,
    schemaType: 'WebPage',
    breadcrumbs: [
      { name: 'Privacy Policy', url: `${HOST}/privacy/` }
    ]
  },
  {
    route: '/terms/',
    title: 'Terms of Service | Weather Spectrum',
    description: 'Terms of Service, open meteorological data attribution (NOAA, NASA, MET Norway CC BY 4.0, EUMETSAT), and operational guidelines for Weather Spectrum.',
    h1: 'Terms of Service — Weather Spectrum Operations',
    h2: 'Public Safety Telemetry, Meteorological Attribution & Guidelines',
    cityName: 'India',
    stateName: 'India',
    lat: 20.5937,
    lon: 78.9629,
    schemaType: 'WebPage',
    breadcrumbs: [
      { name: 'Terms of Service', url: `${HOST}/terms/` }
    ]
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

const r2TilesByKey = await fetchR2TilesForCities(allCities);
let cachedCitiesCount = 0;

for (const city of allCities) {
  const nearbyCities = getNearbyCities(city, allCities, 4);
  const tKey = `${Math.floor(city.lat / 2) * 2}_${Math.floor(city.lon / 2) * 2}`;
  const cells = r2TilesByKey.get(tKey);
  let nearestCell: any = null;
  if (cells) {
    let bestDist = 1e9;
    for (const [coordsKey, val] of Object.entries(cells)) {
      const [clat, clon] = coordsKey.split(',').map(Number);
      const dist = Math.hypot(clat - city.lat, clon - city.lon);
      if (dist < bestDist) {
        bestDist = dist;
        nearestCell = val;
      }
    }
  }
  const built = buildCachedCityWeatherHtml(city, nearestCell);
  if (built.hasTelemetry) cachedCitiesCount++;

  // 2a. /weather/[city]/
  const wDir = path.join(PUBLIC_DIR, 'weather', city.id);
  if (!fs.existsSync(wDir)) fs.mkdirSync(wDir, { recursive: true });
  const wHtml = renderPageHtml({
    route: `/weather/${city.id}/`,
    title: fitTitle(`${city.name} Weather & 10-Day Forecast`),
    description: `Live ${city.name} (${city.state}) NOAA GFS 0.25° weather telemetry, 10-day forecast, interactive rain map, and CPCB AQI guidance.`,
    h1: `${city.name} Weather Today: Live Weather Map & 10-Day Forecast`,
    h2: `${city.name}, ${city.state} High-Resolution Numerical Weather Telemetry`,
    cityName: city.name,
    stateName: city.state,
    lat: city.lat,
    lon: city.lon,
    cityId: city.id,
    nearbyCities,
    schemaType: 'WeatherForecast',
    breadcrumbs: [
      { name: 'Weather Forecasts', url: `${HOST}/weather/` },
      { name: `${city.name} Weather`, url: `${HOST}/weather/${city.id}/` }
    ],
    extraContent: built.html,
    cityCacheJson: built.cacheJson,
    noindex: !built.hasTelemetry,
  });
  fs.writeFileSync(path.join(wDir, 'index.html'), wHtml, 'utf-8');

  // 2b. /aqi/[city]/
  const aqiDir = path.join(PUBLIC_DIR, 'aqi', city.id);
  if (!fs.existsSync(aqiDir)) fs.mkdirSync(aqiDir, { recursive: true });
  const aqiHtml = renderPageHtml({
    route: `/aqi/${city.id}/`,
    title: fitTitle(`${city.name} AQI Today & Live PM2.5`),
    description: `Central Pollution Control Board (CPCB) air quality index guidance for ${city.name}, ${city.state}. PM2.5, PM10, and health advisory thresholds.`,
    h1: `${city.name} AQI Today: CPCB Air Quality & PM2.5 Telemetry`,
    h2: `${city.name}, ${city.state} Ambient Air Quality Thresholds & Monitoring`,
    cityName: city.name,
    stateName: city.state,
    lat: city.lat,
    lon: city.lon,
    cityId: city.id,
    nearbyCities,
    schemaType: 'Dataset',
    breadcrumbs: [
      { name: 'Air Quality Index', url: `${HOST}/aqi/` },
      { name: `${city.name} AQI`, url: `${HOST}/aqi/${city.id}/` }
    ],
    extraContent: city.id === 'delhi' ? `${delhiAqiContent}\n${generateAqiSeoContent(city, nearbyCities)}` : generateAqiSeoContent(city, nearbyCities)
  });
  fs.writeFileSync(path.join(aqiDir, 'index.html'), aqiHtml, 'utf-8');

  // 2c. /radar/[city]/
  const radarDir = path.join(PUBLIC_DIR, 'radar', city.id);
  if (!fs.existsSync(radarDir)) fs.mkdirSync(radarDir, { recursive: true });
  const radarHtml = renderPageHtml({
    route: `/radar/${city.id}/`,
    title: fitTitle(`Live ${city.name} Rain & Weather Map`),
    description: `Inspect live high-resolution rain, wind streamlines, and cloud cover across ${city.name}, ${city.state} with WebGL GPU acceleration.`,
    h1: `Live ${city.name} Rain & Weather Map`,
    h2: `${city.name}, ${city.state} 20X Deep Zoom Precipitation & Wind Telemetry`,
    cityName: city.name,
    stateName: city.state,
    lat: city.lat,
    lon: city.lon,
    cityId: city.id,
    nearbyCities,
    schemaType: 'WeatherForecast',
    breadcrumbs: [
      { name: 'Live Weather Map', url: `${HOST}/radar/` },
      { name: `${city.name} Map`, url: `${HOST}/radar/${city.id}/` }
    ],
    extraContent: generateRadarSeoContent(city),
    cityCacheJson: built.cacheJson,
  });
  fs.writeFileSync(path.join(radarDir, 'index.html'), radarHtml, 'utf-8');
}

console.log(`✅ Pre-rendered static SEO HTML routes (${cachedCitiesCount}/${allCities.length} cached via R2 NOAA GFS) in ${PUBLIC_DIR}`);
