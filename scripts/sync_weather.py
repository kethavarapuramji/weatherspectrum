"""Sync NOAA GFS (0.25 deg) + GEFS (0.5 deg) India weather tiles & radar PNG to Cloudflare R2."""
import datetime
import io
import json
import os
import tempfile
import boto3
import numpy as np
import requests
import xarray as xr
from PIL import Image

LAT_MIN, LAT_MAX = 6.0, 38.0
LON_MIN, LON_MAX = 68.0, 98.0
TILE_DEG = 2.0
NOMADS_GFS = "https://nomads.ncep.noaa.gov/cgi-bin/filter_gfs_0p25.pl"
NOMADS_GEFS = "https://nomads.ncep.noaa.gov/cgi-bin/filter_gefs_atmos_0p50a.pl"


def find_latest_gfs_cycle():
    now_utc = datetime.datetime.now(datetime.timezone.utc)
    for offset in (4, 10, 16):
        dt = now_utc - datetime.timedelta(hours=offset)
        c = f"{(dt.hour // 6) * 6:02d}"
        d = dt.strftime("%Y%m%d")
        r = requests.get(
            NOMADS_GFS,
            params={"dir": f"/gfs.{d}/{c}/atmos", "file": f"gfs.t{c}z.pgrb2.0p25.f000", "var_TMP": "on", "lev_2_m_above_ground": "on"},
            timeout=30,
        )
        if r.status_code == 200:
            return d, c
    raise RuntimeError("No recent NOAA GFS cycle available")


def fetch_gfs_step(date_str: str, cycle: str, fhr: int) -> str:
    r = requests.get(
        NOMADS_GFS,
        params={
            "dir": f"/gfs.{date_str}/{cycle}/atmos",
            "file": f"gfs.t{cycle}z.pgrb2.0p25.f{fhr:03d}",
            "var_TMP": "on", "var_RH": "on", "var_UGRD": "on", "var_VGRD": "on",
            "var_PRATE": "on", "var_TCDC": "on", "var_CAPE": "on",
            "lev_2_m_above_ground": "on", "lev_10_m_above_ground": "on",
            "lev_surface": "on", "lev_entire_atmosphere": "on",
            "subregion": "", "toplat": str(LAT_MAX), "bottomlat": str(LAT_MIN),
            "leftlon": str(LON_MIN), "rightlon": str(LON_MAX),
        },
        timeout=60,
    )
    r.raise_for_status()
    tmp = tempfile.NamedTemporaryFile(suffix=".grib2", delete=False)
    tmp.write(r.content)
    tmp.close()
    return tmp.name


def fetch_gefs_step(date_str: str, fhr: int) -> str | None:
    r = requests.get(
        NOMADS_GEFS,
        params={
            "dir": f"/gefs.{date_str}/00/atmos/pgrb2ap5",
            "file": f"geavg.t00z.pgrb2a.0p50.f{fhr:03d}",
            "var_TMP": "on", "var_UGRD": "on", "var_VGRD": "on", "var_PRATE": "on",
            "lev_2_m_above_ground": "on", "lev_10_m_above_ground": "on", "lev_surface": "on",
            "subregion": "", "toplat": str(LAT_MAX), "bottomlat": str(LAT_MIN),
            "leftlon": str(LON_MIN), "rightlon": str(LON_MAX),
        },
        timeout=60,
    )
    if r.status_code != 200:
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
    # GFS f001+ carries both instant and avg stepTypes on surface/atmosphere, which throws DatasetBuildError unless stepType is pinned.
    prate = _open_var(grib_path, "prate", [
        {"typeOfLevel": "surface", "stepType": "avg"},
        {"typeOfLevel": "surface", "stepType": "instant"},
        {"typeOfLevel": "surface"},
    ], zeros)
    cape = _open_var(grib_path, "cape", [
        {"typeOfLevel": "surface", "stepType": "instant"},
        {"typeOfLevel": "surface"},
    ], zeros)
    tcc = _open_var(grib_path, "tcc", [
        {"typeOfLevel": "atmosphere", "stepType": "instant"},
        {"typeOfLevel": "atmosphere", "stepType": "avg"},
        {"typeOfLevel": "atmosphereSingleLayer"},
        {"typeOfLevel": "atmosphere"},
    ], zeros)
    return lats, lons, t2m, rh2, u10, v10, wind, prate, tcc, cape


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
    )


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
        try:
            la, lo, t2m, rh2, u10, v10, wind, prate, tcc, cape = extract_arrays(path)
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
            hourly_steps[fhr] = (t2m, rh2, wind, prate)
        finally:
            os.remove(path)

    # 2. Days 2..16 Daily (6-hourly steps f030..f384)
    daily_buckets = {}
    for fhr in range(30, 385, 6):
        valid_dt = cycle_dt + datetime.timedelta(hours=fhr)
        day_key = valid_dt.strftime("%Y-%m-%d")
        path = fetch_gfs_step(date_str, cycle, fhr)
        try:
            _, _, t2m, rh2, _, _, wind, prate, _, _ = extract_arrays(path)
            daily_buckets.setdefault(day_key, []).append((t2m, rh2, wind, prate))
        finally:
            os.remove(path)

    # 3. Days 17..30 Monthly (GEFS 0.5 deg 00z cycle, f408..f720)
    gefs_date = cycle_dt.strftime("%Y%m%d")
    gefs_cycle_dt = cycle_dt.replace(hour=0, minute=0, second=0, microsecond=0)
    monthly_buckets = {}
    gefs_lats = gefs_lons = None
    for fhr in range(408, 721, 6):
        path = fetch_gefs_step(gefs_date, fhr)
        if not path:
            continue
        day_key = (gefs_cycle_dt + datetime.timedelta(hours=fhr)).strftime("%Y-%m-%d")
        try:
            gla, glo, t2m, _, _, _, wind, prate, _, _ = extract_arrays(path)
            if gefs_lats is None:
                gefs_lats, gefs_lons = gla, glo
            monthly_buckets.setdefault(day_key, []).append((t2m, wind, prate))
        finally:
            os.remove(path)

    # 3. Slice into 2x2 deg tiles and upload to R2
    r2 = get_r2_client()
    bucket = os.environ["R2_BUCKET"]
    r2.put_object(Bucket=bucket, Key="radar.png", Body=radar_bytes, ContentType="image/png")
    if layers_bytes:
        r2.put_object(Bucket=bucket, Key="layers.png", Body=layers_bytes, ContentType="image/png")
    manifest = {
        "source": "NOAA-GFS-0.25",
        "cycle": f"{date_str}_{cycle}Z",
        "bounds": {"south": LAT_MIN, "north": LAT_MAX, "west": LON_MIN, "east": LON_MAX},
        "rows": len(lats),
        "cols": len(lons),
        "updatedAt": datetime.datetime.now(datetime.timezone.utc).isoformat(),
    }
    r2.put_object(Bucket=bucket, Key="manifest.json", Body=json.dumps(manifest).encode("utf-8"), ContentType="application/json")

    tiles = {}
    for i, lat in enumerate(lats):
        for j, lon in enumerate(lons):
            t_lat = int(lat // TILE_DEG * TILE_DEG)
            t_lon = int(lon // TILE_DEG * TILE_DEG)
            tile_key = f"{t_lat}_{t_lon}"
            cell_key = f"{lat},{lon}"
            t0, rh0, w0, _ = hourly_steps[0]
            hourly = [
                {
                    "fhr": h,
                    "t": round(float(hourly_steps[h][0][i, j]), 1),
                    "rh": round(float(hourly_steps[h][1][i, j]), 0),
                    "w": round(float(hourly_steps[h][2][i, j]), 1),
                    "p": round(float(hourly_steps[h][3][i, j]) * 3600, 2),
                }
                for h in range(1, 25)
            ]
            daily = []
            for day_key in sorted(daily_buckets.keys()):
                steps = daily_buckets[day_key]
                temps = [float(s[0][i, j]) for s in steps]
                rhs = [float(s[1][i, j]) for s in steps]
                winds = [float(s[2][i, j]) for s in steps]
                prates = [float(s[3][i, j]) * 21600 for s in steps]  # 6h mm
                daily.append({
                    "date": day_key,
                    "t_min": round(min(temps), 1),
                    "t_max": round(max(temps), 1),
                    "rh_avg": round(sum(rhs) / len(rhs), 0),
                    "w_max": round(max(winds), 1),
                    "p_sum": round(sum(prates), 2),
                })
            monthly = []
            if gefs_lats is not None and gefs_lons is not None:
                gi = min(range(len(gefs_lats)), key=lambda k: abs(gefs_lats[k] - lat))
                gj = min(range(len(gefs_lons)), key=lambda k: abs(gefs_lons[k] - lon))
                for day_key in sorted(monthly_buckets.keys()):
                    steps = monthly_buckets[day_key]
                    temps = [float(s[0][gi, gj]) for s in steps]
                    winds = [float(s[1][gi, gj]) for s in steps]
                    prates = [float(s[2][gi, gj]) * 21600 for s in steps]
                    monthly.append({
                        "date": day_key,
                        "t_min": round(min(temps), 1),
                        "t_max": round(max(temps), 1),
                        "w_max": round(max(winds), 1),
                        "p_sum": round(sum(prates), 2),
                    })
            tiles.setdefault(tile_key, {})[cell_key] = {
                "live": {"t": round(float(t0[i, j]), 1), "rh": round(float(rh0[i, j]), 0), "w": round(float(w0[i, j]), 1)},
                "hourly_24h": hourly,
                "daily_16d": daily,
                "monthly_30d": monthly,
            }

    meta = {"source": "NOAA-GFS-0.25", "cycle": f"{date_str}_{cycle}Z"}
    for tile_key, cells in tiles.items():
        payload = json.dumps({**meta, "cells": cells}, separators=(",", ":"))
        r2.put_object(Bucket=bucket, Key=f"v1/tiles/{tile_key}.json", Body=payload.encode("utf-8"), ContentType="application/json")

    print(f"Uploaded radar.png + {len(tiles)} tiles to R2 bucket '{bucket}'")


if __name__ == "__main__":
    main()
