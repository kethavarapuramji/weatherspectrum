/**
 * Cloudflare Pages Edge Middleware for Weather Spectrum (weatherspectrum.in)
 * 
 * 1. Enforces canonical apex domain: 301 Redirect www.weatherspectrum.in -> weatherspectrum.in
 * 2. Staging & preview domain protection: 301 Redirect *.pages.dev -> weatherspectrum.in
 *    and attach 'X-Robots-Tag: noindex, nofollow'
 * 3. Blocks raw internal /functions/ and /api/ routes with 404 and 'X-Robots-Tag: noindex, nofollow'
 * 4. Consolidates deprecated & legacy duplicate routes with 301 Moved Permanently
 * 5. Edge HTMLRewriter: Dynamically injects route-specific Title, Description, Canonical Tag,
 *    and pre-rendered H1 content so bots NEVER see hardcoded Chennai fallback or --° placeholders!
 * 6. Enforces strict trailing slashes on clean directory paths
 */

export async function onRequest(context) {
  const url = new URL(context.request.url);

  // 1. Force canonical apex domain if accessed via www.weatherspectrum.in or insecure http
  if (url.hostname === 'www.weatherspectrum.in' || url.protocol === 'http:') {
    url.hostname = 'weatherspectrum.in';
    url.protocol = 'https:';
    return Response.redirect(url.toString(), 301);
  }

  // 2. Protect staging / preview domains (*.pages.dev) from Google Search indexing
  if (url.hostname.endsWith('.pages.dev') || url.hostname.includes('pages.dev')) {
    const targetUrl = new URL(context.request.url);
    targetUrl.hostname = 'weatherspectrum.in';
    targetUrl.protocol = 'https:';
    targetUrl.port = '';
    return new Response(null, {
      status: 301,
      headers: {
        'Location': targetUrl.toString(),
        'X-Robots-Tag': 'noindex, nofollow'
      }
    });
  }

  // 3. Block raw internal /functions/, legacy WP/index sitemaps, and unmapped .well-known paths
  // (Allow /api/* endpoints to route to Cloudflare Pages Functions)
  if (url.pathname.startsWith('/functions/')) {
    return new Response(JSON.stringify({
      error: 'Not Found',
      status: 404,
      message: 'Internal function views are restricted'
    }), {
      status: 404,
      headers: {
        'Content-Type': 'application/json',
        'X-Robots-Tag': 'noindex, nofollow'
      }
    });
  }

  const unusedPaths404 = new Set([
    '/wp-sitemap.xml',
    '/sitemap_index.xml',
    '/sitemap-index.xml',
  ]);
  if (
    unusedPaths404.has(url.pathname.toLowerCase()) ||
    (url.pathname.startsWith('/.well-known/') && url.pathname !== '/.well-known/ai-catalog.json')
  ) {
    return new Response('Not Found', {
      status: 404,
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'X-Robots-Tag': 'noindex, nofollow'
      }
    });
  }

  // 4. Consolidated 301 Redirects for Legacy / Deprecated Paths
  const legacyMap = {
    '/vizag.html': '/weather/vizag/',
    '/world.html': '/',
    '/chennai-weather-radar': '/radar/chennai/',
    '/chennai-weather-radar.html': '/radar/chennai/',
    '/vizag-live-rain-radar': '/radar/vizag/',
    '/vizag-live-rain-radar.html': '/radar/vizag/',
    '/anakapalle-doppler-weather': '/radar/anakapalle/',
    '/anakapalle-doppler-weather.html': '/radar/anakapalle/',
    '/delhi-cpcb-aqi': '/aqi/delhi/',
    '/delhi-cpcb-aqi.html': '/aqi/delhi/',
    '/cyclone-tracker': '/bay-of-bengal-cyclone-tracker/',
    '/cyclone-tracker.html': '/bay-of-bengal-cyclone-tracker/',
    '/bay-of-bengal-cyclone-tracker.html': '/bay-of-bengal-cyclone-tracker/',
    '/radar-scanner': '/radar/chennai/',
    '/radar-scanner.html': '/radar/chennai/',
    '/marine-wave-forecast': '/',
    '/about.html': '/about/',
    '/contact.html': '/contact/',
    '/privacy.html': '/privacy/',
    '/privacy-policy': '/privacy/',
    '/privacy-policy/': '/privacy/',
    '/terms.html': '/terms/',
    '/terms-of-service': '/terms/',
    '/terms-of-service/': '/terms/',
    '/radar-guide': '/radar-guide/',
    '/methodology': '/methodology/',
    '/data-sources': '/data-sources/',
    '/forecast-accuracy': '/forecast-accuracy/',
    '/editorial-policy': '/editorial-policy/',
    '/cyclone-resource-center': '/cyclone-resource-center/',
    '/monsoon-resource-center': '/monsoon-resource-center/',
    '/weather': '/weather/chennai/',
    '/radar': '/radar/chennai/',
    '/aqi': '/aqi/delhi/'
  };

  const cleanPathNoSlash = url.pathname.replace(/\/+$/, '') || '/';
  if (legacyMap[url.pathname]) {
    const destination = legacyMap[url.pathname];
    if (destination !== url.pathname) {
      return Response.redirect(`https://weatherspectrum.in${destination}`, 301);
    }
  } else if (legacyMap[cleanPathNoSlash]) {
    const destination = legacyMap[cleanPathNoSlash];
    if (destination !== url.pathname) {
      return Response.redirect(`https://weatherspectrum.in${destination}`, 301);
    }
  }

  // Legacy flat city pattern redirects: e.g. /city-weather-today, /city-doppler-radar, /city-cpcb-aqi
  const weatherTodayMatch = url.pathname.match(/^\/([a-z0-9-]+)-weather-today(?:\.html)?\/?$/i);
  if (weatherTodayMatch) {
    return Response.redirect(`https://weatherspectrum.in/weather/${weatherTodayMatch[1]}/`, 301);
  }
  const dopplerRadarMatch = url.pathname.match(/^\/([a-z0-9-]+)-doppler-radar(?:\.html)?\/?$/i);
  if (dopplerRadarMatch) {
    return Response.redirect(`https://weatherspectrum.in/radar/${dopplerRadarMatch[1]}/`, 301);
  }
  const cpcbAqiMatch = url.pathname.match(/^\/([a-z0-9-]+)-cpcb-aqi(?:\.html)?\/?$/i);
  if (cpcbAqiMatch) {
    return Response.redirect(`https://weatherspectrum.in/aqi/${cpcbAqiMatch[1]}/`, 301);
  }

  // Sanitize double hyphens and trailing hyphens in city paths (e.g. udhagamandalam--ooty-)
  const cityPathMatch = url.pathname.match(/^\/(weather|radar|aqi)\/([a-z0-9-]+?)\/?$/i);
  if (cityPathMatch) {
    const section = cityPathMatch[1].toLowerCase();
    const rawCity = cityPathMatch[2];
    const cleanCity = rawCity.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    if (rawCity !== cleanCity) {
      return Response.redirect(`https://weatherspectrum.in/${section}/${cleanCity}/`, 301);
    }
  }

  // 5. Force trailing slash on clean directory routes that do not contain a file extension
  const path = url.pathname;
  if (!path.endsWith('/') && !path.includes('.') && path !== '' && !path.startsWith('/api/')) {
    url.pathname = `${path}/`;
    return Response.redirect(url.toString(), 301);
  }

  // Pass through to next handler or static asset
  const response = await context.next();

  // 6. Guarantee X-Robots-Tag on all API responses and non-apex hosts
  const newHeaders = new Headers(response.headers);
  let modified = false;

  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/functions/')) {
    newHeaders.set('X-Robots-Tag', 'noindex, nofollow');
    modified = true;
  }

  if (url.hostname.endsWith('.pages.dev') || !url.hostname.includes('weatherspectrum.in')) {
    newHeaders.set('X-Robots-Tag', 'noindex, nofollow');
    modified = true;
  }

  // 7. Guarantee immediate Edge & Browser revalidation for all HTML documents (prevents stale shell caching)
  const contentType = response.headers.get('content-type') || '';
  const isHtml = contentType.includes('text/html') || url.pathname.endsWith('/') || !url.pathname.includes('.');
  if (isHtml) {
    newHeaders.set('Cache-Control', 'public, max-age=0, s-maxage=0, must-revalidate');
    newHeaders.set('CDN-Cache-Control', 'public, max-age=0, s-maxage=0, must-revalidate');
    newHeaders.set('Cloudflare-CDN-Cache-Control', 'public, max-age=0, s-maxage=0, must-revalidate');
    modified = true;
  }

  // 8. Dynamic Edge HTMLRewriter: Route-Specific Metadata & Pre-rendered Content
  // Guarantees Shillong, Tambaram, Data Sources, etc. render their own unique Title, H1 & Description
  if (isHtml && response.status === 200 && typeof HTMLRewriter !== 'undefined') {
    const fitTitle = (base, brand = ' | Weather Spectrum') => {
      const full = `${base}${brand}`;
      return full.length <= 60 ? full : `${base.slice(0, 60 - brand.length).trimEnd()}${brand}`;
    };
    let pageTitle = '';
    let pageDesc = '';
    let canonicalUrl = `https://weatherspectrum.in${url.pathname}`;
    let preRenderH1 = '';

    const weatherMatch = url.pathname.match(/^\/weather\/([a-z0-9-]+)(?:\/([a-z0-9-]+))?\/?$/i);
    if (weatherMatch) {
      const rawSlug = weatherMatch[1].toLowerCase();
      const subRoute = (weatherMatch[2] || '').toLowerCase();
      let citySlug = rawSlug === 'visakhapatnam' ? 'vizag' : rawSlug === 'bengaluru' ? 'bangalore' : rawSlug;
      const formattedCity = citySlug.split('-').map(s => s.charAt(0).toUpperCase() + s.slice(1)).join(' ');
      canonicalUrl = `https://weatherspectrum.in/weather/${citySlug}/`;

      if (subRoute === 'hourly') {
        pageTitle = fitTitle(`${formattedCity} Hourly Weather & Radar`);
        pageDesc = `Detailed 24-hour and 48-hour hourly weather forecast, rain probability, wind speeds, and temperature telemetry for ${formattedCity}, India.`;
        preRenderH1 = `${formattedCity} Hourly Weather Forecast & Rain Telemetry`;
      } else {
        pageTitle = fitTitle(`${formattedCity} Weather & 10-Day Forecast`);
        pageDesc = `Real-time ${formattedCity} live Doppler rain radar, national 10-day forecast, hourly precipitation outlook, and CPCB AQI telemetry on Weather Spectrum.`;
        preRenderH1 = `${formattedCity} Weather Today, 10-Day Forecast & Live AQI`;
      }
    } else if (url.pathname.match(/^\/radar\/([a-z0-9-]+)?\/?$/i)) {
      const radarMatch = url.pathname.match(/^\/radar\/([a-z0-9-]+)?\/?$/i);
      const rawSlug = (radarMatch && radarMatch[1]) ? radarMatch[1].toLowerCase() : 'all-india';
      let citySlug = rawSlug === 'visakhapatnam' ? 'vizag' : rawSlug === 'bengaluru' ? 'bangalore' : rawSlug;
      const formattedCity = citySlug.split('-').map(s => s.charAt(0).toUpperCase() + s.slice(1)).join(' ');
      pageTitle = fitTitle(`Live ${formattedCity} Doppler Rain Radar`);
      pageDesc = `Inspect live high-resolution Doppler rain radar echoes across ${formattedCity}. 20X WebGL GPU acceleration with real-time precipitation loops.`;
      canonicalUrl = `https://weatherspectrum.in/radar/${citySlug}/`;
      preRenderH1 = `Live ${formattedCity} Doppler Rain Radar & Storm Tracker`;
    } else if (url.pathname.match(/^\/aqi\/([a-z0-9-]+)?\/?$/i)) {
      const aqiMatch = url.pathname.match(/^\/aqi\/([a-z0-9-]+)?\/?$/i);
      const rawSlug = (aqiMatch && aqiMatch[1]) ? aqiMatch[1].toLowerCase() : 'delhi';
      let citySlug = rawSlug === 'visakhapatnam' ? 'vizag' : rawSlug === 'bengaluru' ? 'bangalore' : rawSlug;
      const formattedCity = citySlug.split('-').map(s => s.charAt(0).toUpperCase() + s.slice(1)).join(' ');
      pageTitle = fitTitle(`${formattedCity} AQI Today & Live PM2.5`);
      pageDesc = `Live Central Pollution Control Board (CPCB) air quality index monitoring for ${formattedCity}. Continuous PM2.5, PM10, and health advisory telemetry.`;
      canonicalUrl = `https://weatherspectrum.in/aqi/${citySlug}/`;
      preRenderH1 = `${formattedCity} Air Quality Index (AQI) Live Telemetry`;
    } else if (url.pathname.includes('/data-sources')) {
      pageTitle = 'Data Attribution & Telemetry Sources | Weather Spectrum';
      pageDesc = 'Official meteorological data attribution and telemetry sources utilized by Weather Spectrum, including Doppler radar feeds, CPCB air quality and ECMWF models.';
      canonicalUrl = 'https://weatherspectrum.in/data-sources/';
      preRenderH1 = 'Meteorological Data Attribution & Telemetry Sources';
    } else if (url.pathname.includes('/methodology')) {
      pageTitle = 'Forecasting Methodology & Accuracy | Weather Spectrum';
      pageDesc = 'Discover our meteorological forecasting methodology, radar reflectivity calibrations, and rigorous verification systems engineered by veteran IAF meteorologist.';
      canonicalUrl = 'https://weatherspectrum.in/methodology/';
      preRenderH1 = 'Meteorological Forecasting Methodology & Radar Calibration';
    } else if (url.pathname.includes('/about')) {
      pageTitle = 'About Seetaramjee Kethavarapu | Weather Spectrum';
      pageDesc = 'Meet founder Seetaramjee Kethavarapu, veteran Indian Air Force (IAF) Meteorologist with over 20 years of operational forecasting experience, based in Anakapalle.';
      canonicalUrl = 'https://weatherspectrum.in/about/';
      preRenderH1 = 'About Founder Seetaramjee Kethavarapu & Weather Spectrum Mission';
    }

    if (pageTitle) {
      const rewriter = new HTMLRewriter()
        .on('title', {
          element(el) {
            el.setInnerContent(pageTitle);
          }
        })
        .on('meta[name="description"]', {
          element(el) {
            el.setAttribute('content', pageDesc);
          }
        })
        .on('link[rel="canonical"]', {
          element(el) {
            el.setAttribute('href', canonicalUrl);
          }
        })
        .on('meta[property="og:title"]', {
          element(el) {
            el.setAttribute('content', pageTitle);
          }
        })
        .on('meta[property="og:url"]', {
          element(el) {
            el.setAttribute('content', canonicalUrl);
          }
        });

      if (preRenderH1) {
        rewriter.on('div#root', {
          element(el) {
            el.setInnerContent(`
              <div style="min-height: 100vh; font-family: Inter, system-ui, sans-serif; background: #ffffff; color: #1F1F1F; padding: 2rem 1rem;">
                <header style="max-width: 1120px; margin: 0 auto 1.5rem auto; text-align: center;">
                  <h1 style="font-size: clamp(1.5rem, 4vw, 2.25rem); font-weight: 800; color: #1F1F1F; margin: 0 0 0.75rem 0; line-height: 1.25;">
                    ${preRenderH1}
                  </h1>
                  <p style="font-size: 0.95rem; color: #5F6368; max-width: 800px; margin: 0 auto; line-height: 1.6;">
                    ${pageDesc}
                  </p>
                  <div style="margin-top: 1.25rem; display: inline-flex; align-items: center; gap: 8px; padding: 6px 14px; border-radius: 9999px; background: #EEF2FF; color: #1B4DE4; font-size: 13px; font-weight: 700;">
                    <span>Synchronizing Live Doppler Radar &amp; Telemetry...</span>
                  </div>
                </header>
              </div>
            `, { html: true });
          }
        });
      }

      return rewriter.transform(new Response(response.body, {
        status: response.status,
        statusText: response.statusText,
        headers: newHeaders
      }));
    }
  }

  if (modified) {
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers: newHeaders
    });
  }

  return response;
}
