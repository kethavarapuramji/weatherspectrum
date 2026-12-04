function replaceBreadcrumbInHtml(html: string, breadcrumbObj: any): string {
  const schemaRegex = /<script id="schema-graph" type="application\/ld\+json">([\s\S]*?)<\/script>/;
  const match = html.match(schemaRegex);
  if (match) {
    try {
      const graphData = JSON.parse(match[1]);
      if (graphData && Array.isArray(graphData['@graph'])) {
        graphData['@graph'] = graphData['@graph'].map((node: any) => {
          if (node['@type'] === 'BreadcrumbList') {
            return {
              ...node,
              '@id': breadcrumbObj['@id'] || `${breadcrumbObj.itemListElement?.[breadcrumbObj.itemListElement.length - 1]?.item || 'https://weatherspectrum.in/'}#breadcrumb`,
              'itemListElement': breadcrumbObj.itemListElement
            };
          }
          return node;
        });
        const newJson = JSON.stringify(graphData, null, 2);
        return html.replace(schemaRegex, `<script id="schema-graph" type="application/ld+json">\n${newJson}\n</script>`);
      }
    } catch {
      // Fallback
    }
  }
  return html;
}

import fs from 'fs';
import path from 'path';
import { CITIES } from '../src/data/cities';
import { INDIAN_CITIES, IndianCity } from '../src/data/indianCities';
import { BLOG_POSTS, BlogPost } from '../src/data/blogPosts';

const DIST_DIR = path.resolve(import.meta.dirname, '../dist');
const BASE_URL = 'https://weatherspectrum.in';
const INDEXNOW_KEY = '89f2a71bc9d44e5fa2901c87e45b3a12';

function generateMetroSummaryCardsHtml(): string {
  const metros = [
    { name: "New Delhi", slug: "delhi", temp: "26°C", rain: "5%", wind: "8 km/h NW", aqi: "284", aqiCat: "Poor", aqiColor: "#fb923c" },
    { name: "Mumbai", slug: "mumbai", temp: "31°C", rain: "10%", wind: "14 km/h W", aqi: "142", aqiCat: "Moderate", aqiColor: "#facc15" },
    { name: "Chennai", slug: "chennai", temp: "29°C", rain: "35%", wind: "16 km/h NE", aqi: "78", aqiCat: "Satisfactory", aqiColor: "#84cc16" },
    { name: "Bengaluru", slug: "bangalore", temp: "25°C", rain: "20%", wind: "12 km/h E", aqi: "65", aqiCat: "Satisfactory", aqiColor: "#84cc16" },
    { name: "Kolkata", slug: "kolkata", temp: "30°C", rain: "15%", wind: "10 km/h S", aqi: "186", aqiCat: "Moderate", aqiColor: "#facc15" },
    { name: "Hyderabad", slug: "hyderabad", temp: "28°C", rain: "10%", wind: "11 km/h SE", aqi: "112", aqiCat: "Moderate", aqiColor: "#facc15" },
  ];

  return `
    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 0.75rem; margin-bottom: 2rem;">
      ${metros.map(m => `
        <div style="background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.08); border-radius: 12px; padding: 0.85rem; display: flex; flex-direction: column; justify-content: space-between;">
          <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 0.5rem;">
            <div>
              <a href="/weather/${m.slug}/" style="font-weight: 700; color: #ffffff; text-decoration: none; font-size: 0.95rem;" title="${m.name} Weather Today, Rain Radar and Live AQI">${m.name}</a>
              <div style="font-size: 0.72rem; color: #94a3b8;">Live Metro Telemetry</div>
            </div>
            <a href="/aqi/${m.slug}/" style="background: ${m.aqiColor}20; border: 1px solid ${m.aqiColor}50; color: ${m.aqiColor}; font-size: 0.68rem; font-weight: 700; padding: 2px 6px; border-radius: 4px; text-decoration: none;">
              AQI ${m.aqi}
            </a>
          </div>
          <div style="display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 0.5rem;">
            <span style="font-size: 1.4rem; font-weight: 800; color: #38bdf8; font-family: monospace;">${m.temp}</span>
            <span style="font-size: 0.78rem; color: #34d399;">🌧️ ${m.rain}</span>
          </div>
          <div style="display: flex; justify-content: space-between; font-size: 0.72rem; color: #94a3b8; border-top: 1px solid rgba(255,255,255,0.05); padding-top: 0.4rem;">
            <span>💨 ${m.wind}</span>
            <a href="/weather/${m.slug}/" style="color: #00f2fe; text-decoration: none; font-weight: 600;">Radar &rsaquo;</a>
          </div>
        </div>
      `).join('')}
    </div>
  `;
}

function generateCityLinksHtml(): string {
  const regions: ('South' | 'North' | 'West' | 'East' | 'Central' | 'Northeast')[] = [
    'South', 'North', 'West', 'East', 'Central', 'Northeast'
  ];

  return `
    <section style="margin: 2.5rem 0; background: rgba(3, 13, 34, 0.75); border: 1px solid rgba(0, 242, 254, 0.2); border-radius: 14px; padding: 1.5rem;">
      <h2 style="font-size: 1.35rem; font-weight: 700; color: #38bdf8; margin: 0 0 0.5rem 0;">
        📍 Major Indian Cities Covered: Live Rain Radar &amp; AQI Hubs
      </h2>
      <p style="font-size: 0.9rem; color: #94a3b8; margin-bottom: 1.25rem;">
        Select your city below for localized high-definition Doppler weather radar scans, continuous hourly precipitation forecasts, and real-time CPCB Air Quality Index telemetry.
      </p>
      ${regions.map(region => {
        const citiesInRegion = INDIAN_CITIES.filter(c => c.region === region);
        if (citiesInRegion.length === 0) return '';
        return `
          <div style="margin-bottom: 1.25rem;">
            <h3 style="font-size: 0.85rem; font-weight: 700; color: #a5f3fc; text-transform: uppercase; letter-spacing: 0.05em; margin: 0 0 0.6rem 0; border-bottom: 1px solid rgba(255,255,255,0.06); padding-bottom: 0.25rem;">
              ${region} India (${citiesInRegion.length} Cities)
            </h3>
            <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 0.5rem;">
              ${citiesInRegion.map(c => `
                <div style="display: flex; align-items: center; justify-content: space-between; padding: 0.45rem 0.65rem; border-radius: 8px; background: rgba(255,255,255,0.02); border: 1px solid rgba(255,255,255,0.05);">
                  <a href="/weather/${c.slug}/" style="color: #e2e8f0; text-decoration: none; font-size: 0.85rem; font-weight: 500;" title="${c.name} Weather Today, Rain Radar and Live AQI">
                    ${c.name}
                  </a>
                  <span style="font-size: 0.72rem; display: flex; gap: 0.35rem;">
                    <a href="/weather/${c.slug}/" style="color: #00f2fe; text-decoration: none;" title="${c.name} Weather &amp; Rain Radar">Radar</a>
                    <span style="color: #475569;">|</span>
                    <a href="/aqi/${c.slug}/" style="color: #10b981; text-decoration: none;" title="${c.name} Live CPCB AQI">AQI</a>
                  </span>
                </div>
              `).join('')}
            </div>
          </div>
        `;
      }).join('')}
    </section>
  `;
}

function generateSsrAdBannerHtml(): string {
  return '';
}

function generateSsrHtml(city: (typeof CITIES)[0]): string {
  const isHome = city.url === '/';
  const cityName = (city.name === 'All India (Mosaic)' || city.name === 'All India') ? 'India' : city.name.replace(' (Mosaic)', '');
  const isHub = ['cyclone-tracker', 'monsoon-rain-radar', 'aqi-india-ranking'].includes(city.id);
  const isNationalView = isHome || city.state === 'National View' || cityName === 'India' || city.id === 'india';

  let pageTitle = `${cityName} Weather Today: Live Rain Radar, Tomorrow's Forecast & CPCB AQI`;
  let badgeText = 'Live Rain Radar';
  let modelText = 'Atmospheric Matrix';
  let introP = `Check live ${cityName} weather today, weather tomorrow, 10-day forecast, live Doppler rain radar, cyclone tracker, severe weather alerts, and CPCB Air Quality Index (AQI). Aaj ka mausam verified by IAF Meteorologist Seetaramjee Kethavarapu.`;

  if (isHome) {
    pageTitle = `India Weather Today: Live Rain Radar, Tomorrow's Forecast & CPCB AQI`;
    introP = `Check live India weather today, weather tomorrow, 10-day forecast, live Doppler rain radar, cyclone tracker, severe weather alerts, and CPCB Air Quality Index (AQI). Aaj ka mausam verified by IAF Meteorologist Seetaramjee Kethavarapu.`;
  } else if (city.id === 'cyclone-tracker') {
    pageTitle = `⚡ Live Bay of Bengal & Arabian Sea Cyclone Tracker Radar`;
    badgeText = 'Severe Storm Watch';
    introP = `Real-time coastal weather radar tracking for low pressure systems, deep depressions, and tropical cyclones across the Bay of Bengal, Arabian Sea, and East Coast ports.`;
  } else if (city.id === 'monsoon-rain-radar') {
    pageTitle = `🌧️ All India Live Monsoon Rain Radar Scanner`;
    badgeText = 'National Radar Feed';
    introP = `Live national composite rain radar scanner tracking southwest and northeast monsoon cloud bands, convective thunderstorms, and localized rainbursts.`;
  } else if (city.id === 'aqi-india-ranking') {
    pageTitle = `💨 India Live AQI City Rankings & Smog Index`;
    badgeText = 'CPCB Live Feed';
    introP = `Hourly Air Quality Index (AQI) rankings across India's major metropolitan areas and industrial hubs based on Central Pollution Control Board standards.`;
  }

  return `
<div id="root">
  <main class="ssr-weather-container" style="max-width: 1080px; margin: 0 auto; padding: 2rem 1.25rem; font-family: Inter, system-ui, -apple-system, sans-serif; color: #f4f4f5; background: #020712; line-height: 1.6;">
    <header style="margin-bottom: 2rem; border-bottom: 1px solid rgba(255,255,255,0.08); padding-bottom: 1.5rem;">
      <nav aria-label="Navigation" style="display: flex; align-items: center; justify-content: space-between; font-size: 0.85rem; color: #94a3b8; margin-bottom: 0.75rem;">
        <div>
          ${!isHome ? `<a href="/" style="color: #00f2fe; text-decoration: none; padding: 4px 6px;">Weather Spectrum</a> &rsaquo; <span style="color: #cbd5e1; padding: 4px 6px;">${cityName}</span>` : `<a href="/" style="color: #00f2fe; text-decoration: none; font-weight: 700;">Weather Spectrum</a>`}
        </div>
        <a href="/blog/" style="display: inline-flex; align-items: center; gap: 0.35rem; color: #00f2fe; text-decoration: none; font-weight: 700; padding: 4px 10px; border-radius: 8px; background: rgba(0,242,254,0.1); border: 1px solid rgba(0,242,254,0.3);">
          📖 Weather Blog
        </a>
      </nav>
      <!-- Seasonal Alert Bar -->
      <div style="background: rgba(14, 165, 233, 0.1); border: 1px solid rgba(14, 165, 233, 0.3); border-radius: 8px; padding: 0.45rem 0.85rem; margin-bottom: 0.75rem; display: flex; align-items: center; justify-content: space-between; font-size: 0.78rem; flex-wrap: wrap; gap: 0.4rem;">
        <span style="color: #e2e8f0; display: flex; align-items: center; gap: 0.35rem;">
          <span style="color: #38bdf8; font-weight: 700;">⚡ Seasonal Active Hubs:</span>
          <span>Live North Indian Winter Inversion &amp; Coastal Severe Weather</span>
        </span>
        <span style="display: flex; gap: 0.5rem;">
          <a href="/cyclone-tracker/" style="color: #00f2fe; text-decoration: none; font-weight: 600;">⚡ Cyclone Tracker &rsaquo;</a>
          <span style="color: #475569;">|</span>
          <a href="/aqi-india-ranking/" style="color: #facc15; text-decoration: none; font-weight: 600;">💨 Delhi Smog Hub &rsaquo;</a>
        </span>
      </div>

      <!-- Compact E-E-A-T Trust Badge -->
      <div style="display: inline-flex; align-items: center; gap: 0.5rem; padding: 0.25rem 0.65rem; border-radius: 9999px; background: rgba(16, 185, 129, 0.1); border: 1px solid rgba(16, 185, 129, 0.3); color: #6ee7b7; font-size: 0.75rem; font-weight: 600; margin-bottom: 0.75rem;">
        <span style="display: inline-block; width: 6px; height: 6px; border-radius: 50%; background: #10b981;"></span>
        Verified by IAF Meteorologist Seetaramjee Kethavarapu (20 Yrs Service)
      </div>

      <h1 style="font-size: 2.1rem; font-weight: 800; color: #ffffff; letter-spacing: -0.02em; margin: 0 0 0.5rem 0;">
        ${pageTitle}
      </h1>
      <p style="font-size: 1.05rem; color: #94a3b8; margin: 0;">
        ${introP}
      </p>
    </header>

    <!-- Direct Answer / Quick Weather Brief for AI Search Engines & Snippets -->
    <section class="ssr-direct-answer" style="background: rgba(3, 13, 34, 0.75); border: 1px solid rgba(0, 242, 254, 0.2); border-radius: 14px; padding: 1.5rem; margin-bottom: 2rem; box-shadow: 0 8px 30px rgba(0,0,0,0.5);">
      <h2 style="font-size: 1.25rem; font-weight: 700; color: #38bdf8; margin: 0 0 0.75rem 0;">
        ⚡ ${isHome ? 'Live India Rain Radar &amp; Real-Time Weather Tracker' : `Live ${cityName} Rain Radar &amp; Real-Time Weather Tracker`}
      </h2>
      <p style="font-size: 1rem; color: #e2e8f0; margin-bottom: 1.25rem;">
        ${isHome 
          ? 'National composite radar aggregates 97+ weather radar feeds with real-time precipitation tracking, continuous hourly atmospheric models, and continuous sub-district level zoom.' 
          : `${cityName} (${city.state}) is located at coordinates ${city.lat}&deg;N, ${city.lon}&deg;E. The live rain radar scanner monitors approaching precipitation cells, atmospheric pressure dips, and wind shear within a 250km radar radius.`}
      </p>
      
      <!-- Key Telemetry Grid -->
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 0.85rem;">
        <div style="background: rgba(255,255,255,0.03); padding: 0.75rem 1rem; border-radius: 8px; border: 1px solid rgba(255,255,255,0.06);">
          <div style="font-size: 0.75rem; color: #94a3b8; text-transform: uppercase;">Radar Status</div>
          <div style="font-size: 1.05rem; font-weight: 700; color: #10b981;">${badgeText}</div>
        </div>
        <div style="background: rgba(255,255,255,0.03); padding: 0.75rem 1rem; border-radius: 8px; border: 1px solid rgba(255,255,255,0.06);">
          <div style="font-size: 0.75rem; color: #94a3b8; text-transform: uppercase;">CPCB Air Quality</div>
          <div style="font-size: 1.05rem; font-weight: 700; color: #00f2fe;">Monitored Live</div>
        </div>
        <div style="background: rgba(255,255,255,0.03); padding: 0.75rem 1rem; border-radius: 8px; border: 1px solid rgba(255,255,255,0.06);">
          <div style="font-size: 0.75rem; color: #94a3b8; text-transform: uppercase;">State &amp; Region</div>
          <div style="font-size: 1.05rem; font-weight: 700; color: #e2e8f0;">${city.state} (${city.region})</div>
        </div>
        <div style="background: rgba(255,255,255,0.03); padding: 0.75rem 1rem; border-radius: 8px; border: 1px solid rgba(255,255,255,0.06);">
          <div style="font-size: 0.75rem; color: #94a3b8; text-transform: uppercase;">Forecast Engine</div>
          <div style="font-size: 1.05rem; font-weight: 700; color: #a78bfa;">${modelText}</div>
        </div>
      </div>
    </section>

    <!-- Semantic Forecast Schedule Table (Indexed immediately by Googlebot and LLMs) -->
    <section style="margin-bottom: 2.5rem;">
      <!-- 1-Click Major Synoptic Hubs Switcher Pill Bar -->
      <div style="margin-bottom: 1.25rem;">
        <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.5rem; font-size: 0.75rem;">
          <span style="font-weight: 700; color: #00f2fe; text-transform: uppercase; letter-spacing: 0.05em; display: flex; align-items: center; gap: 0.35rem;">
            📍 Live Metro Weather, Rain Radar &amp; AQI Hubs
          </span>
          <span style="color: #94a3b8; font-family: monospace;">Instant City Telemetry</span>
        </div>
        <div style="display: flex; gap: 0.5rem; overflow-x: auto; padding-bottom: 0.4rem;">
          <a href="/weather/delhi/" style="display: inline-flex; align-items: center; gap: 0.4rem; padding: 0.4rem 0.85rem; border-radius: 10px; font-size: 0.8rem; font-weight: 600; text-decoration: none; background: rgba(0,242,254,0.15); border: 1px solid #00f2fe; color: #ffffff; white-space: nowrap;">
            <span style="width: 7px; height: 7px; border-radius: 50%; background: #00f2fe; display: inline-block;"></span> New Delhi
          </a>
          <a href="/weather/mumbai/" style="display: inline-flex; align-items: center; gap: 0.4rem; padding: 0.4rem 0.85rem; border-radius: 10px; font-size: 0.8rem; font-weight: 600; text-decoration: none; background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.1); color: #cbd5e1; white-space: nowrap;">
            <span style="width: 7px; height: 7px; border-radius: 50%; background: #64748b; display: inline-block;"></span> Mumbai
          </a>
          <a href="/weather/chennai/" style="display: inline-flex; align-items: center; gap: 0.4rem; padding: 0.4rem 0.85rem; border-radius: 10px; font-size: 0.8rem; font-weight: 600; text-decoration: none; background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.1); color: #cbd5e1; white-space: nowrap;">
            <span style="width: 7px; height: 7px; border-radius: 50%; background: #64748b; display: inline-block;"></span> Chennai
          </a>
          <a href="/weather/bangalore/" style="display: inline-flex; align-items: center; gap: 0.4rem; padding: 0.4rem 0.85rem; border-radius: 10px; font-size: 0.8rem; font-weight: 600; text-decoration: none; background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.1); color: #cbd5e1; white-space: nowrap;">
            <span style="width: 7px; height: 7px; border-radius: 50%; background: #64748b; display: inline-block;"></span> Bengaluru
          </a>
          <a href="/weather/kolkata/" style="display: inline-flex; align-items: center; gap: 0.4rem; padding: 0.4rem 0.85rem; border-radius: 10px; font-size: 0.8rem; font-weight: 600; text-decoration: none; background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.1); color: #cbd5e1; white-space: nowrap;">
            <span style="width: 7px; height: 7px; border-radius: 50%; background: #64748b; display: inline-block;"></span> Kolkata
          </a>
          <a href="/weather/hyderabad/" style="display: inline-flex; align-items: center; gap: 0.4rem; padding: 0.4rem 0.85rem; border-radius: 10px; font-size: 0.8rem; font-weight: 600; text-decoration: none; background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.1); color: #cbd5e1; white-space: nowrap;">
            <span style="width: 7px; height: 7px; border-radius: 50%; background: #64748b; display: inline-block;"></span> Hyderabad
          </a>
        </div>
      </div>

      <!-- Major Indian Metros Live Synoptic Overview -->
      <section style="margin-bottom: 2.5rem;">
        <h2 style="font-size: 1.35rem; font-weight: 700; color: #ffffff; margin-bottom: 0.35rem;">
          📍 Live Major Indian Metros Weather &amp; Rain Radar Hubs
        </h2>
        <p style="font-size: 0.85rem; color: #94a3b8; margin-bottom: 1rem;">
          ${isHome 
            ? "Real-time atmospheric telemetry, precipitation probabilities, and air quality index across India's key metropolitan economic hubs." 
            : `Live surface weather, temperature forecast, precipitation probability, and wind speed in IST for ${cityName}.`}
        </p>

        ${isHome ? generateMetroSummaryCardsHtml() : ''}
      </section>

    <!-- CPCB Official Air Quality Index (AQI) Health Matrix -->
    <section style="margin-bottom: 2.5rem;">
      <h2 style="font-size: 1.35rem; font-weight: 700; color: #ffffff; margin-bottom: 1rem;">
        💨 National Air Quality Index (AQI) Categorization &amp; Health Advisory for ${cityName}
      </h2>
      <div style="overflow-x: auto; border: 1px solid rgba(255,255,255,0.08); border-radius: 12px; margin-bottom: 1rem;">
        <table style="width: 100%; border-collapse: collapse; text-align: left; font-size: 0.92rem;">
          <thead>
            <tr style="background: rgba(255,255,255,0.04); border-bottom: 1px solid rgba(255,255,255,0.08); color: #94a3b8;">
              <th style="padding: 0.75rem 1rem;">AQI Band</th>
              <th style="padding: 0.75rem 1rem;">Category</th>
              <th style="padding: 0.75rem 1rem;">Health Advisory &amp; Impact (CPCB Standard)</th>
            </tr>
          </thead>
          <tbody>
            <tr style="border-bottom: 1px solid rgba(255,255,255,0.04);">
              <td style="padding: 0.75rem 1rem; font-weight: 700; color: #10b981;">0 – 50</td>
              <td style="padding: 0.75rem 1rem;"><span style="display: inline-block; padding: 2px 8px; border-radius: 4px; background: rgba(16,185,129,0.15); color: #10b981; font-weight: 600;">Good</span></td>
              <td style="padding: 0.75rem 1rem; color: #cbd5e1;">Minimal health impact. Ideal for outdoor exercise and activities.</td>
            </tr>
            <tr style="border-bottom: 1px solid rgba(255,255,255,0.04); background: rgba(255,255,255,0.015);">
              <td style="padding: 0.75rem 1rem; font-weight: 700; color: #84cc16;">51 – 100</td>
              <td style="padding: 0.75rem 1rem;"><span style="display: inline-block; padding: 2px 8px; border-radius: 4px; background: rgba(132,204,22,0.15); color: #84cc16; font-weight: 600;">Satisfactory</span></td>
              <td style="padding: 0.75rem 1rem; color: #cbd5e1;">Minor breathing discomfort to sensitive individuals on prolonged exposure.</td>
            </tr>
            <tr style="border-bottom: 1px solid rgba(255,255,255,0.04);">
              <td style="padding: 0.75rem 1rem; font-weight: 700; color: #facc15;">101 – 200</td>
              <td style="padding: 0.75rem 1rem;"><span style="display: inline-block; padding: 2px 8px; border-radius: 4px; background: rgba(250,204,21,0.15); color: #facc15; font-weight: 600;">Moderate</span></td>
              <td style="padding: 0.75rem 1rem; color: #cbd5e1;">Breathing discomfort for people with asthma, COPD, or cardiac conditions.</td>
            </tr>
            <tr style="border-bottom: 1px solid rgba(255,255,255,0.04); background: rgba(255,255,255,0.015);">
              <td style="padding: 0.75rem 1rem; font-weight: 700; color: #fb923c;">201 – 300</td>
              <td style="padding: 0.75rem 1rem;"><span style="display: inline-block; padding: 2px 8px; border-radius: 4px; background: rgba(251,146,60,0.15); color: #fb923c; font-weight: 600;">Poor</span></td>
              <td style="padding: 0.75rem 1rem; color: #cbd5e1;">Breathing discomfort to most people on prolonged outdoor exposure.</td>
            </tr>
            <tr style="border-bottom: 1px solid rgba(255,255,255,0.04);">
              <td style="padding: 0.75rem 1rem; font-weight: 700; color: #f87171;">301 – 400</td>
              <td style="padding: 0.75rem 1rem;"><span style="display: inline-block; padding: 2px 8px; border-radius: 4px; background: rgba(248,113,113,0.15); color: #f87171; font-weight: 600;">Very Poor</span></td>
              <td style="padding: 0.75rem 1rem; color: #cbd5e1;">Respiratory illness on prolonged exposure. Vulnerable groups should stay indoors.</td>
            </tr>
            <tr>
              <td style="padding: 0.75rem 1rem; font-weight: 700; color: #c084fc;">401 – 500</td>
              <td style="padding: 0.75rem 1rem;"><span style="display: inline-block; padding: 2px 8px; border-radius: 4px; background: rgba(192,132,252,0.15); color: #c084fc; font-weight: 600;">Severe</span></td>
              <td style="padding: 0.75rem 1rem; color: #cbd5e1;">Serious health impacts on healthy individuals and critical threat to sensitive groups.</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p style="font-size: 0.88rem; color: #94a3b8; margin: 0;">
        Telemetry aggregated directly from Central Pollution Control Board (CPCB) continuous monitoring stations tracking PM2.5, PM10, Nitrogen Dioxide, and Carbon Monoxide.
      </p>
    </section>

    <!-- Doppler Radar Reflectivity Guide -->
    <section style="margin-bottom: 2.5rem; background: rgba(255,255,255,0.02); border: 1px solid rgba(255,255,255,0.06); border-radius: 12px; padding: 1.25rem;">
      <h2 style="font-size: 1.25rem; font-weight: 700; color: #38bdf8; margin: 0 0 0.75rem 0;">
        📡 Doppler Weather Radar Reflectivity Scale (dBZ)
      </h2>
      <p style="font-size: 0.95rem; color: #cbd5e1; margin-bottom: 1rem;">
        Radar reflectivity indicates droplet volume and precipitation density within ${cityName}'s 250km scanning perimeter:
      </p>
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 0.75rem; font-size: 0.88rem;">
        <div style="padding: 0.65rem 0.85rem; border-radius: 8px; background: rgba(0,242,254,0.08); border-left: 3px solid #00f2fe;">
          <strong style="color: #00f2fe;">15 – 25 dBZ:</strong> Light drizzle, overcast mist, or scattered virga.
        </div>
        <div style="padding: 0.65rem 0.85rem; border-radius: 8px; background: rgba(16,185,129,0.08); border-left: 3px solid #10b981;">
          <strong style="color: #10b981;">25 – 35 dBZ:</strong> Moderate steady rain or localized monsoon showers.
        </div>
        <div style="padding: 0.65rem 0.85rem; border-radius: 8px; background: rgba(251,146,60,0.08); border-left: 3px solid #fb923c;">
          <strong style="color: #fb923c;">35 – 45 dBZ:</strong> Heavy rainfall, convective thunderheads, and strong wind squalls.
        </div>
        <div style="padding: 0.65rem 0.85rem; border-radius: 8px; background: rgba(239,68,68,0.08); border-left: 3px solid #ef4444;">
          <strong style="color: #ef4444;">50+ dBZ:</strong> Severe cloudburst, hail threat, and cyclonic core downpours.
        </div>
      </div>
    </section>


    <!-- Expert Meteorological Authority Attribution Card -->
    <section style="margin-bottom: 2.5rem; background: rgba(3, 13, 34, 0.6); border: 1px solid rgba(0, 242, 254, 0.15); border-radius: 12px; padding: 1.25rem; display: flex; flex-direction: column; gap: 0.5rem;">
      <div style="font-size: 0.8rem; text-transform: uppercase; letter-spacing: 0.05em; color: #10b981; font-weight: 700;">
        Verified Meteorological Authority
      </div>
      <div style="font-size: 0.95rem; color: #e2e8f0;">
        Architected and curated by <a href="/about/" style="color: #38bdf8; text-decoration: none; font-weight: 700;">Seetaramjee Kethavarapu</a>, veteran Indian Air Force (IAF) Meteorologist with 20 years of operational service in aviation nowcasting, Doppler radar reflectivity, and synoptic tropical cyclone forecasting. <a href="/about/" style="color: #10b981; font-size: 0.85rem; text-decoration: none; margin-left: 0.5rem;">Learn about our meteorological methodology &rsaquo;</a>
      </div>
    </section>

    <!-- Responsive Content Unit -->
    ${generateSsrAdBannerHtml()}

    <!-- Crawlable 97+ Cities HTML Anchor Grid -->
    ${generateCityLinksHtml()}

    <!-- Internal Linking Hubs -->
    <footer style="border-top: 1px solid rgba(255,255,255,0.08); padding-top: 1.5rem; margin-top: 1.5rem;">
      <h3 style="font-size: 0.9rem; color: #94a3b8; text-transform: uppercase; margin-bottom: 0.85rem; letter-spacing: 0.05em;">Major Weather Radars &amp; Intelligence Hubs</h3>
      <div style="display: flex; flex-wrap: wrap; gap: 0.6rem; font-size: 0.88rem; margin-bottom: 1.5rem;">
        <a href="/weather/vizag/" style="display: inline-block; padding: 8px 14px; border-radius: 8px; background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.08); color: #38bdf8; text-decoration: none;">Vizag Weather</a>
        <a href="/weather/chennai/" style="display: inline-block; padding: 8px 14px; border-radius: 8px; background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.08); color: #38bdf8; text-decoration: none;">Chennai Weather</a>
        <a href="/weather/hyderabad/" style="display: inline-block; padding: 8px 14px; border-radius: 8px; background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.08); color: #38bdf8; text-decoration: none;">Hyderabad Weather</a>
        <a href="/weather/bangalore/" style="display: inline-block; padding: 8px 14px; border-radius: 8px; background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.08); color: #38bdf8; text-decoration: none;">Bangalore Weather</a>
        <a href="/weather/mumbai/" style="display: inline-block; padding: 8px 14px; border-radius: 8px; background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.08); color: #38bdf8; text-decoration: none;">Mumbai Weather</a>
        <a href="/weather/delhi/" style="display: inline-block; padding: 8px 14px; border-radius: 8px; background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.08); color: #38bdf8; text-decoration: none;">Delhi Weather</a>
        <a href="/weather/kolkata/" style="display: inline-block; padding: 8px 14px; border-radius: 8px; background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.08); color: #38bdf8; text-decoration: none;">Kolkata Weather</a>
        <a href="/cyclone-tracker/" style="display: inline-block; padding: 8px 14px; border-radius: 8px; background: rgba(0,242,254,0.08); border: 1px solid rgba(0,242,254,0.25); color: #00f2fe; font-weight: 600; text-decoration: none;">⚡ Cyclone Tracker</a>
        <a href="/monsoon-rain-radar/" style="display: inline-block; padding: 8px 14px; border-radius: 8px; background: rgba(16,185,129,0.08); border: 1px solid rgba(16,185,129,0.25); color: #10b981; font-weight: 600; text-decoration: none;">🌧️ Monsoon Radar</a>
        <a href="/aqi-india-ranking/" style="display: inline-block; padding: 8px 14px; border-radius: 8px; background: rgba(250,204,21,0.08); border: 1px solid rgba(250,204,21,0.25); color: #facc15; font-weight: 600; text-decoration: none;">💨 AQI Rankings</a>
      </div>

      <div style="border-top: 1px solid rgba(255,255,255,0.05); padding-top: 1rem; display: flex; flex-wrap: wrap; gap: 0.75rem 1.25rem; font-size: 0.82rem; color: #64748b;">
        <a href="/" style="color: #94a3b8; text-decoration: none;">Home Radar</a>
        <a href="/world/" style="color: #94a3b8; text-decoration: none;">World Radar</a>
        <a href="/about/" style="color: #94a3b8; text-decoration: none;">About</a>
        <a href="/privacy-policy/" style="color: #94a3b8; text-decoration: none;">Privacy Policy</a>
        <a href="/terms-of-service/" style="color: #94a3b8; text-decoration: none;">Terms of Service</a>
        <a href="/contact/" style="color: #94a3b8; text-decoration: none;">Contact Us</a>
      </div>
    </footer>
  </main>
</div>
  `.trim();
}

function generateCityWeatherSsrHtml(city: IndianCity): string {
  const cityName = city.name;
  return `
<div id="root">
  <main class="ssr-weather-container" style="max-width: 1080px; margin: 0 auto; padding: 2rem 1.25rem; font-family: Inter, system-ui, -apple-system, sans-serif; color: #f4f4f5; background: #020712; line-height: 1.6;">
    <header style="margin-bottom: 2rem; border-bottom: 1px solid rgba(255,255,255,0.08); padding-bottom: 1.5rem;">
      <nav aria-label="Navigation" style="display: flex; align-items: center; justify-content: space-between; font-size: 0.85rem; color: #94a3b8; margin-bottom: 0.75rem;">
        <div>
          <a href="/" style="color: #00f2fe; text-decoration: none; padding: 4px 6px;">Weather Spectrum</a> &rsaquo; 
          <a href="/weather/${city.slug}/" style="color: #00f2fe; text-decoration: none; padding: 4px 6px;">${city.region} India</a> &rsaquo; 
          <span style="color: #cbd5e1; padding: 4px 6px;">${cityName}</span>
        </div>
        <div style="display: flex; gap: 0.5rem;">
          <a href="/aqi/${city.slug}/" style="display: inline-flex; align-items: center; gap: 0.35rem; color: #10b981; text-decoration: none; font-weight: 700; padding: 4px 10px; border-radius: 8px; background: rgba(16,185,129,0.1); border: 1px solid rgba(16,185,129,0.3);">
            💨 ${cityName} AQI
          </a>
          <a href="/blog/" style="display: inline-flex; align-items: center; gap: 0.35rem; color: #00f2fe; text-decoration: none; font-weight: 700; padding: 4px 10px; border-radius: 8px; background: rgba(0,242,254,0.1); border: 1px solid rgba(0,242,254,0.3);">
            📖 Weather Blog
          </a>
        </div>
      </nav>
      <h1 style="font-size: 2.1rem; font-weight: 800; color: #ffffff; letter-spacing: -0.02em; margin: 0 0 0.5rem 0;">
        ${cityName} Weather Today: Live Temperature, Rain Radar, 10-Day Forecast &amp; Aaj Ka Mausam
      </h1>
      <p style="font-size: 1.05rem; color: #94a3b8; margin: 0;">
        Real-time Doppler weather radar reflectivity, weather tomorrow, 10-day forecast schedule, and live CPCB Air Quality Index for ${cityName}, ${city.state}.
      </p>
    </header>

    <!-- Leaderboard Unit -->
    ${generateSsrAdBannerHtml()}

    <!-- Live Telemetry Snapshot -->
    <section class="ssr-direct-answer" style="background: rgba(3, 13, 34, 0.75); border: 1px solid rgba(0, 242, 254, 0.2); border-radius: 14px; padding: 1.5rem; margin-bottom: 2rem; box-shadow: 0 8px 30px rgba(0,0,0,0.5);">
      <h2 style="font-size: 1.25rem; font-weight: 700; color: #38bdf8; margin: 0 0 0.75rem 0;">
        ⚡ Live ${cityName} Rain Radar &amp; Real-Time Weather Tracker
      </h2>

      <!-- Google Featured Snippet (Position 0) Direct Answer Callout -->
      <div style="background: rgba(14, 165, 233, 0.12); border-left: 4px solid #00f2fe; padding: 0.85rem 1.15rem; border-radius: 8px; margin-bottom: 1.25rem;">
        <div style="font-size: 0.85rem; font-weight: 700; color: #38bdf8; margin-bottom: 0.35rem;">
          🌧️ Will it rain in ${cityName} today?
        </div>
        <p style="font-size: 0.95rem; color: #f1f5f9; margin: 0; line-height: 1.5;">
          ${cityName} (${city.state}) weather today features an estimated precipitation probability of <strong>${city.region === 'South' ? '30%–45%' : '15%–25%'}</strong> with a gentle daytime breeze and localized cloud clusters. Real-time Doppler composite radar scans monitor approaching precipitation cells and atmospheric pressure dips in real time within a 250km scanning perimeter.
        </p>
      </div>

      <p style="font-size: 0.95rem; color: #cbd5e1; margin-bottom: 1.25rem;">
        ${cityName} is located at coordinates ${city.lat}&deg;N, ${city.lon}&deg;E in the ${city.region} region of India. The Doppler radar scanner monitors cloud reflectivity, precipitation bands, humidity levels, and approaching cyclonic depressions.
      </p>
      
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 0.85rem;">
        <div style="background: rgba(255,255,255,0.03); padding: 0.75rem 1rem; border-radius: 8px; border: 1px solid rgba(255,255,255,0.06);">
          <div style="font-size: 0.75rem; color: #94a3b8; text-transform: uppercase;">Radar Status</div>
          <div style="font-size: 1.05rem; font-weight: 700; color: #10b981;">Doppler HD Live</div>
        </div>
        <div style="background: rgba(255,255,255,0.03); padding: 0.75rem 1rem; border-radius: 8px; border: 1px solid rgba(255,255,255,0.06);">
          <div style="font-size: 0.75rem; color: #94a3b8; text-transform: uppercase;">Air Quality Link</div>
          <a href="/aqi/${city.slug}/" style="font-size: 1.05rem; font-weight: 700; color: #00f2fe; text-decoration: none;">View CPCB AQI &rsaquo;</a>
        </div>
        <div style="background: rgba(255,255,255,0.03); padding: 0.75rem 1rem; border-radius: 8px; border: 1px solid rgba(255,255,255,0.06);">
          <div style="font-size: 0.75rem; color: #94a3b8; text-transform: uppercase;">State &amp; Region</div>
          <div style="font-size: 1.05rem; font-weight: 700; color: #e2e8f0;">${city.state} (${city.region})</div>
        </div>
        <div style="background: rgba(255,255,255,0.03); padding: 0.75rem 1rem; border-radius: 8px; border: 1px solid rgba(255,255,255,0.06);">
          <div style="font-size: 0.75rem; color: #94a3b8; text-transform: uppercase;">NWP Forecast Engine</div>
          <div style="font-size: 1.05rem; font-weight: 700; color: #a78bfa;">Atmospheric Matrix</div>
        </div>
      </div>
    </section>

    <!-- 24-Hour Continuous Hourly Schedule -->
    <!-- 24-Hour Synoptic Atmospheric Summary -->
    <section style="margin-bottom: 2.5rem; background: rgba(3, 13, 34, 0.75); border: 1px solid rgba(0, 242, 254, 0.2); border-radius: 14px; padding: 1.5rem;">
      <h2 style="font-size: 1.35rem; font-weight: 700; color: #38bdf8; margin: 0 0 0.5rem 0;">
        📅 Today's Atmospheric Weather &amp; Tomorrow's Rain Outlook (${cityName})
      </h2>
      <p style="font-size: 0.95rem; color: #e2e8f0; margin-bottom: 0;">
        Live calibrated Doppler radar tracking, surface atmospheric telemetry, and high-resolution numerical forecasting matrix provide continuous nowcasting for ${cityName}. Track live rainbands and severe weather alerts in real-time.
      </p>
    </section>


    <!-- Authority Attribution -->
    <section style="margin-bottom: 2.5rem; background: rgba(3, 13, 34, 0.6); border: 1px solid rgba(0, 242, 254, 0.15); border-radius: 12px; padding: 1.25rem;">
      <div style="font-size: 0.8rem; text-transform: uppercase; letter-spacing: 0.05em; color: #10b981; font-weight: 700; margin-bottom: 0.35rem;">
        Verified Meteorological Authority
      </div>
      <div style="font-size: 0.95rem; color: #e2e8f0;">
        Telemetry calibrated and verified by <a href="/about/" style="color: #38bdf8; text-decoration: none; font-weight: 700;">Seetaramjee Kethavarapu</a>, veteran Indian Air Force (IAF) Meteorologist with 20 years of operational service in aviation nowcasting, Doppler radar reflectivity, and tropical cyclone forecasting.
      </div>
    </section>

    <!-- Navigation Footer -->
    <footer style="border-top: 1px solid rgba(255,255,255,0.08); padding-top: 1.5rem; margin-top: 1.5rem;">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem; flex-wrap: wrap; gap: 0.5rem;">
        <span style="font-size: 0.85rem; color: #94a3b8;">Looking for air pollution and smog data?</span>
        <a href="/aqi/${city.slug}/" style="color: #10b981; font-weight: 600; text-decoration: none; font-size: 0.9rem;">
          View ${cityName} Live CPCB AQI &rsaquo;
        </a>
      </div>
      <div style="display: flex; flex-wrap: wrap; gap: 0.75rem 1.25rem; font-size: 0.82rem; color: #64748b; border-top: 1px solid rgba(255,255,255,0.05); padding-top: 1rem;">
        <a href="/" style="color: #94a3b8; text-decoration: none;">Home Radar</a>
        <a href="/cyclone-tracker/" style="color: #94a3b8; text-decoration: none;">Cyclone Tracker</a>
        <a href="/monsoon-rain-radar/" style="color: #94a3b8; text-decoration: none;">Monsoon Radar</a>
        <a href="/aqi-india-ranking/" style="color: #94a3b8; text-decoration: none;">AQI Rankings</a>
        <a href="/about/" style="color: #94a3b8; text-decoration: none;">About Founder</a>
      </div>
    </footer>
  </main>
</div>
  `.trim();
}

function generateCityAqiSsrHtml(city: IndianCity): string {
  const cityName = city.name;
  return `
<div id="root">
  <main class="ssr-weather-container" style="max-width: 1080px; margin: 0 auto; padding: 2rem 1.25rem; font-family: Inter, system-ui, -apple-system, sans-serif; color: #f4f4f5; background: #020712; line-height: 1.6;">
    <header style="margin-bottom: 2rem; border-bottom: 1px solid rgba(255,255,255,0.08); padding-bottom: 1.5rem;">
      <nav aria-label="Navigation" style="display: flex; align-items: center; justify-content: space-between; font-size: 0.85rem; color: #94a3b8; margin-bottom: 0.75rem;">
        <div>
          <a href="/" style="color: #00f2fe; text-decoration: none; padding: 4px 6px;">Weather Spectrum</a> &rsaquo; 
          <a href="/aqi-india-ranking/" style="color: #10b981; text-decoration: none; padding: 4px 6px;">Air Quality Index</a> &rsaquo; 
          <span style="color: #cbd5e1; padding: 4px 6px;">${cityName}</span>
        </div>
        <div style="display: flex; gap: 0.5rem;">
          <a href="/weather/${city.slug}/" style="display: inline-flex; align-items: center; gap: 0.35rem; color: #00f2fe; text-decoration: none; font-weight: 700; padding: 4px 10px; border-radius: 8px; background: rgba(0,242,254,0.1); border: 1px solid rgba(0,242,254,0.3);">
            🌧️ ${cityName} Rain Radar
          </a>
          <a href="/aqi-india-ranking/" style="display: inline-flex; align-items: center; gap: 0.35rem; color: #facc15; text-decoration: none; font-weight: 700; padding: 4px 10px; border-radius: 8px; background: rgba(250,204,21,0.1); border: 1px solid rgba(250,204,21,0.3);">
            💨 All India AQI Rankings
          </a>
        </div>
      </nav>
      <h1 style="font-size: 2.1rem; font-weight: 800; color: #ffffff; letter-spacing: -0.02em; margin: 0 0 0.5rem 0;">
        ${cityName} AQI Today: Live CPCB Air Quality &amp; PM2.5 Telemetry
      </h1>
      <p style="font-size: 1.05rem; color: #94a3b8; margin: 0;">
        Real-time Central Pollution Control Board (CPCB) continuous ambient Air Quality Index (AQI), PM2.5, PM10, Nitrogen Dioxide, and health advisory recommendations for ${cityName}, ${city.state}.
      </p>
    </header>

    <!-- Leaderboard Unit -->
    ${generateSsrAdBannerHtml()}

    <!-- Live AQI Summary Grid -->
    <section class="ssr-direct-answer" style="background: rgba(3, 13, 34, 0.75); border: 1px solid rgba(16, 185, 129, 0.25); border-radius: 14px; padding: 1.5rem; margin-bottom: 2rem; box-shadow: 0 8px 30px rgba(0,0,0,0.5);">
      <h2 style="font-size: 1.25rem; font-weight: 700; color: #34d399; margin: 0 0 0.75rem 0;">
        💨 ${cityName} Air Pollution &amp; Particulate Matter Snapshot
      </h2>
      <p style="font-size: 1rem; color: #e2e8f0; margin-bottom: 1.25rem;">
        Air Quality telemetry for ${cityName} (${city.state}) is aggregated directly from official CPCB continuous monitoring stations. Values are updated hourly with health recommendations for children, elders, and outdoor athletes.
      </p>
      
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 0.85rem;">
        <div style="background: rgba(255,255,255,0.03); padding: 0.75rem 1rem; border-radius: 8px; border: 1px solid rgba(255,255,255,0.06);">
          <div style="font-size: 0.75rem; color: #94a3b8; text-transform: uppercase;">Monitoring Standard</div>
          <div style="font-size: 1.05rem; font-weight: 700; color: #10b981;">CPCB India</div>
        </div>
        <div style="background: rgba(255,255,255,0.03); padding: 0.75rem 1rem; border-radius: 8px; border: 1px solid rgba(255,255,255,0.06);">
          <div style="font-size: 0.75rem; color: #94a3b8; text-transform: uppercase;">Rain Radar Link</div>
          <a href="/weather/${city.slug}/" style="font-size: 1.05rem; font-weight: 700; color: #00f2fe; text-decoration: none;">View Rain Radar &rsaquo;</a>
        </div>
        <div style="background: rgba(255,255,255,0.03); padding: 0.75rem 1rem; border-radius: 8px; border: 1px solid rgba(255,255,255,0.06);">
          <div style="font-size: 0.75rem; color: #94a3b8; text-transform: uppercase;">State &amp; Region</div>
          <div style="font-size: 1.05rem; font-weight: 700; color: #e2e8f0;">${city.state} (${city.region})</div>
        </div>
        <div style="background: rgba(255,255,255,0.03); padding: 0.75rem 1rem; border-radius: 8px; border: 1px solid rgba(255,255,255,0.06);">
          <div style="font-size: 0.75rem; color: #94a3b8; text-transform: uppercase;">Telemetry Refresh</div>
          <div style="font-size: 1.05rem; font-weight: 700; color: #facc15;">Hourly Live Feed</div>
        </div>
      </div>
    </section>

    <!-- CPCB Official Health Matrix Table -->
    <section style="margin-bottom: 2.5rem;">
      <h2 style="font-size: 1.35rem; font-weight: 700; color: #ffffff; margin-bottom: 1rem;">
        💨 Official CPCB Air Quality Index (AQI) Categorization &amp; Impact
      </h2>
      <div style="overflow-x: auto; border: 1px solid rgba(255,255,255,0.08); border-radius: 12px;">
        <table style="width: 100%; border-collapse: collapse; text-align: left; font-size: 0.92rem;">
          <thead>
            <tr style="background: rgba(255,255,255,0.04); border-bottom: 1px solid rgba(255,255,255,0.08); color: #94a3b8;">
              <th style="padding: 0.75rem 1rem;">AQI Band</th>
              <th style="padding: 0.75rem 1rem;">Category</th>
              <th style="padding: 0.75rem 1rem;">Health Advisory &amp; Impact</th>
            </tr>
          </thead>
          <tbody>
            <tr style="border-bottom: 1px solid rgba(255,255,255,0.04);">
              <td style="padding: 0.75rem 1rem; font-weight: 700; color: #10b981;">0 – 50</td>
              <td style="padding: 0.75rem 1rem;"><span style="display: inline-block; padding: 2px 8px; border-radius: 4px; background: rgba(16,185,129,0.15); color: #10b981; font-weight: 600;">Good</span></td>
              <td style="padding: 0.75rem 1rem; color: #cbd5e1;">Minimal health impact. Clean, fresh air.</td>
            </tr>
            <tr style="border-bottom: 1px solid rgba(255,255,255,0.04); background: rgba(255,255,255,0.015);">
              <td style="padding: 0.75rem 1rem; font-weight: 700; color: #84cc16;">51 – 100</td>
              <td style="padding: 0.75rem 1rem;"><span style="display: inline-block; padding: 2px 8px; border-radius: 4px; background: rgba(132,204,22,0.15); color: #84cc16; font-weight: 600;">Satisfactory</span></td>
              <td style="padding: 0.75rem 1rem; color: #cbd5e1;">Minor breathing discomfort to sensitive individuals.</td>
            </tr>
            <tr style="border-bottom: 1px solid rgba(255,255,255,0.04);">
              <td style="padding: 0.75rem 1rem; font-weight: 700; color: #facc15;">101 – 200</td>
              <td style="padding: 0.75rem 1rem;"><span style="display: inline-block; padding: 2px 8px; border-radius: 4px; background: rgba(250,204,21,0.15); color: #facc15; font-weight: 600;">Moderate</span></td>
              <td style="padding: 0.75rem 1rem; color: #cbd5e1;">Breathing discomfort for people with asthma, heart disease, or children.</td>
            </tr>
            <tr style="border-bottom: 1px solid rgba(255,255,255,0.04); background: rgba(255,255,255,0.015);">
              <td style="padding: 0.75rem 1rem; font-weight: 700; color: #fb923c;">201 – 300</td>
              <td style="padding: 0.75rem 1rem;"><span style="display: inline-block; padding: 2px 8px; border-radius: 4px; background: rgba(251,146,60,0.15); color: #fb923c; font-weight: 600;">Poor</span></td>
              <td style="padding: 0.75rem 1rem; color: #cbd5e1;">Breathing discomfort to most people on prolonged exposure.</td>
            </tr>
            <tr style="border-bottom: 1px solid rgba(255,255,255,0.04);">
              <td style="padding: 0.75rem 1rem; font-weight: 700; color: #f87171;">301 – 400</td>
              <td style="padding: 0.75rem 1rem;"><span style="display: inline-block; padding: 2px 8px; border-radius: 4px; background: rgba(248,113,113,0.15); color: #f87171; font-weight: 600;">Very Poor</span></td>
              <td style="padding: 0.75rem 1rem; color: #cbd5e1;">Respiratory illness on prolonged exposure. Sensitive groups should stay indoors.</td>
            </tr>
            <tr>
              <td style="padding: 0.75rem 1rem; font-weight: 700; color: #c084fc;">401 – 500</td>
              <td style="padding: 0.75rem 1rem;"><span style="display: inline-block; padding: 2px 8px; border-radius: 4px; background: rgba(192,132,252,0.15); color: #c084fc; font-weight: 600;">Severe</span></td>
              <td style="padding: 0.75rem 1rem; color: #cbd5e1;">Critical smog condition. Serious health impact on healthy individuals.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- Authority Attribution -->
    <section style="margin-bottom: 2.5rem; background: rgba(3, 13, 34, 0.6); border: 1px solid rgba(0, 242, 254, 0.15); border-radius: 12px; padding: 1.25rem;">
      <div style="font-size: 0.8rem; text-transform: uppercase; letter-spacing: 0.05em; color: #10b981; font-weight: 700; margin-bottom: 0.35rem;">
        Verified Meteorological Authority
      </div>
      <div style="font-size: 0.95rem; color: #e2e8f0;">
        AQI telemetry analysis overseen by <a href="/about/" style="color: #38bdf8; text-decoration: none; font-weight: 700;">Seetaramjee Kethavarapu</a>, veteran Indian Air Force (IAF) Meteorologist with 20 years of active operational service in atmospheric physics and nowcasting.
      </div>
    </section>

    <!-- Navigation Footer -->
    <footer style="border-top: 1px solid rgba(255,255,255,0.08); padding-top: 1.5rem; margin-top: 1.5rem;">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem; flex-wrap: wrap; gap: 0.5rem;">
        <span style="font-size: 0.85rem; color: #94a3b8;">Looking for precipitation and Doppler radar?</span>
        <a href="/weather/${city.slug}/" style="color: #00f2fe; font-weight: 600; text-decoration: none; font-size: 0.9rem;">
          View ${cityName} Live Rain Radar &rsaquo;
        </a>
      </div>
      <div style="display: flex; flex-wrap: wrap; gap: 0.75rem 1.25rem; font-size: 0.82rem; color: #64748b; border-top: 1px solid rgba(255,255,255,0.05); padding-top: 1rem;">
        <a href="/" style="color: #94a3b8; text-decoration: none;">Home Radar</a>
        <a href="/cyclone-tracker/" style="color: #94a3b8; text-decoration: none;">Cyclone Tracker</a>
        <a href="/monsoon-rain-radar/" style="color: #94a3b8; text-decoration: none;">Monsoon Radar</a>
        <a href="/aqi-india-ranking/" style="color: #94a3b8; text-decoration: none;">AQI Rankings</a>
        <a href="/about/" style="color: #94a3b8; text-decoration: none;">About Founder</a>
      </div>
    </footer>
  </main>
</div>
  `.trim();
}

async function prerender() {
  const templatePath = path.join(DIST_DIR, 'index.html');
  if (!fs.existsSync(templatePath)) {
    console.error('index.html not found in dist. Run vite build first.');
    process.exit(1);
  }

  const baseHtml = fs.readFileSync(templatePath, 'utf-8');
  const coreSitemapUrlMap = new Map<string, string>();
  const citiesSitemapUrlMap = new Map<string, string>();
  const nowIsoDate = new Date().toISOString().split('T')[0];

  // 1. Process Core Hubs (Homepage and Tool Hubs ONLY - Individual cities are handled in Step 2)
  const coreHubs = CITIES.filter(city => city.url === '/' || ['cyclone-tracker', 'monsoon-rain-radar', 'aqi-india-ranking'].includes(city.id));
  for (const city of coreHubs) {
    const isHome = city.url === '/';
    const cityName = city.name === 'All India (Mosaic)' ? 'India' : city.name;
    const isHub = ['cyclone-tracker', 'monsoon-rain-radar', 'aqi-india-ranking'].includes(city.id);

    let title = `${cityName} Weather Today, Tomorrow & 10-Day Forecast | Live Rain Radar & AQI`;
    let description = `Check live ${cityName} weather today, weather tomorrow, 10-day forecast, live Doppler rain radar, cyclone tracker, severe weather alerts, and CPCB Air Quality Index (AQI). Aaj ka mausam verified by IAF Meteorologist Seetaramjee Kethavarapu.`;

    if (isHome) {
      title = `India Weather Today: Live Doppler Rain Radar, 10-Day Forecast & CPCB AQI | Weather Spectrum`;
      description = `Check live India weather today, weather tomorrow, 10-day forecast, live Doppler rain radar, cyclone tracker, severe weather alerts, and CPCB Air Quality Index (AQI). Verified atmospheric telemetry architected by veteran IAF Meteorologist Seetaramjee Kethavarapu.`;
    } else if (city.id === 'cyclone-tracker') {
      title = `⚡ Live Bay of Bengal & Arabian Sea Cyclone Tracker Radar | Weather Spectrum`;
      description = `Real-time live cyclone radar tracking for the Bay of Bengal and Arabian Sea. Track deep depression paths, sea surface winds, coastal landfall alerts, and rainfall intensity.`;
    } else if (city.id === 'monsoon-rain-radar') {
      title = `🌧️ All India Live Monsoon Rain Radar Scanner | Weather Spectrum`;
      description = `Live composite rain radar across India. Track monsoon cloud movements, thunderstorms, lightning alerts, and rainfall intensity in real-time.`;
    } else if (city.id === 'aqi-india-ranking') {
      title = `💨 India Live AQI City Rankings & Air Pollution Index | Weather Spectrum`;
      description = `Real-time CPCB Air Quality Index (AQI) rankings across 97+ Indian cities. Compare PM2.5, PM10, smog levels, cleanest vs most polluted cities.`;
    }

    const canonicalUrl = `${BASE_URL}${city.url}`;

    // Replace Title
    let html = baseHtml.replace(/<title>.*?<\/title>/, `<title>${title}</title>`);
    html = html.replace(/<meta\s+name="description"\s+content="[^"]*"\s*\/?>/, `<meta name="description" content="${description}" />`);
    html = html.replace(/<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/, `<meta property="og:title" content="${title}" />`);
    html = html.replace(/<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/, `<meta property="og:description" content="${description}" />`);
    html = html.replace(/<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/, `<meta property="og:url" content="${canonicalUrl}" />`);

    if (/<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/.test(html)) {
      html = html.replace(/<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/, `<link rel="canonical" href="${canonicalUrl}" />`);
    } else {
      html = html.replace('</head>', `  <link rel="canonical" href="${canonicalUrl}" />\n</head>`);
    }

    const cityBreadcrumbObj = {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      "@id": `${canonicalUrl}#breadcrumb`,
      "itemListElement": [
        {
          "@type": "ListItem",
          "position": 1,
          "name": "Weather Spectrum",
          "item": "https://weatherspectrum.in/"
        },
        {
          "@type": "ListItem",
          "position": 2,
          "name": isHome ? "India Weather Today: Live Rain Radar, Tomorrow's Forecast & CPCB AQI" : `${cityName} Weather Today, Tomorrow & 10-Day Forecast`,
          "item": canonicalUrl
        }
      ]
    };
    if (!isHome) {
      html = replaceBreadcrumbInHtml(html, cityBreadcrumbObj);
    }

    // INJECT SSR STATIC SNAPSHOT INTO <div id="root"></div> - Kept clean for modern React SPA hydration
    // const ssrContent = generateSsrHtml(city);
    // html = html.replace(/<div id="root">[\s\S]*?<\/div>/, ssrContent);

    if (isHome) {
      fs.writeFileSync(templatePath, html);
      coreSitemapUrlMap.set(canonicalUrl.toLowerCase().trim(), `  <url>\n    <loc>${canonicalUrl}</loc>\n    <lastmod>${nowIsoDate}</lastmod>\n    <changefreq>hourly</changefreq>\n    <priority>1.0</priority>\n    <image:image>\n      <image:loc>${BASE_URL}/og-radar-preview.png</image:loc>\n      <image:title>Weather Spectrum Live India Weather Radar Scanner</image:title>\n      <image:caption>Real-time Doppler weather radar reflectivity and continuous hourly forecast across India</image:caption>\n    </image:image>\n  </url>\n`);
    } else {
      const cityDir = path.join(DIST_DIR, city.url || city.id);
      if (!fs.existsSync(cityDir)) {
        fs.mkdirSync(cityDir, { recursive: true });
      }
      fs.writeFileSync(path.join(cityDir, 'index.html'), html);

      if (isHub) {
        coreSitemapUrlMap.set(canonicalUrl.toLowerCase().trim(), `  <url>\n    <loc>${canonicalUrl}</loc>\n    <lastmod>${nowIsoDate}</lastmod>\n    <changefreq>daily</changefreq>\n    <priority>0.9</priority>\n    <image:image>\n      <image:loc>${BASE_URL}/og-radar-preview.png</image:loc>\n      <image:title>${cityName}</image:title>\n    </image:image>\n  </url>\n`);
      } else {
        citiesSitemapUrlMap.set(canonicalUrl.toLowerCase().trim(), `  <url>\n    <loc>${canonicalUrl}</loc>\n    <lastmod>${nowIsoDate}</lastmod>\n    <changefreq>daily</changefreq>\n    <priority>0.8</priority>\n    <image:image>\n      <image:loc>${BASE_URL}/og-radar-preview.png</image:loc>\n      <image:title>${cityName} Weather Radar</image:title>\n    </image:image>\n  </url>\n`);
      }
    }
  }

  // 2. Programmatic SEO Generation for 97+ Indian Cities:
  // Route 1: /weather/[city-slug]/
  // Route 2: /aqi/[city-slug]/
  console.log(`🚀 Prerendering programmatic routes for ${INDIAN_CITIES.length} Indian cities...`);

  for (const city of INDIAN_CITIES) {
    // --- Route 1: /weather/[slug]/ ---
    const weatherCanonical = `${BASE_URL}/weather/${city.slug}/`;
    const weatherTitle = `${city.name} Weather Today, Tomorrow & 10-Day Forecast | Live Rain Radar & AQI`;
    const weatherDesc = `Check live ${city.name} weather today, weather tomorrow, 10-day forecast, live Doppler rain radar, cyclone tracker, severe weather alerts, and CPCB Air Quality Index (AQI). Aaj ka mausam verified by IAF Meteorologist Seetaramjee Kethavarapu.`;

    let weatherHtml = baseHtml;
    weatherHtml = weatherHtml.replace(/<title>.*?<\/title>/, `<title>${weatherTitle}</title>`);
    weatherHtml = weatherHtml.replace(/<meta\s+name="description"\s+content="[^"]*"\s*\/?>/, `<meta name="description" content="${weatherDesc}" />`);
    weatherHtml = weatherHtml.replace(/<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/, `<meta property="og:title" content="${weatherTitle}" />`);
    weatherHtml = weatherHtml.replace(/<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/, `<meta property="og:description" content="${weatherDesc}" />`);
    weatherHtml = weatherHtml.replace(/<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/, `<meta property="og:url" content="${weatherCanonical}" />`);

    if (/<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/.test(weatherHtml)) {
      weatherHtml = weatherHtml.replace(/<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/, `<link rel="canonical" href="${weatherCanonical}" />`);
    } else {
      weatherHtml = weatherHtml.replace('</head>', `  <link rel="canonical" href="${weatherCanonical}" />\n</head>`);
    }

    const weatherBreadcrumbObj = {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      "@id": `${weatherCanonical}#breadcrumb`,
      "itemListElement": [
        {
          "@type": "ListItem",
          "position": 1,
          "name": "Weather Spectrum",
          "item": "https://weatherspectrum.in/"
        },
        {
          "@type": "ListItem",
          "position": 2,
          "name": `${city.state} Weather`,
          "item": `${BASE_URL}/`
        },
        {
          "@type": "ListItem",
          "position": 3,
          "name": `${city.name} Weather Radar`,
          "item": weatherCanonical
        }
      ]
    };
    weatherHtml = replaceBreadcrumbInHtml(weatherHtml, weatherBreadcrumbObj);

    // const weatherSsr = generateCityWeatherSsrHtml(city);
    // weatherHtml = weatherHtml.replace(/<div id="root">[\s\S]*?<\/div>/, weatherSsr);

    const weatherDir = path.join(DIST_DIR, 'weather', city.slug);
    if (!fs.existsSync(weatherDir)) {
      fs.mkdirSync(weatherDir, { recursive: true });
    }
    fs.writeFileSync(path.join(weatherDir, 'index.html'), weatherHtml);

    citiesSitemapUrlMap.set(weatherCanonical.toLowerCase().trim(), `  <url>\n    <loc>${weatherCanonical}</loc>\n    <lastmod>${nowIsoDate}</lastmod>\n    <changefreq>daily</changefreq>\n    <priority>0.85</priority>\n    <image:image>\n      <image:loc>${BASE_URL}/og-radar-preview.png</image:loc>\n      <image:title>${city.name} Weather Radar &amp; Rain Scanner</image:title>\n    </image:image>\n  </url>\n`);

    // --- Route 2: /aqi/[slug]/ ---
    const aqiCanonical = `${BASE_URL}/aqi/${city.slug}/`;
    const aqiTitle = `${city.name} AQI Today: Live CPCB Air Quality & PM2.5 | Weather Spectrum`;
    const aqiDesc = `Live Central Pollution Control Board (CPCB) AQI, PM2.5, PM10, NO2, and SO2 telemetry for ${city.name}, ${city.state}. Real-time health advisory and pollution monitoring.`;

    let aqiHtml = baseHtml;
    aqiHtml = aqiHtml.replace(/<title>.*?<\/title>/, `<title>${aqiTitle}</title>`);
    aqiHtml = aqiHtml.replace(/<meta\s+name="description"\s+content="[^"]*"\s*\/?>/, `<meta name="description" content="${aqiDesc}" />`);
    aqiHtml = aqiHtml.replace(/<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/, `<meta property="og:title" content="${aqiTitle}" />`);
    aqiHtml = aqiHtml.replace(/<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/, `<meta property="og:description" content="${aqiDesc}" />`);
    aqiHtml = aqiHtml.replace(/<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/, `<meta property="og:url" content="${aqiCanonical}" />`);

    if (/<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/.test(aqiHtml)) {
      aqiHtml = aqiHtml.replace(/<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/, `<link rel="canonical" href="${aqiCanonical}" />`);
    } else {
      aqiHtml = aqiHtml.replace('</head>', `  <link rel="canonical" href="${aqiCanonical}" />\n</head>`);
    }

    const aqiBreadcrumbObj = {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      "@id": `${aqiCanonical}#breadcrumb`,
      "itemListElement": [
        {
          "@type": "ListItem",
          "position": 1,
          "name": "Weather Spectrum",
          "item": "https://weatherspectrum.in/"
        },
        {
          "@type": "ListItem",
          "position": 2,
          "name": "India Live AQI Rankings",
          "item": `${BASE_URL}/aqi-india-ranking/`
        },
        {
          "@type": "ListItem",
          "position": 3,
          "name": `${city.name} Live AQI & PM2.5`,
          "item": aqiCanonical
        }
      ]
    };
    aqiHtml = replaceBreadcrumbInHtml(aqiHtml, aqiBreadcrumbObj);

    // const aqiSsr = generateCityAqiSsrHtml(city);
    // aqiHtml = aqiHtml.replace(/<div id="root">[\s\S]*?<\/div>/, aqiSsr);

    const aqiDir = path.join(DIST_DIR, 'aqi', city.slug);
    if (!fs.existsSync(aqiDir)) {
      fs.mkdirSync(aqiDir, { recursive: true });
    }
    fs.writeFileSync(path.join(aqiDir, 'index.html'), aqiHtml);

    // Also mirror to /weather/[slug]/aqi/index.html for complete fail-safe resilience
    const weatherAqiDir = path.join(DIST_DIR, 'weather', city.slug, 'aqi');
    if (!fs.existsSync(weatherAqiDir)) {
      fs.mkdirSync(weatherAqiDir, { recursive: true });
    }
    fs.writeFileSync(path.join(weatherAqiDir, 'index.html'), aqiHtml);

    citiesSitemapUrlMap.set(aqiCanonical.toLowerCase().trim(), `  <url>\n    <loc>${aqiCanonical}</loc>\n    <lastmod>${nowIsoDate}</lastmod>\n    <changefreq>hourly</changefreq>\n    <priority>0.85</priority>\n    <image:image>\n      <image:loc>${BASE_URL}/og-radar-preview.png</image:loc>\n      <image:title>${city.name} Air Quality Index (CPCB AQI)</image:title>\n    </image:image>\n  </url>\n`);
  }

  // Generate physical dist/aqi/index.html as National AQI Rankings Hub so /aqi/ never 404s
  const aqiHubDir = path.join(DIST_DIR, 'aqi');
  if (!fs.existsSync(aqiHubDir)) {
    fs.mkdirSync(aqiHubDir, { recursive: true });
  }
  const aqiRankingSource = path.join(DIST_DIR, 'aqi-india-ranking', 'index.html');
  if (fs.existsSync(aqiRankingSource)) {
    fs.copyFileSync(aqiRankingSource, path.join(aqiHubDir, 'index.html'));
    console.log('✅ Generated physical /aqi/index.html national hub.');
  }

  // 3. Static directory routes
  const staticPages = [
    { dir: 'cyclone-tracker', file: 'cyclone-tracker.html', url: '/cyclone-tracker/', priority: '0.95', changefreq: 'hourly', title: 'Live Bay of Bengal & Arabian Sea Cyclone Tracker — Weather Spectrum' },
    { dir: 'map', file: 'map.html', url: '/map/', priority: '0.9', changefreq: 'daily', title: 'Global Live Doppler Radar & World Weather Map Engine — Weather Spectrum' },
    { dir: 'world', file: 'world.html', url: '/world/', priority: '0.9', changefreq: 'daily', title: 'Live World Weather Radar Scanner' },
    { dir: 'blog', file: 'blog.html', url: '/blog/', priority: '0.9', changefreq: 'daily', title: 'Meteorological Dispatch & Weather Radar Blog' },
    { dir: 'about', file: 'about.html', url: '/about/', priority: '0.7', changefreq: 'weekly', title: 'About Weather Spectrum Meteorological Team' },
    { dir: 'privacy-policy', file: 'privacy-policy.html', url: '/privacy-policy/', priority: '0.7', changefreq: 'weekly', title: 'Privacy Policy' },
    { dir: 'terms-of-service', file: 'terms-of-service.html', url: '/terms-of-service/', priority: '0.7', changefreq: 'weekly', title: 'Terms of Service' },
    { dir: 'contact', file: 'contact.html', url: '/contact/', priority: '0.7', changefreq: 'weekly', title: 'Contact Weather Spectrum' },
  ];

  for (const sp of staticPages) {
    const canonical = `${BASE_URL}${sp.url}`;
    coreSitemapUrlMap.set(canonical.toLowerCase().trim(), `  <url>\n    <loc>${canonical}</loc>\n    <lastmod>${nowIsoDate}</lastmod>\n    <changefreq>${sp.changefreq}</changefreq>\n    <priority>${sp.priority}</priority>\n    <image:image>\n      <image:loc>${BASE_URL}/og-radar-preview.png</image:loc>\n      <image:title>${sp.title.replace(/&/g, '&amp;')}</image:title>\n    </image:image>\n  </url>\n`);

    let sourcePath = path.join(DIST_DIR, sp.file);
    if (!fs.existsSync(sourcePath)) {
      sourcePath = path.resolve(import.meta.dirname, `../public/${sp.file}`);
    }
    if (!fs.existsSync(sourcePath)) {
      sourcePath = path.resolve(import.meta.dirname, `../${sp.file}`);
    }

    if (fs.existsSync(sourcePath)) {
      let pageHtml = fs.readFileSync(sourcePath, 'utf-8');
      pageHtml = pageHtml.replace(/<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/, `<link rel="canonical" href="${canonical}" />`);
      const dirPath = path.join(DIST_DIR, sp.dir);
      if (!fs.existsSync(dirPath)) {
        fs.mkdirSync(dirPath, { recursive: true });
      }
      fs.writeFileSync(path.join(dirPath, 'index.html'), pageHtml);
      console.log(`✅ Generated clean static directory route: ${sp.url}`);
    }
  }

function generateBlogPostSsrHtml(post: BlogPost): string {
  return `
<div id="root">
  <article class="ssr-blog-article" style="max-width: 880px; margin: 0 auto; padding: 2.5rem 1.25rem; color: #f1f5f9; font-family: Inter, system-ui, -apple-system, sans-serif; line-height: 1.75; background: #020712;">
    <!-- Breadcrumbs Navigation -->
    <nav aria-label="Breadcrumb" style="font-size: 0.85rem; color: #94a3b8; margin-bottom: 1.5rem; display: flex; flex-wrap: wrap; gap: 0.5rem; align-items: center;">
      <a href="/" style="color: #00f2fe; text-decoration: none;">Weather Spectrum</a>
      <span>&rsaquo;</span>
      <a href="/blog/" style="color: #00f2fe; text-decoration: none;">Meteorological Dispatches</a>
      <span>&rsaquo;</span>
      <span style="color: #cbd5e1;">${post.category}</span>
    </nav>

    <!-- Article Header -->
    <header style="margin-bottom: 2.5rem; border-bottom: 1px solid rgba(255,255,255,0.08); padding-bottom: 2rem;">
      <div style="display: inline-block; padding: 4px 12px; border-radius: 9999px; background: rgba(0, 242, 254, 0.12); border: 1px solid rgba(0, 242, 254, 0.3); color: #00f2fe; font-size: 0.75rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 1rem;">
        ${post.category} • ${post.readTime}
      </div>
      <h1 style="font-size: 2.2rem; font-weight: 800; color: #ffffff; line-height: 1.25; margin: 0 0 1rem 0; letter-spacing: -0.02em;">
        ${post.title}
      </h1>
      <p style="font-size: 1.15rem; color: #94a3b8; line-height: 1.5; margin: 0 0 1.5rem 0;">
        ${post.subtitle}
      </p>

      <!-- Author Attribution Card -->
      <div style="display: flex; align-items: center; gap: 1rem; padding: 1rem 1.25rem; background: rgba(3, 13, 34, 0.75); border: 1px solid rgba(0, 242, 254, 0.2); border-radius: 12px;">
        <div style="width: 46px; height: 46px; border-radius: 50%; background: #071329; border: 2px solid #00f2fe; display: flex; align-items: center; justify-content: center; font-size: 1.35rem; flex-shrink: 0;">
          🎖️
        </div>
        <div>
          <div style="font-weight: 700; color: #ffffff; font-size: 0.95rem;">${post.author.name}</div>
          <div style="font-size: 0.82rem; color: #00f2fe; font-weight: 500;">${post.author.title}</div>
          <div style="font-size: 0.75rem; color: #64748b; margin-top: 2px;">Published: ${post.publishedDate} ${post.updatedDate ? `• Updated: ${post.updatedDate}` : ''}</div>
        </div>
      </div>
    </header>

    <!-- Key Meteorological Takeaways -->
    ${post.keyTakeaways && post.keyTakeaways.length > 0 ? `
      <section style="background: rgba(16, 185, 129, 0.08); border: 1px solid rgba(16, 185, 129, 0.25); border-radius: 14px; padding: 1.5rem; margin-bottom: 2.5rem; box-shadow: 0 4px 20px rgba(0,0,0,0.3);">
        <h2 style="font-size: 1.15rem; font-weight: 700; color: #34d399; margin: 0 0 0.85rem 0;">
          ⚡ Key Meteorological Takeaways
        </h2>
        <ul style="margin: 0; padding-left: 1.25rem; color: #e2e8f0; font-size: 0.95rem; line-height: 1.65;">
          ${post.keyTakeaways.map(t => `<li style="margin-bottom: 0.4rem;">${t}</li>`).join('')}
        </ul>
      </section>
    ` : ''}

    <!-- Quick Stats Grid -->
    ${post.quickStats && post.quickStats.length > 0 ? `
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 1rem; margin-bottom: 2.5rem;">
        ${post.quickStats.map(s => `
          <div style="background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.08); border-radius: 10px; padding: 1rem; text-align: center;">
            <div style="font-size: 1.6rem; font-weight: 800; color: #38bdf8; font-family: monospace;">${s.value}${s.unit ? `<span style="font-size: 0.9rem; color: #94a3b8; margin-left: 2px;">${s.unit}</span>` : ''}</div>
            <div style="font-size: 0.78rem; color: #94a3b8; text-transform: uppercase; margin-top: 0.25rem;">${s.label}</div>
          </div>
        `).join('')}
      </div>
    ` : ''}

    <!-- Sponsor Banner -->
    ${generateSsrAdBannerHtml()}

    <!-- Article Body Sections -->
    <div class="ssr-article-content" style="font-size: 1.05rem; line-height: 1.8; color: #cbd5e1;">
      ${post.sections.map(section => `
        <section style="margin-bottom: 2.75rem;">
          <h2 style="font-size: 1.5rem; font-weight: 700; color: #38bdf8; margin: 2rem 0 1rem 0; border-bottom: 1px solid rgba(255,255,255,0.06); padding-bottom: 0.5rem;">
            ${section.heading}
          </h2>
          ${section.subheading ? `<h3 style="font-size: 1.15rem; font-weight: 600; color: #a5f3fc; margin: 1rem 0 0.5rem 0;">${section.subheading}</h3>` : ''}
          ${section.paragraphs.map(p => `<p style="margin-bottom: 1.25rem;">${p}</p>`).join('')}

          ${section.keyTable ? `
            <div style="overflow-x: auto; margin: 1.5rem 0; border-radius: 10px; border: 1px solid rgba(255,255,255,0.1);">
              <table style="width: 100%; border-collapse: collapse; font-size: 0.9rem; text-align: left;">
                <thead>
                  <tr style="background: rgba(3, 13, 34, 0.9); color: #38bdf8;">
                    ${section.keyTable.headers.map(h => `<th style="padding: 10px 14px; border-bottom: 1px solid rgba(255,255,255,0.1);">${h}</th>`).join('')}
                  </tr>
                </thead>
                <tbody>
                  ${section.keyTable.rows.map((row, rIdx) => `
                    <tr style="background: ${rIdx % 2 === 0 ? 'rgba(255,255,255,0.02)' : 'transparent'};">
                      ${row.map(cell => `<td style="padding: 9px 14px; border-bottom: 1px solid rgba(255,255,255,0.05); color: #e2e8f0;">${cell}</td>`).join('')}
                    </tr>
                  `).join('')}
                </tbody>
              </table>
              ${section.keyTable.caption ? `<div style="font-size: 0.75rem; color: #94a3b8; padding: 6px 12px; background: rgba(0,0,0,0.3);">${section.keyTable.caption}</div>` : ''}
            </div>
          ` : ''}

          ${section.callout ? `
            <div style="background: rgba(0, 242, 254, 0.08); border-left: 4px solid #00f2fe; padding: 1.2rem; border-radius: 0 10px 10px 0; margin: 1.5rem 0;">
              <strong style="color: #00f2fe; font-size: 0.95rem; display: block; margin-bottom: 0.35rem;">💡 ${section.callout.title}</strong>
              <span style="font-size: 0.92rem; color: #e2e8f0;">${section.callout.text}</span>
            </div>
          ` : ''}

          ${section.formulaBlock ? `
            <div style="background: #020712; border: 1px solid rgba(255,255,255,0.1); border-radius: 10px; padding: 1.2rem; margin: 1.5rem 0; font-family: monospace;">
              <div style="color: #38bdf8; font-size: 0.85rem; font-weight: 700; margin-bottom: 0.5rem;">📐 ${section.formulaBlock.title}</div>
              <div style="color: #facc15; font-size: 1.1rem; padding: 0.5rem; background: rgba(255,255,255,0.03); border-radius: 6px; margin-bottom: 0.5rem;">${section.formulaBlock.formula}</div>
              <div style="color: #94a3b8; font-size: 0.85rem; font-family: sans-serif;">${section.formulaBlock.explanation}</div>
            </div>
          ` : ''}
        </section>
      `).join('')}
    </div>

    <!-- Author Bio Box -->
    <footer style="margin-top: 3.5rem; padding: 2rem; background: rgba(3, 13, 34, 0.75); border: 1px solid rgba(0, 242, 254, 0.25); border-radius: 16px;">
      <h3 style="font-size: 1.2rem; font-weight: 700; color: #ffffff; margin: 0 0 0.5rem 0;">
        About the Author: ${post.author.name}
      </h3>
      <p style="font-size: 0.92rem; color: #00f2fe; margin-bottom: 0.75rem; font-weight: 600;">
        ${post.author.credentials}
      </p>
      <p style="font-size: 0.9rem; color: #cbd5e1; line-height: 1.6; margin: 0 0 1.25rem 0;">
        ${post.author.bio}
      </p>
      <div style="display: flex; gap: 0.75rem; flex-wrap: wrap;">
        <a href="/" style="display: inline-block; padding: 8px 16px; border-radius: 8px; background: #00f2fe; color: #030917; font-weight: 700; text-decoration: none; font-size: 0.85rem;">
          Live Rain Radar Scanner &rsaquo;
        </a>
        <a href="/cyclone-tracker/" style="display: inline-block; padding: 8px 16px; border-radius: 8px; background: rgba(255,255,255,0.08); border: 1px solid rgba(255,255,255,0.15); color: #ffffff; font-weight: 600; text-decoration: none; font-size: 0.85rem;">
          Cyclone Tracker &rsaquo;
        </a>
        <a href="/about/" style="display: inline-block; padding: 8px 16px; border-radius: 8px; background: rgba(255,255,255,0.08); border: 1px solid rgba(255,255,255,0.15); color: #ffffff; font-weight: 600; text-decoration: none; font-size: 0.85rem;">
          Founder Biography &rsaquo;
        </a>
      </div>
    </footer>

    <!-- Internal Linking Footer -->
    <div style="margin-top: 2rem; border-top: 1px solid rgba(255,255,255,0.06); padding-top: 1.5rem; display: flex; flex-wrap: wrap; gap: 0.75rem 1.25rem; font-size: 0.85rem;">
      <a href="/" style="color: #38bdf8; text-decoration: none;">Live India Radar</a>
      <a href="/world/" style="color: #38bdf8; text-decoration: none;">World Weather</a>
      <a href="/aqi-india-ranking/" style="color: #38bdf8; text-decoration: none;">AQI Rankings</a>
      <a href="/monsoon-rain-radar/" style="color: #38bdf8; text-decoration: none;">Monsoon Radar</a>
      <a href="/privacy-policy/" style="color: #94a3b8; text-decoration: none;">Privacy Policy</a>
      <a href="/contact/" style="color: #94a3b8; text-decoration: none;">Contact Us</a>
    </div>
  </article>
</div>
  `.trim();
}

  // 4. SSR Blog Articles
  for (const post of BLOG_POSTS) {
    const articleCanonical = `${BASE_URL}/blog/${post.slug}/`;
    coreSitemapUrlMap.set(articleCanonical.toLowerCase().trim(), `  <url>\n    <loc>${articleCanonical}</loc>\n    <lastmod>${post.updatedDate || post.publishedDate}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.85</priority>\n    <image:image>\n      <image:loc>${BASE_URL}/og-radar-preview.png</image:loc>\n      <image:title>${post.title.replace(/&/g, '&amp;')}</image:title>\n    </image:image>\n  </url>\n`);

    const articleDir = path.join(DIST_DIR, 'blog', post.slug);
    if (!fs.existsSync(articleDir)) {
      fs.mkdirSync(articleDir, { recursive: true });
    }

    let articleHtml = baseHtml;
    const articleTitle = `${post.title} | Weather Spectrum Blog`;
    const articleDesc = post.excerpt;

    articleHtml = articleHtml.replace(/<title>.*?<\/title>/, `<title>${articleTitle}</title>`);
    articleHtml = articleHtml.replace(/<meta\s+name="description"\s+content="[^"]*"\s*\/?>/, `<meta name="description" content="${articleDesc}" />`);
    articleHtml = articleHtml.replace(/<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/, `<meta property="og:title" content="${articleTitle}" />`);
    articleHtml = articleHtml.replace(/<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/, `<meta property="og:description" content="${articleDesc}" />`);
    articleHtml = articleHtml.replace(/<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/, `<meta property="og:url" content="${articleCanonical}" />`);
    articleHtml = articleHtml.replace(/<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/, `<link rel="canonical" href="${articleCanonical}" />`);

    const blogPostingSchema = {
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      "headline": post.title,
      "description": post.excerpt,
      "datePublished": post.publishedDate,
      "dateModified": post.updatedDate || post.publishedDate,
      "author": {
        "@type": "Person",
        "name": post.author.name,
        "jobTitle": post.author.title,
        "description": post.author.credentials
      },
      "publisher": {
        "@type": "Organization",
        "name": "Weather Spectrum",
        "url": BASE_URL,
        "logo": `${BASE_URL}/og-radar-preview.png`
      },
      "mainEntityOfPage": {
        "@type": "WebPage",
        "@id": articleCanonical
      }
    };

    articleHtml = articleHtml.replace(
      '</head>',
      `  <script type="application/ld+json">\n${JSON.stringify(blogPostingSchema, null, 2)}\n</script>\n</head>`
    );

    // Inject complete semantic article SSR HTML and remove conflicting noscript
    const articleSsr = generateBlogPostSsrHtml(post);
    articleHtml = articleHtml.replace(/<div id="root">[\s\S]*?<\/div>/, articleSsr);
    articleHtml = articleHtml.replace(/<noscript>[\s\S]*?<\/noscript>/, '');

    fs.writeFileSync(path.join(articleDir, 'index.html'), articleHtml);
    console.log(`✅ Generated clean static blog article route: /blog/${post.slug}/`);
  }

  // 5. Generate Split Sitemaps: /sitemap-core.xml and /sitemap-cities.xml
  const publicDir = path.resolve(import.meta.dirname, '../public');
  const rootDir = path.resolve(import.meta.dirname, '..');

  const coreUrls = Array.from(coreSitemapUrlMap.values()).join('');
  const sitemapCoreXml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${coreUrls}</urlset>`;

  const citiesUrls = Array.from(citiesSitemapUrlMap.values()).join('');
  const sitemapCitiesXml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${citiesUrls}</urlset>`;

  const sitemapIndexXml = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <sitemap>
    <loc>${BASE_URL}/sitemap-core.xml</loc>
    <lastmod>${nowIsoDate}</lastmod>
  </sitemap>
  <sitemap>
    <loc>${BASE_URL}/sitemap-cities.xml</loc>
    <lastmod>${nowIsoDate}</lastmod>
  </sitemap>
</sitemapindex>
`;

  // Write sitemap-core.xml
  fs.writeFileSync(path.join(DIST_DIR, 'sitemap-core.xml'), sitemapCoreXml);
  if (fs.existsSync(publicDir)) fs.writeFileSync(path.join(publicDir, 'sitemap-core.xml'), sitemapCoreXml);
  fs.writeFileSync(path.join(rootDir, 'sitemap-core.xml'), sitemapCoreXml);

  // Write sitemap-cities.xml
  fs.writeFileSync(path.join(DIST_DIR, 'sitemap-cities.xml'), sitemapCitiesXml);
  if (fs.existsSync(publicDir)) fs.writeFileSync(path.join(publicDir, 'sitemap-cities.xml'), sitemapCitiesXml);
  fs.writeFileSync(path.join(rootDir, 'sitemap-cities.xml'), sitemapCitiesXml);

  // Write sitemap_index.xml
  fs.writeFileSync(path.join(DIST_DIR, 'sitemap_index.xml'), sitemapIndexXml);
  if (fs.existsSync(publicDir)) fs.writeFileSync(path.join(publicDir, 'sitemap_index.xml'), sitemapIndexXml);
  fs.writeFileSync(path.join(rootDir, 'sitemap_index.xml'), sitemapIndexXml);

  // Write sitemap.xml as a copy of the index for backwards compatibility
  fs.writeFileSync(path.join(DIST_DIR, 'sitemap.xml'), sitemapIndexXml);
  if (fs.existsSync(publicDir)) fs.writeFileSync(path.join(publicDir, 'sitemap.xml'), sitemapIndexXml);
  fs.writeFileSync(path.join(rootDir, 'sitemap.xml'), sitemapIndexXml);

  console.log(`✅ Generated split sitemaps: /sitemap-core.xml (${coreSitemapUrlMap.size} URLs), /sitemap-cities.xml (${citiesSitemapUrlMap.size} URLs), /sitemap_index.xml, and /sitemap.xml`);

  // 6. Generate RSS 2.0 Feed for Google News Publisher Center & Syndication
  const rssXml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Weather Spectrum — Meteorological Dispatch &amp; Radar Analysis</title>
    <link>${BASE_URL}/</link>
    <description>Authoritative meteorological analyses, live Doppler radar reflectivity guides, cyclone tracking, and seasonal monsoon dynamics by Veteran IAF Meteorologist Seetaramjee Kethavarapu.</description>
    <language>en-IN</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
    <atom:link href="${BASE_URL}/rss.xml" rel="self" type="application/rss+xml" />
    <image>
      <url>${BASE_URL}/og-radar-preview.png</url>
      <title>Weather Spectrum</title>
      <link>${BASE_URL}/</link>
    </image>
${BLOG_POSTS.map(post => `    <item>
      <title>${post.title.replace(/&/g, '&amp;')}</title>
      <link>${BASE_URL}/blog/${post.slug}/</link>
      <guid isPermaLink="true">${BASE_URL}/blog/${post.slug}/</guid>
      <pubDate>${new Date(post.publishedDate).toUTCString()}</pubDate>
      <description>${post.excerpt.replace(/&/g, '&amp;')}</description>
      <author>contact@weatherspectrum.in (${post.author.name})</author>
      <category>${post.category.replace(/&/g, '&amp;')}</category>
    </item>`).join('\n')}
  </channel>
</rss>
`;
  fs.writeFileSync(path.join(DIST_DIR, 'rss.xml'), rssXml);
  if (fs.existsSync(publicDir)) fs.writeFileSync(path.join(publicDir, 'rss.xml'), rssXml);
  fs.writeFileSync(path.join(rootDir, 'rss.xml'), rssXml);
  console.log('✅ Generated /rss.xml for Google News Publisher Center & feed syndication.');

  // 7. IndexNow verification key file
  const indexNowFile = `${INDEXNOW_KEY}.txt`;
  fs.writeFileSync(path.join(DIST_DIR, indexNowFile), INDEXNOW_KEY);

  // 7. Robots.txt with split sitemaps references
  const robotsTxt = `User-agent: *
Allow: /
Disallow: /functions/
Disallow: /api/

User-agent: Mediapartners-Google
Allow: /

User-agent: Googlebot
Allow: /
Disallow: /functions/
Disallow: /api/

User-agent: Bingbot
Allow: /
Disallow: /functions/
Disallow: /api/

User-agent: Applebot
Allow: /

User-agent: Google-Extended
Allow: /

# AI Search & LLM Crawlers
User-agent: GPTBot
Allow: /

User-agent: ChatGPT-User
Allow: /

User-agent: ClaudeBot
Allow: /

User-agent: PerplexityBot
Allow: /

Host: ${BASE_URL}
Sitemap: ${BASE_URL}/sitemap.xml
Sitemap: ${BASE_URL}/sitemap_index.xml
Sitemap: ${BASE_URL}/sitemap-core.xml
Sitemap: ${BASE_URL}/sitemap-cities.xml
`;
  fs.writeFileSync(path.join(DIST_DIR, 'robots.txt'), robotsTxt);
  if (fs.existsSync(publicDir)) fs.writeFileSync(path.join(publicDir, 'robots.txt'), robotsTxt);
  fs.writeFileSync(path.join(rootDir, 'robots.txt'), robotsTxt);
  console.log('✅ Generated /robots.txt with split sitemaps references.');

  // 8. Copy public/_redirects to dist/_redirects
  const publicRedirects = path.join(publicDir, '_redirects');
  if (fs.existsSync(publicRedirects)) {
    fs.copyFileSync(publicRedirects, path.join(DIST_DIR, '_redirects'));
    console.log('✅ Synchronized public/_redirects to dist/_redirects.');
  }
}

prerender().catch(console.error);
