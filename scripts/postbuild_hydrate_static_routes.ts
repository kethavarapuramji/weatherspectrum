import fs from 'fs';
import path from 'path';

const DIST_DIR = path.resolve('dist');
const INDEX_HTML_PATH = path.join(DIST_DIR, 'index.html');

if (!fs.existsSync(INDEX_HTML_PATH)) {
  console.error('dist/index.html does not exist. Run vite build first.');
  process.exit(1);
}

const indexHtml = fs.readFileSync(INDEX_HTML_PATH, 'utf-8');

// Extract all modulepreload, script, and stylesheet tags from dist/index.html
const assetTags: string[] = [];

// Match <script type="module" ... src="/assets/..."></script>
const scriptMatches = indexHtml.match(/<script type="module" crossorigin src="\/assets\/[^"]+"><\/script>/g);
if (scriptMatches) assetTags.push(...scriptMatches);

// Match <link rel="modulepreload" ... href="/assets/...">
const preloadMatches = indexHtml.match(/<link rel="modulepreload" crossorigin href="\/assets\/[^"]+">/g);
if (preloadMatches) assetTags.push(...preloadMatches);

// Match <link rel="stylesheet" ... href="/assets/...">
const cssMatches = indexHtml.match(/<link rel="stylesheet" crossorigin href="\/assets\/[^"]+">/g);
if (cssMatches) assetTags.push(...cssMatches);

if (assetTags.length === 0) {
  console.warn('No asset tags found in dist/index.html.');
  process.exit(0);
}

const bundleTagsBlock = '\n  <!-- Vite Client SPA Bundle Hydration -->\n  ' + assetTags.join('\n  ') + '\n';

function injectIntoHtmlFile(filePath: string): boolean {
  if (!fs.existsSync(filePath)) return false;
  let html = fs.readFileSync(filePath, 'utf-8');

  // Check if already injected
  if (html.includes('<!-- Vite Client SPA Bundle Hydration -->') || html.includes('type="module" crossorigin src="/assets/index-')) {
    return false;
  }

  // Strip standalone CSS placeholder when full SPA bundle (including CSS) is injected
  html = html.replace('<!-- BLOG_MAIN_CSS -->', '');

  // Inject before </head>
  if (html.includes('</head>')) {
    html = html.replace('</head>', `${bundleTagsBlock}</head>`);
    fs.writeFileSync(filePath, html, 'utf-8');
    return true;
  }
  return false;
}

function injectBlogCssDir(dirPath: string, cssBlock: string): number {
  if (!fs.existsSync(dirPath)) return 0;
  let count = 0;
  for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
    const fullPath = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      count += injectBlogCssDir(fullPath, cssBlock);
    } else if (entry.isFile() && entry.name.endsWith('.html')) {
      const html = fs.readFileSync(fullPath, 'utf-8');
      if (html.includes('<!-- BLOG_MAIN_CSS -->')) {
        fs.writeFileSync(fullPath, html.replace('<!-- BLOG_MAIN_CSS -->', cssBlock), 'utf-8');
        count += 1;
      }
    }
  }
  return count;
}

const cssOnlyTags = cssMatches ? cssMatches.join('\n  ') : '';

const STATIC_CSS_ONLY_DIRS = new Set([
  'insights',
  'about',
  'contact',
  'methodology',
  'data-sources',
  'editorial-policy',
  'privacy',
  'terms',
  'verification',
  'b2b-api',
]);

const SKIP_SPA_INJECTION_DIRS = new Set([
  ...STATIC_CSS_ONLY_DIRS,
  'weathermap',
]);

function processDirectory(dirPath: string): number {
  if (!fs.existsSync(dirPath)) return 0;
  let count = 0;
  const entries = fs.readdirSync(dirPath, { withFileTypes: true });

  for (const entry of entries) {
    const fullPath = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      if (STATIC_CSS_ONLY_DIRS.has(entry.name) && cssOnlyTags) {
        count += injectBlogCssDir(fullPath, cssOnlyTags);
        continue;
      }
      // Standalone E-E-A-T, legal, and map pages have their own complete HTML shells;
      // injecting the SPA bundle overwrites <div id="root"> with the forecast home page.
      if (SKIP_SPA_INJECTION_DIRS.has(entry.name)) continue;
      count += processDirectory(fullPath);
    } else if (entry.isFile() && entry.name.endsWith('.html') && fullPath !== INDEX_HTML_PATH) {
      if (injectIntoHtmlFile(fullPath)) {
        count += 1;
      }
    }
  }
  return count;
}

const totalInjected = processDirectory(DIST_DIR);
console.log(`✅ Injected client SPA bundles into ${totalInjected} static HTML routes in dist/ for full client-side hydration!`);
