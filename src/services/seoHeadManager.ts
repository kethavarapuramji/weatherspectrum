/**
 * SEO Head & Metadata Manager for WeatherSpectrum.in
 * Dynamically synchronizes Title, Meta Description, Canonical, OG/Twitter tags,
 * and JSON-LD structured microdata.
 */

export interface SeoMetadataOptions {
  title?: string;
  description?: string;
  canonicalPath?: string;
  cityName?: string;
  stateName?: string;
  lat?: number;
  lon?: number;
  pageType?: 'forecast' | 'radar' | 'aqi' | 'cyclone' | 'about' | 'contact' | 'home';
  noindex?: boolean;
}

const BASE_URL = 'https://weatherspectrum.in';

export function updateSeoMetadata(opts: SeoMetadataOptions): void {
  const {
    cityName = 'India',
    stateName = 'India',
    lat = 20.59,
    lon = 78.96,
    pageType = 'home'
  } = opts;

  let rawPath = opts.canonicalPath || window.location.pathname || '/';
  // Strip query params and hash
  rawPath = rawPath.split('?')[0].split('#')[0];
  if (!rawPath.startsWith('/')) rawPath = `/${rawPath}`;

  // Clean canonical path with trailing slash consolidation
  let cleanPath = rawPath === '/index.html' ? '/' : rawPath;
  if (!cleanPath.endsWith('/') && !cleanPath.includes('.')) {
    cleanPath = `${cleanPath}/`;
  }
  // Consolidate forecast sub-tab paths (/weather/city/hourly/) to canonical /weather/city/
  const subRouteMatch = cleanPath.match(/^\/weather\/([a-z0-9-]+)\/(?:today|hourly|10-day|tenday|monthly)\/$/i);
  if (subRouteMatch) {
    cleanPath = `/weather/${subRouteMatch[1].toLowerCase()}/`;
  }
  const canonicalUrl = `${BASE_URL}${cleanPath}`;

  if (!opts.noindex) {
    // If the page's pre-rendered JSON-LD already targets this exact URL, the static
    // head tags are authoritative and already correct — skip the runtime rewrite so
    // hydration never fights the prerendered metadata (and never duplicates @id's).
    const existingSchema = document.getElementById('dynamic-route-schema');
    if (existingSchema && existingSchema.textContent) {
      try {
        const parsed = JSON.parse(existingSchema.textContent);
        const nodes: any[] = Array.isArray(parsed)
          ? parsed
          : Array.isArray(parsed['@graph'])
            ? parsed['@graph']
            : [parsed];
        const webpage = nodes.find((n: any) => n && (n['@type'] === 'WebPage' || n['@type'] === 'WebSite'));
        if (webpage && webpage.url === canonicalUrl) {
          return;
        }
      } catch {
        // Malformed existing schema: fall through and rebuild it.
      }
    }
  }

  // 1. Generate Title Tag (Strictly optimized for zero SERP truncation)
  let title = opts.title;
  if (!title) {
    if (cleanPath.includes('data-sources')) {
      title = 'Meteorological Data Attribution & Open Feeds | Weather Spectrum';
    } else if (cleanPath.includes('methodology')) {
      title = 'Meteorological Forecasting Methodology & Accuracy | Weather Spectrum';
    } else if (cleanPath.includes('editorial-policy')) {
      title = 'Editorial Standards & Meteorological Integrity | Weather Spectrum';
    } else if (cleanPath.includes('privacy')) {
      title = 'Privacy Policy | Weather Spectrum';
    } else if (cleanPath.includes('terms')) {
      title = 'Terms of Service & Operational Disclaimer | Weather Spectrum';
    } else if (pageType === 'cyclone' || cleanPath.includes('cyclone')) {
      title = 'Bay of Bengal Cyclone Tracker & Map | Weather Spectrum';
    } else if (cleanPath === '/weather/') {
      title = 'India Weather & 10-Day Forecast | Weather Spectrum';
    } else if (cleanPath === '/radar/') {
      title = 'Live India Rain & Weather Map | Weather Spectrum';
    } else if (cleanPath === '/aqi/') {
      title = 'India Live AQI & PM2.5 Telemetry | Weather Spectrum';
    } else if (pageType === 'aqi' || cleanPath.includes('aqi')) {
      title = `${cityName} AQI Today, Live PM2.5 & Air Quality | Weather Spectrum`;
    } else if (pageType === 'radar' || cleanPath.includes('radar')) {
      title = `Live ${cityName} Rain & Weather Map | Weather Spectrum`;
    } else if (pageType === 'about' || cleanPath.includes('about')) {
      title = 'About Founder Seetaramjee Kethavarapu | Weather Spectrum';
    } else if (pageType === 'contact' || cleanPath.includes('contact')) {
      title = 'Contact Weather Spectrum Operations | Weather Spectrum';
    } else if (cleanPath === '/' || pageType === 'home' || cityName === 'India') {
      title = 'India Live Weather Map & Forecast | Weather Spectrum';
    } else {
      title = `${cityName} Weather Today, 10-Day Forecast & Live AQI | Weather Spectrum`;
    }
  }

  // 2. Generate Meta Description (145–155 characters)
  let description = opts.description;
  if (!description) {
    if (cleanPath.includes('data-sources')) {
      description = 'Open meteorological data attribution and commercial-use licensing matrix: NOAA GFS/GEFS, MET Norway CC BY 4.0, NASA GEOS-CF v2, EUMETSAT IODC, WMO GTS METARs, and NHC/EONET.';
    } else if (cleanPath.includes('methodology')) {
      description = 'Discover our meteorological forecasting methodology, precipitation mapping calibrations, and rigorous verification systems engineered by veteran IAF meteorologist.';
    } else if (cleanPath.includes('editorial-policy')) {
      description = 'Weather Spectrum editorial guidelines, meteorological review standards, and strict adherence to evidence-based atmospheric science.';
    } else if (cleanPath.includes('privacy')) {
      description = 'Weather Spectrum privacy policy outlining our transparent data protection standards, cookie policies, and telemetry privacy commitments.';
    } else if (cleanPath.includes('terms')) {
      description = 'Terms of service and operational disclaimer for Weather Spectrum meteorological and weather map services.';
    } else if (pageType === 'cyclone' || cleanPath.includes('cyclone')) {
      description = 'Live Bay of Bengal and Arabian Sea tropical cyclone tracking, storm depression paths, coastal pressure drops, and satellite weather map on Weather Spectrum.';
    } else if (cleanPath === '/weather/') {
      description = 'High-resolution numerical weather forecasts across India. 10-day rainfall probability, temperature, humidity, wind vectors, and CPCB air quality index across 350+ Indian cities.';
    } else if (cleanPath === '/radar/') {
      description = 'Inspect real-time live rain and wind weather map across India. WebGL satellite precipitation loops, cloud cover, and convective storm tracks for major Indian cities.';
    } else if (cleanPath === '/aqi/') {
      description = 'Modelled NASA GMAO GEOS-CF v2 air quality index (scored on India CPCB NAQI breakpoints) across 350+ Indian cities with PM2.5, PM10, and gas sub-indices.';
    } else if (pageType === 'about' || cleanPath.includes('about')) {
      description = 'Meet founder Seetaramjee Kethavarapu, veteran Indian Air Force (IAF) Meteorologist with over 20 years of operational forecasting experience, headquartered in Chennai.';
    } else if (pageType === 'contact' || cleanPath.includes('contact')) {
      description = 'Contact Weather Spectrum meteorological operations and forecasting center headquartered in Chennai, Tamil Nadu, India.';
    } else if (cleanPath === '/' || pageType === 'home' || cityName === 'India') {
      description = 'Live India rain and wind forecast map (NOAA GFS 0.25°), 10-day forecasts, active storm feeds, live Indian airport METARs (VA/VE/VI/VO), and NASA GEOS-CF v2 air quality (CPCB NAQI scale).';
    } else if (pageType === 'radar' || cleanPath.includes('radar')) {
      description = `Inspect live high-resolution rain, wind vectors, and cloud cover across ${cityName}, ${stateName} with WebGL GPU acceleration.`;
    } else if (pageType === 'aqi' || cleanPath.includes('aqi')) {
      description = `NASA GMAO GEOS-CF v2 air quality forecast scored on India's CPCB NAQI scale for ${cityName}, ${stateName}. Modelled PM2.5, PM10, NO2, O3, SO2, and CO sub-indices.`;
    } else {
      description = `Live ${cityName} (${stateName}) weather telemetry, 10-day numerical forecast, and 24h hourly outlook. Assimilated by veteran IAF meteorologist.`;
    }
  }

  // Update DOM Title
  document.title = title;

  // Helper to set or create meta tags
  const setMeta = (attrName: string, attrVal: string, content: string) => {
    let el = document.querySelector(`meta[${attrName}="${attrVal}"]`);
    if (!el) {
      el = document.createElement('meta');
      el.setAttribute(attrName, attrVal);
      document.head.appendChild(el);
    }
    el.setAttribute('content', content);
  };

  // Standard Meta
  setMeta('name', 'description', description);
  setMeta(
    'name',
    'robots',
    opts.noindex
      ? 'noindex, follow'
      : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'
  );

  // Open Graph
  setMeta('property', 'og:type', 'website');
  setMeta('property', 'og:url', canonicalUrl);
  setMeta('property', 'og:title', title);
  setMeta('property', 'og:description', description);
  setMeta('property', 'og:image', `${BASE_URL}/og-cover.png`);
  setMeta('property', 'og:site_name', 'Weather Spectrum');
  setMeta('property', 'og:locale', 'en_IN');

  // Twitter
  setMeta('name', 'twitter:card', 'summary_large_image');
  setMeta('name', 'twitter:url', canonicalUrl);
  setMeta('name', 'twitter:title', title);
  setMeta('name', 'twitter:description', description);
  setMeta('name', 'twitter:image', `${BASE_URL}/og-cover.png`);

  // Strict Canonical Link Tag
  let canonicalLink = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!canonicalLink) {
    canonicalLink = document.createElement('link');
    canonicalLink.setAttribute('rel', 'canonical');
    document.head.appendChild(canonicalLink);
  }
  canonicalLink.setAttribute('href', canonicalUrl);

  // Dynamic Route JSON-LD & BreadcrumbList
  injectRouteJsonLd(cleanPath, cityName, stateName, lat, lon, title, description, canonicalUrl, pageType);
}

function injectRouteJsonLd(
  path: string,
  cityName: string,
  stateName: string,
  lat: number,
  lon: number,
  title: string,
  description: string,
  url: string,
  pageType: string
): void {
  const scriptId = 'dynamic-route-schema';
  let script = document.getElementById(scriptId) as HTMLScriptElement | null;
  if (!script) {
    script = document.createElement('script');
    script.id = scriptId;
    script.type = 'application/ld+json';
    document.head.appendChild(script);
  }

  const breadcrumbItems = [
    {
      '@type': 'ListItem',
      position: 1,
      name: 'Home',
      item: `${BASE_URL}/`
    }
  ];

  if (path !== '/') {
    let sectionName = 'Weather';
    let sectionUrl = `${BASE_URL}/weather/`;
    if (pageType === 'radar' || path.includes('/radar/')) {
      sectionName = 'Live Weather Map';
      sectionUrl = `${BASE_URL}/radar/`;
    } else if (pageType === 'aqi' || path.includes('/aqi/')) {
      sectionName = 'Air Quality Index';
      sectionUrl = `${BASE_URL}/aqi/`;
    } else if (pageType === 'cyclone' || path.includes('/cyclone/')) {
      sectionName = 'Cyclone Tracker';
      sectionUrl = `${BASE_URL}/bay-of-bengal-cyclone-tracker/`;
    }

    breadcrumbItems.push({
      '@type': 'ListItem',
      position: 2,
      name: sectionName,
      item: sectionUrl
    });

    // Skip the page-level crumb on section hubs, where it would duplicate the
    // hub crumb (e.g. /weather/ → Home > Weather > Weather).
    if (cityName && cityName !== 'India' && url !== sectionUrl) {
      breadcrumbItems.push({
        '@type': 'ListItem',
        position: 3,
        name: `${cityName} ${sectionName}`,
        item: url
      });
    }
  }

  const schemaGraph: any[] = [
    {
      "@type": "WebPage",
      "@id": `${url}#webpage`,
      "url": url,
      "name": title,
      "description": description,
      "inLanguage": "en-IN",
      "isPartOf": {
        "@type": "WebSite",
        "@id": `${BASE_URL}/#website`,
        "name": "Weather Spectrum",
        "url": `${BASE_URL}/`
      }
    },
    {
      "@type": "BreadcrumbList",
      "itemListElement": breadcrumbItems
    }
  ];

  if (cityName && cityName !== 'India') {
    schemaGraph.push({
      "@type": "WeatherForecast",
      "@id": `${url}#weatherforecast`,
      "name": `${cityName} Live Weather Map & Weather Forecast`,
      "url": url,
      "spatialCoverage": {
        "@type": "Place",
        "name": `${cityName}, ${stateName}`,
        "geo": {
          "@type": "GeoCoordinates",
          "latitude": lat,
          "longitude": lon
        }
      },
      "provider": {
        "@type": "Organization",
        "@id": `${BASE_URL}/#organization`,
        "name": "Weather Spectrum",
        "url": `${BASE_URL}/`,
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
          "@id": `${BASE_URL}/about/#founder`,
          "name": "Seetaramjee Kethavarapu",
          "jobTitle": "Founder & Chief Meteorological Systems Architect",
          "description": "20 Years Indian Air Force (IAF) Operational Meteorologist, M.Sc. in Physics. Headquarters: Chennai, Tamil Nadu.",
          "url": `${BASE_URL}/about/`
        }
      }
    });
  }

  script.textContent = JSON.stringify({
    "@context": "https://schema.org",
    "@graph": schemaGraph
  });
}
