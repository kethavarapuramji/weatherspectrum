---
name: deploy-fix
description: >-
  Cloudflare Pages production deployment and edge configuration sentinel. Audits and repairs
  Content-Security-Policy (CSP) headers in _headers, configures _routes.json and Cloudflare Pages
  Functions (functions/api/*), validates wrangler.jsonc, ensures clean URL routing without 404s,
  optimizes cache-control headers, and guarantees 100% zero-defect edge deployments.
---

# Deploy Fix Protocol: Cloudflare Pages Edge Deployment Sentinel

`deploy-fix` is the production deployment and edge configuration specialist. It guarantees that static sites and serverless functions deploy to Cloudflare Pages with rock-solid security headers, ultra-fast global edge caching, and zero runtime configuration errors.

---

## ☁️ Cloudflare Pages Production Architecture

```mermaid
graph TD
    A[Source Code Repository] --> B[Wrangler / Cloudflare Direct Upload]
    B --> C1[Static Assets: HTML, WebP, CSS, JS]
    B --> C2[Edge Functions: functions/api/*]
    B --> C3[Edge Config: _headers, _routes.json, wrangler.jsonc]
    C3 --> D[Global Cloudflare Anycast CDN]
```

---

## 🔒 Master `_headers` Configuration

The `_headers` file at the project root dictates edge caching, Content-Security-Policy (CSP), and browser security controls across all global Cloudflare edge data centers.

### Production-Grade `_headers` Template:

```http
# Global Security & CSP for all HTML pages
/*
  X-Frame-Options: SAMEORIGIN
  X-Content-Type-Options: nosniff
  X-XSS-Protection: 1; mode=block
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: accelerometer=(), camera=(), microphone=(), payment=()
  Content-Security-Policy: default-src 'self' data: blob: https:; script-src 'self' 'unsafe-inline' 'unsafe-eval' https: blob: https://*.googlesyndication.com https://*.google.com https://*.doubleclick.net https://cdn.jsdelivr.net; style-src 'self' 'unsafe-inline' https: fonts.googleapis.com https://cdn.jsdelivr.net; font-src 'self' data: https: fonts.gstatic.com https://cdn.jsdelivr.net; img-src 'self' data: blob: https: http: https://*.google.com https://*.doubleclick.net https://*.googlesyndication.com https://*.tile.openstreetmap.org https://*.basemaps.cartocdn.com; connect-src 'self' https: wss: ws: https://*.google.com https://*.doubleclick.net https://*.googlesyndication.com https://*.open-meteo.com https://earthquake.usgs.gov; frame-src 'self' https: https://*.google.com https://*.doubleclick.net https://*.googlesyndication.com; media-src 'self' data: blob: https:;
  Cache-Control: public, max-age=0, must-revalidate

# Immutable Cache for Static WebP Images
/*.webp
  Cache-Control: public, max-age=31536000, immutable

# Immutable Cache for Minified JS and CSS
/*.min.js
  Cache-Control: public, max-age=31536000, immutable
/*.min.css
  Cache-Control: public, max-age=31536000, immutable

# Service Worker & Manifest Short-Lived Cache
/sw.js
  Cache-Control: public, max-age=0, no-cache, no-store, must-revalidate
/manifest.json
  Cache-Control: public, max-age=3600, must-revalidate

# Monetization & SEO Text Assets
/ads.txt
  Content-Type: text/plain; charset=utf-8
  Cache-Control: public, max-age=86400
/robots.txt
  Content-Type: text/plain; charset=utf-8
  Cache-Control: public, max-age=86400
/sitemap.xml
  Content-Type: application/xml; charset=utf-8
  Cache-Control: public, max-age=86400
```

---

## ⚡ Cloudflare Pages Functions & `_routes.json`

When combining static HTML with Pages Functions (e.g. `functions/api/metar.js` proxying live airport weather), use `_routes.json` to prevent unnecessary worker invocations on static assets:

### Optimized `_routes.json`:
```json
{
  "version": 1,
  "include": [
    "/api/*"
  ],
  "exclude": [
    "/",
    "/*.html",
    "/*.css",
    "/*.js",
    "/*.webp",
    "/*.jpg",
    "/*.ico",
    "/*.json",
    "/ads.txt",
    "/robots.txt",
    "/sitemap.xml"
  ]
}
```
*Impact: Zero serverless function invocations are billed for static HTML, images, and stylesheets.*

---

## ⚙️ `wrangler.jsonc` Configuration

Ensure `wrangler.jsonc` (or `wrangler.toml`) contains the correct compatibility settings:

```jsonc
{
  "$schema": "node_modules/wrangler/config-schema.json",
  "name": "ramji-weather-station",
  "pages_build_output_dir": ".",
  "compatibility_date": "2026-10-04",
  "compatibility_flags": [
    "nodejs_compat"
  ]
}
```

---

## 🚀 Pre-Flight Deployment Checklist

Before triggering a production build or Direct Upload:
1. **Asset Completeness:**
   - Confirm `ads.txt` is present at root for Google AdSense verification.
   - Confirm `robots.txt` points to `sitemap.xml`.
   - Confirm `googlecec4dadabc60ab15.html` Google Search Console token is intact.
2. **CSP Verification:**
   - Ensure all third-party CDNs (KaTeX, Leaflet tiles, Google Fonts, AdSense) are whitelisted in `_headers`.
3. **No Uncommitted or Broken Files:**
   - Run `link-checker` and `live-dom` audits to confirm 0 defects.
4. **Deploy Command:**
   ```bash
   # Option 1: Direct Cloudflare Pages Deploy via Wrangler
   npx -y wrangler pages deploy . --project-name=ramji-weather-station

   # Option 2: Direct Upload via Cloudflare Dashboard
   # Drag & drop the project folder directly to pages.cloudflare.com
   ```
