"""Sync NOAA GFS (0.25 deg) + GEFS (0.5 deg) India weather tiles & radar PNG to Cloudflare R2."""
from concurrent.futures import ThreadPoolExecutor
import datetime
import io
import json
import os
import re
import tempfile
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
NOMADS_GFS = "https://nomads.ncep.noaa.gov/cgi-bin/filter_gfs_0p25.pl"
NOMADS_GEFS = "https://nomads.ncep.noaa.gov/cgi-bin/filter_gefs_atmos_0p50a.pl"

SESSION = requests.Session()
SESSION.headers.update({"User-Agent": "WeatherSpectrum/2.0 (https://weatherspectrum.in)"})


def _get_with_retry(url: str, params: dict, timeout: int = 60, retries: int = 3) -> requests.Response | None:
    for attempt in range(retries):
        try:
            r = SESSION.get(url, params=params, timeout=timeout)
            if r.status_code == 200:
                return r
            if r.status_code not in (429, 500, 502, 503, 504):
                return r
        except requests.RequestException:
            if attempt == retries - 1:
                return None
        if attempt < retries - 1:
            time.sleep(2 ** (attempt + 1))
    return None


def _gfs_probe_ok(date_str: str, cycle: str, fhr: int) -> bool:
    r = _get_with_retry(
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
    return bool(r is not None and r.status_code == 200)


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
        # Ensure both f000 and f384 are published on NOMADS before picking this cycle.
        if _gfs_probe_ok(d, c, 0) and _gfs_probe_ok(d, c, 384):
            return d, c
    raise RuntimeError("No complete recent NOAA GFS cycle available")


def fetch_gfs_step(date_str: str, cycle: str, fhr: int) -> str | None:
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
    tmp = tempfile.NamedTemporaryFile(suffix=".grib2", delete=False)
    tmp.write(r.content)
    tmp.close()
    return tmp.name


def _gefs_probe_ok(date_str: str, fhr: int) -> bool:
    r = _get_with_retry(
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
    return bool(r is not None and r.status_code == 200)


def find_latest_gefs_cycle(cycle_dt: datetime.datetime) -> datetime.datetime | None:
    base_00z = cycle_dt.replace(hour=0, minute=0, second=0, microsecond=0)
    for days_back in (0, 1):
        cand_dt = base_00z - datetime.timedelta(days=days_back)
        if _gefs_probe_ok(cand_dt.strftime("%Y%m%d"), 408):
            return cand_dt
    return None


def fetch_gefs_step(date_str: str, fhr: int) -> str | None:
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
    tmp = tempfile.NamedTemporaryFile(suffix=".grib2", delete=False)
    tmp.write(r.content)
    tmp.close()
    return tmp.name


def fetch_gefs_spread_step(date_str: str, fhr: int) -> str | None:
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
    tmp = tempfile.NamedTemporaryFile(suffix=".grib2", delete=False)
    tmp.write(r.content)
    tmp.close()
    return tmp.name


def _open_var(grib_path: str, var_name: str, filter_candidates: list[dict], fallback):
    for fk in filter_candidates:
        try:
            ds = xr.open_dataset(
                grib_path,
                engine="cfgrib",
                backend_kwargs={"filter_by_keys": fk, "indexpath": ""},
            )
            if var_name in ds:
                arr = np.nan_to_num(ds[var_name].values, nan=0.0)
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
                arr = np.asarray(ds[vname].values, dtype=float)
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
    ds_2m = xr.open_dataset(grib_path, engine="cfgrib", backend_kwargs={"filter_by_keys": {"typeOfLevel": "heightAboveGround", "level": 2}, "indexpath": ""})
    ds_10m = xr.open_dataset(grib_path, engine="cfgrib", backend_kwargs={"filter_by_keys": {"typeOfLevel": "heightAboveGround", "level": 10}, "indexpath": ""})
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
    ds_2m = xr.open_dataset(grib_path, engine="cfgrib", backend_kwargs={"filter_by_keys": {"typeOfLevel": "heightAboveGround", "level": 2}, "indexpath": ""})
    ds_10m = xr.open_dataset(grib_path, engine="cfgrib", backend_kwargs={"filter_by_keys": {"typeOfLevel": "heightAboveGround", "level": 10}, "indexpath": ""})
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
    ds_ref = xr.open_dataset(grib_path, engine="cfgrib", backend_kwargs={"filter_by_keys": {"typeOfLevel": "heightAboveGround", "level": 2}, "indexpath": ""})
    lats = [round(float(x), 2) for x in ds_ref.latitude.values]
    lons = [round(float(x), 2) for x in ds_ref.longitude.values]
    ds_ref.close()
    return lats, lons, t_spr, w_spr, dswrf_spr, prmsl_spr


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


def build_airport_archive(
    lats, lons, hourly_steps, daily_buckets, cycle_str: str, updated_at: str,
    spread_buckets=None, spread_lats=None, spread_lons=None,
) -> dict | None:
    """Fetch active Indian ICAO airport coordinates from NOAA AWC and snapshot GFS forecasts for verification."""
    url = "https://aviationweather.gov/api/data/metar?bbox=6.5,68.0,35.5,97.5&format=json"
    r = _get_with_retry(url, {}, timeout=20, retries=2)
    if r is None or r.status_code != 200:
        return None
    raw = r.json()
    if not isinstance(raw, list):
        return None

    seen = set()
    stations = []
    step0 = hourly_steps[0]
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

        i = min(range(len(lats)), key=lambda k: abs(lats[k] - lat))
        j = min(range(len(lons)), key=lambda k: abs(lons[k] - lon))
        si = min(range(len(spread_lats)), key=lambda k: abs(spread_lats[k] - lat)) if spread_lats else None
        sj = min(range(len(spread_lons)), key=lambda k: abs(spread_lons[k] - lon)) if spread_lons else None
        stations.append({
            "icaoId": icao,
            "lat": round(float(lat), 4),
            "lon": round(float(lon), 4),
            "gridLat": lats[i],
            "gridLon": lons[j],
            "live": _format_live(step0, i, j),
            "hourly_24h": _format_hourly(hourly_steps, i, j),
            "daily_16d": _format_daily(daily_buckets, spread_buckets, i, j, si, sj),
        })

    if not stations:
        return None
    return {
        "source": "NOAA-GFS-0.25",
        "license": "US Government Public Domain (17 USC 105)",
        "cycle": cycle_str,
        "updatedAt": updated_at,
        "count": len(stations),
        "stations": stations,
    }


def main():
    date_str, cycle = find_latest_gfs_cycle()
    cycle_dt = datetime.datetime.strptime(f"{date_str}{cycle}", "%Y%m%d%H").replace(tzinfo=datetime.timezone.utc)
    print(f"Syncing GFS cycle {date_str} {cycle}Z")

    # 1. Live (f000) + 24h Hourly (f001..f024)
    hourly_steps = {}
    lats = lons = None
    radar_bytes = None
    layers_bytes = None
    f0_uv = None
    for fhr in range(0, 25):
        path = fetch_gfs_step(date_str, cycle, fhr)
        if not path:
            print(f"Warning: GFS f{fhr:03d} unavailable, skipping")
            continue
        try:
            la, lo, t2m, rh2, u10, v10, wind, prate, tcc, cape, dswrf, gust, prmsl, vis, w80, w100 = extract_arrays(path)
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
        finally:
            os.remove(path)

    if 0 not in hourly_steps or lats is None or lons is None or radar_bytes is None:
        raise RuntimeError("Missing core GFS f000/f001 telemetry; aborting R2 update")

    # 2. Days 2..16 Daily (6-hourly steps f030..f384)
    daily_buckets = {}
    for fhr in range(30, 385, 6):
        valid_dt = cycle_dt + datetime.timedelta(hours=fhr)
        day_key = valid_dt.strftime("%Y-%m-%d")
        path = fetch_gfs_step(date_str, cycle, fhr)
        if not path:
            print(f"Warning: GFS f{fhr:03d} unavailable, skipping")
            continue
        try:
            _, _, t2m, rh2, _, _, wind, prate, _, _, dswrf, gust, prmsl, vis, w80, w100 = extract_arrays(path)
            daily_buckets.setdefault(day_key, []).append((t2m, rh2, wind, prate, dswrf, gust, prmsl, vis, w80, w100))
        finally:
            os.remove(path)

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
        for fhr in range(408, 721, 6):
            day_key = (gefs_cycle_dt + datetime.timedelta(hours=fhr)).strftime("%Y-%m-%d")
            if last_gfs_day and day_key <= last_gfs_day:
                continue
            path = fetch_gefs_step(gefs_date, fhr)
            if not path:
                continue
            try:
                gla, glo, t2m, wind, apcp = extract_gefs_arrays(path)
                if gefs_lats is None:
                    gefs_lats, gefs_lons = gla, glo
                monthly_buckets.setdefault(day_key, []).append((t2m, wind, apcp))
            except Exception as exc:
                print(f"Warning: GEFS f{fhr:03d} parse failed: {exc}")
            finally:
                os.remove(path)
        print(f"GEFS cycle {gefs_date}_00Z monthly_days={len(monthly_buckets)}")

        # Non-fatal: GEFS gespr covers Days 0..16 only (f408+ returns 404). Sample 06Z & 12Z (Indian daytime peak solar + diurnal spread).
        spread_fhrs = [f for d in range(0, 16) for f in (d * 24 + 6, d * 24 + 12)]
        for fhr in spread_fhrs:
            day_key = (gefs_cycle_dt + datetime.timedelta(hours=fhr)).strftime("%Y-%m-%d")
            path = fetch_gefs_spread_step(gefs_date, fhr)
            if not path:
                continue
            try:
                sla, slo, t_spr, w_spr, dswrf_spr, prmsl_spr = extract_gefs_spread_arrays(path)
                if spread_lats is None:
                    spread_lats, spread_lons = sla, slo
                spread_buckets.setdefault(day_key, []).append((t_spr, w_spr, dswrf_spr, prmsl_spr))
            except Exception as exc:
                print(f"Warning: GEFS spread f{fhr:03d} parse failed: {exc}")
            finally:
                os.remove(path)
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
                "live": _format_live(step0, i, j),
                "hourly_24h": _format_hourly(hourly_steps, i, j),
                "daily_16d": _format_daily(daily_buckets, spread_buckets, i, j, si, sj),
                "monthly_30d": monthly,
            }

    # 5. Upload PNGs + tiles concurrently with CacheControl, then upload manifest.json LAST
    r2 = get_r2_client()
    bucket = os.environ["R2_BUCKET"]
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
    archive_info = None
    try:
        archive = build_airport_archive(
            lats, lons, hourly_steps, daily_buckets, f"{date_str}_{cycle}Z", updated_at,
            spread_buckets=spread_buckets, spread_lats=spread_lats, spread_lons=spread_lons,
        )
        if archive:
            archive_key = f"archive/gfs/{cycle_dt:%Y/%m/%d}/{date_str}_{cycle}Z_airports.json"
            archive_bytes = json.dumps(archive, separators=(",", ":")).encode("utf-8")
            r2.put_object(
                Bucket=bucket,
                Key=archive_key,
                Body=archive_bytes,
                ContentType="application/json",
                CacheControl="public, max-age=86400, immutable",
            )
            archive_info = f"{archive_key} ({len(archive_bytes)} B, {archive['count']} airports)"
            print(f"Archived GFS airport snapshot: {archive_info}")
        else:
            print("Warning: GFS airport archive skipped (no active Indian ICAO stations returned)")
    except Exception as exc:
        print(f"Warning: GFS airport archive failed (non-fatal): {exc}")

    manifest = {
        "source": "NOAA-GFS-0.25",
        "cycle": f"{date_str}_{cycle}Z",
        "gefsSpreadCycle": gefs_spread_cycle,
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

    print(f"Uploaded radar.png + {len(tiles)} tiles + india-summary.json ({len(summary_bytes)} B, {len(top_cities)} cities) + manifest.json to R2 bucket '{bucket}'")


if __name__ == "__main__":
    main()
