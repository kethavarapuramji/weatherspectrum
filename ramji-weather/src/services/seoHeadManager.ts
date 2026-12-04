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
}

const BASE_URL = 'https://weatherspectrum.in';
const DEFAULT_PREVIEW_IMG = `${BASE_URL}/og-radar-preview.png`;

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

  // 1. Generate Title Tag (Strictly optimized for zero SERP truncation)
  let title = opts.title;
  if (!title) {
    if (cleanPath.includes('data-sources')) {
      title = 'Meteorological Data Attribution & Radar Sources | Weather Spectrum';
    } else if (cleanPath.includes('methodology')) {
      title = 'Meteorological Forecasting Methodology & Accuracy | Weather Spectrum';
    } else if (cleanPath.includes('editorial-policy')) {
      title = 'Editorial Standards & Meteorological Integrity | Weather Spectrum';
    } else if (cleanPath.includes('privacy')) {
      title = 'Privacy Policy | Weather Spectrum';
    } else if (cleanPath.includes('terms')) {
      title = 'Terms of Service & Operational Disclaimer | Weather Spectrum';
    } else if (pageType === 'cyclone' || cleanPath.includes('cyclone')) {
      title = 'Bay of Bengal Cyclone Tracker & Radar | Weather Spectrum';
    } else if (pageType === 'aqi' || cleanPath.includes('aqi')) {
      title = `${cityName} AQI Today, Live PM2.5 & Air Quality | Weather Spectrum`;
    } else if (pageType === 'radar' || cleanPath.includes('radar')) {
      title = `Live ${cityName} Doppler Rain Radar & Storm Tracker | Weather Spectrum`;
    } else if (pageType === 'about' || cleanPath.includes('about')) {
      title = 'About Founder Seetaramjee Kethavarapu | Weather Spectrum';
    } else if (pageType === 'contact' || cleanPath.includes('contact')) {
      title = 'Contact Weather Spectrum Operations | Weather Spectrum';
    } else if (cleanPath === '/' || pageType === 'home' || cityName === 'India') {
      title = 'India Live Doppler Rain Radar & Weather Forecast | Weather Spectrum';
    } else {
      title = `${cityName} Weather Today, 10-Day Forecast & Live AQI | Weather Spectrum`;
    }
  }

  // 2. Generate Meta Description (145–155 characters)
  let description = opts.description;
  if (!description) {
    if (cleanPath.includes('data-sources')) {
      description = 'Official meteorological data attribution and telemetry sources utilized by Weather Spectrum, including Doppler radar feeds, CPCB air quality and ECMWF models.';
    } else if (cleanPath.includes('methodology')) {
      description = 'Discover our meteorological forecasting methodology, radar reflectivity calibrations, and rigorous verification systems engineered by veteran IAF meteorologist.';
    } else if (cleanPath.includes('editorial-policy')) {
      description = 'Weather Spectrum editorial guidelines, meteorological review standards, and strict adherence to evidence-based atmospheric science.';
    } else if (cleanPath.includes('privacy')) {
      description = 'Weather Spectrum privacy policy outlining our transparent data protection standards, cookie policies, and telemetry privacy commitments.';
    } else if (cleanPath.includes('terms')) {
      description = 'Terms of service and operational disclaimer for Weather Spectrum meteorological and radar services.';
    } else if (pageType === 'cyclone' || cleanPath.includes('cyclone')) {
      description = 'Live Bay of Bengal and Arabian Sea tropical cyclone tracking, storm depression paths, coastal pressure drops, and calibrated Doppler rain radar on Weather Spectrum.';
    } else if (pageType === 'about' || cleanPath.includes('about')) {
      description = 'Meet founder Seetaramjee Kethavarapu, veteran Indian Air Force (IAF) Meteorologist with over 20 years of operational forecasting experience, based in Anakapalle.';
    } else if (pageType === 'contact' || cleanPath.includes('contact')) {
      description = 'Contact Weather Spectrum meteorological operations and forecasting center based in Anakapalle, Andhra Pradesh, India.';
    } else if (cleanPath === '/' || pageType === 'home' || cityName === 'India') {
      description = 'Live India Doppler rain radar, national 10-day weather forecast, Bay of Bengal cyclone tracking, and real-time CPCB AQI telemetry across 97+ Indian cities.';
    } else if (pageType === 'radar' || cleanPath.includes('radar')) {
      description = `Inspect live high-resolution Doppler rain radar echoes across ${cityName}, ${stateName}. 20X WebGL GPU acceleration with 15-minute nowcast reflectivity loops.`;
    } else if (pageType === 'aqi' || cleanPath.includes('aqi')) {
      description = `Live Central Pollution Control Board (CPCB) air quality index monitoring for ${cityName}, ${stateName}. Continuous PM2.5, PM10, and health advisory telemetry.`;
    } else {
      description = `Real-time ${cityName} (${stateName}) live Doppler rain radar, IMD/CPCB AQI telemetry, and 24h hourly forecast. Assimilated by veteran IAF meteorologist.`;
    }
  }

  const canonicalUrl = `${BASE_URL}${cleanPath}`;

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
  setMeta('name', 'robots', 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1');

  // Open Graph
  setMeta('property', 'og:type', 'website');
  setMeta('property', 'og:url', canonicalUrl);
  setMeta('property', 'og:title', title);
  setMeta('property', 'og:description', description);
  setMeta('property', 'og:image', DEFAULT_PREVIEW_IMG);
  setMeta('property', 'og:site_name', 'Weather Spectrum');
  setMeta('property', 'og:locale', 'en_IN');

  // Twitter
  setMeta('name', 'twitter:card', 'summary_large_image');
  setMeta('name', 'twitter:url', canonicalUrl);
  setMeta('name', 'twitter:title', title);
  setMeta('name', 'twitter:description', description);
  setMeta('name', 'twitter:image', DEFAULT_PREVIEW_IMG);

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
    let sectionUrl = `${BASE_URL}/weather/chennai/`;
    if (pageType === 'radar' || path.includes('/radar/')) {
      sectionName = 'Doppler Radar';
      sectionUrl = `${BASE_URL}/radar/chennai/`;
    } else if (pageType === 'aqi' || path.includes('/aqi/')) {
      sectionName = 'Air Quality Index';
      sectionUrl = `${BASE_URL}/aqi/delhi/`;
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

    if (cityName && cityName !== 'India') {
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
      "name": `${cityName} Live Rain Radar & Weather Forecast`,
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
          "addressLocality": "Anakapalle",
          "addressRegion": "Andhra Pradesh",
          "postalCode": "531001",
          "addressCountry": "IN"
        },
        "founder": {
          "@type": "Person",
          "@id": `${BASE_URL}/about/#founder`,
          "name": "Seetaramjee Kethavarapu",
          "jobTitle": "Founder & Chief Meteorological Systems Architect",
          "description": "20 Years Indian Air Force (IAF) Operational Meteorologist, M.Sc. in Physics. Headquarters: Anakapalle, Andhra Pradesh.",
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
