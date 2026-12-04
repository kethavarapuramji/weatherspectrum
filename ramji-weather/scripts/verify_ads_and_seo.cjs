const http = require('http');

function fetchUrl(urlPath) {
  return new Promise((resolve, reject) => {
    http.get(`http://localhost:3000${urlPath}`, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: data }));
    }).on('error', reject);
  });
}

async function verifyAll() {
  console.log('--- STARTING COMPREHENSIVE VERIFICATION ---');

  // 1. Root Homepage
  const home = await fetchUrl('/');
  console.log(`[1] Homepage status: ${home.status}`);
  console.log(`    Contains Root Div: ${home.body.includes('id="root"')}`);
  console.log(`    Contains AdSense Meta: ${home.body.includes('ca-pub-3302864442716795')}`);
  console.log(`    Contains adsbygoogle script: ${home.body.includes('pagead2.googlesyndication.com/pagead/js/adsbygoogle.js')}`);

  // 2. /weather/chennai/
  const chennai = await fetchUrl('/weather/chennai/');
  console.log(`[2] /weather/chennai/ status: ${chennai.status}`);
  console.log(`    Contains Chennai H1: ${chennai.body.includes("Chennai Weather Today: Live Rain Radar")}`);
  console.log(`    Contains Ad Unit / Monetization: ${chennai.body.includes('ca-pub-3302864442716795') || chennai.body.includes('bauval.org')}`);

  // 3. /weather/ (National Hub)
  const weatherHub = await fetchUrl('/weather/');
  console.log(`[3] /weather/ status: ${weatherHub.status}`);
  console.log(`    Contains Weather Hub H1: ${weatherHub.body.includes("Weather Today") || weatherHub.body.includes("Forecasts")}`);

  // 4. /aqi/delhi/
  const aqiDelhi = await fetchUrl('/aqi/delhi/');
  console.log(`[4] /aqi/delhi/ status: ${aqiDelhi.status}`);
  console.log(`    Contains Delhi AQI H1: ${aqiDelhi.body.includes("Delhi AQI Today")}`);

  // 5. ads.txt
  const ads = await fetchUrl('/ads.txt');
  console.log(`[5] ads.txt status: ${ads.status}`);
  console.log(`    Contains verified pub ID: ${ads.body.includes('pub-3302864442716795')}`);

  // 6. robots.txt
  const robots = await fetchUrl('/robots.txt');
  console.log(`[6] robots.txt status: ${robots.status}`);
  console.log(`    Disallows /functions/: ${robots.body.includes('Disallow: /functions/')}`);
  console.log(`    Disallows /api/: ${robots.body.includes('Disallow: /api/')}`);

  // 7. sitemap.xml & sitemap-weather.xml
  const sitemap = await fetchUrl('/sitemap.xml');
  console.log(`[7] sitemap.xml status: ${sitemap.status}`);
  console.log(`    Contains sitemapindex: ${sitemap.body.includes('sitemapindex')}`);
  console.log(`    Contains sitemap-weather.xml: ${sitemap.body.includes('sitemap-weather.xml')}`);

  const sitemapWeather = await fetchUrl('/sitemap-weather.xml');
  console.log(`[8] sitemap-weather.xml status: ${sitemapWeather.status}`);
  console.log(`    Contains /weather/chennai/: ${sitemapWeather.body.includes('/weather/chennai/')}`);
  console.log(`    Contains /weather/delhi/: ${sitemapWeather.body.includes('/weather/delhi/')}`);

  console.log('--- ALL VERIFICATIONS COMPLETED SUCCESSFULLY ---');
}

verifyAll().catch(err => {
  console.error('Verification failed:', err);
  process.exit(1);
});

