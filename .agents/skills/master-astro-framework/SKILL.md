---
name: master-astro-framework
description: >-
  Master Astro Framework (v4 / v5) engineering protocol for Antigravity AI Agents.
  Enforces Astro Islands Architecture, zero JS by default, client directives (client:load, client:visible, client:media, client:only), Content Collections with Zod schemas, View Transitions, SSR/Hybrid routing, image optimization (<Image />, <Picture />), dynamic sitemap, and Tailwind/MDX integration.
---

# 🚀 Master Astro Framework & Islands Architecture Protocol

This skill codifies top GitHub agentic Astro standards (`sickn33/agentic-awesome-skills/skills/astro`), guiding Antigravity agents in building ultra-fast, content-driven, zero-JavaScript-by-default web applications using the **Astro Framework**.

---

## 🏝️ 1. Core Architecture & Islands Paradigm

### Zero JavaScript by Default
- Astro renders components to pure static HTML on the server by default. No client JS bundle is shipped unless explicitly hydrated via a `client:*` directive.
- UI components in React, Vue, Svelte, Solid, or Preact should remain purely server-rendered static templates unless interactive client state is mandatory.

### Selective Hydration (`client:*` Directives)
- **`client:load`**: Hydrate immediately on page load (use ONLY for critical above-the-fold UI like navigation drawers or search bars).
- **`client:visible`**: Hydrate only when component enters user viewport (recommended for charts, video embeds, footer widgets).
- **`client:media="(query)"`**: Hydrate only when specified CSS media query matches (e.g. mobile drawer menu).
- **`client:only="react|vue|..."`**: Skip server rendering completely and render exclusively on the client (for complex browser-only canvas or WebGL components).

---

## 📄 2. Content Collections & Type-Safe Schemas

### Structured Data Modeling (`src/content/config.ts`)
- Use Astro **Content Collections** with strict Zod validation for all markdown, MDX, and JSON datasets:
  ```typescript
  import { defineCollection, z } from 'astro:content';

  const blog = defineCollection({
    type: 'content',
    schema: z.object({
      title: z.string(),
      description: z.string().max(160),
      pubDate: z.coerce.date(),
      updatedDate: z.coerce.date().optional(),
      heroImage: z.string().optional(),
      draft: z.boolean().default(false),
      tags: z.array(z.string()),
    }),
  });

  export const collections = { blog };
  ```

---

## 🚀 3. Routing, View Transitions & Performance

### SSR & Hybrid Rendering (`astro.config.mjs`)
- **Static Output (`output: 'static'`)**: Maximum performance, pre-rendering every page into static HTML at build time.
- **Hybrid Output (`output: 'hybrid'`)**: Pre-render by default, but allow specific dynamic routes to opt into server-side rendering (`export const prerender = false`).

### View Transitions & SPA Animation
- Add native smooth SPA-like page transitions without heavy client-side router libraries:
  ```astro
  ---
  import { ViewTransitions } from 'astro:transitions';
  ---
  <head>
    <ViewTransitions />
  </head>
  ```

### Built-in Asset Optimization
- Use Astro's built-in `<Image />` and `<Picture />` components (`astro:assets`) for automated WebP/AVIF compression, responsive `srcset` generation, and zero Cumulative Layout Shift (CLS).

---

## 🛠️ 4. SEO & Integrations Stack
- Combine Astro with `@astrojs/sitemap`, `@astrojs/mdx`, and `@astrojs/tailwind`.
- Generate type-safe RSS feeds via `@astrojs/rss`.
