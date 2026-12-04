---
name: link-checker
description: >-
  Hypermedia, static asset, and route 404 sentinel. Traverses HTML documents, CSS stylesheets,
  JavaScript fetch calls, and sitemaps to detect dead internal relative links, missing media assets
  (WebP images, favicons, fonts), broken DOM anchor hashes (#id), case-sensitivity path mismatches,
  and dead external meteorological API endpoints.
---

# Link Checker Protocol: Dead Link & 404 Sentinel

`link-checker` systematically scans static sites, multi-page web applications, and documentation portals to ensure 100% link integrity, zero 404 errors, and clean asset resolution across local and edge-deployed environments.

---

## 🔍 Anatomy of 404 & Dead Hypermedia Errors

404 errors in multi-page web applications typically originate from four common structural defects:

```mermaid
graph TD
    A[404 Not Found / Asset Failure] --> B1[1. File Extension Mismatch: /about vs /about.html]
    A --> B2[2. OS Case Sensitivity: Windows ignores case; Linux/Cloudflare fails]
    A --> B3[3. Broken Internal Hash Targets: href='#wave-chart' with no matching id]
    A --> B4[4. Preload & Manifest Asset Desync: manifest.json pointing to missing icon]
```

### 1. The Extension vs. Clean URL Mismatch
- **The Defect:** In local development via `file://` or simple servers, `<a href="about">` fails with 404 because `about` (without `.html`) is not a valid file. Conversely, in production edge servers with clean URLs enabled, linking `<a href="about.html">` may cause redirect loops.
- **The Remedy:**
  - For standard static multi-page sites running on both local browsers and Cloudflare Pages:
    - Use clean relative paths with explicit extensions: `<a href="about.html">About</a>`.
    - Configure Cloudflare Pages `wrangler.jsonc` or `_headers` to automatically handle clean URL rewrites without breaking local file preview.

### 2. Operating System Case Sensitivity Mismatches
- **The Defect:** Windows file systems are case-insensitive (`Profile.jpg` resolves for `profile.jpg`). Cloudflare Pages and Linux edge workers are strictly case-sensitive; linking `profile.JPG` or `Thunderstorm_bg.webp` produces a fatal HTTP 404 on deployment.
- **The Remedy:**
  Strict lower-case naming convention across all assets:
  - Files: `profile.jpg`, `thunderstorm_bg.webp`, `thunderstorm_bg_mobile.webp`, `leaflet.css`, `chart.min.js`.
  - Links: Match the exact disk casing byte-for-byte.

### 3. Orphaned DOM Anchor Targets (`#hash`)
- **The Defect:** Navigation bars containing jump links like `<a href="#shipping-marine">` where the corresponding target section was renamed to `id="marine-hub"`, resulting in a dead click.
- **The Remedy:**
  Verify that for every `<a href="#target">`, an element with `id="target"` exists in the same document.

### 4. Manifest & Preload Desynchronization
- **The Defect:**
  - `<link rel="preload" as="image" href="thunderstorm_bg.webp">` when the file was moved or deleted.
  - `manifest.json` referencing `icon-192x192.png` that does not exist in the public directory.
- **The Remedy:**
  Verify every resource declared in `<link rel="preload">`, `<link rel="icon">`, `<link rel="apple-touch-icon">`, and `manifest.json` exists on disk.

---

## 🛠️ Automated Link Auditing Workflow

`link-checker` audits all files using a 4-step discovery procedure:

### Step 1: Scan Internal Page Navigation
Examine all HTML files (`index.html`, `about.html`, `methodology.html`, `sources.html`, `enterprise.html`, `contact.html`, `privacy.html`, `terms.html`):
- Extract all `<a href="...">` attributes.
- If relative path: verify file exists on disk.
- If anchor `#hash`: verify target `id` exists in the target file.

### Step 2: Scan Media & Script Assets
- Extract all `<img src="...">`, `<link href="...">`, `<script src="...">`.
- Verify every local asset exists and matches casing.
- Verify MIME type compatibility (e.g. `.webp`, `.svg`, `.js`, `.css`).

### Step 3: Check External Meteorological API Endpoints
Check live API endpoints for HTTP status:
- Open-Meteo Weather API: `https://api.open-meteo.com/v1/forecast`
- Open-Meteo Marine API: `https://marine-api.open-meteo.com/v1/marine`
- USGS Earthquake Feed: `https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/all_day.geojson`
- Open-Meteo Flood/River API: `https://flood-api.open-meteo.com/v1/flood`
- Ensure no hardcoded endpoints return HTTP 404, 403, or 503.

### Step 4: Verify Canonical & Sitemap Integrity
- `sitemap.xml`: Ensure all `<loc>` entries match actual live pages.
- `robots.txt`: Ensure `Sitemap:` directive points to valid URL.
- `<link rel="canonical">`: Verify canonical URL points to the authoritative domain.

---

## 🛡️ Automated Verification Checklist

Before clearing any release:
- [ ] 100% of internal `<a href="...">` links resolve to existing files.
- [ ] 0 broken hash `#anchor` links in navigation bars or footers.
- [ ] All preloaded WebP images, favicons, and manifest icons exist on disk.
- [ ] No mixed case filename bugs that will break on Cloudflare Pages.
- [ ] All external API endpoints respond with HTTP 200.
