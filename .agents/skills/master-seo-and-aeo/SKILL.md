---
name: master-seo-and-aeo
description: >-
  Master Search Engine Optimization (SEO), Answer Engine Optimization (AEO), and Generative Engine Optimization (GEO) protocol for Antigravity AI Agents.
  Enforces technical SEO audits, dynamic JSON-LD schema generation, Open Graph & Twitter card tags, sitemap/robots automation, content clustering, programatic SEO templating, zero-JavaScript indexing compatibility, and AI citation optimization (ChatGPT, Claude, Perplexity).
---

# 🔍 Master SEO, AEO & GEO Architecture Protocol

This skill codifies the top GitHub agentic SEO standards (`sickn33/agentic-awesome-skills`, `seo-aeo-growth-orchestrator`, `seo-programmatic`), providing full-stack **Search Engine Optimization (SEO)**, **Answer Engine Optimization (AEO)**, and **Generative Engine Optimization (GEO)** for AI-driven applications.

---

## ⚡ 1. Technical SEO & Performance Architecture

### Core Web Vitals Optimization
- **Largest Contentful Paint (LCP) $\le 1.2\text{ s}$:** Preload hero images and critical web fonts (`font-display: swap`).
- **Cumulative Layout Shift (CLS) $= 0.0$:** Always specify explicit `width` and `height` attributes or aspect ratio CSS containers on `<img>`, `<svg>`, and `<iframe>` tags.
- **First Input Delay / INP $\le 50\text{ ms}$:** Zero main-thread blocking JavaScript during page load.

### Crawler & Bot Accessibility
- **Semantic HTML5 Landmarks:** Use `<header>`, `<nav>`, `<main>`, `<article>`, `<section>`, and `<footer>` tags to ensure structural clarity for search crawlers.
- **Clean SSR / Static HTML Output:** Render critical readable content into the initial page DOM. Never rely exclusively on client-side JS hydration to render readable text or metadata.
- **Canonical URLs:** Always include `<link rel="canonical" href="https://example.com/current-path/" />`.

---

## 🏷️ 2. Structured Data & Metadata (JSON-LD & OpenGraph)

### Comprehensive JSON-LD Schema Integration
Every page MUST output validated JSON-LD scripts (`<script type="application/ld+json">`) covering:
- **`WebSite` / `Organization` Schema**: Site name, URL, logo, social profiles (`sameAs`), and `SearchAction` search bar endpoints.
- **`Article` / `TechArticle` / `BlogPosting` Schema**: Headline, author, publisher, datePublished, dateModified, image, and mainEntityOfPage.
- **`FAQPage` Schema**: Formatted question/answer array for Instant Answers & Google Snippets.
- **`SoftwareApplication` / `Product` Schema**: Aggregate ratings, operational system requirements, price, and currency.

### Rich Social & Meta Tags
- **Standard Meta**: `<meta name="description" content="..." />`, `<meta name="keywords" content="..." />`, `<meta name="robots" content="index, follow, max-image-preview:large" />`.
- **OpenGraph Protocol**: `og:title`, `og:description`, `og:type`, `og:url`, `og:image` (1200x630px high-res summary card), `og:site_name`, `og:locale`.
- **Twitter / X Cards**: `twitter:card` (`summary_large_image`), `twitter:title`, `twitter:description`, `twitter:image`, `twitter:site`.

---

## 🤖 3. Answer Engine & Generative Engine Optimization (AEO & GEO)

### Optimizing for AI Search (ChatGPT, Claude, Perplexity, Gemini)
- **Direct Answer Headings (H2 / H3 + TL;DR)**: Place concise 2-sentence direct summary answers directly beneath question-based H2/H3 headings.
- **Entity & Fact Density**: High density of verifiable facts, data tables, metrics, and author attribution. Avoid vague filler or fluff text.
- **Markdown & HTML Table Structures**: Present comparisons and structured dataset breakdowns in native HTML `<table>` or Markdown tables, which are easily ingested by LLM crawlers (PerplexityBot, GPTBot, ClaudeBot).
- **Robots.txt AI Ingestion Rules**: Explicitly manage permissions for search and generative bots (`User-agent: GPTBot`, `User-agent: PerplexityBot`, `User-agent: ClaudeBot`).

---

## 📂 4. Programmatic SEO & Content Clustering

### Content Pillar & Cluster Model
- Organize URLs into clear topical hierarchies (e.g. `/hub/`, `/hub/topic-a/`, `/hub/topic-b/`).
- Build bi-directional internal linking structures between sub-cluster articles and master pillar hubs.

### Automated Sitemap & Robots Protocol
- Dynamic generation of `sitemap.xml` (with `<lastmod>`, `<changefreq>`, and `<priority>`).
- Dynamic `robots.txt` output linking directly to `Sitemap: https://domain.com/sitemap.xml`.
