"""Score Weather Spectrum Solar ML (LightGBM + CQR) 15-min GHI forecasts against live NLR SRRL BMS pyranometer data.

Strictly external US Public Domain pyranometer benchmark (Golden, CO) — NOT Indian plant SCADA.
- Loads dedicated BMS model from private R2: <B2B_R2_BUCKET>/ml/solar-bms/model.json
- Archives today's forward 48h 15-min forecast to private R2: archive/solar-bms-fcst/YYYY/MM/DD.json
- Publishes public scorecard to <R2_BUCKET>/verification/solar_bms.json
"""
from __future__ import annotations

import csv
import datetime as dt
import io
import json
import os
import re
import time

import boto3
from botocore.config import Config
import lightgbm as lgb
import numpy as np
import pandas as pd
import pvlib
import requests

LAT = 39.7423
LON = -105.1785
ALT_M = 1828.8
WINDOW_DAYS = 14
FORECAST_DAYS = 2
ARCHIVE_WINDOW_DAYS = 90
MAX_ZENITH_DEG = 85.0
MIN_CLEARSKY_WM2 = 20.0
MODEL_KEY = "ml/solar-bms/model.json"
OUT_KEY = "verification/solar_bms.json"
FCST_PREFIX = "archive/solar-bms-fcst/"

FEATURE_COLS = [
    "cos_zenith",
    "cos_aoi",
    "clearsky_norm",
    "nwp_kt",
    "cloud_cover",
    "cloud_low",
    "cloud_mid",
    "cloud_high",
    "cloud_roll3",
    "cloud_delta",
    "temp_c",
    "wind_ms",
    "rh_pct",
    "days_since_rain",
    "sin_hour",
    "cos_hour",
    "sin_doy",
    "cos_doy",
]

OPEN_METEO_VARS = [
    "shortwave_radiation",
    "cloud_cover",
    "cloud_cover_low",
    "cloud_cover_mid",
    "cloud_cover_high",
    "temperature_2m",
    "wind_speed_10m",
    "relative_humidity_2m",
    "precipitation",
]

DATE_RE = re.compile(r"archive/solar-bms-fcst/(\d{4})/(\d{2})/(\d{2})\.json$")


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


def _days_since_rain(precip_mm: np.ndarray, step_hours: float = 0.25) -> np.ndarray:
    out = np.zeros(len(precip_mm), dtype=float)
    elapsed = 0.0
    step_days = step_hours / 24.0
    for i, p in enumerate(precip_mm):
        elapsed = 0.0 if p >= 0.5 else elapsed + step_days
        out[i] = min(elapsed, 60.0)
    return out


def _build_features_ghi(df: pd.DataFrame) -> pd.DataFrame:
    """Match solar_core.build_features exactly for horizontal GHI (tilt=0) at 15-min steps."""
    out = df.sort_values("timestamp").reset_index(drop=True).copy()
    out["timestamp"] = pd.to_datetime(out["timestamp"], utc=True)
    mid_ts = out["timestamp"] - pd.Timedelta(minutes=7.5)
    idx = pd.DatetimeIndex(mid_ts)
    solpos = pvlib.solarposition.get_solarposition(idx, LAT, LON, altitude=ALT_M)
    loc = pvlib.location.Location(LAT, LON, tz="UTC", altitude=ALT_M)
    cs = loc.get_clearsky(idx, model="ineichen", solar_position=solpos)
    zen = solpos["apparent_zenith"].to_numpy(dtype=float)
    ghi_cs = np.clip(cs["ghi"].to_numpy(dtype=float), 0.0, 1400.0)

    out["zenith_deg"] = zen
    out["clearsky_ghi"] = ghi_cs
    cos_z = np.maximum(np.cos(np.deg2rad(zen)), 0.0)
    out["cos_zenith"] = cos_z
    out["cos_aoi"] = cos_z
    out["clearsky_norm"] = ghi_cs / 1000.0

    total_cc = out["cloud_cover"].astype(float).fillna(0.0)
    for col in ("cloud_low", "cloud_mid", "cloud_high"):
        out[col] = (out[col].astype(float).fillna(total_cc) if col in out.columns else total_cc) / 100.0
    out["cloud_cover"] = total_cc / 100.0
    out["cloud_roll3"] = out["cloud_cover"].rolling(3, min_periods=1).mean()
    out["cloud_delta"] = out["cloud_cover"].diff().fillna(0.0)

    nwp = out["nwp_ghi"].astype(float).fillna(0.0).clip(lower=0.0)
    out["nwp_ghi"] = nwp
    out["nwp_kt"] = np.where(ghi_cs > MIN_CLEARSKY_WM2, np.clip(nwp / np.maximum(ghi_cs, 1.0), 0.0, 1.2), 0.0)

    out["temp_c"] = out["temp_c"].astype(float).ffill().bfill().fillna(10.0)
    out["wind_ms"] = out["wind_ms"].astype(float).ffill().bfill().fillna(2.0)
    out["rh_pct"] = out["rh_pct"].astype(float).ffill().bfill().fillna(50.0) / 100.0
    out["days_since_rain"] = _days_since_rain(out["precip_mm"].astype(float).fillna(0.0).to_numpy(), 0.25) / 60.0

    hour = out["timestamp"].dt.hour + out["timestamp"].dt.minute / 60.0
    doy = out["timestamp"].dt.dayofyear
    out["sin_hour"] = np.sin(2.0 * np.pi * hour / 24.0)
    out["cos_hour"] = np.cos(2.0 * np.pi * hour / 24.0)
    out["sin_doy"] = np.sin(2.0 * np.pi * doy / 365.0)
    out["cos_doy"] = np.cos(2.0 * np.pi * doy / 365.0)
    out["is_daytime"] = (out["zenith_deg"] <= MAX_ZENITH_DEG) & (out["clearsky_ghi"] > MIN_CLEARSKY_WM2)
    return out


def _predict(model: dict, feat: pd.DataFrame) -> pd.DataFrame:
    X = feat[FEATURE_COLS].to_numpy(dtype=float)
    kt_max = float(model.get("kt_max", 1.2))
    margin = float(model.get("cqr_margin_kt", 0.0))
    raw = [lgb.Booster(model_str=model["model_strings"][f"{q:.1f}"]).predict(X) for q in (0.1, 0.5, 0.9)]
    cs = feat["clearsky_ghi"].to_numpy(dtype=float)
    nwp_kt = np.where(cs > MIN_CLEARSKY_WM2, feat["nwp_ghi"].to_numpy(dtype=float) / np.maximum(cs, 1.0), 0.0)
    kt = np.stack(raw, axis=1) + nwp_kt[:, None]
    kt[:, 0] -= margin
    kt[:, 2] += margin
    kt = np.clip(kt, 0.0, kt_max)
    kt.sort(axis=1)
    is_day = feat["is_daytime"].to_numpy(dtype=bool)[:, None]
    irr = np.where(is_day, kt * cs[:, None], 0.0)
    return pd.DataFrame({
        "timestamp": feat["timestamp"].to_numpy(),
        "clearsky_ghi": np.round(cs, 2),
        "nwp_ghi": np.round(feat["nwp_ghi"].to_numpy(dtype=float), 2),
        "p10_ghi": np.round(irr[:, 0], 2),
        "p50_ghi": np.round(irr[:, 1], 2),
        "p90_ghi": np.round(irr[:, 2], 2),
        "cloud_cover_pct": np.round(feat["cloud_cover"].to_numpy(dtype=float) * 100.0, 1),
        "is_daytime": feat["is_daytime"].to_numpy(dtype=bool),
    })


def _fetch_bms_15m(begin: dt.date, end_excl: dt.date) -> pd.DataFrame:
    parts = []
    cur = begin
    while cur < end_excl:
        nxt = min(cur + dt.timedelta(days=7), end_excl)
        url = f"https://midcdmz.nlr.gov/apps/data_api.pl?site=BMS&begin={cur:%Y%m%d}&end={nxt:%Y%m%d}"
        for attempt in range(3):
            try:
                r = requests.get(url, timeout=60)
                r.raise_for_status()
                reader = csv.reader(io.StringIO(r.text))
                header = next(reader, None)
                if not header:
                    raise ValueError("Empty BMS CSV")
                i_y = next((i for i, n in enumerate(header) if n.strip() == "Year"), None)
                i_d = next((i for i, n in enumerate(header) if n.strip() == "DOY"), None)
                i_m = next((i for i, n in enumerate(header) if n.strip() == "MST"), None)
                i_c22 = next((i for i, n in enumerate(header) if "Global CMP22 (vent/cor)" in n), None)
                i_sr20 = next((i for i, n in enumerate(header) if "Global SR20 (vent/cor)" in n), None)
                if None in (i_y, i_d, i_m, i_c22):
                    raise ValueError(f"Missing BMS columns for {cur}..{nxt}")
                rows = []
                for row in reader:
                    if len(row) <= max(i_y, i_d, i_m, i_c22):
                        continue
                    try:
                        yr, doy, mst = int(float(row[i_y])), int(float(row[i_d])), int(float(row[i_m]))
                        c22 = float(row[i_c22])
                    except ValueError:
                        continue
                    c22 = c22 if c22 > -100 else float("nan")
                    sr20 = float("nan")
                    if i_sr20 is not None and len(row) > i_sr20:
                        try:
                            v = float(row[i_sr20])
                            sr20 = v if v > -100 else float("nan")
                        except ValueError:
                            pass
                    ts = dt.datetime(yr, 1, 1, tzinfo=dt.timezone.utc) + dt.timedelta(days=doy - 1, hours=mst // 100 + 7, minutes=mst % 100)
                    rows.append((ts, c22, sr20))
                if rows:
                    parts.append(pd.DataFrame(rows, columns=["timestamp", "actual_ghi", "sr20_ghi"]))
                break
            except Exception as exc:
                if attempt == 2:
                    print(f"WARN: BMS chunk {cur}..{nxt} failed: {exc}")
                else:
                    time.sleep(2 * (attempt + 1))
        cur = nxt

    if not parts:
        return pd.DataFrame(columns=["timestamp", "actual_ghi", "sr20_ghi"])
    raw = pd.concat(parts, ignore_index=True)
    raw["timestamp"] = pd.to_datetime(raw["timestamp"], utc=True)
    b15 = (
        raw.set_index("timestamp")
        .resample("15min", closed="right", label="right")
        .agg(actual_ghi=("actual_ghi", "mean"), sr20_ghi=("sr20_ghi", "mean"), n_min=("actual_ghi", "count"))
        .reset_index()
    )
    b15 = b15[b15["n_min"] >= 8].dropna(subset=["actual_ghi"]).sort_values("timestamp").reset_index(drop=True)
    b15["actual_ghi"] = b15["actual_ghi"].clip(lower=0.0)
    return b15


def _fetch_open_meteo_15m() -> pd.DataFrame:
    resp = requests.get(
        "https://api.open-meteo.com/v1/forecast",
        params={
            "latitude": LAT,
            "longitude": LON,
            "past_days": WINDOW_DAYS,
            "forecast_days": FORECAST_DAYS,
            "minutely_15": ",".join(OPEN_METEO_VARS),
            "wind_speed_unit": "ms",
            "timezone": "UTC",
        },
        timeout=30,
    )
    resp.raise_for_status()
    s = resp.json()["minutely_15"]
    return pd.DataFrame({
        "timestamp": pd.to_datetime(s["time"], utc=True),
        "nwp_ghi": s["shortwave_radiation"],
        "cloud_cover": s["cloud_cover"],
        "cloud_low": s["cloud_cover_low"],
        "cloud_mid": s["cloud_cover_mid"],
        "cloud_high": s["cloud_cover_high"],
        "temp_c": s["temperature_2m"],
        "wind_ms": s["wind_speed_10m"],
        "rh_pct": s["relative_humidity_2m"],
        "precip_mm": s["precipitation"],
    })


def _score_df(df: pd.DataFrame) -> dict:
    d = df[df["is_daytime"]].dropna(subset=["actual_ghi", "p50_ghi", "nwp_ghi"]).copy()
    if len(d) == 0:
        return {"n": 0}
    y = d["actual_ghi"].to_numpy(dtype=float)
    p10 = d["p10_ghi"].to_numpy(dtype=float)
    p50 = d["p50_ghi"].to_numpy(dtype=float)
    p90 = d["p90_ghi"].to_numpy(dtype=float)
    nwp = d["nwp_ghi"].to_numpy(dtype=float)
    cap = max(float(np.max(y)), 1000.0)
    mean_y = float(np.mean(y))
    ml_mae = float(np.mean(np.abs(p50 - y)))
    nwp_mae = float(np.mean(np.abs(nwp - y)))
    ml_r = float(np.corrcoef(y, p50)[0, 1]) if len(y) > 2 and np.std(p50) > 0 and np.std(y) > 0 else None
    nwp_r = float(np.corrcoef(y, nwp)[0, 1]) if len(y) > 2 and np.std(nwp) > 0 and np.std(y) > 0 else None
    return {
        "n": int(len(d)),
        "days": int(d["timestamp"].dt.date.nunique()),
        "cap_wm2": round(cap, 1),
        "max_actual_wm2": round(float(np.max(y)), 1),
        "mean_actual_wm2": round(mean_y, 1),
        "ml": {
            "mae": round(ml_mae, 2),
            "rmse": round(float(np.sqrt(np.mean((p50 - y) ** 2))), 2),
            "nmae_pct": round(ml_mae / cap * 100.0, 2),
            "mae_over_mean_pct": round(ml_mae / mean_y * 100.0, 2) if mean_y > 0 else None,
            "bias": round(float(np.mean(p50 - y)), 2),
            "hit_50_pct": round(float(np.mean(np.abs(p50 - y) <= 50.0) * 100.0), 1),
            "hit_100_pct": round(float(np.mean(np.abs(p50 - y) <= 100.0) * 100.0), 1),
            "corr_r": round(ml_r, 4) if ml_r is not None else None,
            "coverage_p10_p90_pct": round(float(np.mean((y >= p10) & (y <= p90)) * 100.0), 2),
            "mean_band_width_wm2": round(float(np.mean(p90 - p10)), 1),
        },
        "nwp": {
            "mae": round(nwp_mae, 2),
            "rmse": round(float(np.sqrt(np.mean((nwp - y) ** 2))), 2),
            "nmae_pct": round(nwp_mae / cap * 100.0, 2),
            "mae_over_mean_pct": round(nwp_mae / mean_y * 100.0, 2) if mean_y > 0 else None,
            "bias": round(float(np.mean(nwp - y)), 2),
            "hit_50_pct": round(float(np.mean(np.abs(nwp - y) <= 50.0) * 100.0), 1),
            "hit_100_pct": round(float(np.mean(np.abs(nwp - y) <= 100.0) * 100.0), 1),
            "corr_r": round(nwp_r, 4) if nwp_r is not None else None,
        },
        "mae_reduction_vs_nwp_pct": round((nwp_mae - ml_mae) / nwp_mae * 100.0, 2) if nwp_mae > 0 else None,
    }


def _score_archived_day_ahead(r2, b2b_bucket: str, bms_df: pd.DataFrame, cutoff_date: dt.date) -> dict:
    """Pair previously archived forward 15-min forecasts against observed BMS CMP22 (zero hindsight leakage)."""
    keys = []
    paginator = r2.get_paginator("list_objects_v2")
    for page in paginator.paginate(Bucket=b2b_bucket, Prefix=FCST_PREFIX):
        for obj in page.get("Contents", []):
            k = obj["Key"]
            m = DATE_RE.search(k)
            if m and dt.date(int(m.group(1)), int(m.group(2)), int(m.group(3))) >= cutoff_date:
                keys.append(k)
    if not keys:
        return {"n": 0, "archived_runs": 0}
    rows = []
    for k in sorted(keys):
        try:
            doc = json.loads(r2.get_object(Bucket=b2b_bucket, Key=k)["Body"].read().decode("utf-8"))
            issued = pd.to_datetime(doc["issuedAt"], utc=True)
            for item in doc.get("rows", []):
                ts = pd.to_datetime(item["ts"], utc=True)
                lead_h = (ts - issued).total_seconds() / 3600.0
                # Score genuine day-ahead horizon (6h-36h lead).
                if 6.0 <= lead_h <= 36.0 and item.get("is_daytime"):
                    rows.append({
                        "timestamp": ts,
                        "nwp_ghi": item["nwp_ghi"],
                        "p10_ghi": item["p10_ghi"],
                        "p50_ghi": item["p50_ghi"],
                        "p90_ghi": item["p90_ghi"],
                        "is_daytime": True,
                    })
        except Exception as exc:
            print(f"WARN: failed reading {k}: {exc}")
    if not rows:
        return {"n": 0, "archived_runs": len(keys)}
    fcst = pd.DataFrame(rows).drop_duplicates(subset=["timestamp"], keep="last")
    joined = fcst.merge(bms_df[["timestamp", "actual_ghi"]], on="timestamp", how="inner")
    scored = _score_df(joined)
    scored["archived_runs"] = len(keys)
    return scored


def main():
    r2 = _get_r2()
    pub_bucket = os.environ.get("R2_BUCKET", "weatherspectrumradar")
    b2b_bucket = os.environ.get("B2B_R2_BUCKET") or pub_bucket
    now = dt.datetime.now(dt.timezone.utc)

    try:
        model_bytes = r2.get_object(Bucket=b2b_bucket, Key=MODEL_KEY)["Body"].read()
        model = json.loads(model_bytes.decode("utf-8"))
    except Exception as exc:
        print(f"WARN: could not load {b2b_bucket}/{MODEL_KEY}: {exc}; skipping solar BMS scoring.")
        return

    om = _fetch_open_meteo_15m()
    feat = _build_features_ghi(om)
    preds = _predict(model, feat)

    # Archive today's forward 48h 15-min forecast (zero hindsight leakage for future scoring).
    fwd = preds[preds["timestamp"] >= pd.Timestamp(now.replace(second=0, microsecond=0))]
    fwd_key = f"{FCST_PREFIX}{now:%Y/%m/%d}.json"
    fwd_doc = {
        "issuedAt": now.isoformat(),
        "site": "NLR_SRRL_BMS",
        "modelTrainRange": model.get("train_range", ""),
        "rows": [
            {
                "ts": pd.Timestamp(r.timestamp).isoformat(),
                "nwp_ghi": float(r.nwp_ghi),
                "p10_ghi": float(r.p10_ghi),
                "p50_ghi": float(r.p50_ghi),
                "p90_ghi": float(r.p90_ghi),
                "is_daytime": bool(r.is_daytime),
            }
            for r in fwd.itertuples(index=False)
        ],
    }
    r2.put_object(
        Bucket=b2b_bucket,
        Key=fwd_key,
        Body=json.dumps(fwd_doc, separators=(",", ":")).encode("utf-8"),
        ContentType="application/json",
        CacheControl="public, max-age=86400, immutable",
    )

    begin_date = (now - dt.timedelta(days=WINDOW_DAYS)).date()
    end_excl = now.date()  # data_api.pl end is exclusive (yesterday MST complete).
    bms = _fetch_bms_15m(begin_date, end_excl)
    if bms.empty:
        print("WARN: empty BMS observation pull; aborting publish without overwriting solar_bms.json.")
        return

    joined = preds.merge(bms, on="timestamp", how="inner").sort_values("timestamp")
    analysis_score = _score_df(joined)

    # Independent ventilated pyranometer cross-check (CMP22 vs SR20).
    day_s = joined[joined["is_daytime"]].dropna(subset=["actual_ghi", "sr20_ghi"])
    sensor_health = {"n": int(len(day_s)), "cmp22_vs_sr20_mae_wm2": None, "cmp22_vs_sr20_bias_wm2": None}
    if len(day_s) > 0:
        diff = day_s["sr20_ghi"].to_numpy(float) - day_s["actual_ghi"].to_numpy(float)
        sensor_health["cmp22_vs_sr20_mae_wm2"] = round(float(np.mean(np.abs(diff))), 2)
        sensor_health["cmp22_vs_sr20_bias_wm2"] = round(float(np.mean(diff)), 2)

    daily = []
    day_j = joined[joined["is_daytime"]].dropna(subset=["actual_ghi"]).copy()
    day_j["date"] = day_j["timestamp"].dt.strftime("%Y-%m-%d")
    for dstr, g in day_j.groupby("date"):
        s = _score_df(g)
        if s.get("n", 0) > 0:
            daily.append({
                "date": dstr,
                "n": s["n"],
                "actual_mean": s["mean_actual_wm2"],
                "actual_max": s["max_actual_wm2"],
                "ml_mae": s["ml"]["mae"],
                "nwp_mae": s["nwp"]["mae"],
                "coverage_pct": s["ml"]["coverage_p10_p90_pct"],
                "cloud_mean_pct": round(float(g["cloud_cover_pct"].mean()), 1),
            })

    sample_rows = []
    if not day_j.empty:
        latest_day = day_j["date"].iloc[-1]
        sub = day_j[day_j["date"] == latest_day]
        # Keep up to 16 centered midday 15-min blocks.
        if len(sub) > 16:
            mid = len(sub) // 2
            sub = sub.iloc[max(0, mid - 8): mid + 8]
        for r in sub.itertuples(index=False):
            sample_rows.append({
                "ts": pd.Timestamp(r.timestamp).isoformat(),
                "actual_ghi": round(float(r.actual_ghi), 1),
                "nwp_ghi": round(float(r.nwp_ghi), 1),
                "p10_ghi": round(float(r.p10_ghi), 1),
                "p50_ghi": round(float(r.p50_ghi), 1),
                "p90_ghi": round(float(r.p90_ghi), 1),
                "cloud_pct": round(float(r.cloud_cover_pct), 0),
            })

    # Score true archived day-ahead forecasts if any exist in the last 90 days.
    bms_arch_begin = (now - dt.timedelta(days=min(ARCHIVE_WINDOW_DAYS, 14))).date()
    bms_for_arch = bms if bms_arch_begin >= begin_date else _fetch_bms_15m(bms_arch_begin, end_excl)
    day_ahead_score = _score_archived_day_ahead(r2, b2b_bucket, bms_for_arch, (now - dt.timedelta(days=ARCHIVE_WINDOW_DAYS)).date())

    payload = {
        "schemaVersion": "1.0",
        "generatedAt": now.isoformat(),
        "isIndianPlantScada": False,
        "station": {
            "id": "NLR_SRRL_BMS",
            "name": "NLR (formerly NREL) SRRL Baseline Measurement System",
            "location": "Golden, Colorado, USA",
            "lat": LAT,
            "lon": LON,
            "elevationM": ALT_M,
            "primarySensor": "Global CMP22 (vent/cor) thermopile pyranometer",
            "license": "US Government Public Domain (17 USC 105)",
        },
        "model": {
            "type": "LightGBM quantile (P10/P50/P90) + split-conformal CQR",
            "trainRange": model.get("train_range", ""),
            "valRange": model.get("val_range", ""),
            "cqrMarginKt": round(float(model.get("cqr_margin_kt", 0.0)), 5),
            "windSpeedUnit": model.get("wind_speed_unit", "ms"),
            "altitudeM": model.get("altitude_m", ALT_M),
            "stepMinutes": 15,
        },
        "sensorHealth": sensor_health,
        "analysis14d": analysis_score,
        "dayAheadArchived90d": day_ahead_score,
        "daily14d": daily,
        "sampleLatestDay": sample_rows,
        "attribution": "NLR (formerly NREL) SRRL BMS, Golden CO (US Public Domain) · Open-Meteo minutely_15 (CC BY 4.0) — External US pyranometer benchmark, NOT Indian plant SCADA.",
    }

    body = json.dumps(payload, separators=(",", ":")).encode("utf-8")
    r2.put_object(
        Bucket=pub_bucket,
        Key=OUT_KEY,
        Body=body,
        ContentType="application/json",
        CacheControl="public, max-age=1800, s-maxage=3600",
    )
    daily_key = f"archive/verification/solar_bms/{now:%Y/%m/%d}.json"
    r2.put_object(
        Bucket=b2b_bucket,
        Key=daily_key,
        Body=body,
        ContentType="application/json",
        CacheControl="public, max-age=86400, immutable",
    )
    print(
        f"Uploaded {OUT_KEY} + {fwd_key} ({len(body)} B) | "
        f"analysis14d n={analysis_score.get('n',0)} ML_MAE={analysis_score.get('ml',{}).get('mae')} "
        f"NWP_MAE={analysis_score.get('nwp',{}).get('mae')} cov={analysis_score.get('ml',{}).get('coverage_p10_p90_pct')}% | "
        f"archived_6_36h n={day_ahead_score.get('n',0)}"
    )


if __name__ == "__main__":
    main()
