"""Sync NOAA GFS (0.25 deg) + GEFS (0.5 deg) India weather tiles & radar PNG to Cloudflare R2."""
from concurrent.futures import ThreadPoolExecutor
import datetime
import io
import json
import os
import re
import tempfile
import threading
import time
import boto3
from botocore.config import Config
import numpy as np
import requests
import xarray as xr
from PIL import Image

LAT_MIN, LAT_MAX = 6.0, 38.0
LON_MIN, LON_MAX = 68.0, 98.0
TILE_DEG = 2.0
S3_GFS = "https://noaa-gfs-bdp-pds.s3.amazonaws.com"
S3_GEFS = "https://noaa-gefs-pds.s3.amazonaws.com"
NOMADS_GFS = "https://nomads.ncep.noaa.gov/cgi-bin/filter_gfs_0p25.pl"
NOMADS_GEFS = "https://nomads.ncep.noaa.gov/cgi-bin/filter_gefs_atmos_0p50a.pl"
ECMWF_BASE = "https://data.ecmwf.int/forecasts"
ECMWF_STEPS = [0, 3, 6, 9, 12, 18, 24, 30, 36, 42, 48, 72, 96, 120, 144, 168, 192, 216, 240]
ECMWF_PARAMS = {"2t", "2d", "10u", "10v", "100u", "100v", "tp", "ssrd", "msl", "10fg"}
USER_AGENT = "WeatherSpectrum/2.0 (https://weatherspectrum.in)"

GFS_EXACT_PAIRS = {
    ("PRMSL", "mean sea level"), ("VIS", "surface"), ("GUST", "surface"),
    ("TMP", "2 m above ground"), ("RH", "2 m above ground"),
    ("UGRD", "10 m above ground"), ("VGRD", "10 m above ground"),
    ("CAPE", "surface"),
    ("UGRD", "80 m above ground"), ("VGRD", "80 m above ground"),
    ("UGRD", "100 m above ground"), ("VGRD", "100 m above ground"),
}
GFS_AVG_PAIRS = {("PRATE", "surface"), ("TCDC", "entire atmosphere"), ("DSWRF", "surface")}
GEFS_AVG_PAIRS = {("TMP", "2 m above ground"), ("UGRD", "10 m above ground"), ("VGRD", "10 m above ground"), ("APCP", "surface")}
GEFS_SPR_PAIRS = {
    ("TMP", "2 m above ground"), ("UGRD", "10 m above ground"), ("VGRD", "10 m above ground"),
    ("DSWRF", "surface"), ("PRMSL", "mean sea level"),
}
WW3_PAIRS = {
    ("HTSGW", "surface"), ("PERPW", "surface"), ("DIRPW", "surface"), ("WIND", "surface"),
}
WW3_STEPS = [0, 6, 12, 24, 48, 72]
INDIAN_PORTS = [
    {"id": "chennai", "name": "Chennai Port", "coast": "East Coast", "lat": 13.08, "lon": 80.30},
    {"id": "ennore", "name": "Kamarajar Port (Ennore)", "coast": "East Coast", "lat": 13.26, "lon": 80.34},
    {"id": "visakhapatnam", "name": "Visakhapatnam Port", "coast": "East Coast", "lat": 17.69, "lon": 83.29},
    {"id": "paradip", "name": "Paradip Port", "coast": "East Coast", "lat": 20.26, "lon": 86.67},
    {"id": "haldia", "name": "Haldia Dock Complex", "coast": "East Coast", "lat": 22.02, "lon": 88.06},
    {"id": "tuticorin", "name": "V.O. Chidambaranar Port (Tuticorin)", "coast": "East Coast", "lat": 8.75, "lon": 78.20},
    {"id": "kochi", "name": "Cochin Port", "coast": "West Coast", "lat": 9.96, "lon": 76.26},
    {"id": "mangalore", "name": "New Mangalore Port", "coast": "West Coast", "lat": 12.93, "lon": 74.81},
    {"id": "mormugao", "name": "Mormugao Port", "coast": "West Coast", "lat": 15.41, "lon": 73.80},
    {"id": "jnpt", "name": "JNPT / Mumbai Port", "coast": "West Coast", "lat": 18.95, "lon": 72.95},
    {"id": "kandla", "name": "Deendayal Port (Kandla)", "coast": "West Coast", "lat": 23.00, "lon": 70.22},
]

_TLS = threading.local()
_SRC_LOCK = threading.Lock()
SRC_COUNTS = {"gfs_s3": 0, "gfs_nomads": 0, "gefs_s3": 0, "gefs_nomads": 0, "gespr_s3": 0, "gespr_nomads": 0, "ecmwf": 0, "ww3": 0}


def _get_session() -> requests.Session:
    sess = getattr(_TLS, "session", None)
    if sess is None:
        sess = requests.Session()
        sess.headers.update({"User-Agent": USER_AGENT})
        _TLS.session = sess
    return sess


def _inc_src(key: str):
    with _SRC_LOCK:
        SRC_COUNTS[key] += 1


def _get_with_retry(url: str, params: dict | None = None, headers: dict | None = None, timeout: int = 60, retries: int = 3, ok_codes=(200,)) -> requests.Response | None:
    sess = _get_session()
    for attempt in range(retries):
        try:
            r = sess.get(url, params=params, headers=headers, timeout=timeout)
            if r.status_code in ok_codes:
                return r
            if r.status_code not in (429, 500, 502, 503, 504):
                return r
        except requests.RequestException:
            if attempt == retries - 1:
                return None
        if attempt < retries - 1:
            time.sleep(2 ** (attempt + 1))
    return None


def _merge_ranges(ranges: list[tuple[int, int | None]]) -> list[tuple[int, int | None]]:
    if not ranges:
        return []
    ordered = sorted(ranges, key=lambda x: x[0])
    merged: list[tuple[int, int | None]] = [ordered[0]]
    for start, end in ordered[1:]:
        ps, pe = merged[-1]
        if pe is None or start <= pe + 1:
            new_end = None if (pe is None or end is None) else max(pe, end)
            merged[-1] = (ps, new_end)
        else:
            merged.append((start, end))
    return merged


def _parse_noaa_idx(idx_text: str, exact_pairs: set[tuple[str, str]], avg_pairs: set[tuple[str, str]] | None = None) -> list[tuple[int, int | None]]:
    lines = [ln for ln in idx_text.splitlines() if ln.strip()]
    entries = []
    for ln in lines:
        parts = ln.split(":")
        if len(parts) < 6:
            continue
        try:
            offset = int(parts[1])
        except ValueError:
            continue
        entries.append((offset, parts[3], parts[4], parts[5]))
    chosen: list[tuple[int, int | None]] = []
    avg_hits: dict[tuple[str, str], tuple[int, int | None]] = {}
    avg_fallback: dict[tuple[str, str], tuple[int, int | None]] = {}
    for idx, (start, var, level, tinfo) in enumerate(entries):
        end = entries[idx + 1][0] - 1 if idx + 1 < len(entries) else None
        key = (var, level)
        if key in exact_pairs:
            chosen.append((start, end))
        elif avg_pairs and key in avg_pairs:
            if "ave fcst" in tinfo:
                avg_hits[key] = (start, end)
            elif key not in avg_fallback and ("anl" in tinfo or "hour fcst" in tinfo):
                avg_fallback[key] = (start, end)
    if avg_pairs:
        for key in avg_pairs:
            if key in avg_hits:
                chosen.append(avg_hits[key])
            elif key in avg_fallback and key[0] != "DSWRF":
                chosen.append(avg_fallback[key])
    return _merge_ranges(chosen)


def _fetch_byte_ranges(url: str, ranges: list[tuple[int, int | None]], timeout: int = 60, retries: int = 3) -> str | None:
    if not ranges:
        return None
    chunks = []
    for start, end in ranges:
        rng = f"bytes={start}-" if end is None else f"bytes={start}-{end}"
        r = _get_with_retry(url, headers={"Range": rng}, timeout=timeout, retries=retries, ok_codes=(200, 206))
        if r is None or r.status_code != 206 or not r.content:
            return None
        chunks.append(r.content)
    tmp = tempfile.NamedTemporaryFile(suffix=".grib2", delete=False)
    for c in chunks:
        tmp.write(c)
    tmp.close()
    return tmp.name


def _write_temp_grib(content: bytes) -> str:
    tmp = tempfile.NamedTemporaryFile(suffix=".grib2", delete=False)
    tmp.write(content)
    tmp.close()
    return tmp.name


def _download_and_parse(items: list, fetch_fn, parse_fn, batch_size: int = 16):
    # Parallel network downloads, serial cfgrib/ecCodes decode (ecCodes is not guaranteed thread-safe).
    for start in range(0, len(items), batch_size):
        batch = items[start:start + batch_size]
        with ThreadPoolExecutor(max_workers=8) as pool:
            paths = list(pool.map(fetch_fn, batch))
        for item, path in zip(batch, paths):
            if not path:
                yield item, None
                continue
            try:
                yield item, parse_fn(path)
            except Exception as exc:
                print(f"Warning: parse failed for {item}: {exc}")
                yield item, None
            finally:
                try:
                    os.remove(path)
                except OSError:
                    pass


def _crop_india(ds):
    lat_vals = ds.latitude.values
    lat_slice = slice(LAT_MAX, LAT_MIN) if float(lat_vals[0]) > float(lat_vals[-1]) else slice(LAT_MIN, LAT_MAX)
    lon_vals = ds.longitude.values
    lon_slice = slice(LON_MIN, LON_MAX) if float(lon_vals[0]) < float(lon_vals[-1]) else slice(LON_MAX, LON_MIN)
    return ds.sel(latitude=lat_slice, longitude=lon_slice)


def _gfs_probe_ok(date_str: str, cycle: str, fhr: int) -> bool:
    idx_url = f"{S3_GFS}/gfs.{date_str}/{cycle}/atmos/gfs.t{cycle}z.pgrb2.0p25.f{fhr:03d}.idx"
    r = _get_with_retry(idx_url, timeout=20, retries=2)
    if r is not None and r.status_code == 200 and ":TMP:2 m above ground:" in r.text:
        return True
    r2 = _get_with_retry(
        NOMADS_GFS,
        {
            "dir": f"/gfs.{date_str}/{cycle}/atmos",
            "file": f"gfs.t{cycle}z.pgrb2.0p25.f{fhr:03d}",
            "var_TMP": "on",
            "lev_2_m_above_ground": "on",
        },
        timeout=30,
        retries=2,
    )
    return bool(r2 is not None and r2.status_code == 200)


def find_latest_gfs_cycle():
    now_utc = datetime.datetime.now(datetime.timezone.utc)
    seen = set()
    for offset in (3, 9, 15, 21):
        dt = now_utc - datetime.timedelta(hours=offset)
        c = f"{(dt.hour // 6) * 6:02d}"
        d = dt.strftime("%Y%m%d")
        if (d, c) in seen:
            continue
        seen.add((d, c))
        if _gfs_probe_ok(d, c, 0) and _gfs_probe_ok(d, c, 384):
            return d, c
    raise RuntimeError("No complete recent NOAA GFS cycle available")


def fetch_gfs_step(date_str: str, cycle: str, fhr: int) -> str | None:
    base_url = f"{S3_GFS}/gfs.{date_str}/{cycle}/atmos/gfs.t{cycle}z.pgrb2.0p25.f{fhr:03d}"
    idx_r = _get_with_retry(f"{base_url}.idx", timeout=25, retries=2)
    if idx_r is not None and idx_r.status_code == 200:
        ranges = _parse_noaa_idx(idx_r.text, GFS_EXACT_PAIRS, GFS_AVG_PAIRS)
        path = _fetch_byte_ranges(base_url, ranges, timeout=60, retries=3)
        if path:
            _inc_src("gfs_s3")
            return path
    # Automatic per-step fallback to NOMADS CGI subregion filter.
    r = _get_with_retry(
        NOMADS_GFS,
        {
            "dir": f"/gfs.{date_str}/{cycle}/atmos",
            "file": f"gfs.t{cycle}z.pgrb2.0p25.f{fhr:03d}",
            "var_TMP": "on", "var_RH": "on", "var_UGRD": "on", "var_VGRD": "on",
            "var_PRATE": "on", "var_TCDC": "on", "var_CAPE": "on",
            "var_DSWRF": "on", "var_GUST": "on", "var_PRMSL": "on", "var_VIS": "on",
            "lev_2_m_above_ground": "on", "lev_10_m_above_ground": "on",
            "lev_80_m_above_ground": "on", "lev_100_m_above_ground": "on",
            "lev_mean_sea_level": "on",
            "lev_surface": "on", "lev_entire_atmosphere": "on",
            "subregion": "", "toplat": str(LAT_MAX), "bottomlat": str(LAT_MIN),
            "leftlon": str(LON_MIN), "rightlon": str(LON_MAX),
        },
        timeout=60,
        retries=3,
    )
    if r is None or r.status_code != 200 or not r.content:
        return None
    _inc_src("gfs_nomads")
    return _write_temp_grib(r.content)


def _gefs_probe_ok(date_str: str, fhr: int) -> bool:
    idx_url = f"{S3_GEFS}/gefs.{date_str}/00/atmos/pgrb2ap5/geavg.t00z.pgrb2a.0p50.f{fhr:03d}.idx"
    r = _get_with_retry(idx_url, timeout=20, retries=2)
    if r is not None and r.status_code == 200 and ":TMP:2 m above ground:" in r.text:
        return True
    r2 = _get_with_retry(
        NOMADS_GEFS,
        {
            "dir": f"/gefs.{date_str}/00/atmos/pgrb2ap5",
            "file": f"geavg.t00z.pgrb2a.0p50.f{fhr:03d}",
            "var_TMP": "on",
            "lev_2_m_above_ground": "on",
        },
        timeout=25,
        retries=2,
    )
    return bool(r2 is not None and r2.status_code == 200)


def find_latest_gefs_cycle(cycle_dt: datetime.datetime) -> datetime.datetime | None:
    base_00z = cycle_dt.replace(hour=0, minute=0, second=0, microsecond=0)
    for days_back in (0, 1):
        cand_dt = base_00z - datetime.timedelta(days=days_back)
        if _gefs_probe_ok(cand_dt.strftime("%Y%m%d"), 408):
            return cand_dt
    return None


def fetch_gefs_step(date_str: str, fhr: int) -> str | None:
    base_url = f"{S3_GEFS}/gefs.{date_str}/00/atmos/pgrb2ap5/geavg.t00z.pgrb2a.0p50.f{fhr:03d}"
    idx_r = _get_with_retry(f"{base_url}.idx", timeout=20, retries=2)
    if idx_r is not None and idx_r.status_code == 200:
        ranges = _parse_noaa_idx(idx_r.text, GEFS_AVG_PAIRS)
        path = _fetch_byte_ranges(base_url, ranges, timeout=60, retries=2)
        if path:
            _inc_src("gefs_s3")
            return path
    r = _get_with_retry(
        NOMADS_GEFS,
        {
            "dir": f"/gefs.{date_str}/00/atmos/pgrb2ap5",
            "file": f"geavg.t00z.pgrb2a.0p50.f{fhr:03d}",
            "var_TMP": "on", "var_UGRD": "on", "var_VGRD": "on", "var_APCP": "on",
            "lev_2_m_above_ground": "on", "lev_10_m_above_ground": "on", "lev_surface": "on",
            "subregion": "", "toplat": str(LAT_MAX), "bottomlat": str(LAT_MIN),
            "leftlon": str(LON_MIN), "rightlon": str(LON_MAX),
        },
        timeout=60,
        retries=2,
    )
    if r is None or r.status_code != 200 or not r.content:
        return None
    _inc_src("gefs_nomads")
    return _write_temp_grib(r.content)


def fetch_gefs_spread_step(date_str: str, fhr: int) -> str | None:
    base_url = f"{S3_GEFS}/gefs.{date_str}/00/atmos/pgrb2ap5/gespr.t00z.pgrb2a.0p50.f{fhr:03d}"
    idx_r = _get_with_retry(f"{base_url}.idx", timeout=20, retries=2)
    if idx_r is not None and idx_r.status_code == 200:
        ranges = _parse_noaa_idx(idx_r.text, GEFS_SPR_PAIRS)
        path = _fetch_byte_ranges(base_url, ranges, timeout=60, retries=2)
        if path:
            _inc_src("gespr_s3")
            return path
    r = _get_with_retry(
        NOMADS_GEFS,
        {
            "dir": f"/gefs.{date_str}/00/atmos/pgrb2ap5",
            "file": f"gespr.t00z.pgrb2a.0p50.f{fhr:03d}",
            "var_TMP": "on", "var_UGRD": "on", "var_VGRD": "on",
            "var_DSWRF": "on", "var_PRMSL": "on",
            "lev_2_m_above_ground": "on", "lev_10_m_above_ground": "on",
            "lev_surface": "on", "lev_mean_sea_level": "on",
            "subregion": "", "toplat": str(LAT_MAX), "bottomlat": str(LAT_MIN),
            "leftlon": str(LON_MIN), "rightlon": str(LON_MAX),
        },
        timeout=60,
        retries=2,
    )
    if r is None or r.status_code != 200 or not r.content:
        return None
    _inc_src("gespr_nomads")
    return _write_temp_grib(r.content)


def find_latest_ecmwf_cycle() -> tuple[str, str] | None:
    now_utc = datetime.datetime.now(datetime.timezone.utc)
    seen = set()
    for offset in (7, 19, 31):
        dt = now_utc - datetime.timedelta(hours=offset)
        c = "12" if dt.hour >= 12 else "00"
        d = dt.strftime("%Y%m%d")
        if (d, c) in seen:
            continue
        seen.add((d, c))
        idx0 = f"{ECMWF_BASE}/{d}/{c}z/ifs/0p25/oper/{d}{c}0000-0h-oper-fc.index"
        idx240 = f"{ECMWF_BASE}/{d}/{c}z/ifs/0p25/oper/{d}{c}0000-240h-oper-fc.index"
        r0 = _get_with_retry(idx0, timeout=20, retries=2)
        r240 = _get_with_retry(idx240, timeout=20, retries=2) if r0 is not None and r0.status_code == 200 else None
        if r240 is not None and r240.status_code == 200:
            return d, c
    return None


def fetch_ecmwf_step(date_str: str, cycle: str, fhr: int) -> str | None:
    stem = f"{ECMWF_BASE}/{date_str}/{cycle}z/ifs/0p25/oper/{date_str}{cycle}0000-{fhr}h-oper-fc"
    idx_r = _get_with_retry(f"{stem}.index", timeout=25, retries=3)
    if idx_r is None or idx_r.status_code != 200:
        return None
    ranges: list[tuple[int, int | None]] = []
    for ln in idx_r.text.splitlines():
        if not ln.strip():
            continue
        obj = json.loads(ln)
        param = obj.get("param")
        if obj.get("levtype") != "sfc" or param not in ECMWF_PARAMS:
            continue
        if fhr == 0 and param in ("ssrd", "10fg", "tp"):
            continue
        off = int(obj["_offset"])
        length = int(obj["_length"])
        ranges.append((off, off + length - 1))
    path = _fetch_byte_ranges(f"{stem}.grib2", _merge_ranges(ranges), timeout=60, retries=3)
    if path:
        _inc_src("ecmwf")
    return path


def fetch_ww3_step(date_str: str, cycle: str, fhr: int) -> str | None:
    base_url = f"{S3_GFS}/gfs.{date_str}/{cycle}/wave/gridded/gfswave.t{cycle}z.global.0p25.f{fhr:03d}.grib2"
    idx_r = _get_with_retry(f"{base_url}.idx", timeout=20, retries=2)
    if idx_r is None or idx_r.status_code != 200:
        return None
    ranges = _parse_noaa_idx(idx_r.text, WW3_PAIRS)
    path = _fetch_byte_ranges(base_url, ranges, timeout=60, retries=2)
    if path:
        _inc_src("ww3")
    return path


def extract_ww3_arrays(grib_path: str):
    ds_ref = _crop_india(xr.open_dataset(grib_path, engine="cfgrib", backend_kwargs={"filter_by_keys": {"shortName": "swh"}, "indexpath": ""}))
    lats = [round(float(x), 2) for x in ds_ref.latitude.values]
    lons = [round(float(x), 2) for x in ds_ref.longitude.values]
    htsgw = np.asarray(ds_ref[next(iter(ds_ref.data_vars))].values, dtype=float)
    ds_ref.close()
    perpw = _open_var_opt(grib_path, [{"shortName": "perpw"}, {"shortName": "mwp"}])
    dirpw = _open_var_opt(grib_path, [{"shortName": "dirpw"}, {"shortName": "mwd"}])
    ws = _open_var_opt(grib_path, [{"shortName": "ws"}])
    ws_kmh = ws * 3.6 if ws is not None else None
    return lats, lons, htsgw, perpw, dirpw, ws_kmh


def _nearest_ocean_idx(arr, i0: int, j0: int, max_r: int = 3) -> tuple[int, int]:
    if arr is not None and np.isfinite(arr[i0, j0]):
        return i0, j0
    nrows, ncols = arr.shape
    best = None
    best_d2 = max_r * max_r + 1
    for di in range(-max_r, max_r + 1):
        for dj in range(-max_r, max_r + 1):
            ni, nj = i0 + di, j0 + dj
            if 0 <= ni < nrows and 0 <= nj < ncols and np.isfinite(arr[ni, nj]):
                d2 = di * di + dj * dj
                if d2 < best_d2:
                    best_d2 = d2
                    best = (ni, nj)
    return best if best is not None else (i0, j0)


def build_marine_ports(lats, lons, ww3_steps: dict, cycle_str: str, updated_at: str) -> dict | None:
    if not ww3_steps:
        return None
    fhrs = sorted(ww3_steps.keys())
    ref_arr = ww3_steps[fhrs[0]][0]
    ports = []
    for p in INDIAN_PORTS:
        i0 = min(range(len(lats)), key=lambda k: abs(lats[k] - p["lat"]))
        j0 = min(range(len(lons)), key=lambda k: abs(lons[k] - p["lon"]))
        i, j = _nearest_ocean_idx(ref_arr, i0, j0)
        series = [
            {
                "fhr": h,
                "swh_m": _val(ww3_steps[h][0], i, j, 1.0, 2),
                "period_s": _val(ww3_steps[h][1], i, j, 1.0, 1),
                "dir_deg": _val(ww3_steps[h][2], i, j, 1.0, 0),
                "wind_kmh": _val(ww3_steps[h][3], i, j, 1.0, 1),
            }
            for h in fhrs
        ]
        ports.append({
            "id": p["id"],
            "name": p["name"],
            "coast": p["coast"],
            "lat": p["lat"],
            "lon": p["lon"],
            "gridLat": lats[i],
            "gridLon": lons[j],
            "steps": series,
        })
    return {
        "source": "NOAA-GFS-Wave-WW3-0.25",
        "license": "US Government Public Domain (17 USC 105)",
        "cycle": cycle_str,
        "updatedAt": updated_at,
        "count": len(ports),
        "ports": ports,
    }


def _open_var(grib_path: str, var_name: str, filter_candidates: list[dict], fallback):
    for fk in filter_candidates:
        try:
            ds = xr.open_dataset(
                grib_path,
                engine="cfgrib",
                backend_kwargs={"filter_by_keys": fk, "indexpath": ""},
            )
            if var_name in ds:
                arr = np.nan_to_num(_crop_india(ds[var_name]).values, nan=0.0)
                ds.close()
                return arr
            ds.close()
        except Exception:
            continue
    return fallback


def _open_var_opt(grib_path: str, filter_candidates: list[dict]):
    for fk in filter_candidates:
        try:
            ds = xr.open_dataset(
                grib_path,
                engine="cfgrib",
                backend_kwargs={"filter_by_keys": fk, "indexpath": ""},
            )
            if ds.data_vars:
                vname = next(iter(ds.data_vars))
                arr = np.asarray(_crop_india(ds[vname]).values, dtype=float)
                ds.close()
                return arr
            ds.close()
        except Exception:
            continue
    return None


def _val(arr, i: int, j: int, scale: float = 1.0, ndigits: int = 1):
    if arr is None:
        return None
    v = float(arr[i, j])
    if not np.isfinite(v):
        return None
    return round(v * scale, ndigits)


def _agg(steps, idx: int, i: int, j: int, fn, scale: float = 1.0, ndigits: int = 1):
    vals = [float(s[idx][i, j]) for s in steps if s[idx] is not None and np.isfinite(s[idx][i, j])]
    if not vals:
        return None
    return round(fn(vals) * scale, ndigits)


def extract_arrays(grib_path: str):
    ds_2m = _crop_india(xr.open_dataset(grib_path, engine="cfgrib", backend_kwargs={"filter_by_keys": {"typeOfLevel": "heightAboveGround", "level": 2}, "indexpath": ""}))
    ds_10m = _crop_india(xr.open_dataset(grib_path, engine="cfgrib", backend_kwargs={"filter_by_keys": {"typeOfLevel": "heightAboveGround", "level": 10}, "indexpath": ""}))
    lats = [round(float(x), 2) for x in ds_2m.latitude.values]
    lons = [round(float(x), 2) for x in ds_2m.longitude.values]
    t2m = ds_2m["t2m"].values - 273.15
    rh2 = ds_2m["r2"].values if "r2" in ds_2m else np.full_like(t2m, 50.0)
    u10 = ds_10m["u10"].values if "u10" in ds_10m else np.zeros_like(t2m)
    v10 = ds_10m["v10"].values if "v10" in ds_10m else np.zeros_like(t2m)
    ds_2m.close()
    ds_10m.close()
    wind = np.sqrt(u10**2 + v10**2) * 3.6
    zeros = np.zeros_like(t2m)
    # GFS f001+ carries both instant and avg stepTypes on surface/atmosphere; pin shortName/stepType to avoid DatasetBuildError.
    prate = _open_var(grib_path, "prate", [
        {"typeOfLevel": "surface", "shortName": "prate", "stepType": "avg"},
        {"typeOfLevel": "surface", "stepType": "avg"},
        {"typeOfLevel": "surface", "stepType": "instant"},
        {"typeOfLevel": "surface"},
    ], zeros)
    cape = _open_var(grib_path, "cape", [
        {"typeOfLevel": "surface", "shortName": "cape", "stepType": "instant"},
        {"typeOfLevel": "surface", "stepType": "instant"},
        {"typeOfLevel": "surface"},
    ], zeros)
    tcc = _open_var(grib_path, "tcc", [
        {"typeOfLevel": "atmosphere", "shortName": "tcc", "stepType": "instant"},
        {"typeOfLevel": "atmosphere", "stepType": "instant"},
        {"typeOfLevel": "atmosphere", "stepType": "avg"},
        {"typeOfLevel": "atmosphereSingleLayer"},
        {"typeOfLevel": "atmosphere"},
    ], zeros)
    # Renewable energy / CERC DSM & aviation parameters (None when absent, e.g., DSWRF on f000; never fake 0).
    dswrf = _open_var_opt(grib_path, [
        {"typeOfLevel": "surface", "shortName": "dswrf", "stepType": "avg"},
        {"typeOfLevel": "surface", "shortName": "sdswrf", "stepType": "avg"},
        {"typeOfLevel": "surface", "shortName": "dswrf", "stepType": "instant"},
        {"typeOfLevel": "surface", "shortName": "sdswrf"},
        {"typeOfLevel": "surface", "shortName": "dswrf"},
    ])
    gust_ms = _open_var_opt(grib_path, [
        {"typeOfLevel": "surface", "shortName": "gust", "stepType": "instant"},
        {"typeOfLevel": "surface", "shortName": "gust"},
        {"typeOfLevel": "heightAboveGround", "shortName": "gust"},
    ])
    gust = gust_ms * 3.6 if gust_ms is not None else None
    prmsl = _open_var_opt(grib_path, [
        {"typeOfLevel": "meanSea", "shortName": "prmsl"},
        {"typeOfLevel": "meanSea", "shortName": "msl"},
    ])
    vis = _open_var_opt(grib_path, [
        {"typeOfLevel": "surface", "shortName": "vis", "stepType": "instant"},
        {"typeOfLevel": "surface", "shortName": "vis"},
    ])
    u80 = _open_var_opt(grib_path, [
        {"typeOfLevel": "heightAboveGround", "level": 80, "shortName": "u"},
        {"typeOfLevel": "heightAboveGround", "level": 80, "shortName": "u80"},
    ])
    v80 = _open_var_opt(grib_path, [
        {"typeOfLevel": "heightAboveGround", "level": 80, "shortName": "v"},
        {"typeOfLevel": "heightAboveGround", "level": 80, "shortName": "v80"},
    ])
    w80 = np.sqrt(u80**2 + v80**2) * 3.6 if u80 is not None and v80 is not None else None
    u100 = _open_var_opt(grib_path, [
        {"typeOfLevel": "heightAboveGround", "level": 100, "shortName": "u100"},
        {"typeOfLevel": "heightAboveGround", "level": 100, "shortName": "u"},
    ])
    v100 = _open_var_opt(grib_path, [
        {"typeOfLevel": "heightAboveGround", "level": 100, "shortName": "v100"},
        {"typeOfLevel": "heightAboveGround", "level": 100, "shortName": "v"},
    ])
    w100 = np.sqrt(u100**2 + v100**2) * 3.6 if u100 is not None and v100 is not None else None
    return lats, lons, t2m, rh2, u10, v10, wind, prate, tcc, cape, dswrf, gust, prmsl, vis, w80, w100


def extract_gefs_arrays(grib_path: str):
    ds_2m = _crop_india(xr.open_dataset(grib_path, engine="cfgrib", backend_kwargs={"filter_by_keys": {"typeOfLevel": "heightAboveGround", "level": 2}, "indexpath": ""}))
    ds_10m = _crop_india(xr.open_dataset(grib_path, engine="cfgrib", backend_kwargs={"filter_by_keys": {"typeOfLevel": "heightAboveGround", "level": 10}, "indexpath": ""}))
    lats = [round(float(x), 2) for x in ds_2m.latitude.values]
    lons = [round(float(x), 2) for x in ds_2m.longitude.values]
    t2m = np.nan_to_num(ds_2m["t2m"].values - 273.15, nan=0.0)
    u10 = np.nan_to_num(ds_10m["u10"].values if "u10" in ds_10m else np.zeros_like(t2m), nan=0.0)
    v10 = np.nan_to_num(ds_10m["v10"].values if "v10" in ds_10m else np.zeros_like(t2m), nan=0.0)
    ds_2m.close()
    ds_10m.close()
    wind = np.sqrt(u10**2 + v10**2) * 3.6
    zeros = np.zeros_like(t2m)
    # GEFS APCP is 6-hourly accumulated precipitation (kg/m^2 == mm)
    apcp = _open_var(grib_path, "tp", [
        {"typeOfLevel": "surface", "stepType": "accum"},
        {"typeOfLevel": "surface"},
    ], zeros)
    return lats, lons, t2m, wind, apcp


def extract_gefs_spread_arrays(grib_path: str):
    # Ensemble 1-sigma std dev (gespr): do NOT subtract 273.15 from temperature spread.
    t_spr = _open_var_opt(grib_path, [
        {"typeOfLevel": "heightAboveGround", "level": 2, "shortName": "2t"},
        {"typeOfLevel": "heightAboveGround", "level": 2},
    ])
    u_spr = _open_var_opt(grib_path, [
        {"typeOfLevel": "heightAboveGround", "level": 10, "shortName": "10u"},
        {"typeOfLevel": "heightAboveGround", "level": 10, "shortName": "u"},
    ])
    v_spr = _open_var_opt(grib_path, [
        {"typeOfLevel": "heightAboveGround", "level": 10, "shortName": "10v"},
        {"typeOfLevel": "heightAboveGround", "level": 10, "shortName": "v"},
    ])
    w_spr = np.sqrt(u_spr**2 + v_spr**2) * 3.6 if u_spr is not None and v_spr is not None else None
    dswrf_spr = _open_var_opt(grib_path, [
        {"typeOfLevel": "surface", "shortName": "dswrf", "stepType": "avg"},
        {"typeOfLevel": "surface", "shortName": "sdswrf", "stepType": "avg"},
        {"typeOfLevel": "surface", "shortName": "dswrf"},
        {"typeOfLevel": "surface", "shortName": "sdswrf"},
    ])
    prmsl_spr = _open_var_opt(grib_path, [
        {"typeOfLevel": "meanSea", "shortName": "prmsl"},
        {"typeOfLevel": "meanSea", "shortName": "msl"},
    ])
    ds_ref = _crop_india(xr.open_dataset(grib_path, engine="cfgrib", backend_kwargs={"filter_by_keys": {"typeOfLevel": "heightAboveGround", "level": 2}, "indexpath": ""}))
    lats = [round(float(x), 2) for x in ds_ref.latitude.values]
    lons = [round(float(x), 2) for x in ds_ref.longitude.values]
    ds_ref.close()
    return lats, lons, t_spr, w_spr, dswrf_spr, prmsl_spr


def extract_ecmwf_arrays(grib_path: str):
    ds_ref = _crop_india(xr.open_dataset(grib_path, engine="cfgrib", backend_kwargs={"filter_by_keys": {"shortName": "2t"}, "indexpath": ""}))
    lats = [round(float(x), 2) for x in ds_ref.latitude.values]
    lons = [round(float(x), 2) for x in ds_ref.longitude.values]
    t2m = np.asarray(ds_ref[next(iter(ds_ref.data_vars))].values, dtype=float) - 273.15
    ds_ref.close()
    d2m_k = _open_var_opt(grib_path, [{"shortName": "2d"}])
    if d2m_k is not None:
        td = d2m_k - 273.15
        rh = np.clip(100.0 * np.exp(17.625 * td / (243.04 + td)) / np.exp(17.625 * t2m / (243.04 + t2m)), 0.0, 100.0)
    else:
        rh = None
    u10 = _open_var_opt(grib_path, [{"shortName": "10u"}])
    v10 = _open_var_opt(grib_path, [{"shortName": "10v"}])
    w10 = np.sqrt(u10**2 + v10**2) * 3.6 if u10 is not None and v10 is not None else None
    u100 = _open_var_opt(grib_path, [{"shortName": "100u"}])
    v100 = _open_var_opt(grib_path, [{"shortName": "100v"}])
    w100 = np.sqrt(u100**2 + v100**2) * 3.6 if u100 is not None and v100 is not None else None
    gust_ms = _open_var_opt(grib_path, [{"shortName": "10fg"}])
    gust = gust_ms * 3.6 if gust_ms is not None else None
    prmsl = _open_var_opt(grib_path, [{"shortName": "msl"}])
    tp_m = _open_var_opt(grib_path, [{"shortName": "tp"}])
    ssrd_jm2 = _open_var_opt(grib_path, [{"shortName": "ssrd"}])
    return lats, lons, t2m, rh, w10, w100, gust, prmsl, tp_m, ssrd_jm2


def build_radar_png(lats, u10, v10, prate) -> bytes:
    flip = lats[0] < lats[-1]
    u_img = np.flipud(u10) if flip else u10
    v_img = np.flipud(v10) if flip else v10
    p_img = np.flipud(prate) if flip else prate
    rgba = np.stack([
        np.clip((u_img + 40.0) / 80.0 * 255.0, 0, 255).astype(np.uint8),
        np.clip((v_img + 40.0) / 80.0 * 255.0, 0, 255).astype(np.uint8),
        np.clip(p_img / 0.005 * 255.0, 0, 255).astype(np.uint8),
        np.full_like(u_img, 255, dtype=np.uint8),  # Always A=255 so browser canvas never premultiplies RGB to 0
    ], axis=-1)
    buf = io.BytesIO()
    Image.fromarray(rgba, mode="RGBA").save(buf, format="PNG")
    return buf.getvalue()


def build_layers_png(lats, tcc, cape) -> bytes:
    flip = lats[0] < lats[-1]
    c_img = np.flipud(tcc) if flip else tcc
    k_img = np.flipud(cape) if flip else cape
    rgba = np.stack([
        np.clip(c_img / 100.0 * 255.0, 0, 255).astype(np.uint8),
        np.clip(k_img / 4000.0 * 255.0, 0, 255).astype(np.uint8),
        np.zeros_like(c_img, dtype=np.uint8),
        np.full_like(c_img, 255, dtype=np.uint8),
    ], axis=-1)
    buf = io.BytesIO()
    Image.fromarray(rgba, mode="RGBA").save(buf, format="PNG")
    return buf.getvalue()


def get_r2_client():
    endpoint = os.environ.get("R2_ENDPOINT") or f"https://{os.environ['R2_ACCOUNT_ID']}.r2.cloudflarestorage.com"
    return boto3.client(
        "s3",
        endpoint_url=endpoint,
        aws_access_key_id=os.environ["R2_ACCESS_KEY_ID"],
        aws_secret_access_key=os.environ["R2_SECRET_ACCESS_KEY"],
        region_name="auto",
        config=Config(max_pool_connections=32, retries={"max_attempts": 3, "mode": "standard"}),
    )


def load_top_cities(limit: int = 100) -> list[dict]:
    cities_ts = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "src", "data", "cities.ts")
    if not os.path.exists(cities_ts):
        return []
    with open(cities_ts, "r", encoding="utf-8") as f:
        text = f.read()
    pattern = re.compile(
        r'\{\s*name:\s*"([^"]+)",\s*state:\s*"([^"]*)",\s*lat:\s*([-0-9.]+),\s*lon:\s*([-0-9.]+)\s*\}'
    )
    cities = []
    seen = set()
    for name, state, lat_s, lon_s in pattern.findall(text):
        cid = re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")
        if cid in seen or cid in ("india", "all-india"):
            continue
        seen.add(cid)
        cities.append({
            "id": cid,
            "name": name,
            "state": state or "India",
            "lat": float(lat_s),
            "lon": float(lon_s),
        })
        if len(cities) >= limit:
            break
    return cities


def build_india_summary(cities, lats, lons, t0, rh0, w0, prate1, cycle_str: str, updated_at: str) -> dict:
    items = []
    for c in cities:
        i = min(range(len(lats)), key=lambda k: abs(lats[k] - c["lat"]))
        j = min(range(len(lons)), key=lambda k: abs(lons[k] - c["lon"]))
        rain_mm_h = round(float(prate1[i, j]) * 3600.0, 2) if prate1 is not None else 0.0
        items.append({
            "id": c["id"],
            "name": c["name"],
            "state": c["state"],
            "lat": round(c["lat"], 4),
            "lon": round(c["lon"], 4),
            "t": round(float(t0[i, j]), 1),
            "rh": round(float(rh0[i, j]), 0),
            "w": round(float(w0[i, j]), 1),
            "rain_mm_h": rain_mm_h,
            "rain": rain_mm_h >= 0.1,
            "aqi": None,  # Populated separately from NASA GEOS-CF v2 (never synthetic)
        })
    return {
        "source": "NOAA-GFS-0.25",
        "cycle": cycle_str,
        "updatedAt": updated_at,
        "count": len(items),
        "cities": items,
    }


def _format_live(step0, i: int, j: int) -> dict:
    return {
        "t": round(float(step0[0][i, j]), 1),
        "rh": round(float(step0[1][i, j]), 0),
        "w": round(float(step0[2][i, j]), 1),
        "gust": _val(step0[5], i, j, 1.0, 1),
        "prmsl": _val(step0[6], i, j, 0.01, 1),
        "vis_km": _val(step0[7], i, j, 0.001, 2),
        "w80": _val(step0[8], i, j, 1.0, 1),
        "w100": _val(step0[9], i, j, 1.0, 1),
    }


def _format_hourly(hourly_steps, i: int, j: int) -> list[dict]:
    return [
        {
            "fhr": h,
            "t": round(float(hourly_steps[h][0][i, j]), 1),
            "rh": round(float(hourly_steps[h][1][i, j]), 0),
            "w": round(float(hourly_steps[h][2][i, j]), 1),
            "p": round(float(hourly_steps[h][3][i, j]) * 3600, 2),
            "dswrf": _val(hourly_steps[h][4], i, j, 1.0, 1),
            "gust": _val(hourly_steps[h][5], i, j, 1.0, 1),
            "prmsl": _val(hourly_steps[h][6], i, j, 0.01, 1),
            "vis_km": _val(hourly_steps[h][7], i, j, 0.001, 2),
            "w80": _val(hourly_steps[h][8], i, j, 1.0, 1),
            "w100": _val(hourly_steps[h][9], i, j, 1.0, 1),
        }
        for h in range(1, 25)
        if h in hourly_steps
    ]


def _format_daily(daily_buckets, spread_buckets, i: int, j: int, si: int | None, sj: int | None) -> list[dict]:
    daily = []
    for day_key in sorted(daily_buckets.keys()):
        steps = daily_buckets[day_key]
        temps = [float(s[0][i, j]) for s in steps]
        rhs = [float(s[1][i, j]) for s in steps]
        winds = [float(s[2][i, j]) for s in steps]
        prates = [float(s[3][i, j]) * 21600 for s in steps]  # 6h mm
        entry = {
            "date": day_key,
            "t_min": round(min(temps), 1),
            "t_max": round(max(temps), 1),
            "rh_avg": round(sum(rhs) / len(rhs), 0),
            "w_max": round(max(winds), 1),
            "p_sum": round(sum(prates), 2),
            "dswrf_avg": _agg(steps, 4, i, j, lambda v: sum(v) / len(v), 1.0, 1),
            "dswrf_max": _agg(steps, 4, i, j, max, 1.0, 1),
            "gust_max": _agg(steps, 5, i, j, max, 1.0, 1),
            "prmsl_min": _agg(steps, 6, i, j, min, 0.01, 1),
            "vis_min_km": _agg(steps, 7, i, j, min, 0.001, 2),
            "w80_max": _agg(steps, 8, i, j, max, 1.0, 1),
            "w100_max": _agg(steps, 9, i, j, max, 1.0, 1),
        }
        if spread_buckets and si is not None and sj is not None and day_key in spread_buckets:
            s_steps = spread_buckets[day_key]
            entry["t_spr"] = _agg(s_steps, 0, si, sj, max, 1.0, 2)
            entry["w_spr"] = _agg(s_steps, 1, si, sj, max, 1.0, 2)
            entry["dswrf_spr"] = _agg(s_steps, 2, si, sj, max, 1.0, 1)
            entry["prmsl_spr"] = _agg(s_steps, 3, si, sj, max, 0.01, 2)
        daily.append(entry)
    return daily


def _fetch_active_indian_airports() -> list[dict]:
    url = "https://aviationweather.gov/api/data/metar?bbox=6.5,68.0,35.5,97.5&format=json"
    r = _get_with_retry(url, timeout=20, retries=2)
    if r is None or r.status_code != 200:
        return []
    raw = r.json()
    if not isinstance(raw, list):
        return []
    seen = set()
    out = []
    for item in raw:
        icao = str(item.get("icaoId") or "").upper()
        if not re.match(r"^(VA|VE|VI|VO)[A-Z0-9]{2}$", icao) or icao in seen:
            continue
        lat = item.get("lat")
        lon = item.get("lon")
        if not isinstance(lat, (int, float)) or not isinstance(lon, (int, float)):
            continue
        if not (LAT_MIN <= lat <= LAT_MAX and LON_MIN <= lon <= LON_MAX):
            continue
        seen.add(icao)
        out.append({"icaoId": icao, "lat": float(lat), "lon": float(lon)})
    return out


def build_airport_archive(
    lats, lons, hourly_steps, daily_buckets, cycle_str: str, updated_at: str,
    spread_buckets=None, spread_lats=None, spread_lons=None, airports: list[dict] | None = None,
) -> dict | None:
    """Snapshot GFS forecasts at active Indian ICAO airport coordinates for rolling verification."""
    airports = airports if airports is not None else _fetch_active_indian_airports()
    if not airports:
        return None
    stations = []
    step0 = hourly_steps[0]
    for ap in airports:
        lat, lon = ap["lat"], ap["lon"]
        i = min(range(len(lats)), key=lambda k: abs(lats[k] - lat))
        j = min(range(len(lons)), key=lambda k: abs(lons[k] - lon))
        si = min(range(len(spread_lats)), key=lambda k: abs(spread_lats[k] - lat)) if spread_lats else None
        sj = min(range(len(spread_lons)), key=lambda k: abs(spread_lons[k] - lon)) if spread_lons else None
        spread_by_date = {}
        if spread_buckets and si is not None and sj is not None:
            for d_off in (0, 1, 2):
                dk = (datetime.date(int(cycle_str[:4]), int(cycle_str[4:6]), int(cycle_str[6:8])) + datetime.timedelta(days=d_off)).isoformat()
                if dk in spread_buckets:
                    s_steps = spread_buckets[dk]
                    spread_by_date[dk] = {
                        "date": dk,
                        "t_spr": _agg(s_steps, 0, si, sj, max, 1.0, 2),
                        "w_spr": _agg(s_steps, 1, si, sj, max, 1.0, 2),
                        "dswrf_spr": _agg(s_steps, 2, si, sj, max, 1.0, 1),
                        "prmsl_spr": _agg(s_steps, 3, si, sj, max, 0.01, 2),
                    }
        stations.append({
            "icaoId": ap["icaoId"],
            "lat": round(lat, 4),
            "lon": round(lon, 4),
            "gridLat": lats[i],
            "gridLon": lons[j],
            "live": _format_live(step0, i, j),
            "hourly_24h": _format_hourly(hourly_steps, i, j),
            "daily_16d": _format_daily(daily_buckets, spread_buckets, i, j, si, sj),
            **({"spread_by_date": spread_by_date} if spread_by_date else {}),
        })
    return {
        "source": "NOAA-GFS-0.25",
        "license": "US Government Public Domain (17 USC 105)",
        "cycle": cycle_str,
        "updatedAt": updated_at,
        "count": len(stations),
        "stations": stations,
    }


def build_ecmwf_airports(lats, lons, ecmwf_steps: dict, cycle_str: str, updated_at: str, airports: list[dict]) -> dict | None:
    if not airports or not ecmwf_steps:
        return None
    fhrs = sorted(ecmwf_steps.keys())
    stations = []
    for ap in airports:
        lat, lon = ap["lat"], ap["lon"]
        i = min(range(len(lats)), key=lambda k: abs(lats[k] - lat))
        j = min(range(len(lons)), key=lambda k: abs(lons[k] - lon))
        series = []
        prev_h = prev_tp = prev_ssrd = None
        for h in fhrs:
            t2m, rh, w10, w100, gust, prmsl, tp_m, ssrd_jm2 = ecmwf_steps[h]
            # ECMWF tp (m) and ssrd (J/m2) are cumulative from step=0; de-accumulate over step interval.
            p_mm = dswrf = None
            cur_tp = float(tp_m[i, j]) if tp_m is not None and np.isfinite(tp_m[i, j]) else None
            cur_ssrd = float(ssrd_jm2[i, j]) if ssrd_jm2 is not None and np.isfinite(ssrd_jm2[i, j]) else None
            if prev_h is not None and h > prev_h:
                dt_s = (h - prev_h) * 3600.0
                if cur_tp is not None and prev_tp is not None:
                    p_mm = round(max(0.0, (cur_tp - prev_tp) * 1000.0), 2)
                if cur_ssrd is not None and prev_ssrd is not None:
                    dswrf = round(max(0.0, (cur_ssrd - prev_ssrd) / dt_s), 1)
            if h == 0:
                prev_tp = 0.0
                prev_ssrd = 0.0
                prev_h = 0
            else:
                if cur_tp is not None:
                    prev_tp = cur_tp
                if cur_ssrd is not None:
                    prev_ssrd = cur_ssrd
                if cur_tp is not None or cur_ssrd is not None:
                    prev_h = h
            series.append({
                "fhr": h,
                "t": _val(t2m, i, j, 1.0, 1),
                "rh": _val(rh, i, j, 1.0, 0),
                "w": _val(w10, i, j, 1.0, 1),
                "w100": _val(w100, i, j, 1.0, 1),
                "gust": _val(gust, i, j, 1.0, 1),
                "prmsl": _val(prmsl, i, j, 0.01, 1),
                "p_mm": p_mm,
                "dswrf": dswrf,
            })
        stations.append({
            "icaoId": ap["icaoId"],
            "lat": round(lat, 4),
            "lon": round(lon, 4),
            "gridLat": lats[i],
            "gridLon": lons[j],
            "steps": series,
        })
    return {
        "source": "ECMWF-IFS-0.25",
        "license": "CC BY 4.0",
        "attribution": "Copyright © 2026 ECMWF. Source: ECMWF Open Data (IFS 0.25°), licensed under CC BY 4.0",
        "cycle": cycle_str,
        "updatedAt": updated_at,
        "count": len(stations),
        "stations": stations,
    }


def main():
    date_str, cycle = find_latest_gfs_cycle()
    cycle_dt = datetime.datetime.strptime(f"{date_str}{cycle}", "%Y%m%d%H").replace(tzinfo=datetime.timezone.utc)
    print(f"Syncing GFS cycle {date_str} {cycle}Z")

    # 1. Live (f000) + 24h Hourly (f001..f024) — parallel S3 byte-range download, serial cfgrib decode
    hourly_steps = {}
    lats = lons = None
    radar_bytes = None
    layers_bytes = None
    f0_uv = None
    for fhr, parsed in _download_and_parse(
        list(range(0, 25)),
        lambda h: fetch_gfs_step(date_str, cycle, h),
        extract_arrays,
    ):
        if parsed is None:
            print(f"Warning: GFS f{fhr:03d} unavailable, skipping")
            continue
        la, lo, t2m, rh2, u10, v10, wind, prate, tcc, cape, dswrf, gust, prmsl, vis, w80, w100 = parsed
        if lats is None:
            lats, lons = la, lo
        if fhr == 0:
            f0_uv = (u10, v10, cape)
        if fhr == 1:
            # f001 has valid accumulated PRATE & TCDC (f000 analysis step omits them)
            u_use, v_use, cape_use = f0_uv if f0_uv is not None else (u10, v10, cape)
            cape_max = np.maximum(cape_use, cape)
            radar_bytes = build_radar_png(lats, u_use, v_use, prate)
            layers_bytes = build_layers_png(lats, tcc, cape_max)
            print(f"f001 stats: prate_max={float(np.max(prate)):.6f} tcc_max={float(np.max(tcc)):.1f}% cape_max={float(np.max(cape_max)):.1f}")
            print(
                "f001 energy stats: "
                f"dswrf_max={float(np.nanmax(dswrf)) if dswrf is not None else None} "
                f"w80_max={round(float(np.nanmax(w80)), 1) if w80 is not None else None} "
                f"w100_max={round(float(np.nanmax(w100)), 1) if w100 is not None else None} "
                f"gust_max={round(float(np.nanmax(gust)), 1) if gust is not None else None} "
                f"prmsl_min_hpa={round(float(np.nanmin(prmsl)) * 0.01, 1) if prmsl is not None else None} "
                f"vis_min_km={round(float(np.nanmin(vis)) * 0.001, 2) if vis is not None else None}"
            )
        hourly_steps[fhr] = (t2m, rh2, wind, prate, dswrf, gust, prmsl, vis, w80, w100)

    if 0 not in hourly_steps or lats is None or lons is None or radar_bytes is None:
        raise RuntimeError("Missing core GFS f000/f001 telemetry; aborting R2 update")

    # 2. Days 2..16 Daily (6-hourly steps f030..f384)
    daily_buckets = {}
    for fhr, parsed in _download_and_parse(
        list(range(30, 385, 6)),
        lambda h: fetch_gfs_step(date_str, cycle, h),
        extract_arrays,
    ):
        if parsed is None:
            print(f"Warning: GFS f{fhr:03d} unavailable, skipping")
            continue
        day_key = (cycle_dt + datetime.timedelta(hours=fhr)).strftime("%Y-%m-%d")
        _, _, t2m, rh2, _, _, wind, prate, _, _, dswrf, gust, prmsl, vis, w80, w100 = parsed
        daily_buckets.setdefault(day_key, []).append((t2m, rh2, wind, prate, dswrf, gust, prmsl, vis, w80, w100))

    # 3. Days 17..30 Monthly (GEFS 0.5 deg 00z cycle, f408..f720) + Days 0..16 Ensemble Spread (gespr, f006..f372)
    monthly_buckets = {}
    spread_buckets = {}
    gefs_lats = gefs_lons = None
    spread_lats = spread_lons = None
    gefs_spread_cycle = None
    gefs_cycle_dt = find_latest_gefs_cycle(cycle_dt)
    if gefs_cycle_dt is not None:
        gefs_date = gefs_cycle_dt.strftime("%Y%m%d")
        last_gfs_day = max(daily_buckets.keys()) if daily_buckets else ""
        monthly_fhrs = [
            fhr for fhr in range(408, 721, 6)
            if not (last_gfs_day and (gefs_cycle_dt + datetime.timedelta(hours=fhr)).strftime("%Y-%m-%d") <= last_gfs_day)
        ]
        for fhr, parsed in _download_and_parse(
            monthly_fhrs,
            lambda h: fetch_gefs_step(gefs_date, h),
            extract_gefs_arrays,
        ):
            if parsed is None:
                continue
            gla, glo, t2m, wind, apcp = parsed
            if gefs_lats is None:
                gefs_lats, gefs_lons = gla, glo
            day_key = (gefs_cycle_dt + datetime.timedelta(hours=fhr)).strftime("%Y-%m-%d")
            monthly_buckets.setdefault(day_key, []).append((t2m, wind, apcp))
        print(f"GEFS cycle {gefs_date}_00Z monthly_days={len(monthly_buckets)}")

        # Non-fatal: GEFS gespr covers Days 0..16 only (f408+ returns 404). Sample 06Z & 12Z (Indian daytime peak solar + diurnal spread).
        spread_fhrs = [f for d in range(0, 16) for f in (d * 24 + 6, d * 24 + 12)]
        for fhr, parsed in _download_and_parse(
            spread_fhrs,
            lambda h: fetch_gefs_spread_step(gefs_date, h),
            extract_gefs_spread_arrays,
        ):
            if parsed is None:
                continue
            sla, slo, t_spr, w_spr, dswrf_spr, prmsl_spr = parsed
            if spread_lats is None:
                spread_lats, spread_lons = sla, slo
            day_key = (gefs_cycle_dt + datetime.timedelta(hours=fhr)).strftime("%Y-%m-%d")
            spread_buckets.setdefault(day_key, []).append((t_spr, w_spr, dswrf_spr, prmsl_spr))
        if spread_buckets:
            gefs_spread_cycle = f"{gefs_date}_00Z"
            sample_day = sorted(spread_buckets.keys())[0]
            s0 = spread_buckets[sample_day][0]
            print(
                f"GEFS spread cycle {gefs_spread_cycle} days={len(spread_buckets)} sample={sample_day} "
                f"t_spr_max={round(float(np.nanmax(s0[0])), 2) if s0[0] is not None else None} "
                f"w_spr_max={round(float(np.nanmax(s0[1])), 2) if s0[1] is not None else None} "
                f"dswrf_spr_max={round(float(np.nanmax(s0[2])), 1) if s0[2] is not None else None} "
                f"prmsl_spr_max={round(float(np.nanmax(s0[3])) * 0.01, 2) if s0[3] is not None else None}"
            )
        else:
            print("Warning: No GEFS spread (gespr) steps available; spread fields omitted")
    else:
        print("Warning: No GEFS extended f408+ cycle available; monthly_30d and spread omitted")

    print(f"NOAA source stats: {SRC_COUNTS}")

    # 4. Slice into 2x2 deg tiles
    tiles = {}
    step0 = hourly_steps[0]
    t0, rh0, w0 = step0[:3]
    for i, lat in enumerate(lats):
        for j, lon in enumerate(lons):
            t_lat = int(lat // TILE_DEG * TILE_DEG)
            t_lon = int(lon // TILE_DEG * TILE_DEG)
            tile_key = f"{t_lat}_{t_lon}"
            cell_key = f"{lat},{lon}"
            si = min(range(len(spread_lats)), key=lambda k: abs(spread_lats[k] - lat)) if spread_lats else None
            sj = min(range(len(spread_lons)), key=lambda k: abs(spread_lons[k] - lon)) if spread_lons else None
            monthly = []
            if gefs_lats is not None and gefs_lons is not None and monthly_buckets:
                gi = min(range(len(gefs_lats)), key=lambda k: abs(gefs_lats[k] - lat))
                gj = min(range(len(gefs_lons)), key=lambda k: abs(gefs_lons[k] - lon))
                for day_key in sorted(monthly_buckets.keys()):
                    steps = monthly_buckets[day_key]
                    temps = [float(s[0][gi, gj]) for s in steps]
                    winds = [float(s[1][gi, gj]) for s in steps]
                    precips = [float(s[2][gi, gj]) for s in steps]
                    monthly.append({
                        "date": day_key,
                        "t_min": round(min(temps), 1),
                        "t_max": round(max(temps), 1),
                        "w_max": round(max(winds), 1),
                        "p_sum": round(sum(precips), 2),
                    })
            tiles.setdefault(tile_key, {})[cell_key] = {
                "live": {"t": round(float(t0[i, j]), 1), "rh": round(float(rh0[i, j]), 0), "w": round(float(w0[i, j]), 1)},
                "hourly_24h": [
                    {
                        "fhr": h,
                        "t": round(float(hourly_steps[h][0][i, j]), 1),
                        "rh": round(float(hourly_steps[h][1][i, j]), 0),
                        "w": round(float(hourly_steps[h][2][i, j]), 1),
                        "p": round(float(hourly_steps[h][3][i, j]) * 3600, 2),
                    }
                    for h in range(1, 25)
                    if h in hourly_steps
                ],
                "daily_16d": [
                    {
                        "date": day_key,
                        "t_min": round(min(float(s[0][i, j]) for s in daily_buckets[day_key]), 1),
                        "t_max": round(max(float(s[0][i, j]) for s in daily_buckets[day_key]), 1),
                        "rh_avg": round(sum(float(s[1][i, j]) for s in daily_buckets[day_key]) / len(daily_buckets[day_key]), 0),
                        "w_max": round(max(float(s[2][i, j]) for s in daily_buckets[day_key]), 1),
                        "p_sum": round(sum(float(s[3][i, j]) * 21600 for s in daily_buckets[day_key]), 2),
                    }
                    for day_key in sorted(daily_buckets.keys())
                ],
                "monthly_30d": monthly,
            }

    # 5. Upload public PNGs + consumer-only tiles to R2_BUCKET; write B2B/archive payloads to B2B_R2_BUCKET when set
    r2 = get_r2_client()
    bucket = os.environ["R2_BUCKET"]
    b2b_bucket = os.environ.get("B2B_R2_BUCKET") or bucket
    meta = {"source": "NOAA-GFS-0.25", "cycle": f"{date_str}_{cycle}Z"}

    r2.put_object(
        Bucket=bucket,
        Key="radar.png",
        Body=radar_bytes,
        ContentType="image/png",
        CacheControl="public, max-age=300, s-maxage=1800",
    )
    if layers_bytes:
        r2.put_object(
            Bucket=bucket,
            Key="layers.png",
            Body=layers_bytes,
            ContentType="image/png",
            CacheControl="public, max-age=300, s-maxage=1800",
        )

    def _upload_tile(item):
        tile_key, cells = item
        payload = json.dumps({**meta, "cells": cells}, separators=(",", ":")).encode("utf-8")
        r2.put_object(
            Bucket=bucket,
            Key=f"v1/tiles/{tile_key}.json",
            Body=payload,
            ContentType="application/json",
            CacheControl="public, max-age=1800, s-maxage=3600",
        )

    with ThreadPoolExecutor(max_workers=16) as pool:
        for _ in pool.map(_upload_tile, tiles.items()):
            pass

    updated_at = datetime.datetime.now(datetime.timezone.utc).isoformat()
    top_cities = load_top_cities(100)
    summary_bytes = b""
    if top_cities:
        prate1 = hourly_steps[1][3] if 1 in hourly_steps else None
        summary = build_india_summary(
            top_cities, lats, lons, t0, rh0, w0, prate1, f"{date_str}_{cycle}Z", updated_at
        )
        summary_bytes = json.dumps(summary, separators=(",", ":")).encode("utf-8")
        r2.put_object(
            Bucket=bucket,
            Key="india-summary.json",
            Body=summary_bytes,
            ContentType="application/json",
            CacheControl="public, max-age=300, s-maxage=1800",
        )

    # 6. Non-fatal append-only airport forecast snapshot for rolling verification archive
    try:
        airports = _fetch_active_indian_airports()
    except Exception as exc:
        print(f"Warning: active Indian airport fetch failed (non-fatal): {exc}")
        airports = []
    archive_info = None
    try:
        archive = build_airport_archive(
            lats, lons, hourly_steps, daily_buckets, f"{date_str}_{cycle}Z", updated_at,
            spread_buckets=spread_buckets, spread_lats=spread_lats, spread_lons=spread_lons,
            airports=airports,
        )
        if archive:
            archive_key = f"archive/gfs/{cycle_dt:%Y/%m/%d}/{date_str}_{cycle}Z_airports.json"
            archive_bytes = json.dumps(archive, separators=(",", ":")).encode("utf-8")
            r2.put_object(
                Bucket=b2b_bucket,
                Key=archive_key,
                Body=archive_bytes,
                ContentType="application/json",
                CacheControl="public, max-age=86400, immutable",
            )
            r2.put_object(
                Bucket=b2b_bucket,
                Key="b2b/gfs/latest_airports.json",
                Body=archive_bytes,
                ContentType="application/json",
                CacheControl="private, max-age=300",
            )
            archive_info = f"{archive_key} + b2b/gfs/latest_airports.json ({len(archive_bytes)} B, {archive['count']} airports -> {b2b_bucket})"
            print(f"Archived GFS airport snapshot: {archive_info}")
        else:
            print("Warning: GFS airport archive skipped (no active Indian ICAO stations returned)")
    except Exception as exc:
        print(f"Warning: GFS airport archive failed (non-fatal): {exc}")

    # 7. Non-fatal ECMWF Open Data (IFS 0.25 deg, CC BY 4.0) for multi-model blending & verification
    ecmwf_cycle_str = None
    try:
        ec_cyc = find_latest_ecmwf_cycle() if airports else None
        if ec_cyc is not None:
            ec_date, ec_hr = ec_cyc
            ec_dt = datetime.datetime.strptime(f"{ec_date}{ec_hr}", "%Y%m%d%H").replace(tzinfo=datetime.timezone.utc)
            ec_steps = {}
            ec_lats = ec_lons = None
            for fhr, parsed in _download_and_parse(
                ECMWF_STEPS,
                lambda h: fetch_ecmwf_step(ec_date, ec_hr, h),
                extract_ecmwf_arrays,
                batch_size=8,
            ):
                if parsed is None:
                    print(f"Warning: ECMWF f{fhr:03d} unavailable, skipping")
                    continue
                ela, elo, *rest = parsed
                if ec_lats is None:
                    ec_lats, ec_lons = ela, elo
                ec_steps[fhr] = tuple(rest)
            ec_payload = build_ecmwf_airports(ec_lats, ec_lons, ec_steps, f"{ec_date}_{ec_hr}Z", updated_at, airports) if ec_lats else None
            if ec_payload:
                ecmwf_cycle_str = f"{ec_date}_{ec_hr}Z"
                ec_bytes = json.dumps(ec_payload, separators=(",", ":")).encode("utf-8")
                r2.put_object(
                    Bucket=b2b_bucket,
                    Key="ecmwf/v1/airports.json",
                    Body=ec_bytes,
                    ContentType="application/json",
                    CacheControl="private, max-age=300",
                )
                ec_arch_key = f"archive/ecmwf/{ec_dt:%Y/%m/%d}/{ecmwf_cycle_str}_airports.json"
                r2.put_object(
                    Bucket=b2b_bucket,
                    Key=ec_arch_key,
                    Body=ec_bytes,
                    ContentType="application/json",
                    CacheControl="public, max-age=86400, immutable",
                )
                print(f"Uploaded ECMWF {ecmwf_cycle_str}: {len(ec_steps)} steps, {ec_payload['count']} airports ({len(ec_bytes)} B) -> {b2b_bucket}: ecmwf/v1/airports.json + {ec_arch_key}")
            else:
                print("Warning: ECMWF Open Data payload empty; skipped")
        else:
            print("Warning: ECMWF Open Data cycle unavailable or no airports; skipped")
    except Exception as exc:
        print(f"Warning: ECMWF Open Data failed (non-fatal): {exc}")

    # 8. Non-fatal NOAA WW3 / GFS-Wave 0.25 deg marine wave forecast for Indian ports -> private B2B bucket
    marine_cycle_str = None
    try:
        ww3_steps = {}
        ww3_lats = ww3_lons = None
        for fhr, parsed in _download_and_parse(
            WW3_STEPS,
            lambda h: fetch_ww3_step(date_str, cycle, h),
            extract_ww3_arrays,
            batch_size=6,
        ):
            if parsed is None:
                continue
            wla, wlo, *wrest = parsed
            if ww3_lats is None:
                ww3_lats, ww3_lons = wla, wlo
            ww3_steps[fhr] = tuple(wrest)
        marine_payload = build_marine_ports(ww3_lats, ww3_lons, ww3_steps, f"{date_str}_{cycle}Z", updated_at) if ww3_lats else None
        if marine_payload:
            marine_cycle_str = f"{date_str}_{cycle}Z"
            m_bytes = json.dumps(marine_payload, separators=(",", ":")).encode("utf-8")
            r2.put_object(
                Bucket=b2b_bucket,
                Key="marine/v1/ports.json",
                Body=m_bytes,
                ContentType="application/json",
                CacheControl="private, max-age=300",
            )
            m_arch_key = f"archive/marine/{cycle_dt:%Y/%m/%d}/{marine_cycle_str}_ports.json"
            r2.put_object(
                Bucket=b2b_bucket,
                Key=m_arch_key,
                Body=m_bytes,
                ContentType="application/json",
                CacheControl="public, max-age=86400, immutable",
            )
            print(f"Uploaded WW3 marine {marine_cycle_str}: {len(ww3_steps)} steps, {marine_payload['count']} ports ({len(m_bytes)} B) -> {b2b_bucket}: marine/v1/ports.json + {m_arch_key}")
        else:
            print("Warning: WW3 marine payload empty; skipped")
    except Exception as exc:
        print(f"Warning: WW3 marine ingest failed (non-fatal): {exc}")

    manifest = {
        "source": "NOAA-GFS-0.25",
        "cycle": f"{date_str}_{cycle}Z",
        "gefsSpreadCycle": gefs_spread_cycle,
        "ecmwfCycle": ecmwf_cycle_str,
        "ww3MarineCycle": marine_cycle_str,
        "bounds": {"south": LAT_MIN, "north": LAT_MAX, "west": LON_MIN, "east": LON_MAX},
        "rows": len(lats),
        "cols": len(lons),
        "summaryCities": len(top_cities),
        "variables": {
            "t": "2m temperature (C)",
            "rh": "2m relative humidity (%)",
            "w": "10m wind speed (km/h)",
            "w80": "80m hub-height wind speed (km/h)",
            "w100": "100m hub-height wind speed (km/h)",
            "gust": "Surface wind gust (km/h)",
            "prmsl": "Mean sea-level pressure (hPa)",
            "vis_km": "Surface visibility (km)",
            "p": "Precipitation (mm/h hourly; mm 6h-accumulated sum daily)",
            "dswrf": "Surface downward shortwave radiation flux avg (W/m2; omitted on f000)",
            "t_spr": "GEFS gespr 2m temp 1-sigma spread (C; 06Z/12Z daily max)",
            "w_spr": "GEFS gespr 10m vector wind RMS 1-sigma spread (km/h; 06Z/12Z daily max)",
            "dswrf_spr": "GEFS gespr surface DSWRF 1-sigma spread (W/m2; 06Z/12Z daily max)",
            "prmsl_spr": "GEFS gespr PRMSL 1-sigma spread (hPa; 06Z/12Z daily max)",
        },
        "updatedAt": updated_at,
    }
    r2.put_object(
        Bucket=bucket,
        Key="manifest.json",
        Body=json.dumps(manifest).encode("utf-8"),
        ContentType="application/json",
        CacheControl="public, max-age=300, s-maxage=1800",
    )

    print(f"Final source stats: {SRC_COUNTS}")
    print(f"Uploaded radar.png + {len(tiles)} tiles + india-summary.json ({len(summary_bytes)} B, {len(top_cities)} cities) + manifest.json to R2 bucket '{bucket}'")


if __name__ == "__main__":
    main()
