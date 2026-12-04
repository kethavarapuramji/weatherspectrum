import * as fs from 'fs';
import * as path from 'path';
import { CITIES } from '../src/data/cities';

const HOST = 'https://weatherspectrum.in';
const TODAY = new Date().toISOString().split('T')[0];

function buildUrlSetXml(urls: string[]): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(url => `  <url>
    <loc>${url}</loc>
    <lastmod>${TODAY}</lastmod>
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
  `${HOST}/radar-status/`,
  `${HOST}/delhi-fog/`,
  `${HOST}/drone-weather/`,
  `${HOST}/waterlogging-risk/`,
  `${HOST}/about/`,
  `${HOST}/contact/`,
  `${HOST}/insights/`,
  `${HOST}/insights/how-to-read-doppler-radar/`,
  `${HOST}/insights/why-delhi-air-turns-toxic/`,
  `${HOST}/insights/tracking-bay-of-bengal-cyclones/`,
  `${HOST}/insights/monsoon-rainfall-forecasting/`,
  `${HOST}/methodology/`,
  `${HOST}/data-sources/`,
  `${HOST}/editorial-policy/`,
  `${HOST}/privacy/`,
  `${HOST}/terms/`
];

// 2. City Weather, Radar & AQI
const weatherUrls: string[] = [];
const radarUrls: string[] = [];
const aqiUrls: string[] = [];

CITIES.filter(c => c.id !== 'india' && c.id !== 'all-india').forEach(c => {
  weatherUrls.push(`${HOST}/weather/${c.id}/`);
  radarUrls.push(`${HOST}/radar/${c.id}/`);
  aqiUrls.push(`${HOST}/aqi/${c.id}/`);
});

const publicDir = path.join(process.cwd(), 'public');

// Write Child Sitemaps
fs.writeFileSync(path.join(publicDir, 'sitemap-core.xml'), buildUrlSetXml(coreUrls).trim() + '\n', 'utf-8');
fs.writeFileSync(path.join(publicDir, 'sitemap-weather.xml'), buildUrlSetXml(weatherUrls).trim() + '\n', 'utf-8');
fs.writeFileSync(path.join(publicDir, 'sitemap-radar.xml'), buildUrlSetXml(radarUrls).trim() + '\n', 'utf-8');
fs.writeFileSync(path.join(publicDir, 'sitemap-aqi.xml'), buildUrlSetXml(aqiUrls).trim() + '\n', 'utf-8');

// Build Parent Sitemap Index
const childSitemaps = [
  `${HOST}/sitemap-core.xml`,
  `${HOST}/sitemap-weather.xml`,
  `${HOST}/sitemap-radar.xml`,
  `${HOST}/sitemap-aqi.xml`
];

const sitemapIndexXml = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${childSitemaps.map(loc => `  <sitemap>
    <loc>${loc}</loc>
    <lastmod>${TODAY}</lastmod>
  </sitemap>`).join('\n')}
</sitemapindex>
`;

fs.writeFileSync(path.join(publicDir, 'sitemap_index.xml'), sitemapIndexXml.trim() + '\n', 'utf-8');
fs.writeFileSync(path.join(publicDir, 'sitemap.xml'), sitemapIndexXml.trim() + '\n', 'utf-8');

console.log(`✅ Generated modular sitemap architecture:`);
console.log(`   - sitemap-core.xml (${coreUrls.length} URLs)`);
console.log(`   - sitemap-weather.xml (${weatherUrls.length} URLs)`);
console.log(`   - sitemap-radar.xml (${radarUrls.length} URLs)`);
console.log(`   - sitemap-aqi.xml (${aqiUrls.length} URLs)`);
console.log(`   - sitemap.xml & sitemap_index.xml (Master Index)`);
