/**
 * Cloudflare Pages Edge Middleware for Weather Spectrum (weatherspectrum.in)
 * 
 * 1. Enforces canonical apex domain: 301 Redirect www.weatherspectrum.in -> weatherspectrum.in
 * 2. Staging & preview domain protection: 301 Redirect *.pages.dev -> weatherspectrum.in
 *    and attach 'X-Robots-Tag: noindex, nofollow'
 * 3. Blocks raw internal /functions/, legacy sitemaps, and /ads.txt with 404 and 'X-Robots-Tag: noindex, nofollow'
 * 4. Consolidates deprecated & legacy duplicate routes + city aliases with 301 Moved Permanently
 * 5. Enforces strict trailing slashes on clean directory paths
 * 6. Returns 404 + noindex on unknown city slugs instead of soft-404 SPA fallback
 * 7. Edge HTMLRewriter: Preserves pre-rendered SSR content while synchronizing canonical & metadata
 */

// <VALID_CITY_SLUGS>
const VALID_CITY_SLUGS = new Set([
  'chennai','vizag','hyderabad','bangalore','mumbai','delhi','kolkata','pune','ahmedabad','jaipur','lucknow','kochi',
  'vijayawada','guntur','nellore','kurnool','kakinada','rajahmundry','tirupati','kadapa','anantapur','vizianagaram','eluru','ongole','nandyal','machilipatnam','adoni','tenali','proddatur','chittoor','hindupur','bhimavaram','madanapalle','guntakal','srikakulam','dharmavaram','gudivada','narasaraopet','tadipatri','mangalagiri','chilakaluripet','tadepalligudem','amalapuram','palakollu','chirala','bapatla','anakapalle','kavali','gajuwaka',
  'warangal','nizamabad','karimnagar','ramagundam','khammam','mahbubnagar','nalgonda','adilabad','suryapet','miryalaguda','siddipet','jagtial','mancherial','kothagudem','nirmal','kamareddy','bodhan','palwancha','koratla','tandur','wanaparthy','gadwal','sangareddy',
  'coimbatore','madurai','tiruchirappalli','salem','tirunelveli','tiruppur','erode','vellore','thoothukudi','dindigul','thanjavur','ranipet','sivakasi','karur','udhagamandalam-ooty','hosur','nagercoil','kanchipuram','kumbakonam','cuddalore','neyveli','nagapattinam','pudukkottai','ambur','vaniyambadi','rajapalayam','tiruvannamalai','pollachi','kanyakumari','rameswaram','tambaram',
  'mysore','hubli','dharwad','mangalore','belgaum','gulbarga','davanagere','bellary','bijapur','shimoga','tumkur','raichur','bidar','hospet','gadag','hassan','bhadravati','chitradurga','udupi','kolar','mandya','chikkamagaluru','bagalkot','ranebennur','sirsi','karwar',
  'thiruvananthapuram','kozhikode','kollam','thrissur','kannur','alappuzha','kottayam','palakkad','manjeri','thalassery','ponnani','vatakara','kanhangad','munnar','wayanad-kalpetta','kasaragod',
  'nagpur','thane','nashik','kalyan','vasai','aurangabad','navi-mumbai','solapur','bhiwandi','amravati','nanded','kolhapur','ulhasnagar','sangli','malegaon','jalgaon','akola','latur','dhule','ahmednagar','chandrapur','parbhani','ichalkaranji','jalna','satara','baramati','panvel','ratnagiri','shirdi',
  'surat','vadodara','rajkot','bhavnagar','jamnagar','junagadh','gandhinagar','anand','navsari','morbi','nadiad','surendranagar','bharuch','porbandar','godhra','bhuj','ankleshwar','vapi','veraval','palanpur','valsad','mehsana','somnath','dwarka',
  'jodhpur','kota','bikaner','ajmer','udaipur','bhilwara','alwar','bharatpur','sikar','pali','sri-ganganagar','beawar','hanumangarh','jhunjhunu','chittorgarh','jaisalmer','mount-abu','pushkar',
  'kanpur','ghaziabad','agra','meerut','varanasi','allahabad-prayagraj','bareilly','aligarh','moradabad','saharanpur','gorakhpur','noida','firozabad','jhansi','muzaffarnagar','mathura','ayodhya','rampur','shahjahanpur','farrukhabad','hapur','etawah','mirzapur','bulandshahr','raebareli','sitapur','jaunpur','lakhimpur','banda',
  'patna','gaya','bhagalpur','muzaffarpur','purnia','darbhanga','bihar-sharif','arrah','begusarai','katihar','munger','chhapra','ranchi','jamshedpur','dhanbad','bokaro','deoghar','hazaribagh',
  'howrah','durgapur','asansol','siliguri','kharagpur','haldia','bardhaman','malda','darjeeling','bhubaneswar','cuttack','rourkela','berhampur','sambalpur','puri','balasore','paradip',
  'indore','bhopal','jabalpur','gwalior','ujjain','sagar','dewas','satna','ratlam','rewa','katni','singrauli','burhanpur','khandwa','raipur','bhilai','bilaspur','korba',
  'ludhiana','amritsar','jalandhar','patiala','bathinda','mohali','pathankot','chandigarh','faridabad','gurgaon-gurugram','panipat','ambala','yamunanagar','rohtak','hisar','karnal','sonipat',
  'dehradun','haridwar','roorkee','haldwani','rishikesh','nainital','shimla','dharamshala','manali','solan','mandi','kullu','srinagar','jammu','anantnag','leh',
  'guwahati','silchar','dibrugarh','jorhat','nagaon','tezpur','agartala','imphal','shillong','aizawl','dimapur','kohima','gangtok','itanagar',
  'panaji','margao','vasco-da-gama','puducherry','karaikal','port-blair'
]);
// </VALID_CITY_SLUGS>

const CITY_ALIASES = {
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
  trivandrum: 'thiruvananthapuram',
  trichy: 'tiruchirappalli',
  cochin: 'kochi',
  calicut: 'kozhikode',
  benares: 'varanasi',
  kashi: 'varanasi',
  baroda: 'vadodara',
  mangaluru: 'mangalore',
  mysuru: 'mysore',
  belagavi: 'belgaum',
  kalaburagi: 'gulbarga',
  hubballi: 'hubli',
  vijayapura: 'bijapur',
  shivamogga: 'shimoga',
  tumakuru: 'tumkur',
  ballari: 'bellary',
  hosapete: 'hospet'
};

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

  // 3. Block raw internal /functions/, legacy sitemaps, removed /ads.txt, and unmapped .well-known paths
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
    '/sitemap-cities.xml',
    '/ads.txt',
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
    '/chennai-radar': '/radar/chennai/',
    '/chennai-radar.html': '/radar/chennai/',
    '/radar-chennai': '/radar/chennai/',
    '/radar-chennai.html': '/radar/chennai/',
    '/anakapalle-doppler-weather': '/weather/anakapalle/',
    '/anakapalle-doppler-weather.html': '/weather/anakapalle/',
    '/delhi-cpcb-aqi': '/aqi/delhi/',
    '/delhi-cpcb-aqi.html': '/aqi/delhi/',
    '/cyclone-tracker': '/bay-of-bengal-cyclone-tracker/',
    '/cyclone-tracker.html': '/bay-of-bengal-cyclone-tracker/',
    '/bay-of-bengal-cyclone-tracker.html': '/bay-of-bengal-cyclone-tracker/',
    '/radar-scanner': '/radar/',
    '/radar-scanner.html': '/radar/',
    '/marine-wave-forecast': '/',
    '/about.html': '/about/',
    '/contact.html': '/contact/',
    '/privacy.html': '/privacy/',
    '/privacy-policy': '/privacy/',
    '/privacy-policy/': '/privacy/',
    '/terms.html': '/terms/',
    '/terms-of-service': '/terms/',
    '/terms-of-service/': '/terms/',
    '/radar-guide': '/insights/',
    '/insights/how-to-read-doppler-radar': '/insights/',
    '/methodology': '/methodology/',
    '/data-sources': '/data-sources/',
    '/forecast-accuracy': '/methodology/',
    '/editorial-policy': '/editorial-policy/',
    '/cyclone-resource-center': '/bay-of-bengal-cyclone-tracker/',
    '/monsoon-resource-center': '/insights/monsoon-rainfall-forecasting/'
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

  // Legacy flat city pattern redirects: e.g. /city-weather-today/, /city-doppler-radar/, /city-cpcb-aqi/, /city-weather-radar/
  const weatherTodayMatch = url.pathname.match(/^\/([a-z0-9-]+)-weather-today(?:\.html)?\/?$/i);
  if (weatherTodayMatch) {
    const rawSlug = weatherTodayMatch[1].toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    const slug = CITY_ALIASES[rawSlug] || rawSlug;
    return Response.redirect(`https://weatherspectrum.in/weather/${slug}/`, 301);
  }
  const dopplerRadarMatch = url.pathname.match(/^\/([a-z0-9-]+?)-(?:doppler-radar|weather-radar|radar)(?:\.html)?\/?$/i);
  if (dopplerRadarMatch) {
    const rawSlug = dopplerRadarMatch[1].toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    const slug = CITY_ALIASES[rawSlug] || rawSlug;
    return Response.redirect(`https://weatherspectrum.in/weather/${slug}/?tab=radar`, 301);
  }
  const reverseRadarMatch = url.pathname.match(/^\/radar-([a-z0-9-]+)(?:\.html)?\/?$/i);
  if (reverseRadarMatch) {
    const raw = reverseRadarMatch[1].toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    if (raw !== 'status' && raw !== 'scanner') {
      const slug = CITY_ALIASES[raw] || raw;
      if (VALID_CITY_SLUGS.has(slug)) {
        return Response.redirect(`https://weatherspectrum.in/weather/${slug}/?tab=radar`, 301);
      }
    }
  }
  const cpcbAqiMatch = url.pathname.match(/^\/([a-z0-9-]+)-cpcb-aqi(?:\.html)?\/?$/i);
  if (cpcbAqiMatch) {
    const rawSlug = cpcbAqiMatch[1].toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    const slug = CITY_ALIASES[rawSlug] || rawSlug;
    return Response.redirect(`https://weatherspectrum.in/weather/${slug}/?tab=aqi`, 301);
  }

  // Sanitize, normalize aliases, and validate city slugs across /weather/, /radar/, /aqi/
  const cityPathMatch = url.pathname.match(/^\/(weather|radar|aqi)\/([a-z0-9-]+?)(?:\/([a-z0-9-]+))?\/?$/i);
  if (cityPathMatch) {
    const section = cityPathMatch[1].toLowerCase();
    const rawCity = cityPathMatch[2];
    const subRoute = (cityPathMatch[3] || '').toLowerCase();
    const normalized = rawCity.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    const canonicalSlug = CITY_ALIASES[normalized] || normalized;

    if (!VALID_CITY_SLUGS.has(canonicalSlug)) {
      return new Response(
        `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Station Not Found | Weather Spectrum</title><meta name="robots" content="noindex, nofollow"></head><body style="font-family:Inter,system-ui,sans-serif;max-width:680px;margin:64px auto;padding:0 16px;background:#020712;color:#f8fafc"><h1>404 — Weather Station Data Unavailable</h1><p style="color:#cbd5e1">No cached meteorological telemetry exists for <code>${normalized}</code>.</p><p><a href="/weather/" style="color:#34d399">Browse All 350+ Indian Cities</a> · <a href="/" style="color:#38bdf8">Return Home</a></p></body></html>`,
        {
          status: 404,
          headers: {
            'Content-Type': 'text/html; charset=utf-8',
            'X-Robots-Tag': 'noindex, nofollow',
            'Cache-Control': 'no-store, max-age=0'
          }
        }
      );
    }

    if (rawCity !== canonicalSlug || (section === 'weather' && subRoute === 'today')) {
      return Response.redirect(`https://weatherspectrum.in/${section}/${canonicalSlug}/`, 301);
    }

    // Hybrid Single-Shell: consolidate /radar/{city}/ and /aqi/{city}/ into unified /weather/{city}/
    if (section === 'radar' || section === 'aqi') {
      return Response.redirect(`https://weatherspectrum.in/weather/${canonicalSlug}/?tab=${section}`, 301);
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

  // Never allow SPA text/html fallback on /assets/* to be cached or served with 200
  if (url.pathname.startsWith('/assets/')) {
    const assetCt = (response.headers.get('content-type') || '').toLowerCase();
    if (response.status !== 200 || assetCt.includes('text/html')) {
      return new Response('Not Found', {
        status: 404,
        headers: {
          'Content-Type': 'text/plain; charset=utf-8',
          'Cache-Control': 'no-store, max-age=0',
          'CDN-Cache-Control': 'no-store',
          'Cloudflare-CDN-Cache-Control': 'no-store',
          'X-Robots-Tag': 'noindex, nofollow'
        }
      });
    }
    const assetHeaders = new Headers(response.headers);
    assetHeaders.set('Cache-Control', 'public, max-age=31536000, immutable');
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers: assetHeaders
    });
  }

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

  // 7. Guarantee immediate Edge & Browser revalidation for HTML documents only (never override /api/* cache headers)
  const contentType = response.headers.get('content-type') || '';
  const isApiPath = url.pathname.startsWith('/api/') || url.pathname.startsWith('/functions/');
  const isHtml =
    !isApiPath &&
    !contentType.includes('application/json') &&
    (contentType.includes('text/html') || url.pathname.endsWith('/') || !url.pathname.includes('.'));
  if (isHtml) {
    newHeaders.set('Cache-Control', 'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400');
    newHeaders.set('CDN-Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
    newHeaders.set('Cloudflare-CDN-Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
    modified = true;
  }

  // 8. Edge HTMLRewriter: Sync head metadata only — NEVER delete or overwrite SSR body content
  if (isHtml && response.status === 200 && typeof HTMLRewriter !== 'undefined') {
    const fitTitle = (base, brand = ' | Weather Spectrum') => {
      const full = `${base}${brand}`;
      return full.length <= 60 ? full : `${base.slice(0, 60 - brand.length).trimEnd()}${brand}`;
    };
    let pageTitle = '';
    let pageDesc = '';
    let canonicalUrl = `https://weatherspectrum.in${url.pathname}`;

    const weatherMatch = url.pathname.match(/^\/weather\/([a-z0-9-]+)(?:\/([a-z0-9-]+))?\/?$/i);
    const radarCityMatch = url.pathname.match(/^\/radar\/([a-z0-9-]+)\/?$/i);
    const aqiCityMatch = url.pathname.match(/^\/aqi\/([a-z0-9-]+)\/?$/i);

    if (weatherMatch) {
      const rawSlug = weatherMatch[1].toLowerCase();
      const subRoute = (weatherMatch[2] || '').toLowerCase();
      const citySlug = CITY_ALIASES[rawSlug] || rawSlug;
      const formattedCity = citySlug.split('-').map(s => s.charAt(0).toUpperCase() + s.slice(1)).join(' ');
      canonicalUrl = `https://weatherspectrum.in/weather/${citySlug}/`;

      if (subRoute === 'hourly') {
        pageTitle = fitTitle(`${formattedCity} Hourly Weather & Radar`);
        pageDesc = `Detailed 24-hour and 48-hour hourly weather forecast, rain probability, wind speeds, and temperature telemetry for ${formattedCity}, India.`;
      } else {
        pageTitle = fitTitle(`${formattedCity} Weather & 10-Day Forecast`);
        pageDesc = `Real-time ${formattedCity} live Doppler rain radar, national 10-day forecast, hourly precipitation outlook, and CPCB AQI telemetry on Weather Spectrum.`;
      }
    } else if (radarCityMatch) {
      const rawSlug = radarCityMatch[1].toLowerCase();
      const citySlug = CITY_ALIASES[rawSlug] || rawSlug;
      const formattedCity = citySlug.split('-').map(s => s.charAt(0).toUpperCase() + s.slice(1)).join(' ');
      pageTitle = fitTitle(`Live ${formattedCity} Doppler Rain Radar`);
      pageDesc = `Inspect live high-resolution Doppler rain radar echoes across ${formattedCity}. 20X WebGL GPU acceleration with real-time precipitation loops.`;
      canonicalUrl = `https://weatherspectrum.in/radar/${citySlug}/`;
    } else if (aqiCityMatch) {
      const rawSlug = aqiCityMatch[1].toLowerCase();
      const citySlug = CITY_ALIASES[rawSlug] || rawSlug;
      const formattedCity = citySlug.split('-').map(s => s.charAt(0).toUpperCase() + s.slice(1)).join(' ');
      pageTitle = fitTitle(`${formattedCity} AQI Today & Live PM2.5`);
      pageDesc = `Live Central Pollution Control Board (CPCB) air quality index monitoring for ${formattedCity}. Continuous PM2.5, PM10, and health advisory telemetry.`;
      canonicalUrl = `https://weatherspectrum.in/aqi/${citySlug}/`;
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
        .on('meta[property="og:description"]', {
          element(el) {
            el.setAttribute('content', pageDesc);
          }
        })
        .on('meta[property="og:url"]', {
          element(el) {
            el.setAttribute('content', canonicalUrl);
          }
        });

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
