---
name: seo-tamil
description: >-
  Regional Tamil language Search Engine Optimization (SEO), Answer Engine Optimization (AEO), and
  multilingual Schema.org microdata architect. Elevates organic ranking across Tamil Nadu, Chennai,
  and South India for high-intent weather, cyclone, marine, and river flood search queries, crafts
  JSON-LD structured data (WeatherForecast, SpecialAnnouncement, LiveBlogPosting), and optimizes
  OpenGraph and Google Discover readiness.
---

# SEO Tamil Protocol: Regional Ranking & Multilingual Authority

`seo-tamil` is engineered to secure top organic search rankings on Google, Bing, and AI Answer Engines (Perplexity, ChatGPT Search, Google AI Overviews) for Tamil Nadu, Chennai, and South Indian meteorological search queries.

---

## 🎯 Target High-Intent Tamil Weather Search Lexicon

Search queries across Tamil Nadu spike dramatically during Monsoon (NEM/SWM) and cyclone events. `seo-tamil` injects and optimizes authentic, non-transliterated Tamil terminology:

| High-Intent Tamil Keyword | English Meaning | Primary Operational Domain | Target Search Intent |
|---|---|---|---|
| ** ** | Chennai Weather | Hyper-Local Urban Forecast | Daily commute, airport status |
| **  ** | Today's Weather Report | Daily Weather Bulletin | Morning forecast lookup |
| **  ** | Rain Warning Tamil Nadu | Severe Weather Alerts | School/college holiday, travel alert |
| **  / ** | Cyclone Warning / Status | Marine & Coastal Radar | Bay of Bengal cyclone track |
| **  ** | Low Pressure Depression | Monsoon & Synoptic Dossiers | Meteorological storm tracking |
| **  ** | Cauvery River Inflow | River Basin Hydrology | Dam levels, Mettur barrage discharge |
| **   / ** | Ocean Wave Swell / Kallakkadal | Marine & Shipping Port Safety | Port operations, fishermen safety |
| **   ** | Wind Speed and Direction | Aviation & Port METAR | Pilot operations, marine anchorage |

---

## 🏗️ Multilingual Meta & OpenGraph Architecture

To achieve regional dominance without alienating national/international shipping users, enforce a dual-language (Tamil + English) meta configuration:

### 1. Document Title & Description
```html
<title>  &amp; Live Doppler Radar — The Weather Compass</title>
<meta name="title" content="  &amp; Live Doppler Radar — The Weather Compass" />
<meta name="description" content="  : Doppler Radar  ,  ,   METAR  ,   &amp; 81    ." />
```

### 2. High-Yield Keywords Tag
```html
<meta name="keywords" content=" ,  ,  ,  , Chennai weather live, Doppler radar India, The Weather Compass, Tamil Nadu rain forecast, METAR Chennai airport, Bay of Bengal cyclone track, Kallakkadal swell warning, Cauvery river discharge, Kethavarapu Ramji" />
```

### 3. OpenGraph & Social Protocols
```html
<meta property="og:locale" content="ta_IN" />
<meta property="og:locale:alternate" content="en_IN" />
<meta property="og:site_name" content="The Weather Compass —   " />
<meta property="og:title" content="  &amp; Live Doppler Radar — The Weather Compass" />
<meta property="og:description" content=" Doppler Radar,   ,     ." />
<meta property="og:image" content="https://ramji-weather-station.pages.dev/thunderstorm_bg.webp" />
<meta property="og:image:type" content="image/webp" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
```

---

## 📜 JSON-LD Schema.org Structured Data

Inject comprehensive, valid JSON-LD schemas into `<head>` to trigger Google Rich Results and AI Overview citations:

### 1. WeatherForecast & LiveBlogPosting Schema
```html
<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": "https://ramji-weather-station.pages.dev/#website",
      "url": "https://ramji-weather-station.pages.dev/",
      "name": "The Weather Compass",
      "description": "Earth, Marine Hydromet & Seismological Intelligence Portal",
      "inLanguage": ["ta-IN", "en-IN"]
    },
    {
      "@type": "SpecialAnnouncement",
      "@id": "https://ramji-weather-station.pages.dev/#announcement",
      "name": "    ",
      "text": "        .",
      "category": "https://www.wikidata.org/wiki/Q1160307",
      "datePosted": "2026-10-04T00:00:00+05:30",
      "spatialCoverage": {
        "@type": "Place",
        "name": "Chennai, Tamil Nadu, India",
        "geo": {
          "@type": "GeoCoordinates",
          "latitude": "13.0827",
          "longitude": "80.2707"
        }
      }
    },
    {
      "@type": "Organization",
      "@id": "https://ramji-weather-station.pages.dev/#organization",
      "name": "The Weather Compass",
      "url": "https://ramji-weather-station.pages.dev/",
      "logo": "https://ramji-weather-station.pages.dev/profile.jpg",
      "founder": {
        "@type": "Person",
        "name": "Kethavarapu Ramji",
        "jobTitle": "Chief Meteorological & Systems Analyst"
      }
    }
  ]
}
</script>
```

---

## 🎨 Tamil Typography & Core Web Vitals Optimization

Tamil script contains tall ascenders, descenders, and compound glyphs (e.g. ``, ``). If unoptimized, it causes Cumulative Layout Shift (CLS) when fonts swap.

### Optimization Rules:
1. **Font Stack:**
   ```css
   font-family: 'Mukta Malar', 'Noto Sans Tamil', system-ui, -apple-system, sans-serif;
   ```
2. **Line Height Safety Buffer:**
   Always use a minimum `line-height: 1.6` for Tamil text to prevent ascender clipping and multi-line collision.
3. **Font Display Swap:**
   Use `font-display: swap;` in `@font-face` or Google Font links to eliminate render-blocking delays.

---

## 🛡️ Automated Verification Checklist

Before clearing regional SEO:
- [ ] Primary Tamil keywords present in title, meta description, and H1/H2 tags.
- [ ] OpenGraph tags include both `ta_IN` and `en_IN`.
- [ ] JSON-LD schema validates with 0 errors on Google Rich Results Test.
- [ ] Tamil text renders cleanly without character box fallbacks (tofu `▯`) or clipped descenders.
- [ ] Cumulative Layout Shift (CLS) remains strictly $< 0.05$.
