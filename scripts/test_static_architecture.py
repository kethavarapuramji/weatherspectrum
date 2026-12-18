"""Regression test: weatherspectrum.in static site architecture invariants.

Checks the generated static site in C:\\weatherspectrum\\public:
  1. The master sitemap index file (sitemap_index.xml) must not exist.
  2. The set of <url><loc> values across all sitemap files must exactly equal
     the set of HTML canonical URLs.
  3. No URL may appear in more than one sitemap URL set (no overlaps).
  4. Within each sitemap index file, each child sitemap loc must appear once.
  5. Every HTML page's canonical URL must match its file path.
  6. Every HTML page must have a meta description; no two pages may share the
     same meta description (no identical boilerplate descriptions).
  7. Breadcrumb JSON-LD item URLs must not contain duplicates, must be a
     subset of {HOME, section hub, page canonical}, and for city-level
     pages (/weather/<city>/, /radar/<city>/, /aqi/<city>/) must be exactly
     {HOME, section hub, page canonical}.
  8. Source files must not hardcode foreign city URLs in breadcrumb
     construction (e.g. `${HOST}/weather/chennai/` as a breadcrumb item).
  9. The SPA must gate runtime SEO updates to dynamic routes only
     (home + /weather|/radar|/aqi), with pageType derived from the URL
     and the effect keyed on [currentCity] alone.
"""
import os
import re
import sys
import xml.etree.ElementTree as ET
from collections import Counter

HOST = "https://weatherspectrum.in"
ROOT = sys.argv[1] if len(sys.argv) > 1 else r"C:\weatherspectrum\public"
SITEMAP_FILES = ["sitemap.xml", "sitemap-core.xml", "sitemap-weather.xml",
                 "sitemap-radar.xml", "sitemap-aqi.xml"]
ALL_SITEMAP_FILES = list(SITEMAP_FILES)

failures = []
passes = []


def check(name, cond, detail=""):
    if cond:
        passes.append(name)
    else:
        failures.append((name, detail))
        print("FAIL:", name, "--", detail)


def norm_canonical(url):
    """Normalize a full URL to canonical form (HOST + path with trailing slash)."""
    if not url or not url.startswith(HOST):
        return None
    remainder = url[len(HOST):]
    path = remainder if remainder.startswith("/") else "/" + remainder
    if not path.endswith("/"):
        path += "/"
    if path != "/" and path.endswith("/index.html"):
        path = path[: -len("index.html")]
    return HOST + path


def collect_html_pages():
    """Return dict: path (e.g. '/weather/chennai/') -> (file, canonical or None, description or None)."""
    pages = {}
    for dirpath, dirnames, filenames in os.walk(ROOT):
        if "index.html" not in filenames:
            continue
        p = os.path.join(dirpath, "index.html")
        rel = os.path.relpath(p, ROOT).replace("\\", "/")
        path = "/" + rel[: -len("index.html")]
        src = open(p, encoding="utf-8", errors="replace").read()
        m = re.search(r'<link\s+rel="canonical"\s+href="([^"]*)"', src)
        canon = m.group(1) if m else None
        m2 = re.search(r'<meta\s+name="description"\s+content="([^"]*)"', src)
        if not m2:
            m2 = re.search(r'<meta\s+content="([^"]*)"\s+name="description"', src)
        desc = m2.group(1) if m2 else None
        pages[path] = (p, canon, desc)

    # The homepage source lives at the project root (Vite entry), not in public/.
    root_index = os.path.join(os.path.dirname(ROOT), "index.html")
    if os.path.isfile(root_index):
        src = open(root_index, encoding="utf-8", errors="replace").read()
        m = re.search(r'<link\s+rel="canonical"\s+href="([^"]*)"', src)
        canon = m.group(1) if m else None
        m2 = re.search(r'<meta\s+name="description"\s+content="([^"]*)"', src)
        if not m2:
            m2 = re.search(r'<meta\s+content="([^"]*)"\s+name="description"', src)
        desc = m2.group(1) if m2 else None
        pages["/"] = (root_index, canon, desc)
    return pages


def section_hub_for(path):
    m = re.match(r"^/(.*)/$", path)
    if not m:
        return None
    segs = [s for s in m.group(1).split("/") if s]
    if not segs:
        return None
    return HOST + "/" + segs[0] + "/"


def parse_sitemap_locs(path):
    """Return (url_locs, index_refs). url_locs: list of <url><loc> texts; index_refs: <sitemap><loc> texts."""
    url_locs = []
    index_refs = []
    tree = ET.parse(path)
    root = tree.getroot()

    def walk(el, parent_tag):
        for child in el:
            tag = child.tag.split("}")[-1]
            if tag == "loc":
                t = (child.text or "").strip()
                if t:
                    if parent_tag == "url":
                        url_locs.append(t)
                    elif parent_tag == "sitemap":
                        index_refs.append(t)
            walk(child, tag)

    walk(root, None)
    return url_locs, index_refs


def main():
    # ---- check 1: sitemap_index.xml must not exist ----
    check("sitemap_index.xml removed",
          not os.path.exists(os.path.join(ROOT, "sitemap_index.xml")))

    pages = collect_html_pages()
    print("HTML pages found:", len(pages))

    # ---- gather sitemap url locs ----
    all_url_locs = []       # (file, url)
    index_refs_by_file = {}
    for f in ALL_SITEMAP_FILES:
        p = os.path.join(ROOT, f)
        if not os.path.exists(p):
            check(f"sitemap file exists: {f}", False, "missing")
            continue
        url_locs, index_refs = parse_sitemap_locs(p)
        for u in url_locs:
            all_url_locs.append((f, u))
        index_refs_by_file[f] = index_refs

    sitemap_url_set = set(u for _, u in all_url_locs)
    url_counts = Counter(u for _, u in all_url_locs)

    # ---- check 2: sitemap url set == html canonical set ----
    html_canon_set = set()
    for path, (p, canon, desc) in pages.items():
        if canon is None:
            continue
        nc = norm_canonical(canon)
        if nc is not None:
            html_canon_set.add(nc)
    check("sitemap url set == html canonical set",
          sitemap_url_set == html_canon_set,
          "only-in-sitemap=%s only-in-html=%s" % (
              sorted(sitemap_url_set - html_canon_set)[:5],
              sorted(html_canon_set - sitemap_url_set)[:5]))

    # ---- check 3: no duplicate urls across sitemap urlsets ----
    dups = {u: c for u, c in url_counts.items() if c > 1}
    check("no duplicate sitemap urls", not dups, str(list(dups.items())[:5]))

    # ---- check 4: each index file lists each child sitemap once ----
    for f, refs in index_refs_by_file.items():
        c = Counter(refs)
        d = {u: n for u, n in c.items() if n > 1}
        check(f"index refs unique in {f}", not d, str(d))

    # ---- check 5: canonical matches path ----
    canon_mismatch = []
    for path, (p, canon, desc) in pages.items():
        expected = HOST + path
        if canon is None:
            canon_mismatch.append((path, "no canonical"))
        elif norm_canonical(canon) != expected:
            canon_mismatch.append((path, canon))
    check("every page canonical matches path", not canon_mismatch,
          str(canon_mismatch[:5]))

    # ---- check 6: every page has description; no shared descriptions ----
    no_desc = [path for path, (p, c, d) in pages.items() if not d]
    check("every page has meta description", not no_desc, str(no_desc[:5]))
    desc_counter = Counter(d for p, (pp, c, d) in pages.items() if d)
    shared = {d: n for d, n in desc_counter.items() if n > 1}
    check("no shared meta descriptions", not shared,
          str([(d[:60], n) for d, n in list(shared.items())[:5]]))

    # ---- check 7: breadcrumb items ----
    CITY_RE = re.compile(r"^/(weather|radar|aqi)/[^/]+/?$")
    breadcrumb_fail = []
    for path, (p, canon, desc) in pages.items():
        if canon is None:
            continue
        src = open(p, encoding="utf-8", errors="replace").read()
        items = re.findall(r'"item":\s*"(https://weatherspectrum\.in/[^"]*)"', src)
        if not items:
            continue  # page has no breadcrumb JSON-LD; nothing to validate
        if len(items) != len(set(items)):
            breadcrumb_fail.append((path, "duplicate breadcrumb items: %s" % items))
            continue
        allowed = {HOST + "/"}
        hub = section_hub_for(path)
        if hub:
            allowed.add(hub)
        allowed.add(norm_canonical(canon))
        bad = [i for i in items if i not in allowed]
        if bad:
            breadcrumb_fail.append((path, "disallowed breadcrumb items: %s" % bad))
            continue
        if CITY_RE.match(path):
            required = {HOST + "/", hub, norm_canonical(canon)}
            if set(items) != required:
                breadcrumb_fail.append((path, "city breadcrumb set %s != %s" % (items, sorted(required))))
    check("breadcrumb items valid", not breadcrumb_fail, str(breadcrumb_fail[:5]))

    # ---- check 8: source files must not hardcode foreign city URLs in breadcrumb construction ----
    src_fail = []
    pat = re.compile(r"""url:\s*`\$\{(?:HOST|BASE_URL)\}/(?:weather|radar|aqi)/[a-z0-9-]+""")
    for sf in [r"C:\weatherspectrum\scripts\generate_static_seo_routes.ts",
               r"C:\weatherspectrum\src\services\seoHeadManager.ts"]:
        s = open(sf, encoding="utf-8", errors="replace").read()
        for m in pat.finditer(s):
            src_fail.append((sf, m.group(0)))
    check("no hardcoded foreign city URLs in breadcrumb construction", not src_fail,
          str(src_fail[:5]))

    # ---- check 9: the SPA must gate runtime SEO updates to dynamic routes only ----
    # (pre-rendered content pages own their head tags; pageType must be URL-derived)
    app_tsx = open(r"C:\weatherspectrum\src\App.tsx", encoding="utf-8", errors="replace").read()
    i0 = app_tsx.find("// Dynamic SEO & Metadata Synchronization")
    i1 = app_tsx.find("}, [currentCity]);", i0)
    seg = app_tsx[i0:i1] if i0 != -1 and i1 != -1 else ""
    guard_ok = (
        "isDynamicSeoRoute" in seg
        and r"^\/(weather|radar|aqi)(\/|$)" in seg
        and "activeSection" not in seg
        and i1 != -1
    )
    check("SPA gates runtime SEO to dynamic routes (URL-based pageType)", guard_ok,
          "SEO effect segment missing guard, URL-based pageType, or [currentCity] deps")

    # ---- checks 10 & 11: homepage resilience against JS deletion & mixed content ----
    def check_homepage(path, label):
        if not os.path.isfile(path):
            return
        s = open(path, encoding="utf-8", errors="replace").read()

        # 10. React mounts via createRoot().render() into #root, replacing ALL of its
        # children. The prerendered keyword content must therefore live OUTSIDE an
        # empty #root so hydration can never delete it.
        root_pos = s.find('<div id="root"></div>')
        home_pos = s.find('<div id="static-home"')
        static_ok = (
            root_pos != -1
            and home_pos > root_pos
            and "India Live Doppler Rain Radar, Weather &amp; CPCB AQI" in s[home_pos:]
        )
        check("%s: prerendered homepage content lives outside empty #root" % label,
              static_ok,
              "root_pos=%s home_pos=%s" % (root_pos, home_pos))

        # 11. Every homepage image reference must be absolute https:// (or data:) so a
        # snapshot fetched over plain http:// can never resolve it to an insecure link.
        imgs = re.findall(r'<img[^>]*\bsrc="([^"]+)"', s)
        bad_imgs = [u for u in imgs
                    if not (u.startswith("https://") or u.startswith("data:"))]
        og = re.search(r'property="og:image"\s+content="([^"]*)"', s)
        tw = re.search(r'name="twitter:image"\s+content="([^"]*)"', s)
        metas_ok = bool(og) and og.group(1).startswith("https://") \
            and bool(tw) and tw.group(1).startswith("https://")
        check("%s: preview images use absolute https URLs" % label,
              not bad_imgs and metas_ok,
              "bad_imgs=%s og=%s tw=%s" % (bad_imgs, og.group(1) if og else None,
                                           tw.group(1) if tw else None))

    check_homepage(os.path.join(os.path.dirname(ROOT), "index.html"), "root index.html")
    check_homepage(os.path.join(ROOT, "index.html"), "built index.html")

    # ---- check 12: _routes.json must not blanket-exclude sitemaps ----
    # A "/sitemap*.xml" exclusion skips the edge middleware for deprecated names,
    # so /sitemap_index.xml served a stale CDN asset (200) and /sitemap-index.xml
    # soft-404'd with the SPA shell. Only the valid sitemap files may be excluded.
    routes_path = os.path.join(ROOT, "_routes.json")
    if os.path.isfile(routes_path):
        try:
            import json as _json
            routes = _json.load(open(routes_path, encoding="utf-8"))
            excluded = routes.get("exclude", [])
            wildcard_sitemap = [e for e in excluded
                                if e.startswith("/sitemap") and "*" in e]
            check("_routes.json excludes no sitemap glob (middleware must 404 deprecated names)",
                  not wildcard_sitemap, str(wildcard_sitemap))
            # deprecated names must NOT be excluded, so the middleware 404 rule runs
            deprecated = [n for n in ("/sitemap_index.xml", "/sitemap-index.xml")
                          if n in excluded]
            check("_routes.json does not exclude deprecated sitemap names",
                  not deprecated, str(deprecated))
        except Exception as exc:  # noqa: BLE001
            check("_routes.json parseable", False, str(exc))
    else:
        check("_routes.json exists", False, routes_path)

    print()
    print("PASSED: %d" % len(passes))
    print("FAILED: %d" % len(failures))
    for name, detail in failures:
        print("  -", name, "|", detail)
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())
