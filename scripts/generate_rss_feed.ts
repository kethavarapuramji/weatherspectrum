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
    link: `${HOST}/#daily-meteorological-briefing`,
    description: 'Simple daily storm check, rain timing, and comfort guidance curated by Retd. Indian Air Force Meteorologist Seetaramjee Kethavarapu (headquartered in Chennai).',
    pubDate: NOW,
    guid: `${HOST}/#briefing-${new Date().toISOString().split('T')[0]}`,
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
    title: 'Tracking Bay of Bengal Cyclones: From Tropical Depressions to Severe Storms',
    link: `${HOST}/insights/tracking-bay-of-bengal-cyclones/`,
    description: 'An operational meteorologist guide to tracking tropical cyclones in the North Indian Ocean basin with satellite wind vectors and radar.',
    pubDate: new Date('2026-11-10T00:00:00Z').toUTCString(),
    guid: `${HOST}/insights/tracking-bay-of-bengal-cyclones/`,
    category: 'Tropical Cyclones'
  },
  {
    title: 'Numerical Monsoon Rainfall Forecasting: ECMWF IFS vs Global Models',
    link: `${HOST}/insights/monsoon-rainfall-forecasting/`,
    description: 'Comparing high-resolution ECMWF 0.25° IFS numerical models against regional weather radars for monsoon precipitation forecasting.',
    pubDate: new Date('2026-11-12T00:00:00Z').toUTCString(),
    guid: `${HOST}/insights/monsoon-rainfall-forecasting/`,
    category: 'Numerical Weather Prediction'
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
      <guid isPermaLink="true">${item.guid}</guid>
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
