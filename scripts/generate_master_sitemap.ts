import * as fs from 'fs';
import * as path from 'path';
import { CITIES } from '../src/data/cities';

const HOST = 'https://weatherspectrum.in';
const TODAY = new Date().toISOString().split('T')[0];

function buildUrlSetXml(urls: string[], includeLastmod = true): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(url => includeLastmod
    ? `  <url>
    <loc>${url}</loc>
    <lastmod>${TODAY}</lastmod>
  </url>`
    : `  <url>
    <loc>${url}</loc>
  </url>`).join('\n')}
</urlset>
`;
}

// 1. Core & E-E-A-T Pages
const coreUrls: string[] = [
  `${HOST}/`,
  `${HOST}/radar/`,
  `${HOST}/weather/`,
  `${HOST}/aqi/`,
  `${HOST}/bay-of-bengal-cyclone-tracker/`,
  `${HOST}/about/`,
  `${HOST}/contact/`,
  `${HOST}/insights/`,
  `${HOST}/insights/polar-vortex-global-weather/`,
  `${HOST}/insights/why-delhi-air-turns-toxic/`,
  `${HOST}/insights/monsoon-rainfall-forecasting/`,
  `${HOST}/insights/sea-breeze-coastal-thunderstorms/`,
  `${HOST}/insights/how-to-read-metar-aviation-weather/`,
  `${HOST}/insights/heat-index-wet-bulb-india-summers/`,
  `${HOST}/insights/understanding-cpcb-naqi-pm25/`,
  `${HOST}/insights/tropical-cyclone-categories-imd-bay-of-bengal/`,
  `${HOST}/methodology/`,
  `${HOST}/data-sources/`,
  `${HOST}/editorial-policy/`,
  `${HOST}/privacy/`,
  `${HOST}/terms/`,
  `${HOST}/verification/`,
  `${HOST}/weathermap/`
];

// 2. City Weather, Radar & AQI
const weatherUrls: string[] = [];
const radarUrls: string[] = [];
const aqiUrls: string[] = [];

CITIES.filter(c => c.id !== 'india' && c.id !== 'all-india').forEach(c => {
  weatherUrls.push(`${HOST}/weather/${c.id}/`);
});

const publicDir = path.join(process.cwd(), 'public');

// Write Child Sitemaps (Single-Shell: unified /weather/{city}/ canonical URLs only; omit uniform build-date lastmod on dynamic city routes)
fs.writeFileSync(path.join(publicDir, 'sitemap-core.xml'), buildUrlSetXml(coreUrls, true).trim() + '\n', 'utf-8');
fs.writeFileSync(path.join(publicDir, 'sitemap-weather.xml'), buildUrlSetXml(weatherUrls, false).trim() + '\n', 'utf-8');

// Build Parent Sitemap Index
const childSitemaps = [
  `${HOST}/sitemap-core.xml`,
  `${HOST}/sitemap-weather.xml`
];

const sitemapIndexXml = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${childSitemaps.map(loc => `  <sitemap>
    <loc>${loc}</loc>
    <lastmod>${TODAY}</lastmod>
  </sitemap>`).join('\n')}
</sitemapindex>
`;

// Single master index: sitemap.xml only (sitemap_index.xml is 404'd by middleware)
fs.writeFileSync(path.join(publicDir, 'sitemap.xml'), sitemapIndexXml.trim() + '\n', 'utf-8');

console.log(`✅ Generated modular sitemap architecture (single-shell mode):`);
console.log(`   - sitemap-core.xml (${coreUrls.length} URLs)`);
console.log(`   - sitemap-weather.xml (${weatherUrls.length} URLs)`);
console.log(`   - sitemap.xml (Master Index)`);
