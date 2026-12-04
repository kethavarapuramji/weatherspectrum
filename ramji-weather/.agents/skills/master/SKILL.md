---
name: master-debugger
description: >-
  MASTER DEBUGGER: Supreme Webpage Debugger and Site Healer for ramji-weather-station.pages.dev and full-stack
  web applications. Triggered by 'debug all', 'master debug', or 'fix site'. Orchestrates 4 parallel agents
  across 8 sub-skills (latex, repeat, data, glossary, links, seo, live, deploy). Executes automated LaTeX
  delimiter healing ($$RI$$, M_{s}, R_{i}), lexical and unit stutter eradication ('wind wind', 'kts kts'),
  WMO physical barometric bounds checking (870-1085 hPa), glossary deduplication, 404 dead link detection,
  Tamil SEO microdata, live DOM verification, and Cloudflare Pages deployment.
---

# 🛠️ MASTER DEBUGGER
**Autonomous Webpage & System Health Orchestrator**  
**Target Project:** `https://ramji-weather-station.pages.dev/`  
**Primary Triggers:** `debug all`, `master debug`, `fix site`  
**Parallel Execution:** 4 Agents concurrently handling 8 specialized sub-skills  
**Fast Model:** `gemini-2.5-flash` | **Science & Precision Model:** `gemini-2.5-pro`

```json
{
  "name": "master-debugger",
  "trigger": ["debug all", "master debug", "fix site"],
  "parallel": true,
  "sub_skills": [
    "latex",
    "repeat",
    "data",
    "glossary",
    "links",
    "seo",
    "live",
    "deploy"
  ],
  "models": {
    "fast": "gemini-2.5-flash",
    "smart": "gemini-2.5-pro"
  }
}
```

---

## ⚡ 4-Agent Parallel Architecture

When triggered with **`debug all`**, **`master debug`**, or **`fix site`**, `master-debugger` coordinates 4 specialized agents running in parallel:

```mermaid
graph TD
    TRIGGER["COMMAND: debug all / master debug"] --> MD[MASTER DEBUGGER ORCHESTRATOR]
    
    MD --> A1[Agent 1: Structural]
    A1 --> S_GLOSS[glossary: Group terms, dedup, regen index.json]
    A1 --> S_LINKS[links: Crawl pages, audit 404s, test HTTP status]
    
    MD --> A2[Agent 2: Content]
    A2 --> S_LATEX[latex: Auto-heal $$RI$$, subscripts, KaTeX CDN]
    A2 --> S_REPEAT[repeat: Annihilate 'wind wind', unit stutters]
    
    MD --> A3[Agent 3: Data]
    A3 --> S_DATA[data: Validate 870-1085 hPa range, CAPE bounds]
    
    MD --> A4[Agent 4: Live]
    A4 --> S_SEO[seo: Tamil keywords, title date, hreflang, sitemap]
    A4 --> S_LIVE[live: Headless DOM inspection, console logs, screenshots]
    
    S_GLOSS & S_LINKS & S_LATEX & S_REPEAT & S_DATA & S_SEO & S_LIVE --> MERGE[MERGE & EVALUATION ENGINE]
    MERGE --> REP[Generate report.txt with file:line issues & diffs]
    REP --> SCORE{Quality Score >= 90?}
    SCORE -->|YES| DEPLOY[deploy: Assemble cleaned/ & Deploy to Cloudflare Pages]
    SCORE -->|NO| HALT[HALT: Flag critical defects for review]
```

---

## 🎯 The 8 Sub-Skills Protocol

### 1. `latex` (Mathematical Typesetting & KaTeX Auto-Healer)
- **Trigger:** `latex`, `$$`, `formula`, `KaTeX`
- **Targets:** `cleaned/**/*.html`, `glossary/**/*.html`, root `*.html`
- **Auto-Fix Transformations:**
  - `\$\$([^$]+)\$\$\s*\$\$\1\$\$` $\implies$ `$$ $1 $$`
  - `\$\$\s*\$\$` $\implies$ `$$`
  - `_\s*\{` $\implies$ `_{`
  - `\s*\}\s*` $\implies$ `}`
  - `M_\s*\{\s*s\s*\}` $\implies$ `M_{s}`
  - `R_\s*\{\s*i\s*\}` $\implies$ `R_{i}`
  - Raw `$$RI$$` bug $\implies$ `$Ri$` or `$$Ri$$`
- **Action:** Read file, apply regex fix, write file, record diff.

---

### 2. `repeat` (DOM Text & Lexical Duplication Annihilator)
- **Trigger:** `repeat`, `duplicate`, `wind wind`
- **Targets:** `cleaned/chennai-weather-today.html` (first), then `cleaned/**/*.html` & root `*.html`
- **Auto-Fix Transformations:**
  - `\b(\w+)(?:\s+\1){2,}` $\implies$ `$1` *(e.g. `wind wind wind wind` $\implies$ `wind`)*
  - `\b(\d+)(?:\s+\1)+` $\implies$ `$1` *(e.g. `200 200 200` $\implies$ `200`)*
  - `(J/kg)(?:\s+\1)+` $\implies$ `$1` *(e.g. `J/kg J/kg` $\implies$ `J/kg`)*
  - `\b(km/h|kts|hPa|mb|°C)\s+\1\b` $\implies$ `$1` *(redundant unit suffixes)*
- **Action:** Auto-fix repetitions while preserving responsive CSS classes and element IDs.

---

### 3. `data` (Meteorological Physical Bounds Sentinel)
- **Trigger:** `pressure`, `CAPE`, `data`, `conflict`
- **Targets:** `cleaned/**/*.html`, `index.html`, `methodology.html`, `app.js`
- **Physical Rules:**
  - **Barometric Pressure:** Disjoint mentions of `870` and `1085 hPa` normalized to `870-1085 hPa` (or `[870\text{--}1085\text{ hPa}]`).
  - **CAPE Range:** Replace `CAPE 1000 1000 J/kg J/kg` with `CAPE >1000 J/kg`.
  - **Temp Units:** Flag unverified `°C` vs `°F` conversions.
  - **Sensor Dropouts:** Flag degenerate `0 0 0` unit occurrences.
- **Model:** `gemini-2.5-pro`

---

### 4. `glossary` (Standardized Reference Terminology)
- **Trigger:** `glossary`, `duplicate term`
- **Targets:** `glossary/*.html`
- **Action:** List files, group by meteorological concept. If duplicates exist, merge content, keep newest timestamp, prune older versions, and regenerate `glossary/index.json`.

---

### 5. `links` (Dead Hyperlink & 404 Sentinel)
- **Trigger:** `404`, `link`, `broken`
- **Targets:** `https://ramji-weather-station.pages.dev/` + local HTML files
- **Action:** Extract internal and external `href` tags, probe with `curl -I`, flag 404s, and record broken links in `report.txt`.

---

### 6. `seo` (Regional Tamil Search Ranking & Microdata)
- **Trigger:** `seo`, `rank`, `tamil`
- **Required Invariants:**
  1. `<title>`: `< 60` characters with current ISO date (`YYYY-MM-DD`).
  2. Primary Tamil Keyword: Must contain ` `.
  3. Multilingual Links: `hreflang="ta"`, `hreflang="en"`, `hreflang="x-default"`.
  4. Sitemap: `sitemap.xml` exists with `<lastmod>` synchronized to today.
  5. Crawlers: `robots.txt` present with sitemap declaration.
  6. Social: `og:image` and `og:locale` tags present.
- **Action:** Compute 0-100 score; auto-patch metadata if score $< 90$.

---

### 7. `live` (Visual DOM & Console Exception Auditor)
- **Trigger:** `live`, `screenshot`, `console`, `check page`
- **Target:** `https://ramji-weather-station.pages.dev/`
- **Action:** Launch browser session, capture full-page desktop & mobile screenshots, audit `console.error` stream for uncaught exceptions, and verify that all KaTeX math blocks render with class `.katex`.

---

### 8. `deploy` (Cloudflare Pages Edge Deployment)
- **Trigger:** `deploy`, `pages`, `wrangler`
- **Prerequisite:** Score $\ge 90$ and `cleaned/` directory assembled.
- **Execution:** `npx wrangler pages deploy cleaned --project-name=ramji-weather-station`
- **Verification:** `curl -I https://ramji-weather-station.pages.dev/` returns `HTTP 200 OK`.

---

## 🚀 One-Command Execution

To trigger the complete 4-agent parallel pipeline and generate `report.txt`:
```bash
python scripts/orchestrate_debug_all.py
```

### Golden Invariants:
- **ALWAYS** `list_files` before applying changes.
- **ALWAYS** `read_file` to verify target text before editing.
- **NEVER** guess or invent file paths.
- **Temperature 0.1** for zero-drift regex operations.
