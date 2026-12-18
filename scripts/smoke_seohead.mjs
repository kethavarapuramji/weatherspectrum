// Runtime smoke test for src/services/seoHeadManager.ts.
// Run from the repo root:  node scripts/smoke_seohead.mjs
// (Node >= 22.6 type-stripping imports the .ts source directly.)
// Uses a minimal DOM shim covering exactly the surface the module touches.

import assert from 'node:assert';

// ---------- Minimal DOM shim ----------
class El {
  constructor(tag) {
    this.tagName = String(tag).toUpperCase();
    this.attrs = {};
    this.children = [];
    this.textContent = '';
  }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  appendChild(c) { this.children.push(c); return c; }
  get id() { return this.attrs.id || ''; }
  set id(v) { this.attrs.id = v; }
  get type() { return this.attrs.type || ''; }
  set type(v) { this.attrs.type = v; }
}

function makeDocument() {
  const head = new El('head');
  let title = '';
  const doc = {
    head,
    createElement: (tag) => new El(tag),
    getElementById(id) {
      const walk = (el) => {
        if (el.attrs.id === id) return el;
        for (const c of el.children) {
          const hit = walk(c);
          if (hit) return hit;
        }
        return null;
      };
      return walk(head);
    },
    querySelector(sel) {
      const m = /^(\w+)\[(\w+)="([^"]+)"\]$/.exec(sel);
      if (!m) return null;
      const [, tag, attr, val] = m;
      for (const c of head.children) {
        if (c.tagName === tag.toUpperCase() && c.attrs[attr] === val) return c;
      }
      return null;
    },
    get title() { return title; },
    set title(v) { title = v; },
  };
  return doc;
}

function schemaScript(doc) {
  return doc.getElementById('dynamic-route-schema');
}

function graph(doc) {
  const s = schemaScript(doc);
  assert.ok(s, 'expected a #dynamic-route-schema script');
  const parsed = JSON.parse(s.textContent);
  return parsed['@graph'];
}

function breadcrumb(doc) {
  const node = graph(doc).find((n) => n['@type'] === 'BreadcrumbList');
  return node ? node.itemListElement : null;
}

const HOST = 'https://weatherspectrum.in';

// Static city page as produced by generate_static_seo_routes.ts
function staticCityDoc() {
  const doc = makeDocument();
  doc.title = 'Chennai Weather & 10-Day Forecast | Weather Spectrum';
  const s = new El('script');
  s.attrs.id = 'dynamic-route-schema';
  s.attrs.type = 'application/ld+json';
  s.textContent = JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'WebPage', '@id': `${HOST}/weather/chennai/#webpage`, url: `${HOST}/weather/chennai/`, name: 'Chennai Weather & 10-Day Forecast | Weather Spectrum' },
      { '@type': 'WeatherForecast', '@id': `${HOST}/weather/chennai/#feature`, url: `${HOST}/weather/chennai/` },
      { '@type': 'BreadcrumbList', itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${HOST}/` },
        { '@type': 'ListItem', position: 2, name: 'Weather Forecasts', item: `${HOST}/weather/` },
        { '@type': 'ListItem', position: 3, name: 'Chennai Weather', item: `${HOST}/weather/chennai/` },
      ] },
    ],
  });
  doc.head.appendChild(s);
  return doc;
}

const { updateSeoMetadata } = await import('../src/services/seoHeadManager.ts');

let passed = 0;
const failures = [];
function check(name, fn) {
  try { fn(); passed++; console.log('  ok  ', name); }
  catch (e) { failures.push(name); console.log('  FAIL', name, '--', e.message); }
}

// S1: initial load on a city page must be a no-op (static head is authoritative)
check('S1 initial city load leaves static head untouched', () => {
  const doc = makeDocument();
  doc.title = 'Chennai Weather & 10-Day Forecast | Weather Spectrum';
  const s = new El('script');
  s.attrs.id = 'dynamic-route-schema';
  s.textContent = JSON.stringify({ '@context': 'x', '@graph': [
    { '@type': 'WebPage', url: `${HOST}/weather/chennai/`, name: 'STATIC' },
    { '@type': 'FAQPage', '@id': `${HOST}/weather/chennai/#faq` },
  ] });
  doc.head.appendChild(s);
  const before = s.textContent;
  globalThis.document = doc;
  updateSeoMetadata({ cityName: 'Chennai', stateName: 'Tamil Nadu', pageType: 'forecast', canonicalPath: '/weather/chennai/' });
  assert.strictEqual(doc.title, 'Chennai Weather & 10-Day Forecast | Weather Spectrum', 'title must not change');
  assert.strictEqual(s.textContent, before, 'JSON-LD must not change');
  assert.strictEqual(doc.getElementById('dynamic-route-schema'), s, 'must not create a second block');
});

// S2: client-side city switch must rewrite head + JSON-LD for the new URL
check('S2 city switch rewrites head and JSON-LD, single block, correct breadcrumb', () => {
  const doc = staticCityDoc();
  globalThis.document = doc;
  updateSeoMetadata({ cityName: 'Mumbai', stateName: 'Maharashtra', pageType: 'forecast', canonicalPath: '/weather/mumbai/' });
  assert.strictEqual(doc.title, 'Mumbai Weather Today, 10-Day Forecast & Live AQI | Weather Spectrum');
  const desc = doc.querySelector('meta[name="description"]').attrs.content;
  assert.ok(desc.includes('Mumbai'), 'description must mention Mumbai');
  const nodes = graph(doc);
  const wp = nodes.find((n) => n['@type'] === 'WebPage');
  assert.strictEqual(wp.url, `${HOST}/weather/mumbai/`);
  const items = breadcrumb(doc);
  assert.strictEqual(items.length, 3);
  assert.deepStrictEqual(items.map((i) => i.item), [`${HOST}/`, `${HOST}/weather/`, `${HOST}/weather/mumbai/`]);
  assert.strictEqual(new Set(items.map((i) => i.item)).size, 3, 'breadcrumb items must be unique');
  const scripts = doc.head.children.filter((c) => c.attrs.id === 'dynamic-route-schema');
  assert.strictEqual(scripts.length, 1, 'exactly one JSON-LD block');
});

// S3: navigating back to a section hub must not duplicate the hub crumb
check('S3 hub breadcrumb has no duplicate page crumb', () => {
  const doc = makeDocument();
  doc.title = 'Mumbai Weather Today, 10-Day Forecast & Live AQI | Weather Spectrum';
  const s = new El('script');
  s.attrs.id = 'dynamic-route-schema';
  s.textContent = JSON.stringify({ '@context': 'x', '@graph': [
    { '@type': 'WebPage', url: `${HOST}/weather/mumbai/`, name: 'Mumbai' },
  ] });
  doc.head.appendChild(s);
  globalThis.document = doc;
  updateSeoMetadata({ cityName: 'Chennai', stateName: 'Tamil Nadu', pageType: 'forecast', canonicalPath: '/weather/' });
  assert.strictEqual(doc.title, 'India Weather & 10-Day Forecast | Weather Spectrum');
  const items = breadcrumb(doc);
  assert.deepStrictEqual(items.map((i) => i.item), [`${HOST}/`, `${HOST}/weather/`],
    'hub must be Home > Weather only, got: ' + JSON.stringify(items));
});

// S4: hub initial load with matching static block is a no-op
check('S4 hub initial load leaves static head untouched', () => {
  const doc = makeDocument();
  doc.title = 'India Weather & 10-Day Forecast | Weather Spectrum';
  const s = new El('script');
  s.attrs.id = 'dynamic-route-schema';
  s.textContent = JSON.stringify({ '@context': 'x', '@graph': [
    { '@type': 'WebPage', url: `${HOST}/weather/`, name: 'STATIC HUB' },
    { '@type': 'FAQPage', '@id': `${HOST}/weather/#faq` },
  ] });
  doc.head.appendChild(s);
  const before = s.textContent;
  globalThis.document = doc;
  updateSeoMetadata({ cityName: 'Chennai', stateName: 'Tamil Nadu', pageType: 'forecast', canonicalPath: '/weather/' });
  assert.strictEqual(doc.title, 'India Weather & 10-Day Forecast | Weather Spectrum');
  assert.strictEqual(s.textContent, before, 'hub JSON-LD (incl. FAQPage) must survive hydration');
});

// S5: home injection matches the prerendered homepage exactly
check('S5 home runtime metadata matches prerendered homepage', () => {
  const doc = makeDocument();
  globalThis.document = doc;
  updateSeoMetadata({ cityName: 'India', stateName: 'India', pageType: 'home', canonicalPath: '/' });
  assert.strictEqual(doc.title, 'India Live Weather Map & Forecast | Weather Spectrum');
  const desc = doc.querySelector('meta[name="description"]').attrs.content;
  assert.strictEqual(desc,
    'Live India rain and wind weather map, national 10-day weather forecast, Bay of Bengal cyclone tracking, and CPCB AQI guidance across 350+ Indian cities.');
  const nodes = graph(doc);
  const wp = nodes.find((n) => n['@type'] === 'WebPage');
  assert.strictEqual(wp.url, `${HOST}/`);
  const items = breadcrumb(doc);
  assert.strictEqual(items.length, 1, 'home breadcrumb must be Home only');
  assert.strictEqual(nodes.find((n) => n['@type'] === 'WeatherForecast'), undefined,
    'home must not get a WeatherForecast node');
});

// S6: AQI city switch produces AQI-flavoured copy and /aqi/ hub crumb
check('S6 AQI city switch keeps section hub /aqi/', () => {
  const doc = staticCityDoc();
  globalThis.document = doc;
  updateSeoMetadata({ cityName: 'Delhi', stateName: 'Delhi', pageType: 'aqi', canonicalPath: '/aqi/delhi/' });
  const items = breadcrumb(doc);
  assert.deepStrictEqual(items.map((i) => i.item), [`${HOST}/`, `${HOST}/aqi/`, `${HOST}/aqi/delhi/`]);
  assert.strictEqual(doc.title, 'Delhi AQI Today, Live PM2.5 & Air Quality | Weather Spectrum');
});

console.log('');
console.log(`PASSED: ${passed}`);
console.log(`FAILED: ${failures.length}`);
if (failures.length) process.exit(1);
