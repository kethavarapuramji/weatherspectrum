---
name: live-dom
description: >-
  Visual DOM inspector, headless browser automation, and console exception auditor. Executes live
  browser sessions to capture high-definition screenshots, monitor DevTools console logs for uncaught
  runtime errors and CSP violations, audit Chart.js and Leaflet canvas rendering pipelines, and detect
  responsive layout shifts across mobile, tablet, and desktop viewports.
---

# Live DOM Protocol: Visual Inspection, Screenshot & Console Auditor

`live-dom` is the empirical runtime verification specialist. It launches real headless or subagent browser sessions against web applications to capture visual proof, audit console execution, and guarantee that interactive canvases, charts, and maps render without flaws.

---

## 🎯 Primary Runtime Audit Objectives

```mermaid
graph TD
    A[Launch Browser Runtime] --> B1[1. Console Error Interception: Zero Uncaught Exceptions]
    A --> B2[2. Canvas & Map Verification: Chart.js & Leaflet active buffers]
    A --> B3[3. Responsive Viewport Audits: Mobile 375px, Tablet 768px, Desktop 1440px]
    A --> B4[4. Visual Screenshot Capture: Full-page high-DPI proof artifacts]
```

### 1. Console Exception & CSP Interception
- **Zero-Tolerance Criteria:**
  - `Uncaught TypeError`: Common when querying elements before DOM is ready (`document.getElementById(...) is null`).
  - `Uncaught ReferenceError`: Undefined variables or missing helper libraries.
  - `Content-Security-Policy (CSP) Violations`: Blocked CDN scripts, fonts, inline scripts, or fetch endpoints.
  - `KaTeX Parse Errors`: Malformed LaTeX math syntax.
  - `Unhandled Promise Rejections`: Failed fetch requests or unhandled network errors.

### 2. Canvas & Interactive Map Integrity
- **Chart.js Auditing:**
  - Verify canvases (`#marineWaveChart`, `#hourlyTempChart`, `#dischargeChart`) have active 2D rendering contexts.
  - Ensure previous chart instances are properly destroyed (`chart.destroy()`) before re-instantiating, preventing memory leaks and flicker.
  - Ensure parent containers have explicit heights (`h-64` or `min-h-[250px]`) so Chart.js responsive sizing does not collapse to 0px.
- **Leaflet.js Map Auditing:**
  - Verify `#earthquakeMap` has loaded OpenStreetMap / CartoDB tiles.
  - Check that `map.invalidateSize()` is invoked whenever a hidden tab or section becomes visible.

### 3. Responsive Layout & Horizontal Overflow Auditing
- Verify no unexpected horizontal scrollbar appears (`document.documentElement.scrollWidth <= window.innerWidth`).
- Check touch targets: buttons and tabs must maintain a minimum touch target of $44 \times 44\text{px}$ on mobile screens.

---

## 📸 Automated Screenshot & Diagnostic Capture Protocol

When executing `live-dom`, follow this systematic procedure:

### Step 1: Open Target URL in Headless / Subagent Browser
- Local preview: `http://localhost:8080/` or `http://127.0.0.1:8000/`.
- Production preview: `https://ramji-weather-station.pages.dev/`.

### Step 2: Collect Console Log Stream
- Intercept all `console.error`, `console.warn`, and network failure events:
  ```javascript
  const errors = [];
  page.on('console', msg => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', err => errors.push(err.toString()));
  ```

### Step 3: Trigger Interactive Modules
- Click the Purpose Switcher tabs (General Weather, Marine Hydromet, Seismology, River Basins, Weather Journal).
- Verify that charts re-render smoothly upon tab activation.
- Open an article modal to verify KaTeX math renders dynamically.

### Step 4: Capture Visual Evidence
- Capture high-resolution PNG screenshots:
  1. Desktop view ($1440 \times 900\text{px}$): Hero section, live Doppler radar, and marine chart.
  2. Mobile view ($375 \times 812\text{px}$): Hamburger navigation, city cards, and touch ergonomics.
  3. Methodology page: KaTeX mathematical formulas rendering proof.

---

## 🛡️ Automated Verification Checklist

Before certifying live DOM readiness:
- [ ] Console log contains **0 uncaught exceptions** across all pages and tabs.
- [ ] 0 Content Security Policy (CSP) blocking warnings.
- [ ] Chart.js canvases render non-empty pixel data without collapsing to 0 height.
- [ ] Leaflet map renders tiles with zoom and pan functional.
- [ ] No horizontal layout overflow (`scrollWidth === clientWidth`) across 320px, 375px, 768px, and 1440px viewports.
- [ ] Visual screenshots saved as persistent verification artifacts.
