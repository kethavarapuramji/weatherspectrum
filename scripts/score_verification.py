"""Score archived NOAA GFS & ECMWF IFS forecasts against archived Indian ICAO METAR truth in R2."""
import bisect
import datetime
import json
import math
import os
import re
import boto3
from botocore.config import Config

KT_TO_KMH = 1.852
MI_TO_KM = 1.60934
MATCH_TOL_SEC = 1800  # +/- 30 min around forecast valid UTC timestamp
WINDOW_DAYS = 90
MAX_PRESSURE_ELEV_M = 300.0  # Exclude high-altitude airports where QNH (altim) diverges from MSLP

DATE_KEY_RE = re.compile(r"archive/(?:metar|gfs|ecmwf)/(\d{4})/(\d{2})/(\d{2})/")
CYCLE_RE = re.compile(r"^(\d{4})(\d{2})(\d{2})_(\d{2})Z$")

GFS_VARS = ("t", "rh", "w", "gust", "prmsl", "vis_km")
ECMWF_VARS = ("t", "rh", "w", "gust", "prmsl")

GFS_BUCKETS = ("0h", "1-6h", "7-12h", "13-24h", "0-24h")
ECMWF_BUCKETS = ("0h", "3-6h", "9-12h", "18-24h", "30-48h", "72-120h", "0-24h")


def _get_r2():
    endpoint = os.environ.get("R2_ENDPOINT") or f"https://{os.environ['R2_ACCOUNT_ID']}.r2.cloudflarestorage.com"
    return boto3.client(
        "s3",
        endpoint_url=endpoint,
        aws_access_key_id=os.environ["R2_ACCESS_KEY_ID"],
        aws_secret_access_key=os.environ["R2_SECRET_ACCESS_KEY"],
        region_name="auto",
        config=Config(retries={"max_attempts": 3, "mode": "standard"}),
    )


def _list_recent_keys(r2, bucket: str, prefix: str, cutoff_date: datetime.date) -> list[str]:
    keys = []
    paginator = r2.get_paginator("list_objects_v2")
    for page in paginator.paginate(Bucket=bucket, Prefix=prefix):
        for obj in page.get("Contents", []):
            key = obj["Key"]
            m = DATE_KEY_RE.search(key)
            if not m:
                continue
            d = datetime.date(int(m.group(1)), int(m.group(2)), int(m.group(3)))
            if d >= cutoff_date:
                keys.append(key)
    return sorted(keys)


def _get_json(r2, bucket: str, key: str) -> dict | None:
    try:
        body = r2.get_object(Bucket=bucket, Key=key)["Body"].read()
        data = json.loads(body.decode("utf-8"))
        return data if isinstance(data, dict) else None
    except Exception as exc:
        print(f"Warning: failed reading {key}: {exc}")
        return None


def _is_num(val) -> bool:
    return isinstance(val, (int, float)) and not isinstance(val, bool) and math.isfinite(val)


def _magnus_rh(temp_c: float, dewp_c: float) -> float:
    es = math.exp(17.625 * temp_c / (243.04 + temp_c))
    e = math.exp(17.625 * dewp_c / (243.04 + dewp_c))
    return max(0.0, min(100.0, 100.0 * e / es))


def _parse_obs_epoch(item: dict) -> int | None:
    ot = item.get("obsTime")
    if _is_num(ot):
        return int(ot)
    rt = item.get("reportTime")
    if isinstance(rt, str) and rt:
        try:
            dt = datetime.datetime.fromisoformat(rt.replace("Z", "+00:00"))
            return int(dt.timestamp())
        except ValueError:
            return None
    return None


def _parse_cycle_dt(cycle_str: str) -> datetime.datetime | None:
    m = CYCLE_RE.match(str(cycle_str or ""))
    if not m:
        return None
    return datetime.datetime(
        int(m.group(1)), int(m.group(2)), int(m.group(3)), int(m.group(4)),
        tzinfo=datetime.timezone.utc,
    )


def _gfs_bucket(fhr: int) -> str | None:
    if fhr == 0:
        return "0h"
    if 1 <= fhr <= 6:
        return "1-6h"
    if 7 <= fhr <= 12:
        return "7-12h"
    if 13 <= fhr <= 24:
        return "13-24h"
    return None


def _ecmwf_bucket(fhr: int) -> str | None:
    if fhr == 0:
        return "0h"
    if 3 <= fhr <= 6:
        return "3-6h"
    if 9 <= fhr <= 12:
        return "9-12h"
    if 18 <= fhr <= 24:
        return "18-24h"
    if 30 <= fhr <= 48:
        return "30-48h"
    if 72 <= fhr <= 120:
        return "72-120h"
    return None


def _extract_metar_obs(item: dict) -> dict | None:
    t = float(item["temp"]) if _is_num(item.get("temp")) else None
    dewp = float(item["dewp"]) if _is_num(item.get("dewp")) else None
    rh = _magnus_rh(t, dewp) if (t is not None and dewp is not None) else None
    w = float(item["wspd"]) * KT_TO_KMH if _is_num(item.get("wspd")) else None
    gust = float(item["wgst"]) * KT_TO_KMH if _is_num(item.get("wgst")) else None
    elev = float(item["elev"]) if _is_num(item.get("elev")) else None
    prmsl = None
    if elev is not None and elev <= MAX_PRESSURE_ELEV_M:
        if _is_num(item.get("slp")):
            prmsl = float(item["slp"])
        elif _is_num(item.get("altim")):
            prmsl = float(item["altim"])
    # Exclude right-censored string visibilities such as "10+" from numeric error scoring.
    vis_raw = item.get("visib")
    vis_km = float(vis_raw) * MI_TO_KM if _is_num(vis_raw) else None
    if all(v is None for v in (t, rh, w, gust, prmsl, vis_km)):
        return None
    return {"t": t, "rh": rh, "w": w, "gust": gust, "prmsl": prmsl, "vis_km": vis_km}


def _match_obs(epochs: list[int], obs_list: list[dict], target_epoch: int) -> dict | None:
    idx = bisect.bisect_left(epochs, target_epoch)
    best = None
    best_diff = MATCH_TOL_SEC + 1
    for cand in (idx - 1, idx):
        if 0 <= cand < len(epochs):
            diff = abs(epochs[cand] - target_epoch)
            if diff <= MATCH_TOL_SEC and diff < best_diff:
                best_diff = diff
                best = obs_list[cand]
    return best


def _new_acc() -> dict:
    return {"n": 0, "abs": 0.0, "sq": 0.0, "err": 0.0}


def _push(acc: dict, fcst: float, obs: float):
    err = fcst - obs
    acc["n"] += 1
    acc["abs"] += abs(err)
    acc["sq"] += err * err
    acc["err"] += err


def _finalize(acc: dict, ndigits: int = 2) -> dict:
    n = acc["n"]
    if n == 0:
        return {"n": 0, "mae": None, "rmse": None, "bias": None}
    return {
        "n": n,
        "mae": round(acc["abs"] / n, ndigits),
        "rmse": round(math.sqrt(acc["sq"] / n), ndigits),
        "bias": round(acc["err"] / n, ndigits),
    }


def _record_pair(model_acc, station_acc, date_acc, bucket: str | None, valid_date: str, icao: str, fcst: dict, obs: dict, vars_list: tuple[str, ...], in_0_24: bool):
    for var in vars_list:
        fv = fcst.get(var)
        ov = obs.get(var)
        if not _is_num(fv) or not _is_num(ov):
            continue
        fv_f = float(fv)
        ov_f = float(ov)
        if var == "vis_km":
            # Align GFS clear-air ceiling (24.13 km) with standard ICAO METAR 10 km cap.
            fv_f = min(fv_f, 10.0)
            ov_f = min(ov_f, 10.0)
        if bucket:
            _push(model_acc[bucket][var], fv_f, ov_f)
        if in_0_24:
            _push(model_acc["0-24h"][var], fv_f, ov_f)
            _push(station_acc[icao][var], fv_f, ov_f)
            _push(date_acc[valid_date][var], fv_f, ov_f)


def score_dataset(metar_index: dict[str, tuple[list[int], list[dict]]], gfs_payloads: list[dict], ecmwf_payloads: list[dict]) -> dict:
    gfs_acc = {b: {v: _new_acc() for v in GFS_VARS} for b in GFS_BUCKETS}
    ec_acc = {b: {v: _new_acc() for v in ECMWF_VARS} for b in ECMWF_BUCKETS}
    gfs_st = {}
    ec_st = {}
    gfs_date = {}
    ec_date = {}

    def _ensure_st(store, icao):
        if icao not in store:
            store[icao] = {v: _new_acc() for v in GFS_VARS}

    def _ensure_dt(store, day):
        if day not in store:
            store[day] = {v: _new_acc() for v in GFS_VARS}

    for doc in gfs_payloads:
        cycle_dt = _parse_cycle_dt(doc.get("cycle", ""))
        if cycle_dt is None:
            continue
        base_epoch = int(cycle_dt.timestamp())
        for st in doc.get("stations", []):
            icao = str(st.get("icaoId") or "").upper()
            if icao not in metar_index:
                continue
            epochs, obs_list = metar_index[icao]
            entries = []
            if isinstance(st.get("live"), dict):
                entries.append((0, st["live"]))
            for h_item in st.get("hourly_24h", []):
                if isinstance(h_item, dict) and isinstance(h_item.get("fhr"), int):
                    entries.append((h_item["fhr"], h_item))
            for fhr, fcst in entries:
                bucket = _gfs_bucket(fhr)
                if bucket is None:
                    continue
                valid_epoch = base_epoch + fhr * 3600
                obs = _match_obs(epochs, obs_list, valid_epoch)
                if obs is None:
                    continue
                valid_date = datetime.datetime.fromtimestamp(valid_epoch, tz=datetime.timezone.utc).strftime("%Y-%m-%d")
                _ensure_st(gfs_st, icao)
                _ensure_dt(gfs_date, valid_date)
                _record_pair(gfs_acc, gfs_st, gfs_date, bucket, valid_date, icao, fcst, obs, GFS_VARS, 0 <= fhr <= 24)

    for doc in ecmwf_payloads:
        cycle_dt = _parse_cycle_dt(doc.get("cycle", ""))
        if cycle_dt is None:
            continue
        base_epoch = int(cycle_dt.timestamp())
        for st in doc.get("stations", []):
            icao = str(st.get("icaoId") or "").upper()
            if icao not in metar_index:
                continue
            epochs, obs_list = metar_index[icao]
            for s_item in st.get("steps", []):
                if not isinstance(s_item, dict) or not isinstance(s_item.get("fhr"), int):
                    continue
                fhr = s_item["fhr"]
                bucket = _ecmwf_bucket(fhr)
                if bucket is None:
                    continue
                valid_epoch = base_epoch + fhr * 3600
                obs = _match_obs(epochs, obs_list, valid_epoch)
                if obs is None:
                    continue
                valid_date = datetime.datetime.fromtimestamp(valid_epoch, tz=datetime.timezone.utc).strftime("%Y-%m-%d")
                _ensure_st(ec_st, icao)
                _ensure_dt(ec_date, valid_date)
                _record_pair(ec_acc, ec_st, ec_date, bucket, valid_date, icao, s_item, obs, ECMWF_VARS, 0 <= fhr <= 24)

    def _fmt_stations(store, include_vars):
        rows = []
        for icao in sorted(store.keys()):
            d = store[icao]
            n_any = max(d[v]["n"] for v in include_vars)
            if n_any == 0:
                continue
            row = {"icaoId": icao}
            for v in include_vars:
                row[v] = _finalize(d[v])
            rows.append(row)
        return rows

    def _fmt_dates(store):
        out = []
        for day in sorted(store.keys()):
            d = store[day]
            out.append({
                "date": day,
                "t": _finalize(d["t"]),
                "w": _finalize(d["w"]),
                "prmsl": _finalize(d["prmsl"]),
            })
        return out

    return {
        "models": {
            "gfs": {
                "label": "NOAA GFS 0.25°",
                "license": "US Government Public Domain (17 USC 105)",
                "buckets": {b: {v: _finalize(gfs_acc[b][v]) for v in GFS_VARS} for b in GFS_BUCKETS},
                "by_date_0_24h": _fmt_dates(gfs_date),
                "by_station_0_24h": _fmt_stations(gfs_st, ("t", "rh", "w", "prmsl", "vis_km")),
            },
            "ecmwf": {
                "label": "ECMWF IFS 0.25°",
                "license": "CC BY 4.0",
                "buckets": {b: {v: _finalize(ec_acc[b][v]) for v in ECMWF_VARS} for b in ECMWF_BUCKETS},
                "by_date_0_24h": _fmt_dates(ec_date),
                "by_station_0_24h": _fmt_stations(ec_st, ("t", "rh", "w", "prmsl")),
            },
        }
    }


def main():
    r2 = _get_r2()
    bucket = os.environ.get("R2_BUCKET", "weatherspectrumradar")
    b2b_bucket = os.environ.get("B2B_R2_BUCKET") or bucket
    now = datetime.datetime.now(datetime.timezone.utc)
    cutoff_date = now.date() - datetime.timedelta(days=WINDOW_DAYS)

    metar_keys = _list_recent_keys(r2, b2b_bucket, "archive/metar/", cutoff_date)
    gfs_keys = _list_recent_keys(r2, b2b_bucket, "archive/gfs/", cutoff_date)
    ecmwf_keys = _list_recent_keys(r2, b2b_bucket, "archive/ecmwf/", cutoff_date)
    print(f"Found archives in {b2b_bucket} (last {WINDOW_DAYS}d): metar={len(metar_keys)} gfs={len(gfs_keys)} ecmwf={len(ecmwf_keys)}")

    if not metar_keys:
        print("Warning: zero archived METAR snapshots found; aborting without overwriting verification/latest.json")
        return

    metar_dedup: dict[str, dict[int, dict]] = {}
    for key in metar_keys:
        doc = _get_json(r2, b2b_bucket, key)
        if not doc:
            continue
        for item in doc.get("stations", []):
            if not isinstance(item, dict):
                continue
            icao = str(item.get("icaoId") or "").upper()
            ep = _parse_obs_epoch(item)
            if not icao or ep is None:
                continue
            parsed = _extract_metar_obs(item)
            if parsed is not None:
                metar_dedup.setdefault(icao, {})[ep] = parsed

    metar_index: dict[str, tuple[list[int], list[dict]]] = {}
    unique_obs = 0
    for icao, by_ep in metar_dedup.items():
        eps = sorted(by_ep.keys())
        unique_obs += len(eps)
        metar_index[icao] = (eps, [by_ep[e] for e in eps])

    gfs_payloads = [d for d in (_get_json(r2, b2b_bucket, k) for k in gfs_keys) if d]
    ecmwf_payloads = [d for d in (_get_json(r2, b2b_bucket, k) for k in ecmwf_keys) if d]

    scored = score_dataset(metar_index, gfs_payloads, ecmwf_payloads)
    result = {
        "schemaVersion": "1.0",
        "generatedAt": now.isoformat(),
        "windowDays": WINDOW_DAYS,
        "windowStart": cutoff_date.isoformat(),
        "windowEnd": now.date().isoformat(),
        "matchToleranceSec": MATCH_TOL_SEC,
        "counts": {
            "metarSnapshots": len(metar_keys),
            "uniqueMetarObs": unique_obs,
            "airportsWithObs": len(metar_index),
            "gfsCycles": len(gfs_payloads),
            "ecmwfCycles": len(ecmwf_payloads),
        },
        "units": {
            "t": "°C",
            "rh": "% (Magnus-Tetens from METAR temp/dewp)",
            "w": "km/h (METAR wspd kt × 1.852)",
            "gust": "km/h (METAR wgst kt × 1.852)",
            "prmsl": f"hPa (METAR slp or altim QNH; stations elev ≤ {int(MAX_PRESSURE_ELEV_M)} m only)",
            "vis_km": "km (numeric METAR visib mi × 1.60934; both forecast & obs capped at 10.0 km; '10+' excluded)",
        },
        "biasDefinition": "forecast - observed (+ over-forecast, - under-forecast)",
        "attribution": "NOAA GFS/AviationWeather (US Public Domain, 17 USC 105) · Copyright © 2026 ECMWF (IFS 0.25°, CC BY 4.0)",
        **scored,
    }

    body = json.dumps(result, separators=(",", ":")).encode("utf-8")
    r2.put_object(
        Bucket=bucket,
        Key="verification/latest.json",
        Body=body,
        ContentType="application/json",
        CacheControl="public, max-age=1800, s-maxage=3600",
    )
    daily_key = f"archive/verification/{now:%Y/%m/%d}.json"
    r2.put_object(
        Bucket=b2b_bucket,
        Key=daily_key,
        Body=body,
        ContentType="application/json",
        CacheControl="public, max-age=86400, immutable",
    )
    gfs_t = result["models"]["gfs"]["buckets"]["0-24h"]["t"]
    ec_t = result["models"]["ecmwf"]["buckets"]["0-24h"]["t"]
    print(
        f"Uploaded verification/latest.json + {daily_key} ({len(body)} B) | "
        f"obs={unique_obs} ({len(metar_index)} airports) | "
        f"0-24h T: GFS n={gfs_t['n']} MAE={gfs_t['mae']} | ECMWF n={ec_t['n']} MAE={ec_t['mae']}"
    )


if __name__ == "__main__":
    main()
