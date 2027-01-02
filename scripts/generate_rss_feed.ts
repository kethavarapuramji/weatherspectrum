import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const HOST = 'https://weatherspectrum.in';
const PUBLIC_DIR = path.resolve(__dirname, '../public');

interface RssItem {
  title: string;
  link: string;
  description: string;
  pubDate: string;
  guid: string;
  category: string;
}

const NOW = new Date().toUTCString();

const items: RssItem[] = [
  {
    title: "Today's Weather & Storm Check: Plain-Language India Forecast Guide",
    link: `${HOST}/`,
    description: 'Simple daily storm check, rain timing, and comfort guidance curated by Retd. Indian Air Force Meteorologist Seetaramjee Kethavarapu (headquartered in Chennai).',
    pubDate: NOW,
    guid: `weatherspectrum-briefing-${new Date().toISOString().split('T')[0]}`,
    category: 'Meteorology'
  },
  {
    title: 'The Polar Wind Vortex: Stratospheric Physics and Global Weather Effects',
    link: `${HOST}/insights/polar-vortex-global-weather/`,
    description: 'Explore the atmospheric physics of the Polar Vortex: stratospheric vs. tropospheric circulation, Sudden Stratospheric Warming (SSW), Rossby waves, and global cold-wave impacts.',
    pubDate: new Date('2026-12-17T00:00:00Z').toUTCString(),
    guid: `${HOST}/insights/polar-vortex-global-weather/`,
    category: 'Atmospheric Dynamics'
  },
  {
    title: "Why North India's Air Turns Toxic Every Winter: The Atmospheric Inversion Chamber",
    link: `${HOST}/insights/why-delhi-air-turns-toxic/`,
    description: 'Explore the atmospheric boundary layer physics behind Delhi and Indo-Gangetic plain winter smog: temperature inversions and calm winds.',
    pubDate: new Date('2026-11-18T00:00:00Z').toUTCString(),
    guid: `${HOST}/insights/why-delhi-air-turns-toxic/`,
    category: 'Air Quality & Environmental Physics'
  },
  {
    title: 'Why Forecasting Tropical Monsoon Rain is So Difficult',
    link: `${HOST}/insights/monsoon-rainfall-forecasting/`,
    description: 'Understanding why global 25 km NWP models struggle with 5 km convective monsoon thunderstorms and coastal sea-breeze convergence across India.',
    pubDate: new Date('2026-11-12T00:00:00Z').toUTCString(),
    guid: `${HOST}/insights/monsoon-rainfall-forecasting/`,
    category: 'Numerical Weather Prediction'
  },
  {
    title: 'How Sea-Breeze Fronts Trigger Afternoon Rain in Chennai, Mumbai & Vizag',
    link: `${HOST}/insights/sea-breeze-coastal-thunderstorms/`,
    description: 'Thermal pressure gradients, convergence zones, and why coastal thunderstorms develop abruptly between 2 PM and 8 PM IST.',
    pubDate: new Date('2027-01-02T00:00:00Z').toUTCString(),
    guid: `${HOST}/insights/sea-breeze-coastal-thunderstorms/`,
    category: 'Coastal Meteorology'
  },
  {
    title: 'How to Read Indian Airport METAR Reports (VIDP, VOMM, VABB, VOBL)',
    link: `${HOST}/insights/how-to-read-metar-aviation-weather/`,
    description: 'Plain-language decoder for ICAO station IDs, wind groups, visibility, runway visual range, cloud layers, temperature/dewpoint, and QNH pressure.',
    pubDate: new Date('2027-01-02T00:00:00Z').toUTCString(),
    guid: `${HOST}/insights/how-to-read-metar-aviation-weather/`,
    category: 'Aviation Meteorology'
  },
  {
    title: 'Heat Index vs Wet-Bulb Temperature: Measuring Summer Heat Stress in India',
    link: `${HOST}/insights/heat-index-wet-bulb-india-summers/`,
    description: 'Why dry 44°C in Rajasthan feels very different from humid 36°C in Chennai or Kolkata, and how evaporative cooling governs human heat tolerance.',
    pubDate: new Date('2027-01-02T00:00:00Z').toUTCString(),
    guid: `${HOST}/insights/heat-index-wet-bulb-india-summers/`,
    category: 'Thermal Comfort & Climate'
  },
  {
    title: "Understanding India's CPCB NAQI Scale: PM2.5, PM10 & Health Categories",
    link: `${HOST}/insights/understanding-cpcb-naqi-pm25/`,
    description: 'Breakpoint reference for India’s official 0–500 National Air Quality Index, sub-index dominance, and how modelled GEOS-CF v2 differs from CAAQMS sensors.',
    pubDate: new Date('2027-01-02T00:00:00Z').toUTCString(),
    guid: `${HOST}/insights/understanding-cpcb-naqi-pm25/`,
    category: 'Air Quality'
  },
  {
    title: 'Bay of Bengal Cyclone Classification, Wind Scales & IMD Port Warning Signals',
    link: `${HOST}/insights/tropical-cyclone-categories-imd-bay-of-bengal/`,
    description: 'Official IMD intensity tiers from Depression to Super Cyclonic Storm, sustained wind definitions, and coastal port signal numbers explained.',
    pubDate: new Date('2027-01-02T00:00:00Z').toUTCString(),
    guid: `${HOST}/insights/tropical-cyclone-categories-imd-bay-of-bengal/`,
    category: 'Tropical Cyclones'
  }
];

const rssXml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Weather Spectrum — Live India Weather Map &amp; Meteorological Briefings</title>
    <link>${HOST}/</link>
    <description>Operational weather forecasts, live precipitation weather map, and daily synoptic meteorological briefings by veteran IAF Meteorologist Seetaramjee Kethavarapu.</description>
    <language>en-in</language>
    <lastBuildDate>${NOW}</lastBuildDate>
    <atom:link href="${HOST}/rss.xml" rel="self" type="application/rss+xml"/>
    ${items.map(item => `
    <item>
      <title><![CDATA[${item.title}]]></title>
      <link>${item.link}</link>
      <guid isPermaLink="${item.guid.startsWith('http') ? 'true' : 'false'}">${item.guid}</guid>
      <description><![CDATA[${item.description}]]></description>
      <category>${item.category}</category>
      <pubDate>${item.pubDate}</pubDate>
      <author>founder@weatherspectrum.in (Seetaramjee Kethavarapu)</author>
    </item>`).join('\n')}
  </channel>
</rss>`;

const outputPath = path.join(PUBLIC_DIR, 'rss.xml');
fs.writeFileSync(outputPath, rssXml.trim() + '\n', 'utf-8');
console.log(`✅ Generated RSS feed with ${items.length} syndicated items at ${outputPath}`);
