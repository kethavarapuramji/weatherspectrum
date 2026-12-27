"""Shared NOAA HRRR 3 km sub-hourly (wrfsubh) AWS S3 byte-range fetcher + physics feature builder.

100% US Government Public Domain (17 USC 105) — zero Open-Meteo, zero API key.
"""
from __future__ import annotations

import datetime as dt
import math
import re
import threading
import time
from concurrent.futures import ThreadPoolExecutor

import eccodes
import numpy as np
import pandas as pd
import pvlib
import requests

S3_HRRR = "https://noaa-hrrr-bdp-pds.s3.amazonaws.com"
USER_AGENT = "WeatherSpectrum/2.0 (https://weatherspectrum.in)"

LAT = 39.7423
LON = -105.1785
ALT_M = 1828.8
MAX_ZENITH_DEG = 85.0
MIN_CLEARSKY_WM2 = 20.0

# 15-min feature columns using only public-domain HRRR wrfsubh fields + solar geometry.
FEATURE_COLS = [
    "cos_zenith",
    "clearsky_norm",
    "nwp_kt",
    "vbdsf_frac",
    "cloud_proxy",
    "tcolw",
    "tcoli",
    "cloud_roll3h",
    "cloud_delta1h",
    "temp_c",
    "wind_ms",
    "rh_pct",
    "days_since_rain",
    "sin_hour",
    "cos_hour",
    "sin_doy",
    "cos_doy",
]

_TLS = threading.local()
_GRID_LOCK = threading.Lock()
_NEAREST_IDX: int | None = None

_AVE_RE = re.compile(r"^(\d+)-(\d+)\s+min\s+ave\s+fcst$", re.I)
_ACC_RE = re.compile(r"^(\d+)-(\d+)\s+min\s+acc\s+fcst$", re.I)
_INST_RE = re.compile(r"^(\d+)\s+min\s+fcst$", re.I)


def _get_session() -> requests.Session:
    s = getattr(_TLS, "session", None)
    if s is None:
        s = requests.Session()
        s.headers.update({"User-Agent": USER_AGENT})
        _TLS.session = s
    return s


def _get_with_retry(url: str, headers: dict | None = None, timeout: int = 30, retries: int = 3, ok_codes=(200,)):
    s = _get_session()
    for attempt in range(retries):
        try:
            r = s.get(url, headers=headers, timeout=timeout)
            if r.status_code in ok_codes:
                return r
            if r.status_code not in (429, 500, 502, 503, 504):
                return None
        except requests.RequestException:
            if attempt == retries - 1:
                return None
        if attempt < retries - 1:
            time.sleep(1.5 * (attempt + 1))
    return None


def _magnus_rh(temp_c: float, dewp_c: float) -> float:
    es = math.exp(17.625 * temp_c / (243.04 + temp_c))
    e = math.exp(17.625 * dewp_c / (243.04 + dewp_c))
    return max(0.0, min(100.0, 100.0 * e / es))


def _decode_point(msg_bytes: bytes, target_lat: float = LAT, target_lon: float = LON) -> float | None:
    global _NEAREST_IDX
    gid = eccodes.codes_new_from_message(msg_bytes)
    try:
        if _NEAREST_IDX is None:
            with _GRID_LOCK:
                if _NEAREST_IDX is None:
                    lats = eccodes.codes_get_array(gid, "latitudes")
                    lons = eccodes.codes_get_array(gid, "longitudes")
                    lons_180 = (lons + 180.0) % 360.0 - 180.0
                    cos_lat = math.cos(math.radians(target_lat))
                    dist2 = (lats - target_lat) ** 2 + ((lons_180 - target_lon) * cos_lat) ** 2
                    _NEAREST_IDX = int(np.argmin(dist2))
        vals = eccodes.codes_get_array(gid, "values")
        v = float(vals[_NEAREST_IDX])
        return v if math.isfinite(v) and abs(v) < 1e15 else None
    finally:
        eccodes.codes_release(gid)


def fetch_hrrr_subh_file(day: dt.date, cycle_hr: int, fhr: int) -> list[dict]:
    """Fetch 4 trailing 15-min forecast blocks from one HRRR wrfsubh file via S3 byte ranges."""
    base_url = f"{S3_HRRR}/hrrr.{day:%Y%m%d}/conus/hrrr.t{cycle_hr:02d}z.wrfsubhf{fhr:02d}.grib2"
    r_idx = _get_with_retry(base_url + ".idx", timeout=20, retries=2, ok_codes=(200,))
    if r_idx is None:
        return []
    lines = [ln for ln in r_idx.text.splitlines() if ln.strip()]
    entries = []
    for ln in lines:
        parts = ln.split(":")
        if len(parts) < 6:
            continue
        try:
            offset = int(parts[1])
        except ValueError:
            continue
        entries.append((offset, parts[3].strip(), parts[4].strip(), parts[5].strip()))

    # Wanted: (minute_end, canonical_name, start, end)
    wanted: list[tuple[int, str, int, int | None]] = []
    for i, (start, var, level, tinfo) in enumerate(entries):
        end = entries[i + 1][0] - 1 if i + 1 < len(entries) else None
        if var in ("DSWRF", "VBDSF") and level == "surface":
            m = _AVE_RE.match(tinfo)
            if m:
                wanted.append((int(m.group(2)), var.lower(), start, end))
        elif var == "APCP" and level == "surface":
            m = _ACC_RE.match(tinfo)
            if m:
                wanted.append((int(m.group(2)), "apcp", start, end))
        elif var == "TMP" and level == "2 m above ground":
            m = _INST_RE.match(tinfo)
            if m:
                wanted.append((int(m.group(1)), "tmp_k", start, end))
        elif var == "DPT" and level == "2 m above ground":
            m = _INST_RE.match(tinfo)
            if m:
                wanted.append((int(m.group(1)), "dpt_k", start, end))
        elif var in ("UGRD", "VGRD") and level == "10 m above ground":
            m = _INST_RE.match(tinfo)
            if m:
                wanted.append((int(m.group(1)), var.lower(), start, end))
        elif var in ("TCOLW", "TCOLI") and level == "entire atmosphere":
            m = _INST_RE.match(tinfo)
            if m:
                wanted.append((int(m.group(1)), var.lower(), start, end))

    if not wanted:
        return []

    by_min: dict[int, dict[str, float]] = {}
    for m_end, cname, start, end in wanted:
        rng = f"bytes={start}-" if end is None else f"bytes={start}-{end}"
        rb = _get_with_retry(base_url, headers={"Range": rng}, timeout=30, retries=2, ok_codes=(200, 206))
        if rb is None or not rb.content:
            continue
        val = _decode_point(rb.content)
        if val is not None:
            by_min.setdefault(m_end, {})[cname] = val

    cycle_dt = dt.datetime(day.year, day.month, day.day, cycle_hr, tzinfo=dt.timezone.utc)
    out = []
    for m_end in sorted(by_min.keys()):
        d = by_min[m_end]
        if "dswrf" not in d:
            continue
        ts = cycle_dt + dt.timedelta(minutes=m_end)
        tmp_c = d["tmp_k"] - 273.15 if "tmp_k" in d else None
        dpt_c = d["dpt_k"] - 273.15 if "dpt_k" in d else None
        rh = _magnus_rh(tmp_c, dpt_c) if (tmp_c is not None and dpt_c is not None) else None
        wind = math.hypot(d.get("ugrd", 0.0), d.get("vgrd", 0.0)) if ("ugrd" in d and "vgrd" in d) else None
        out.append({
            "ts": ts.isoformat(),
            "fmin": m_end,
            "nwp_ghi": round(max(0.0, d["dswrf"]), 2),
            "vbdsf": round(max(0.0, d.get("vbdsf", 0.0)), 2),
            "tcolw": round(max(0.0, d.get("tcolw", 0.0)), 5),
            "tcoli": round(max(0.0, d.get("tcoli", 0.0)), 5),
            "temp_c": round(tmp_c, 2) if tmp_c is not None else None,
            "wind_ms": round(wind, 2) if wind is not None else None,
            "rh_pct": round(rh, 1) if rh is not None else None,
            "precip_mm": round(max(0.0, d.get("apcp", 0.0)), 3),
        })
    return out


def fetch_hrrr_day_t12z(day: dt.date, fhrs: range = range(1, 15), workers: int = 8) -> list[dict]:
    """Fetch 12Z HRRR wrfsubh f01..f14 (12:15Z..02:00Z next day, covering full CO daylight year-round)."""
    rows: list[dict] = []
    with ThreadPoolExecutor(max_workers=workers) as ex:
        for chunk in ex.map(lambda fh: fetch_hrrr_subh_file(day, 12, fh), fhrs):
            rows.extend(chunk)
    rows.sort(key=lambda r: r["ts"])
    return rows


def _days_since_rain(precip_mm: np.ndarray, step_hours: float = 0.25) -> np.ndarray:
    out = np.zeros(len(precip_mm), dtype=float)
    elapsed = 0.0
    step_days = step_hours / 24.0
    for i, p in enumerate(precip_mm):
        elapsed = 0.0 if p >= 0.5 else elapsed + step_days
        out[i] = min(elapsed, 60.0)
    return out


def build_features_hrrr(df: pd.DataFrame) -> pd.DataFrame:
    """Build exact 15-min physics features from HRRR wrfsubh point rows at NLR SRRL BMS."""
    out = df.sort_values("timestamp").drop_duplicates(subset=["timestamp"]).reset_index(drop=True).copy()
    out["timestamp"] = pd.to_datetime(out["timestamp"], utc=True)

    # Trailing 15-min interval midpoint aligns pvlib clear-sky with HRRR X-Y min ave fcst.
    mid_ts = out["timestamp"] - pd.Timedelta(minutes=7.5)
    idx = pd.DatetimeIndex(mid_ts)
    solpos = pvlib.solarposition.get_solarposition(idx, LAT, LON, altitude=ALT_M)
    loc = pvlib.location.Location(LAT, LON, tz="UTC", altitude=ALT_M)
    cs = loc.get_clearsky(idx, model="ineichen", solar_position=solpos)
    zen = solpos["apparent_zenith"].to_numpy(dtype=float)
    ghi_cs = np.clip(cs["ghi"].to_numpy(dtype=float), 0.0, 1400.0)

    out["zenith_deg"] = zen
    out["clearsky_ghi"] = ghi_cs
    out["cos_zenith"] = np.maximum(np.cos(np.deg2rad(zen)), 0.0)
    out["clearsky_norm"] = ghi_cs / 1000.0

    nwp = pd.to_numeric(out["nwp_ghi"], errors="coerce").fillna(0.0).clip(lower=0.0)
    vbdsf = pd.to_numeric(out["vbdsf"], errors="coerce").fillna(0.0).clip(lower=0.0)
    out["nwp_ghi"] = nwp
    out["nwp_kt"] = np.where(ghi_cs > MIN_CLEARSKY_WM2, np.clip(nwp / np.maximum(ghi_cs, 1.0), 0.0, 1.2), 0.0)
    out["vbdsf_frac"] = np.where(nwp > 5.0, np.clip(vbdsf / np.maximum(nwp, 1.0), 0.0, 1.0), 0.0)

    tcolw = pd.to_numeric(out["tcolw"], errors="coerce").fillna(0.0).clip(lower=0.0)
    tcoli = pd.to_numeric(out["tcoli"], errors="coerce").fillna(0.0).clip(lower=0.0)
    out["tcolw"] = tcolw
    out["tcoli"] = tcoli
    out["cloud_proxy"] = np.clip((tcolw + tcoli) / 0.15, 0.0, 1.0)
    # Physical 3h rolling mean (12 * 15m) and 1h delta (4 * 15m).
    out["cloud_roll3h"] = out["cloud_proxy"].rolling(12, min_periods=1).mean()
    out["cloud_delta1h"] = out["cloud_proxy"].diff(4).fillna(0.0)

    out["temp_c"] = pd.to_numeric(out["temp_c"], errors="coerce").ffill().bfill().fillna(10.0)
    out["wind_ms"] = pd.to_numeric(out["wind_ms"], errors="coerce").ffill().bfill().fillna(2.0)
    out["rh_pct"] = pd.to_numeric(out["rh_pct"], errors="coerce").ffill().bfill().fillna(50.0) / 100.0
    precip = pd.to_numeric(out["precip_mm"], errors="coerce").fillna(0.0).to_numpy()
    out["days_since_rain"] = _days_since_rain(precip, 0.25) / 60.0

    hour = out["timestamp"].dt.hour + out["timestamp"].dt.minute / 60.0
    doy = out["timestamp"].dt.day_of_year
    out["sin_hour"] = np.sin(2.0 * np.pi * hour / 24.0)
    out["cos_hour"] = np.cos(2.0 * np.pi * hour / 24.0)
    out["sin_doy"] = np.sin(2.0 * np.pi * doy / 365.0)
    out["cos_doy"] = np.cos(2.0 * np.pi * doy / 365.0)
    out["is_daytime"] = (out["zenith_deg"] <= MAX_ZENITH_DEG) & (out["clearsky_ghi"] > MIN_CLEARSKY_WM2)
    return out
