#!/usr/bin/env python3
"""
Google Search Console API Sitemap Submission Script for weatherspectrum.in
Uses Google Search Console (Webmasters) API v3.
"""

import sys
import os
import json
import urllib.parse
import urllib.request
from google.oauth2 import service_account
from google.auth.transport.requests import Request

SCOPES = ['https://www.googleapis.com/auth/webmasters']
SITE_URL = 'https://weatherspectrum.in/'
SITEMAP_URLS = [
    'https://weatherspectrum.in/sitemap_index.xml',
    'https://weatherspectrum.in/sitemap.xml',
    'https://weatherspectrum.in/sitemap-core.xml',
    'https://weatherspectrum.in/sitemap-weather.xml',
    'https://weatherspectrum.in/sitemap-radar.xml',
    'https://weatherspectrum.in/sitemap-aqi.xml',
    'https://weatherspectrum.in/rss.xml'
]

def find_credentials():
    candidates = [
        os.environ.get('GSC_SERVICE_ACCOUNT_JSON'),
        os.path.join(os.getcwd(), 'gsc-credentials.json'),
        os.path.join(os.getcwd(), 'service-account.json'),
        os.path.join(os.path.dirname(__file__), 'gsc-credentials.json'),
        os.path.join(os.path.dirname(__file__), '..', 'gsc-credentials.json')
    ]
    for c in candidates:
        if c and os.path.exists(c):
            return c
    return None

def submit_sitemap():
    cred_file = find_credentials()
    if not cred_file:
        print("=" * 65)
        print(" GOOGLE SEARCH CONSOLE API AUTHENTICATION REQUIRED")
        print("=" * 65)
        print("\nTo submit via the Google Search Console API, Google requires a Service Account JSON.")
        print("\nSetup Steps:")
        print("1. Go to Google Cloud Console (console.cloud.google.com)")
        print("2. Enable the 'Google Search Console API' (or Webmasters API).")
        print("3. Create a Service Account, generate a JSON Key, and save it as:")
        print("   ramji-weather/gsc-credentials.json")
        print("4. In Google Search Console (search.google.com/search-console):")
        print("   Go to Settings > Users and permissions > Add user (Enter the service account email as 'Full' or 'Owner').")
        print("5. Run: py -3.12 scripts/submit_gsc_sitemap.py")
        print("=" * 65)
        return False

    print(f"🔑 Found Google Cloud Credentials: {cred_file}")
    creds = service_account.Credentials.from_service_account_file(cred_file, scopes=SCOPES)
    creds.refresh(Request())
    token = creds.token

    encoded_site = urllib.parse.quote(SITE_URL, safe='')
    all_success = True

    for sitemap_url in SITEMAP_URLS:
        encoded_sitemap = urllib.parse.quote(sitemap_url, safe='')
        api_url = f"https://www.googleapis.com/webmasters/v3/sites/{encoded_site}/sitemaps/{encoded_sitemap}"

        print(f"📡 Submitting Sitemap to GSC API: {sitemap_url}")
        req = urllib.request.Request(api_url, headers={
            'Authorization': f'Bearer {token}',
            'Content-Type': 'application/json'
        }, method='PUT')

        try:
            with urllib.request.urlopen(req) as resp:
                print(f"  ✅ GSC API Response: HTTP {resp.status} (Ingested)")
        except urllib.error.HTTPError as e:
            print(f"  ⚠️ GSC API HTTP Error: {e.code} - {e.read().decode('utf-8')}")
            all_success = False
        except Exception as e:
            print(f"  ⚠️ GSC API Error: {e}")
            all_success = False

    return all_success

if __name__ == '__main__':
    submit_sitemap()
